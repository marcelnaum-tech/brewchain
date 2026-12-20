import {
  AiProvider,
  AppState,
  Batch,
  Fermentable,
  HopAddition,
  HopUse,
  InventoryItem,
  MashStep,
  MiscAddition,
  Recipe,
  YeastAddition,
} from '../types/brewing';

/**
 * Central security & input sanitization helpers for Brewchain:
 * - Safe image URL validation (HTTPS + raster/verified SVG data URLs only; blocks javascript:, http:, XSS SVGs)
 * - Prototype-pollution-safe JSON parsing with byte-size limits
 * - XXE / Entity-expansion guard for BeerXML imports
 * - Runtime schema sanitization for Recipes & AppState (prevents DOM-XSS & persistent state crashes)
 * - Loopback/LAN-only Ollama URL guard (prevents SSRF / context exfiltration via malicious backups)
 */

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB max for JSON/CSV/Backup imports
export const MAX_XML_BYTES = 2 * 1024 * 1024; // 2 MB max for BeerXML imports

const DANGEROUS_SVG_PATTERN =
  /<\s*script\b|<\s*foreignObject\b|<\s*iframe\b|<\s*object\b|<\s*embed\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=/i;

export function safeNumber(val: unknown, fallback: number, min?: number, max?: number): number {
  const n = typeof val === 'number' ? val : Number(String(val ?? '').replace(',', '.'));
  if (!Number.isFinite(n)) return fallback;
  let res = n;
  if (min !== undefined && res < min) res = min;
  if (max !== undefined && res > max) res = max;
  return res;
}

export function safeString(val: unknown, fallback = '', maxLen = 4000): string {
  if (val === undefined || val === null) return fallback;
  return String(val).slice(0, maxLen);
}

/**
 * Validates and sanitizes an image URL for safe use in `<img src=...>` and printable HTML.
 * Allows only `https://`, raster `data:image/(png|jpeg|jpg|webp|gif);base64,...`, or script-free `data:image/svg+xml`.
 */
export function sanitizeImageUrl(rawUrl: unknown): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!trimmed || trimmed.length > 500_000) return undefined;

  // 1) Raster data URLs (PNG, JPEG, WebP, GIF)
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed;
  }

  // 2) Safe static SVG data URLs (built-in craft presets — strictly forbid scripts/handlers)
  if (/^data:image\/svg\+xml(;utf8|,)/i.test(trimmed)) {
    try {
      const commaIdx = trimmed.indexOf(',');
      if (commaIdx === -1) return undefined;
      const header = trimmed.slice(0, commaIdx).toLowerCase();
      const body = trimmed.slice(commaIdx + 1);
      const decoded = header.includes(';base64') ? atob(body) : decodeURIComponent(body);
      if (DANGEROUS_SVG_PATTERN.test(decoded)) {
        return undefined;
      }
      return trimmed;
    } catch {
      return undefined;
    }
  }

  // 3) HTTPS image URLs only (blocks javascript:, data:text/html, file:, and cleartext http: mixed content)
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

/**
 * Parses JSON safely with a byte-length cap and strips `__proto__`, `constructor`, and `prototype`
 * keys to prevent prototype pollution from untrusted recipe/backup/sensor files.
 */
export function safeJsonParse<T = unknown>(rawText: string, maxBytes = MAX_IMPORT_BYTES): T {
  if (typeof rawText !== 'string') {
    throw new Error('Ungültige Eingabe.');
  }
  if (rawText.length > maxBytes) {
    throw new Error(
      `Datei ist zu groß (max. ${(maxBytes / (1024 * 1024)).toFixed(1)} MB erlaubt).`
    );
  }
  return JSON.parse(rawText, (key, value) => {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return undefined;
    }
    return value;
  }) as T;
}

/**
 * Guards XML strings before passing to DOMParser: blocks oversized payloads and
 * `<!DOCTYPE` / `<!ENTITY` declarations (XXE & Billion-Laughs DoS protection).
 */
export function assertSafeXmlInput(xmlStr: string, maxBytes = MAX_XML_BYTES): void {
  if (typeof xmlStr !== 'string' || !xmlStr.trim()) {
    throw new Error('Die XML-Datei ist leer.');
  }
  if (xmlStr.length > maxBytes) {
    throw new Error('BeerXML-Datei ist zu groß (max. 2 MB erlaubt).');
  }
  if (/<!DOCTYPE\b|<!ENTITY\b/i.test(xmlStr)) {
    throw new Error(
      'Sicherheitswarnung: XML-Dokumente mit DOCTYPE- oder ENTITY-Deklarationen werden aus Sicherheitsgründen blockiert.'
    );
  }
}

/**
 * Sanitizes a user-supplied filename for safe local downloads.
 */
export function sanitizeFilename(name: string, fallback = 'brewchain-rezept'): string {
  const cleaned = String(name || '')
    .replace(/[\u0000-\u001F\u007F<>:"/\\|?*]+/g, '_')
    .replace(/\.{2,}/g, '_')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

/**
 * Validates the local Ollama endpoint URL so only localhost / private LAN addresses are allowed
 * (prevents client-side SSRF / brewing-context exfiltration from untrusted backup files).
 */
export function sanitizeOllamaUrl(rawUrl: string | undefined): string {
  const fallback = 'http://localhost:11434';
  if (!rawUrl || !rawUrl.trim()) return fallback;
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      throw new Error('Ungültiges Protokoll');
    }
    const host = u.hostname.toLowerCase();
    const isLocalOrLan =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '[::1]' ||
      host.endsWith('.local') ||
      /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host);

    if (!isLocalOrLan) {
      throw new Error(
        'Aus Sicherheitsgründen sind für Ollama nur lokale Adressen (localhost / 127.0.0.1 / Heimnetz-LAN) erlaubt.'
      );
    }
    return u.origin + u.pathname.replace(/\/$/, '');
  } catch (err) {
    if (err instanceof Error && err.message.includes('Sicherheitsgründen')) throw err;
    throw new Error('Ungültige Ollama-URL. Beispiel: http://localhost:11434');
  }
}

/**
 * Runtime schema sanitizer for Recipe objects (protects rendering & print view against malformed/malicious imports).
 */
export function sanitizeRecipe(raw: unknown): Recipe {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const now = new Date().toISOString();
  const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`;

  const validFermentableTypes: Fermentable['type'][] = ['Basismalz', 'Spezialmalz', 'Zucker', 'Flocken'];
  const fermentables: Fermentable[] = Array.isArray(r.fermentables)
    ? r.fermentables.slice(0, 40).map((item) => {
        const f = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const t = validFermentableTypes.includes(f.type as Fermentable['type'])
          ? (f.type as Fermentable['type'])
          : 'Basismalz';
        return {
          id: safeString(f.id, uid('f'), 64),
          name: safeString(f.name, 'Malz', 160),
          amountKg: safeNumber(f.amountKg, 0, 0, 100),
          ebc: safeNumber(f.ebc, 4, 0, 6000),
          yieldPercent: safeNumber(f.yieldPercent, 80, 1, 110),
          type: t,
        };
      })
    : [];

  const validHopUses: HopUse[] = ['Vorderwürze', 'Kochen', 'Whirlpool', 'Stopfen'];
  const hops: HopAddition[] = Array.isArray(r.hops)
    ? r.hops.slice(0, 40).map((item) => {
        const h = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const use = validHopUses.includes(h.use as HopUse) ? (h.use as HopUse) : 'Kochen';
        return {
          id: safeString(h.id, uid('h'), 64),
          name: safeString(h.name, 'Hopfen', 160),
          amountGrams: safeNumber(h.amountGrams, 0, 0, 5000),
          alphaAcid: safeNumber(h.alphaAcid, 5, 0, 45),
          timeMinutes: safeNumber(h.timeMinutes, 60, 0, 1440),
          use,
          form: h.form === 'Dolden' ? 'Dolden' : 'Pellet',
          whirlpoolTempC:
            h.whirlpoolTempC !== undefined ? safeNumber(h.whirlpoolTempC, 80, 20, 100) : undefined,
        };
      })
    : [];

  const validYeastTypes: YeastAddition['type'][] = ['Obergärig', 'Untergärig', 'Weizen', 'Kveik'];
  const yeasts: YeastAddition[] = Array.isArray(r.yeasts)
    ? r.yeasts.slice(0, 12).map((item) => {
        const y = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          id: safeString(y.id, uid('y'), 64),
          name: safeString(y.name, 'Brauhefe', 160),
          lab: safeString(y.lab, 'Labor', 120),
          attenuation: safeNumber(y.attenuation, 78, 5, 100),
          amount: safeString(y.amount, '1 Päckchen', 80),
          tempMinC: safeNumber(y.tempMinC, 16, 0, 45),
          tempMaxC: safeNumber(y.tempMaxC, 22, 0, 50),
          type: validYeastTypes.includes(y.type as YeastAddition['type'])
            ? (y.type as YeastAddition['type'])
            : 'Obergärig',
        };
      })
    : [];

  const mashSteps: MashStep[] = Array.isArray(r.mashSteps) && r.mashSteps.length > 0
    ? r.mashSteps.slice(0, 15).map((item) => {
        const m = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          id: safeString(m.id, uid('m'), 64),
          name: safeString(m.name, 'Rast', 120),
          tempC: safeNumber(m.tempC, 66, 20, 100),
          durationMin: safeNumber(m.durationMin, 60, 0, 600),
        };
      })
    : [{ id: uid('m'), name: 'Kombirast', tempC: 66, durationMin: 60 }];

  const validMiscUses: MiscAddition['use'][] = ['Maische', 'Kochen', 'Gärung', 'Abfüllung'];
  const miscs: MiscAddition[] = Array.isArray(r.miscs)
    ? r.miscs.slice(0, 30).map((item) => {
        const mi = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          id: safeString(mi.id, uid('mi'), 64),
          name: safeString(mi.name, 'Zusatz', 160),
          amount: safeString(mi.amount, '', 80),
          use: validMiscUses.includes(mi.use as MiscAddition['use'])
            ? (mi.use as MiscAddition['use'])
            : 'Kochen',
          time: safeString(mi.time, '', 80),
        };
      })
    : [];

  return {
    id: safeString(r.id, uid('rec'), 80),
    name: safeString(r.name, 'Unbenanntes Rezept', 180),
    styleId: safeString(r.styleId, '4A', 20),
    styleName: safeString(r.styleName, 'Bierstil', 160),
    author: safeString(r.author, 'Braumeister', 140),
    source: r.source ? safeString(r.source, '', 200) : undefined,
    imageUrl: sanitizeImageUrl(r.imageUrl),
    favorite: Boolean(r.favorite),
    tags: Array.isArray(r.tags)
      ? r.tags.slice(0, 20).map((t) => safeString(t, '', 40)).filter(Boolean)
      : undefined,
    batchSizeL: safeNumber(r.batchSizeL, 23, 1, 500),
    boilTimeMin: safeNumber(r.boilTimeMin, 60, 5, 300),
    efficiencyPercent: safeNumber(r.efficiencyPercent, 72, 20, 100),
    fermentationTempC: safeNumber(r.fermentationTempC, 19, 0, 45),
    carbonationGL: safeNumber(r.carbonationGL, 5.0, 1, 12),
    description: safeString(r.description, '', 4000),
    notes: safeString(r.notes, '', 6000),
    fermentables,
    hops,
    yeasts,
    mashSteps,
    miscs,
    waterTargetProfileId: r.waterTargetProfileId
      ? safeString(r.waterTargetProfileId, '', 60)
      : undefined,
    createdAt: safeString(r.createdAt, now, 60),
    updatedAt: safeString(r.updatedAt, now, 60),
  };
}

/**
 * Validates and normalizes an entire AppState (from localStorage or backup JSON) so missing arrays
 * or malformed nested objects can never brick the app on startup or restore.
 */
export function sanitizeAppState(raw: unknown, fallback: AppState): AppState {
  if (!raw || typeof raw !== 'object') return fallback;
  const p = raw as Record<string, unknown>;

  const eqRaw = (p.equipment && typeof p.equipment === 'object' ? p.equipment : {}) as Record<string, unknown>;
  const equipment = {
    ...fallback.equipment,
    id: eqRaw.id ? safeString(eqRaw.id, fallback.equipment.id || 'grainfather-g30', 60) : fallback.equipment.id,
    name: safeString(eqRaw.name, fallback.equipment.name, 120),
    kettleVolumeL: safeNumber(eqRaw.kettleVolumeL, fallback.equipment.kettleVolumeL, 5, 500),
    boilHeadroomL: safeNumber(eqRaw.boilHeadroomL, fallback.equipment.boilHeadroomL ?? 3.0, 0.5, 50),
    minMashWaterL:
      eqRaw.minMashWaterL !== undefined ? safeNumber(eqRaw.minMashWaterL, 10.5, 1, 200) : fallback.equipment.minMashWaterL,
    batchVolumeL: safeNumber(eqRaw.batchVolumeL, fallback.equipment.batchVolumeL, 2, 400),
    mashTunDeadspaceL: safeNumber(eqRaw.mashTunDeadspaceL, fallback.equipment.mashTunDeadspaceL, 0, 50),
    waterToGrainRatio: safeNumber(eqRaw.waterToGrainRatio, fallback.equipment.waterToGrainRatio, 1.5, 8),
    grainAbsorptionLPerKg: safeNumber(eqRaw.grainAbsorptionLPerKg, fallback.equipment.grainAbsorptionLPerKg, 0.2, 2.5),
    boilOffRateLPerHour: safeNumber(eqRaw.boilOffRateLPerHour, fallback.equipment.boilOffRateLPerHour, 0.2, 20),
    trubChillerLossL: safeNumber(eqRaw.trubChillerLossL, fallback.equipment.trubChillerLossL, 0, 30),
    coolingShrinkagePercent: safeNumber(eqRaw.coolingShrinkagePercent, fallback.equipment.coolingShrinkagePercent, 0, 15),
    brewhouseEfficiency: safeNumber(eqRaw.brewhouseEfficiency, fallback.equipment.brewhouseEfficiency, 30, 98),
    maxGrainBillKg: safeNumber(eqRaw.maxGrainBillKg, fallback.equipment.maxGrainBillKg, 1, 150),
    grainTempC: safeNumber(eqRaw.grainTempC, fallback.equipment.grainTempC, 0, 40),
    useInfusionStrikeTemp: eqRaw.useInfusionStrikeTemp === true,
  };

  const recipes: Recipe[] = Array.isArray(p.recipes)
    ? p.recipes.slice(0, 500).map((r) => sanitizeRecipe(r))
    : fallback.recipes;

  const validStatuses: Batch['status'][] = ['Geplant', 'Brautag', 'Gärung', 'Reifung', 'Abgefüllt'];
  const batches: Batch[] = Array.isArray(p.batches)
    ? p.batches.slice(0, 300).map((item, idx) => {
        const b = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          id: safeString(b.id, `batch-${idx}`, 80),
          batchNumber: safeNumber(b.batchNumber, idx + 1, 1, 9999),
          name: safeString(b.name, `Sud #${idx + 1}`, 180),
          recipeId: safeString(b.recipeId, '', 80),
          recipeSnapshot: sanitizeRecipe(b.recipeSnapshot),
          status: validStatuses.includes(b.status as Batch['status'])
            ? (b.status as Batch['status'])
            : 'Brautag',
          brewDate: safeString(b.brewDate, new Date().toISOString().slice(0, 10), 30),
          bottlingDate: b.bottlingDate ? safeString(b.bottlingDate, '', 30) : undefined,
          measuredOGPlato:
            b.measuredOGPlato !== undefined ? safeNumber(b.measuredOGPlato, 12, 0, 45) : undefined,
          measuredFGPlato:
            b.measuredFGPlato !== undefined ? safeNumber(b.measuredFGPlato, 3, -2, 30) : undefined,
          measuredVolumeL:
            b.measuredVolumeL !== undefined ? safeNumber(b.measuredVolumeL, 20, 0.5, 500) : undefined,
          mashPhMeasured:
            b.mashPhMeasured !== undefined ? safeNumber(b.mashPhMeasured, 5.4, 3.0, 8.0) : undefined,
          checklistDone:
            b.checklistDone && typeof b.checklistDone === 'object' && !Array.isArray(b.checklistDone)
              ? Object.fromEntries(
                  Object.entries(b.checklistDone as Record<string, unknown>)
                    .slice(0, 30)
                    .map(([k, v]) => [safeString(k, '', 40), Boolean(v)])
                )
              : {},
          readings: Array.isArray(b.readings)
            ? b.readings.slice(0, 1500).map((rd, rIdx) => {
                const row = (rd && typeof rd === 'object' ? rd : {}) as Record<string, unknown>;
                return {
                  id: safeString(row.id, `r-${rIdx}`, 64),
                  timestamp: safeString(row.timestamp, new Date().toISOString(), 60),
                  gravityPlato: safeNumber(row.gravityPlato, 0, -2, 45),
                  tempC: safeNumber(row.tempC, 19, -5, 100),
                  source: (['Manuell', 'Refraktometer', 'iSpindel', 'Tilt', 'RAPT Pill'] as const).includes(
                    row.source as any
                  )
                    ? (row.source as Batch['readings'][number]['source'])
                    : 'Manuell',
                  note: row.note ? safeString(row.note, '', 300) : undefined,
                };
              })
            : [],
          notes: safeString(b.notes, '', 6000),
          inventoryDeducted: Boolean(b.inventoryDeducted),
        };
      })
    : fallback.batches;

  const validInvCats: InventoryItem['category'][] = ['Malz', 'Hopfen', 'Hefe', 'Sonstiges'];
  const validUnits: InventoryItem['unit'][] = ['kg', 'g', 'Päckchen', 'ml', 'Stk'];
  const inventory: InventoryItem[] = Array.isArray(p.inventory)
    ? p.inventory.slice(0, 500).map((item, idx) => {
        const inv = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          id: safeString(inv.id, `inv-${idx}`, 64),
          name: safeString(inv.name, 'Zutat', 160),
          category: validInvCats.includes(inv.category as InventoryItem['category'])
            ? (inv.category as InventoryItem['category'])
            : 'Malz',
          amount: safeNumber(inv.amount, 0, 0, 100000),
          unit: validUnits.includes(inv.unit as InventoryItem['unit'])
            ? (inv.unit as InventoryItem['unit'])
            : 'kg',
          minThreshold: safeNumber(inv.minThreshold, 0, 0, 100000),
          alphaAcid: inv.alphaAcid !== undefined ? safeNumber(inv.alphaAcid, 5, 0, 45) : undefined,
          ebc: inv.ebc !== undefined ? safeNumber(inv.ebc, 4, 0, 6000) : undefined,
          harvestYear: inv.harvestYear ? safeString(inv.harvestYear, '', 20) : undefined,
          supplier: inv.supplier ? safeString(inv.supplier, '', 100) : undefined,
          notes: inv.notes ? safeString(inv.notes, '', 500) : undefined,
        };
      })
    : fallback.inventory;

  const swRaw = (p.sourceWater && typeof p.sourceWater === 'object' ? p.sourceWater : {}) as Record<string, unknown>;
  const sourceWater = {
    id: safeString(swRaw.id, fallback.sourceWater.id, 80),
    name: safeString(swRaw.name, fallback.sourceWater.name, 160),
    description: swRaw.description ? safeString(swRaw.description, '', 600) : fallback.sourceWater.description,
    ca: safeNumber(swRaw.ca, fallback.sourceWater.ca, 0, 1000),
    mg: safeNumber(swRaw.mg, fallback.sourceWater.mg, 0, 500),
    na: safeNumber(swRaw.na, fallback.sourceWater.na, 0, 1000),
    cl: safeNumber(swRaw.cl, fallback.sourceWater.cl, 0, 2000),
    so4: safeNumber(swRaw.so4, fallback.sourceWater.so4, 0, 2000),
    hco3: safeNumber(swRaw.hco3, fallback.sourceWater.hco3, 0, 2000),
    ph: swRaw.ph !== undefined ? safeNumber(swRaw.ph, fallback.sourceWater.ph ?? 7.5, 4, 10) : fallback.sourceWater.ph,
  };

  const aiRaw = (p.aiSettings && typeof p.aiSettings === 'object' ? p.aiSettings : {}) as Record<string, unknown>;
  const validProviders: AiProvider[] = ['gemini', 'openai', 'anthropic', 'ollama'];
  let safeOllama = fallback.aiSettings.ollamaUrl;
  try {
    safeOllama = sanitizeOllamaUrl(typeof aiRaw.ollamaUrl === 'string' ? aiRaw.ollamaUrl : undefined);
  } catch {
    safeOllama = fallback.aiSettings.ollamaUrl;
  }
  const aiSettings = {
    provider: validProviders.includes(aiRaw.provider as AiProvider)
      ? (aiRaw.provider as AiProvider)
      : fallback.aiSettings.provider,
    apiKey: safeString(aiRaw.apiKey, fallback.aiSettings.apiKey, 512),
    model: safeString(aiRaw.model, fallback.aiSettings.model, 120),
    ollamaUrl: safeOllama,
  };

  return {
    equipment,
    recipes,
    batches,
    inventory,
    sourceWater,
    aiSettings,
  };
}
