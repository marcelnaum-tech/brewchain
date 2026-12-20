import {
  Fermentable,
  HopAddition,
  HopUse,
  MashStep,
  MiscAddition,
  Recipe,
  YeastAddition,
} from '../types/brewing';
import { assertSafeXmlInput, safeJsonParse, sanitizeRecipe } from './security';

function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

// ============================================================================
// 1. Universal Recipe Importer: BeerXML (.xml), Brewfather JSON, MMuM JSON,
//    PunkAPI/DIY Dog JSON, & Brewchain Native JSON
// ============================================================================

export function parseImportedRecipes(rawText: string, filename = ''): Recipe[] {
  // Strip UTF-8 BOM if present (common in Windows/BeerSmith/Brewfather XML exports)
  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) throw new Error('Die Datei ist leer.');

  if (trimmed.startsWith('<')) {
    return parseBeerXml(trimmed);
  }

  let parsed: unknown;
  try {
    parsed = safeJsonParse(trimmed);
  } catch (err) {
    if (err instanceof Error && err.message.includes('zu groß')) throw err;
    throw new Error('Ungültiges Dateiformat. Unterstützt werden BeerXML (.xml), Brewfather (.json), MaischeMalzundMehr (.json) und PunkAPI/DIY Dog (.json).');
  }

  const items = (Array.isArray(parsed) ? parsed : [parsed]).slice(0, 250);
  const results: Recipe[] = [];

  for (const rawItem of items) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as any;

    // 1) Native Brewchain format
    if (Array.isArray(item.fermentables) && item.batchSizeL && item.mashSteps) {
      results.push(
        sanitizeRecipe({
          ...item,
          id: uid('rec'),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
      );
      continue;
    }

    // 2) MaischeMalzundMehr (MMuM.json)
    if (item.Malze || item.Ausschlagwuerze || item.Rezeptquelle?.includes('maischemalzundmehr') || item.Name) {
      if (item.Malze || item.Hopfen || item.Ausschlagwuerze) {
        results.push(sanitizeRecipe(parseMmumJson(item)));
        continue;
      }
    }

    // 3) Brewfather JSON
    if (item._type === 'recipe' || (item.fermentables && item.equipment) || item.batchSize) {
      results.push(sanitizeRecipe(parseBrewfatherJson(item)));
      continue;
    }

    // 4) Punk API / BrewDog DIY Dog JSON
    if (item.ingredients && (item.ingredients.malt || item.ingredients.hops)) {
      results.push(sanitizeRecipe(parsePunkApiJson(item)));
      continue;
    }
  }

  if (results.length === 0) {
    throw new Error(`Konnte in "${filename || 'Eingabe'}" keine kompatiblen Rezepte erkennen.`);
  }
  return results;
}

// --- MaischeMalzundMehr (MMuM) Parser ---
function parseMmumJson(d: any): Recipe {
  const fermentables: Fermentable[] = [];
  if (Array.isArray(d.Malze)) {
    for (const m of d.Malze) {
      const grams = Number(m.Menge ?? m.menge ?? 0);
      const kg = grams > 50 ? grams / 1000 : grams;
      fermentables.push({
        id: uid('f'),
        name: m.Name || m.name || 'Malz',
        amountKg: Number(kg.toFixed(3)),
        ebc: Number(m.Farbe ?? m.EBC ?? 5),
        yieldPercent: 80,
        type: 'Basismalz',
      });
    }
  } else {
    // Classic flat MMuM keys: Malz_1_Name, Malz_1_Menge, Malz_1_Einheit
    for (let i = 1; i <= 12; i++) {
      const name = d[`Malz_${i}_Name`];
      if (!name) continue;
      let val = Number(String(d[`Malz_${i}_Menge`] ?? '0').replace(',', '.'));
      const unit = String(d[`Malz_${i}_Einheit`] ?? 'g').toLowerCase();
      if (unit === 'g') val = val / 1000;
      fermentables.push({
        id: uid('f'),
        name,
        amountKg: Number(val.toFixed(3)),
        ebc: Number(d[`Malz_${i}_Farbe`] ?? 6),
        yieldPercent: 80,
        type: 'Basismalz',
      });
    }
  }

  const hops: HopAddition[] = [];
  if (Array.isArray(d.Hopfen)) {
    for (const h of d.Hopfen) {
      const gabe = String(h.Gabe ?? '').toLowerCase();
      let use: HopUse = 'Kochen';
      if (gabe.includes('vorder')) use = 'Vorderwürze';
      else if (gabe.includes('whirl')) use = 'Whirlpool';
      else if (gabe.includes('stopf')) use = 'Stopfen';
      hops.push({
        id: uid('h'),
        name: h.Name || 'Hopfen',
        amountGrams: Number(h.Menge ?? 0),
        alphaAcid: Number(String(h.Alpha ?? 5).replace(',', '.')),
        timeMinutes: Number(h.Kochzeit ?? 60),
        use,
        form: 'Pellet',
      });
    }
  } else {
    for (let i = 1; i <= 10; i++) {
      const name = d[`Hopfen_${i}_Sorte`];
      if (!name) continue;
      const gabe = String(d[`Hopfen_${i}_Gabe`] ?? '').toLowerCase();
      let use: HopUse = 'Kochen';
      if (gabe.includes('vorder')) use = 'Vorderwürze';
      else if (gabe.includes('whirl')) use = 'Whirlpool';
      else if (gabe.includes('stopf')) use = 'Stopfen';
      hops.push({
        id: uid('h'),
        name,
        amountGrams: Number(String(d[`Hopfen_${i}_Menge`] ?? '0').replace(',', '.')),
        alphaAcid: Number(String(d[`Hopfen_${i}_alpha`] ?? '5').replace(',', '.')),
        timeMinutes: Number(d[`Hopfen_${i}_Kochzeit`] ?? 60),
        use,
        form: 'Pellet',
      });
    }
  }

  const mashSteps: MashStep[] = [];
  if (Array.isArray(d.Maische)) {
    for (const r of d.Maische) {
      mashSteps.push({
        id: uid('m'),
        name: r.Rast || 'Rast',
        tempC: Number(r.Temperatur ?? 65),
        durationMin: Number(r.Dauer ?? 30),
      });
    }
  } else {
    for (let i = 1; i <= 6; i++) {
      const temp = d[`Rasttemperatur_${i}`];
      const dur = d[`Rastzeit_${i}`];
      if (!temp) continue;
      mashSteps.push({
        id: uid('m'),
        name: `Rast ${i}`,
        tempC: Number(temp),
        durationMin: Number(dur ?? 20),
      });
    }
  }
  if (mashSteps.length === 0) {
    mashSteps.push({ id: uid('m'), name: 'Kombirast', tempC: 66, durationMin: 60 });
  }

  const yeasts: YeastAddition[] = [];
  if (Array.isArray(d.Hefe)) {
    for (const y of d.Hefe) {
      yeasts.push({
        id: uid('y'),
        name: y.Name || 'Brauhefe',
        lab: 'Import',
        attenuation: 78,
        amount: `${y.Menge ?? 1} ${y.Einheit ?? 'Päckchen'}`,
        tempMinC: 16,
        tempMaxC: 22,
        type: 'Obergärig',
      });
    }
  } else if (d.Hefe) {
    yeasts.push({
      id: uid('y'),
      name: String(d.Hefe),
      lab: 'Import',
      attenuation: 78,
      amount: '1–2 Päckchen',
      tempMinC: 16,
      tempMaxC: 22,
      type: 'Obergärig',
    });
  }

  return {
    id: uid('rec'),
    name: d.Name || 'MMuM Import',
    styleId: '4A',
    styleName: d.Sorte || 'Importiertes Rezept',
    author: d.Autor || 'MaischeMalzundMehr',
    source: 'MaischeMalzundMehr (MMuM JSON)',
    batchSizeL: Number(d.Ausschlagwuerze ?? 20),
    boilTimeMin: Number(d.Kochzeit_Wuerze ?? 60),
    efficiencyPercent: Number(d.Sudhausausbeute ?? 68),
    fermentationTempC: Number(d.Gaehrung?.Temperatur ?? d.Gaertemperatur ?? 18),
    carbonationGL: Number(d.Karbonisierung ?? 5.0),
    description: d.Kurzbeschreibung || '',
    notes: d.Bemerkungen || d.Anmerkung_Autor || '',
    fermentables,
    hops,
    yeasts,
    mashSteps,
    miscs: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// --- Brewfather JSON Parser ---
function parseBrewfatherJson(d: any): Recipe {
  const fermentables: Fermentable[] = (d.fermentables || []).map((f: any) => ({
    id: uid('f'),
    name: f.name || 'Malz',
    amountKg: Number(f.amount ?? 0),
    ebc: Number(f.color ? f.color * 1.97 : 5),
    yieldPercent: Number(f.potentialPercentage ?? 80),
    type: f.type === 'Sugar' ? 'Zucker' : f.type === 'Adjunct' ? 'Flocken' : 'Basismalz',
  }));

  const hops: HopAddition[] = (d.hops || []).map((h: any) => {
    const rawUse = String(h.use || 'Boil').toLowerCase();
    let use: HopUse = 'Kochen';
    if (rawUse.includes('first')) use = 'Vorderwürze';
    else if (rawUse.includes('aroma') || rawUse.includes('whirlpool') || rawUse.includes('hopstand')) use = 'Whirlpool';
    else if (rawUse.includes('dry')) use = 'Stopfen';
    return {
      id: uid('h'),
      name: h.name || 'Hopfen',
      amountGrams: Number(h.amount ?? 0),
      alphaAcid: Number(h.alpha ?? 5),
      timeMinutes: Number(h.time ?? 60),
      use,
      form: String(h.type || '').toLowerCase().includes('leaf') ? 'Dolden' : 'Pellet',
      whirlpoolTempC: h.temp ? Number(h.temp) : undefined,
    };
  });

  const yeasts: YeastAddition[] = (d.yeasts || []).map((y: any) => ({
    id: uid('y'),
    name: y.name || 'Hefe',
    lab: y.laboratory || 'Brewfather',
    attenuation: Number(y.attenuation ?? 78),
    amount: `${y.amount ?? 1} ${y.unit ?? 'pkt'}`,
    tempMinC: Number(y.minTemp ?? 16),
    tempMaxC: Number(y.maxTemp ?? 22),
    type: String(y.type || '').toLowerCase().includes('lager') ? 'Untergärig' : 'Obergärig',
  }));

  const mashSteps: MashStep[] = (d.mash?.steps || []).map((s: any) => ({
    id: uid('m'),
    name: s.name || 'Rast',
    tempC: Number(s.stepTemp ?? 65),
    durationMin: Number(s.stepTime ?? 60),
  }));

  return {
    id: uid('rec'),
    name: d.name || 'Brewfather Import',
    styleId: d.style?.categoryNumber ? `${d.style.categoryNumber}${d.style.styleLetter || ''}` : '4A',
    styleName: d.style?.name || 'Importiert aus Brewfather',
    author: d.author || 'Brewfather Import',
    source: 'Brewfather JSON',
    batchSizeL: Number(d.batchSize ?? d.equipment?.batchSize ?? 23),
    boilTimeMin: Number(d.boilTime ?? 60),
    efficiencyPercent: Number(d.efficiency ?? 72),
    fermentationTempC: Number(d.fermentation?.steps?.[0]?.stepTemp ?? 19),
    carbonationGL: Number(d.carbonation ? d.carbonation * 1.96 : 5.0),
    description: d.notes || '',
    notes: d.tasteNotes || '',
    fermentables,
    hops,
    yeasts,
    mashSteps: mashSteps.length > 0 ? mashSteps : [{ id: uid('m'), name: 'Kombirast', tempC: 66, durationMin: 60 }],
    miscs: (d.miscs || []).map((mi: any) => ({
      id: uid('mi'),
      name: mi.name || 'Zusatz',
      amount: `${mi.amount ?? ''} ${mi.unit ?? ''}`.trim(),
      use: 'Kochen',
      time: `${mi.time ?? 0} min`,
    })),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// --- PunkAPI / BrewDog DIY Dog JSON Parser ---
function parsePunkApiJson(d: any): Recipe {
  const fermentables: Fermentable[] = (d.ingredients?.malt || []).map((m: any) => ({
    id: uid('f'),
    name: m.name || 'Malz',
    amountKg: Number(m.amount?.value ?? 0),
    ebc: 6,
    yieldPercent: 80,
    type: 'Basismalz',
  }));

  const hops: HopAddition[] = (d.ingredients?.hops || []).map((h: any) => {
    const add = String(h.add || '').toLowerCase();
    let use: HopUse = 'Kochen';
    let timeMinutes = 60;
    if (add.includes('dry')) {
      use = 'Stopfen';
      timeMinutes = 4;
    } else if (add.includes('end') || add.includes('flame')) {
      use = 'Whirlpool';
      timeMinutes = 15;
    } else if (add.includes('middle')) {
      timeMinutes = 20;
    }
    return {
      id: uid('h'),
      name: h.name || 'Hopfen',
      amountGrams: Number(h.amount?.value ?? 0),
      alphaAcid: 8.5,
      timeMinutes,
      use,
      form: 'Pellet',
    };
  });

  const mashSteps: MashStep[] = (d.method?.mash_temp || []).map((m: any, idx: number) => ({
    id: uid('m'),
    name: `Maischerast ${idx + 1}`,
    tempC: Number(m.temp?.value ?? 65),
    durationMin: Number(m.duration ?? 60),
  }));

  return {
    id: uid('rec'),
    name: d.name || 'DIY Dog Rezept',
    styleId: '21A',
    styleName: d.tagline || 'BrewDog DIY Dog',
    author: 'BrewDog DIY Dog',
    source: 'PunkAPI / DIY Dog JSON',
    batchSizeL: Number(d.volume?.value ?? 20),
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: Number(d.method?.fermentation?.temp?.value ?? 19),
    carbonationGL: 5.0,
    description: d.description || '',
    notes: d.brewers_tips || '',
    fermentables,
    hops,
    yeasts: d.ingredients?.yeast
      ? [{ id: uid('y'), name: String(d.ingredients.yeast), lab: 'DIY Dog', attenuation: 78, amount: '1 Päckchen', tempMinC: 18, tempMaxC: 22, type: 'Obergärig' }]
      : [],
    mashSteps: mashSteps.length > 0 ? mashSteps : [{ id: uid('m'), name: 'Kombirast', tempC: 65, durationMin: 60 }],
    miscs: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// --- BeerXML 1.0 Parser (Full Spec: Fermentables, Hops + Dry-Hop Days, Yeasts, Mash, Miscs, Style, Carbonation & Water) ---

function getElementsByTagCaseInsensitive(parent: Document | Element, tag: string): Element[] {
  const upper = tag.toUpperCase();
  const direct = Array.from(parent.getElementsByTagName(upper));
  if (direct.length > 0) return direct;
  const lower = tag.toLowerCase();
  const directLower = Array.from(parent.getElementsByTagName(lower));
  if (directLower.length > 0) return directLower;
  return Array.from(parent.getElementsByTagName('*')).filter(
    (el) => el.tagName.toUpperCase() === upper
  );
}

function getTagText(el: Element, tag: string, fallback = ''): string {
  const node = getElementsByTagCaseInsensitive(el, tag)[0];
  return node?.textContent?.trim() ?? fallback;
}

function parseXmlNum(el: Element, tag: string, fallback: number): number {
  const raw = getTagText(el, tag, '');
  if (!raw) return fallback;
  const n = Number(raw.replace(',', '.'));
  return Number.isFinite(n) ? n : fallback;
}

function inferStyleIdFromText(styleName: string, styleCategory: string, recipeName: string): string {
  const text = `${styleName} ${styleCategory} ${recipeName}`.toLowerCase();
  if (/\b(neipa|hazy|new england|oat cream|juicy|ipa_ne|ne_ipa|ne-ipa)\b/.test(text)) return '21C';
  if (/\b(double ipa|imperial ipa|dipa|tipa|triple ipa)\b/.test(text)) return '22A';
  if (/\b(west coast|american ipa|\bipa\b)\b/.test(text)) return '21A';
  if (/\b(pale ale|apa)\b/.test(text)) return '18B';
  if (/\b(imperial stout|pastry stout|russian imperial)\b/.test(text)) return '20C';
  if (/\b(stout|oatmeal stout|milk stout|sweet stout)\b/.test(text)) return '15B';
  if (/\b(smoothie|fruited sour|pastry sour)\b/.test(text)) return '27S';
  if (/\b(gose|berliner)\b/.test(text)) return '23A';
  if (/\b(weizen|weißbier|weissbier|hefeweizen)\b/.test(text)) return '10A';
  if (/\b(pils|pilsner)\b/.test(text)) return '5D';
  return '4A';
}

function inferWaterProfileFromStyle(styleId: string, styleName: string, recipeName: string): string {
  const text = `${styleId} ${styleName} ${recipeName}`.toLowerCase();
  if (styleId === '21C' || /\b(neipa|hazy|new england|oat cream|juicy|ipa_ne|ne_ipa)\b/.test(text)) return 'neipa';
  if (['21A', '22A', '18B'].includes(styleId) || /\b(ipa|pale ale|bitter|esb)\b/.test(text)) {
    return 'westcoast-ipa';
  }
  if (['15B', '20C', '9C', '8B'].includes(styleId) || /\b(stout|porter|schwarzbier)\b/.test(text)) {
    return 'stout';
  }
  if (['10A', '10B', '10C', '24A', '23A', '27S'].includes(styleId) || /\b(weizen|weißbier|witbier|weissbier|gose|sour)\b/.test(text)) {
    return 'weissbier';
  }
  if (['5D', '3B', '25B'].includes(styleId) || /\b(pils|pilsner|saison)\b/.test(text)) {
    return 'pilsner';
  }
  return 'helles';
}

export function parseBeerXml(xmlStr: string): Recipe[] {
  const cleanedXml = xmlStr.replace(/^\uFEFF/, '').trim();
  assertSafeXmlInput(cleanedXml);
  const parser = new DOMParser();
  const doc = parser.parseFromString(cleanedXml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('Ungültige XML-Syntax in der BeerXML-Datei.');
  }
  const recipeNodes = getElementsByTagCaseInsensitive(doc, 'RECIPE').slice(0, 200);
  if (recipeNodes.length === 0) {
    throw new Error('Keine <RECIPE>-Elemente in der BeerXML-Datei gefunden.');
  }

  return recipeNodes.map((node) => {
    const recipeName = getTagText(node, 'NAME', 'BeerXML Rezept');

    // Style (BJCP categoryNumber + styleLetter, with fallback inference for Brewfather exports with empty CATEGORY_NUMBER)
    const styleEl = getElementsByTagCaseInsensitive(node, 'STYLE')[0];
    const styleNameRaw = styleEl ? getTagText(styleEl, 'NAME', 'BeerXML') : 'BeerXML';
    const styleCategory = styleEl ? getTagText(styleEl, 'CATEGORY', '') : '';
    const styleName =
      styleCategory && styleCategory.toLowerCase() !== styleNameRaw.toLowerCase() && !styleNameRaw.toLowerCase().includes(styleCategory.toLowerCase())
        ? `${styleNameRaw} (${styleCategory})`
        : styleNameRaw;
    const catNum = styleEl ? getTagText(styleEl, 'CATEGORY_NUMBER', '') : '';
    const styleLetter = styleEl ? getTagText(styleEl, 'STYLE_LETTER', '') : '';
    const rawStyleId = `${catNum}${styleLetter}`.trim().toUpperCase();
    const styleId = rawStyleId || inferStyleIdFromText(styleNameRaw, styleCategory, recipeName);

    // Fermentables (supports Grain, Adjunct, Sugar, Extract & POTENTIAL fallback)
    const fermentables: Fermentable[] = getElementsByTagCaseInsensitive(node, 'FERMENTABLE').map((f) => {
      const name = getTagText(f, 'NAME', 'Malz');
      const rawType = getTagText(f, 'TYPE', 'Grain').toLowerCase();
      const srmColor = parseXmlNum(f, 'COLOR', 3);
      const ebc = Math.round(srmColor * 1.97 * 10) / 10;

      let yieldPercent = parseXmlNum(f, 'YIELD', NaN);
      if (!Number.isFinite(yieldPercent) || yieldPercent <= 0) {
        const potential = parseXmlNum(f, 'POTENTIAL', 1.037);
        yieldPercent = potential > 1.0 ? Math.min(100, Math.round(((potential - 1) / 0.04621) * 100)) : 80;
      }

      let type: Fermentable['type'] = 'Basismalz';
      if (rawType.includes('sugar') || rawType.includes('extract') || /laktose|lactose|dextrose|kandis|zucker|sugar/i.test(name)) {
        type = 'Zucker';
      } else if (rawType.includes('adjunct') || /flocken|flaked|oats|hafer|reis|rice|corn|mais/i.test(name)) {
        type = 'Flocken';
      } else if (ebc >= 28 || /cara|crystal|roast|röst|choco|black|special|sauer|acid|melanoidin|biscuit/i.test(name)) {
        type = 'Spezialmalz';
      }

      return {
        id: uid('f'),
        name,
        amountKg: Math.round(parseXmlNum(f, 'AMOUNT', 0) * 1000) / 1000,
        ebc,
        yieldPercent,
        type,
      };
    });

    // Hops (converts BeerXML Dry-Hop minutes e.g. 4320/5760 -> days, reads Whirlpool temp)
    const hops: HopAddition[] = getElementsByTagCaseInsensitive(node, 'HOP').map((h) => {
      const rawUse = getTagText(h, 'USE', 'Boil').toLowerCase();
      let use: HopUse = 'Kochen';
      if (rawUse.includes('first')) use = 'Vorderwürze';
      else if (rawUse.includes('aroma') || rawUse.includes('whirlpool') || rawUse.includes('hopstand')) {
        use = 'Whirlpool';
      } else if (rawUse.includes('dry')) {
        use = 'Stopfen';
      }
      const kg = parseXmlNum(h, 'AMOUNT', 0);
      let timeVal = parseXmlNum(h, 'TIME', use === 'Stopfen' ? 4 : 60);
      // BeerXML 1.0 encodes Dry Hop time in minutes (e.g. 5760 min = 4 days)
      if (use === 'Stopfen' && timeVal > 60) {
        timeVal = Math.max(1, Math.round(timeVal / 1440));
      }
      // Brewfather exports <TEMPERATURE> and <HOP_TEMP>; BeerSmith/other tools use <TEMP> or <WHIRLPOOL_TEMP>
      const wpTempRaw = [
        parseXmlNum(h, 'HOP_TEMP', NaN),
        parseXmlNum(h, 'TEMPERATURE', NaN),
        parseXmlNum(h, 'TEMP', NaN),
        parseXmlNum(h, 'WHIRLPOOL_TEMP', NaN),
      ].find((v) => Number.isFinite(v));
      const whirlpoolTempC =
        use === 'Whirlpool'
          ? wpTempRaw !== undefined && wpTempRaw >= 20 && wpTempRaw <= 100
            ? Math.round(wpTempRaw)
            : 80
          : undefined;

      return {
        id: uid('h'),
        name: getTagText(h, 'NAME', 'Hopfen'),
        amountGrams: Math.round(kg * 1000 * 10) / 10,
        alphaAcid: parseXmlNum(h, 'ALPHA', 5),
        timeMinutes: Math.round(timeVal),
        use,
        form: getTagText(h, 'FORM', 'Pellet').toLowerCase().includes('leaf') ? 'Dolden' : 'Pellet',
        whirlpoolTempC,
      };
    });

    // Yeasts (reads amount, Wheat/Kveik/Lager/Ale type)
    const yeasts: YeastAddition[] = getElementsByTagCaseInsensitive(node, 'YEAST').map((y) => {
      const yName = getTagText(y, 'NAME', 'Hefe');
      const rawType = getTagText(y, 'TYPE', 'Ale').toLowerCase();
      let type: YeastAddition['type'] = 'Obergärig';
      if (rawType.includes('lager')) type = 'Untergärig';
      else if (rawType.includes('wheat') || /weizen|weiss|wb-06|3068|munich classic/i.test(yName)) {
        type = 'Weizen';
      } else if (/kveik|voss|hornindal|lutra/i.test(yName)) {
        type = 'Kveik';
      }

      const displayAmount = getTagText(y, 'DISPLAY_AMOUNT', '');
      const amountVal = parseXmlNum(y, 'AMOUNT', NaN);
      const isWeight = getTagText(y, 'AMOUNT_IS_WEIGHT', 'false').toLowerCase() === 'true';
      let amount = displayAmount || '1 Päckchen';
      if (!displayAmount && Number.isFinite(amountVal) && amountVal > 0) {
        if (isWeight) {
          amount = `${Math.round(amountVal * 1000)} g`;
        } else if (amountVal >= 0.05) {
          amount = `${Math.round(amountVal * 1000)} ml`;
        }
      }

      return {
        id: uid('y'),
        name: yName,
        lab: getTagText(y, 'LABORATORY', 'Import'),
        attenuation: parseXmlNum(y, 'ATTENUATION', 78),
        amount,
        tempMinC: parseXmlNum(y, 'MIN_TEMPERATURE', 16),
        tempMaxC: parseXmlNum(y, 'MAX_TEMPERATURE', 22),
        type,
      };
    });

    // Mash Steps
    const mashSteps: MashStep[] = getElementsByTagCaseInsensitive(node, 'MASH_STEP').map((m) => ({
      id: uid('m'),
      name: getTagText(m, 'NAME', 'Rast'),
      tempC: Math.round(parseXmlNum(m, 'STEP_TEMP', 65) * 10) / 10,
      durationMin: Math.round(parseXmlNum(m, 'STEP_TIME', 60)),
    }));

    // Miscs (Spices, Finings, Fruits, Rice Hulls, Salts)
    const miscs: MiscAddition[] = getElementsByTagCaseInsensitive(node, 'MISC').map((mi) => {
      const rawUse = getTagText(mi, 'USE', 'Boil').toLowerCase();
      let use: MiscAddition['use'] = 'Kochen';
      if (rawUse.includes('mash') || rawUse.includes('sparge')) use = 'Maische';
      else if (rawUse.includes('primary') || rawUse.includes('secondary')) use = 'Gärung';
      else if (rawUse.includes('bottl')) use = 'Abfüllung';

      const displayAmt = getTagText(mi, 'DISPLAY_AMOUNT', '');
      const amt = parseXmlNum(mi, 'AMOUNT', 0);
      const isWeight = getTagText(mi, 'AMOUNT_IS_WEIGHT', 'true').toLowerCase() === 'true';
      let amount = displayAmt;
      if (!amount) {
        if (isWeight) {
          amount = amt >= 1 ? `${amt.toFixed(2)} kg` : `${Math.round(amt * 1000)} g`;
        } else {
          amount = amt >= 1 ? `${amt.toFixed(2)} L` : `${Math.round(amt * 1000)} ml`;
        }
      }

      const displayTime = getTagText(mi, 'DISPLAY_TIME', '');
      const rawTime = parseXmlNum(mi, 'TIME', 0);
      let time = displayTime;
      if (!time) {
        if (rawUse.includes('sparge')) {
          time = 'Nachguss';
        } else if (use === 'Gärung' && rawTime > 60) {
          time = `${Math.max(1, Math.round(rawTime / 1440))} Tage`;
        } else if (rawTime > 0) {
          time = `${Math.round(rawTime)} min`;
        } else {
          time = use === 'Maische' ? 'Beim Einmaischen' : 'Nach Plan';
        }
      }

      return {
        id: uid('mi'),
        name: getTagText(mi, 'NAME', 'Zusatz'),
        amount,
        use,
        time,
      };
    });

    // Carbonation (BeerXML stores volumes of CO2 -> multiply by 1.96 for g/L)
    const carbVols = parseXmlNum(node, 'CARBONATION', NaN);
    const carbonationGL =
      Number.isFinite(carbVols) && carbVols > 0.5 && carbVols < 6
        ? Math.round(carbVols * 1.96 * 10) / 10
        : 5.0;

    return sanitizeRecipe({
      id: uid('rec'),
      name: recipeName,
      styleId,
      styleName,
      author: getTagText(node, 'BREWER', 'BeerXML Import'),
      source: 'BeerXML 1.0 Import',
      waterTargetProfileId: inferWaterProfileFromStyle(styleId, styleName, recipeName),
      batchSizeL: Math.round(parseXmlNum(node, 'BATCH_SIZE', 23) * 10) / 10,
      boilTimeMin: Math.round(parseXmlNum(node, 'BOIL_TIME', 60)),
      efficiencyPercent: Math.round(parseXmlNum(node, 'EFFICIENCY', 72)),
      fermentationTempC: Math.round(parseXmlNum(node, 'PRIMARY_TEMP', 19) * 10) / 10,
      carbonationGL,
      description: getTagText(node, 'NOTES', ''),
      notes: getTagText(node, 'TASTE_NOTES', ''),
      fermentables,
      hops,
      yeasts,
      mashSteps: mashSteps.length > 0 ? mashSteps : [{ id: uid('m'), name: 'Kombirast', tempC: 66, durationMin: 60 }],
      miscs,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });
}

// ============================================================================
// 2. BeerXML 1.0 Exporter (Compatible with Brewfather, Grainfather App, BeerSmith)
// ============================================================================

function escXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function exportRecipeToBeerXml(recipe: Recipe): string {
  const fermXml = recipe.fermentables
    .map(
      (f) => `      <FERMENTABLE>
        <NAME>${escXml(f.name)}</NAME>
        <VERSION>1</VERSION>
        <TYPE>${f.type === 'Zucker' ? 'Sugar' : f.type === 'Flocken' ? 'Adjunct' : 'Grain'}</TYPE>
        <AMOUNT>${f.amountKg.toFixed(3)}</AMOUNT>
        <YIELD>${f.yieldPercent}</YIELD>
        <COLOR>${(f.ebc / 1.97).toFixed(1)}</COLOR>
      </FERMENTABLE>`
    )
    .join('\n');

  const hopUseMap: Record<HopUse, string> = {
    Vorderwürze: 'First Wort',
    Kochen: 'Boil',
    Whirlpool: 'Aroma',
    Stopfen: 'Dry Hop',
  };

  const hopXml = recipe.hops
    .map(
      (h) => `      <HOP>
        <NAME>${escXml(h.name)}</NAME>
        <VERSION>1</VERSION>
        <ALPHA>${h.alphaAcid}</ALPHA>
        <AMOUNT>${(h.amountGrams / 1000).toFixed(4)}</AMOUNT>
        <USE>${hopUseMap[h.use]}</USE>
        <TIME>${h.use === 'Stopfen' ? h.timeMinutes * 1440 : h.timeMinutes}</TIME>${
          h.use === 'Whirlpool' && h.whirlpoolTempC
            ? `\n        <TEMP>${h.whirlpoolTempC}</TEMP>\n        <TEMPERATURE>${h.whirlpoolTempC}</TEMPERATURE>\n        <HOP_TEMP>${h.whirlpoolTempC}</HOP_TEMP>`
            : ''
        }
        <FORM>${h.form === 'Dolden' ? 'Leaf' : 'Pellet'}</FORM>
      </HOP>`
    )
    .join('\n');

  const yeastXml = recipe.yeasts
    .map(
      (y) => `      <YEAST>
        <NAME>${escXml(y.name)}</NAME>
        <VERSION>1</VERSION>
        <TYPE>${y.type === 'Untergärig' ? 'Lager' : y.type === 'Weizen' ? 'Wheat' : 'Ale'}</TYPE>
        <FORM>Dry</FORM>
        <AMOUNT>0.0115</AMOUNT>
        <DISPLAY_AMOUNT>${escXml(y.amount)}</DISPLAY_AMOUNT>
        <LABORATORY>${escXml(y.lab)}</LABORATORY>
        <MIN_TEMPERATURE>${y.tempMinC}</MIN_TEMPERATURE>
        <MAX_TEMPERATURE>${y.tempMaxC}</MAX_TEMPERATURE>
        <ATTENUATION>${y.attenuation}</ATTENUATION>
      </YEAST>`
    )
    .join('\n');

  const miscUseMap: Record<MiscAddition['use'], string> = {
    Maische: 'Mash',
    Kochen: 'Boil',
    Gärung: 'Primary',
    Abfüllung: 'Bottling',
  };

  const miscXml = recipe.miscs
    .map(
      (mi) => `      <MISC>
        <NAME>${escXml(mi.name)}</NAME>
        <VERSION>1</VERSION>
        <TYPE>Other</TYPE>
        <USE>${miscUseMap[mi.use]}</USE>
        <AMOUNT>0.01</AMOUNT>
        <AMOUNT_IS_WEIGHT>TRUE</AMOUNT_IS_WEIGHT>
        <DISPLAY_AMOUNT>${escXml(mi.amount)}</DISPLAY_AMOUNT>
        <TIME>0</TIME>
        <DISPLAY_TIME>${escXml(mi.time)}</DISPLAY_TIME>
      </MISC>`
    )
    .join('\n');

  const mashXml = recipe.mashSteps
    .map(
      (m) => `        <MASH_STEP>
          <NAME>${escXml(m.name)}</NAME>
          <VERSION>1</VERSION>
          <TYPE>Temperature</TYPE>
          <STEP_TEMP>${m.tempC}</STEP_TEMP>
          <STEP_TIME>${m.durationMin}</STEP_TIME>
        </MASH_STEP>`
    )
    .join('\n');

  const styleMatch = (recipe.styleId || '4A').match(/^(\d+)([A-Za-z]?)$/);
  const catNum = styleMatch?.[1] || '4';
  const styleLetter = styleMatch?.[2] || 'A';

  return `<?xml version="1.0" encoding="UTF-8"?>
<RECIPES>
  <RECIPE>
    <NAME>${escXml(recipe.name)}</NAME>
    <VERSION>1</VERSION>
    <TYPE>All Grain</TYPE>
    <BREWER>${escXml(recipe.author)}</BREWER>
    <BATCH_SIZE>${recipe.batchSizeL}</BATCH_SIZE>
    <BOIL_SIZE>${(recipe.batchSizeL + 5.5).toFixed(1)}</BOIL_SIZE>
    <BOIL_TIME>${recipe.boilTimeMin}</BOIL_TIME>
    <EFFICIENCY>${recipe.efficiencyPercent}</EFFICIENCY>
    <PRIMARY_TEMP>${recipe.fermentationTempC}</PRIMARY_TEMP>
    <CARBONATION>${((recipe.carbonationGL || 5.0) / 1.96).toFixed(2)}</CARBONATION>
    <NOTES>${escXml(recipe.description)}</NOTES>
    <TASTE_NOTES>${escXml(recipe.notes)}</TASTE_NOTES>
    <STYLE>
      <NAME>${escXml(recipe.styleName)}</NAME>
      <VERSION>1</VERSION>
      <CATEGORY_NUMBER>${escXml(catNum)}</CATEGORY_NUMBER>
      <STYLE_LETTER>${escXml(styleLetter)}</STYLE_LETTER>
    </STYLE>
    <FERMENTABLES>
${fermXml}
    </FERMENTABLES>
    <HOPS>
${hopXml}
    </HOPS>
    <YEASTS>
${yeastXml}
    </YEASTS>
    <MISCS>
${miscXml}
    </MISCS>
    <MASH>
      <NAME>Maischplan</NAME>
      <VERSION>1</VERSION>
      <GRAIN_TEMP>20</GRAIN_TEMP>
      <MASH_STEPS>
${mashXml}
      </MASH_STEPS>
    </MASH>
  </RECIPE>
</RECIPES>`;
}
