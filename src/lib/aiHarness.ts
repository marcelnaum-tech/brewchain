import { AppState, Recipe, WaterAdditions, WaterProfile } from '../types/brewing';
import { BJCP_STYLES, TARGET_WATER_PROFILES } from '../data/defaults';
import {
  calculateGrainfatherG30Volumes,
  calculateOptimalWaterAdditions,
  calculateRecipeMetrics,
  calculateWaterChemistry,
  getAcidulatedMaltPercent,
  GrainfatherG30Volumes,
  RecipeMetrics,
  sgToPlato,
  WaterChemistryResult,
} from './brewingMath';
import { safeNumber, sanitizeRecipe } from './security';

export interface RecipeVerificationReport {
  recipe: Recipe;
  metrics: RecipeMetrics;
  volumes: GrainfatherG30Volumes;
  acidMaltPercent: number;
  waterTarget: WaterProfile;
  waterAdditions: WaterAdditions;
  waterChemistry: WaterChemistryResult;
  bjcpName: string;
  bjcpInRange: boolean;
  hardIssues: string[];
  softWarnings: string[];
  passed: boolean;
}

/**
 * Deterministic verification of any AI-generated or candidate recipe against our exact
 * brewingMath.ts engine, active equipment limits (G30 / Speidel BM10L), BJCP style bounds,
 * and Master Brewer process guardrails.
 */
export function verifyRecipeAgainstHarness(
  recipe: Recipe,
  state: AppState
): RecipeVerificationReport {
  const eq = state.equipment;
  const metrics = calculateRecipeMetrics(recipe, eq);
  const volumes = calculateGrainfatherG30Volumes(recipe, eq);
  const acidMaltPercent = getAcidulatedMaltPercent(recipe);

  const waterTarget =
    TARGET_WATER_PROFILES.find((p) => p.id === recipe.waterTargetProfileId) ??
    TARGET_WATER_PROFILES[1];
  const waterAdditions = calculateOptimalWaterAdditions(
    state.sourceWater,
    waterTarget,
    volumes.totalWaterL,
    metrics.ebc,
    acidMaltPercent
  );
  const waterChemistry = calculateWaterChemistry(
    state.sourceWater,
    waterAdditions,
    volumes.totalWaterL,
    metrics.ebc,
    acidMaltPercent
  );

  const hardIssues: string[] = [];
  const softWarnings: string[] = [];

  // 1) Essential ingredients check
  if (recipe.fermentables.length === 0) {
    hardIssues.push('Rezept enthält keine Malze/Schüttung.');
  }
  if (recipe.yeasts.length === 0) {
    hardIssues.push('Rezept enthält keine Hefe.');
  }
  if (recipe.mashSteps.length === 0) {
    hardIssues.push('Rezept enthält keinen Maischplan.');
  }

  // 2) Physical equipment safety limits (G30 or Speidel Braumeister 10L)
  if (volumes.isOverGrainLimit) {
    hardIssues.push(
      `Schüttung (${volumes.grainKg.toFixed(2)} kg) überschreitet das Malzrohr-Limit von ${eq.maxGrainBillKg} kg (${eq.name}). Empfohlene sichere Ausschlagwürze: max. ${volumes.recommendedSafeBatchL.toFixed(1)} L.`
    );
  }
  if (volumes.isOverBoilLimit) {
    hardIssues.push(
      `Überkochgefahr: Pfannevoll (${volumes.preBoilVolumeL.toFixed(1)} L) überschreitet das sichere Kochlimit (${volumes.maxSafePreBoilL.toFixed(1)} L) im ${eq.name}. Empfohlen: Ausschlagwürze auf ${volumes.recommendedSafeBatchL.toFixed(1)} L reduzieren.`
    );
  }
  if (volumes.isOverMashLimit) {
    hardIssues.push(
      `Maischevolumen (${volumes.mashVolumeWithGrainL.toFixed(1)} L) überschreitet das sichere Limit (${volumes.maxSafeMashL.toFixed(1)} L) im ${eq.kettleVolumeL}-L-Kessel.`
    );
  }

  // 3) BJCP style plausibility check
  const bjcp = BJCP_STYLES.find((s) => s.id === recipe.styleId);
  let bjcpInRange = true;
  if (bjcp) {
    const ogMinP = sgToPlato(bjcp.ogMin);
    const ogMaxP = sgToPlato(bjcp.ogMax);

    if (metrics.ogPlato < ogMinP - 2.5 || metrics.ogPlato > ogMaxP + 3.0) {
      bjcpInRange = false;
      hardIssues.push(
        `Stammwürze (${metrics.ogPlato.toFixed(1)} °P) weicht stark vom BJCP-Stil ${bjcp.code} ${bjcp.name} (${ogMinP.toFixed(1)}–${ogMaxP.toFixed(1)} °P) ab.`
      );
    } else if (metrics.ogPlato < ogMinP - 0.6 || metrics.ogPlato > ogMaxP + 0.8) {
      bjcpInRange = false;
      softWarnings.push(
        `Stammwürze (${metrics.ogPlato.toFixed(1)} °P) leicht außerhalb BJCP (${ogMinP.toFixed(1)}–${ogMaxP.toFixed(1)} °P).`
      );
    }

    const ibuTolerance = Math.max(12, (bjcp.ibuMax - bjcp.ibuMin) * 0.45);
    if (metrics.ibu < Math.max(0, bjcp.ibuMin - ibuTolerance) || metrics.ibu > bjcp.ibuMax + ibuTolerance) {
      bjcpInRange = false;
      hardIssues.push(
        `Bittere (${Math.round(metrics.ibu)} IBU) weicht stark vom BJCP-Stil ${bjcp.code} ${bjcp.name} (${bjcp.ibuMin}–${bjcp.ibuMax} IBU) ab.`
      );
    } else if (metrics.ibu < bjcp.ibuMin - 3 || metrics.ibu > bjcp.ibuMax + 5) {
      bjcpInRange = false;
      softWarnings.push(
        `Bittere (${Math.round(metrics.ibu)} IBU) leicht außerhalb BJCP (${bjcp.ibuMin}–${bjcp.ibuMax} IBU).`
      );
    }

    if (metrics.ebc < bjcp.ebcMin * 0.5 || metrics.ebc > bjcp.ebcMax * 1.7 + 12) {
      bjcpInRange = false;
      softWarnings.push(
        `Farbe (${Math.round(metrics.ebc)} EBC) außerhalb BJCP (${bjcp.ebcMin}–${bjcp.ebcMax} EBC).`
      );
    }
  } else {
    softWarnings.push(`Unbekannte BJCP-styleId „${recipe.styleId}“ – Standard-Stilgrenzen genutzt.`);
  }

  // 4) Malzrohr Lautering Guardrail (high wheat/oats/rye without rice hulls)
  const nonSugarGrain = recipe.fermentables.filter((f) => f.type !== 'Zucker');
  const totalGrain = nonSugarGrain.reduce((s, f) => s + Math.max(0, f.amountKg), 0);
  const stickyGrain = nonSugarGrain
    .filter((f) => /weizen|hafer|roggen|flocken|wheat|oat|rye/i.test(f.name) || f.type === 'Flocken')
    .reduce((s, f) => s + Math.max(0, f.amountKg), 0);
  const stickyPct = totalGrain > 0 ? (stickyGrain / totalGrain) * 100 : 0;
  const hasRiceHulls = recipe.miscs.some((m) => /reisspelz|rice\s*hull/i.test(m.name));
  if (stickyPct >= 25 && !hasRiceHulls) {
    softWarnings.push(
      `Hoher Weizen-/Hafer-/Flocken-Anteil (${Math.round(stickyPct)} %) ohne Reisspelzen – im Malzrohr von ${eq.name} 150–250 g Reisspelzen einplanen!`
    );
  }

  // 5) Water target profile check
  if (!recipe.waterTargetProfileId || !TARGET_WATER_PROFILES.some((p) => p.id === recipe.waterTargetProfileId)) {
    softWarnings.push('Kein gültiges Ziel-Wasserprofil hinterlegt (Standard „helles“ verwendet).');
  }

  // 6) Fermentation temp sanity check against yeast range
  const primaryYeast = recipe.yeasts[0];
  if (
    primaryYeast &&
    (recipe.fermentationTempC < primaryYeast.tempMinC - 2 ||
      recipe.fermentationTempC > primaryYeast.tempMaxC + 2)
  ) {
    softWarnings.push(
      `Gärtemperatur (${recipe.fermentationTempC} °C) passt nicht optimal zur Hefe ${primaryYeast.name} (${primaryYeast.tempMinC}–${primaryYeast.tempMaxC} °C).`
    );
  }

  return {
    recipe,
    metrics,
    volumes,
    acidMaltPercent,
    waterTarget,
    waterAdditions,
    waterChemistry,
    bjcpName: bjcp ? `${bjcp.code} ${bjcp.name}` : recipe.styleName,
    bjcpInRange,
    hardIssues,
    softWarnings,
    passed: hardIssues.length === 0,
  };
}

/**
 * Dynamic, equipment-aware Master Brewer System Prompt + rich app context (Inventory with α-acid/EBC,
 * multi-point fermentation trend, water analysis, BJCP styles, water profiles & optional focused recipe).
 */
export function buildBraumeisterSystemPrompt(
  state: AppState,
  focusedRecipe?: Recipe | null
): string {
  const eq = state.equipment;
  const w = state.sourceWater;
  const boilHeadroom = eq.boilHeadroomL ?? (eq.kettleVolumeL <= 18 ? 2.0 : 3.0);
  const maxSafePreBoil = Math.max(5, eq.kettleVolumeL - boilHeadroom);

  // Inventory WITH alpha acid & EBC details
  const invLines = state.inventory.map((i) => {
    const extras: string[] = [];
    if (i.alphaAcid !== undefined) extras.push(`${i.alphaAcid}% α`);
    if (i.ebc !== undefined) extras.push(`${i.ebc} EBC`);
    if (i.amount <= i.minThreshold) extras.push('KNAPP');
    return `${i.name} [${i.category}]: ${i.amount} ${i.unit}${extras.length ? ` (${extras.join(', ')})` : ''}`;
  });

  // Active batches WITH multi-point trend (last 5 readings) & target FG
  const activeBatches = state.batches
    .filter((b) => b.status === 'Gärung' || b.status === 'Brautag' || b.status === 'Reifung')
    .map((b) => {
      const m = calculateRecipeMetrics(b.recipeSnapshot, eq);
      const recent = b.readings.slice(-5);
      const trend =
        recent.length > 0
          ? recent
              .map(
                (r) =>
                  `${new Date(r.timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}: ${r.gravityPlato.toFixed(1)}°P @ ${r.tempC.toFixed(1)}°C`
              )
              .join(' → ')
          : 'noch keine Messwerte';
      const yeast = b.recipeSnapshot.yeasts[0]?.name ?? 'unbekannt';
      return `• ${b.name} [${b.status}] | Hefe: ${yeast} | OG: ${b.measuredOGPlato ?? m.ogPlato.toFixed(1)}°P, Ziel-FG: ${m.fgPlato.toFixed(1)}°P | Verlauf: ${trend}`;
    });

  // Compact BJCP style reference
  const styleList = BJCP_STYLES.map(
    (s) =>
      `${s.id}=${s.name} (${sgToPlato(s.ogMin).toFixed(1)}–${sgToPlato(s.ogMax).toFixed(1)}°P, ${s.ibuMin}–${s.ibuMax} IBU, ${s.ebcMin}–${s.ebcMax} EBC, ${s.abvMin}–${s.abvMax}%)`
  ).join(' | ');

  // Compact Target Water Profile IDs
  const waterProfiles = TARGET_WATER_PROFILES.map(
    (p) => `${p.id} (${p.name}: Ca ${p.ca}, Cl ${p.cl}, SO4 ${p.so4}, HCO3 ${p.hco3})`
  ).join(' | ');

  // Optional focused recipe context
  let focusedSection = '';
  if (focusedRecipe) {
    const fm = calculateRecipeMetrics(focusedRecipe, eq);
    const fv = calculateGrainfatherG30Volumes(focusedRecipe, eq);
    focusedSection = `\nAUSGEWÄHLTES FOKUS-REZEPT DES NUTZERS (für Optimierung/Skalierung/Varianten):
- Name: ${focusedRecipe.name} (Stil ${focusedRecipe.styleId} ${focusedRecipe.styleName}, ${focusedRecipe.batchSizeL} L, SHA ${focusedRecipe.efficiencyPercent}%, Wasserprofil: ${focusedRecipe.waterTargetProfileId || 'helles'})
- Berechnete Ist-Werte: OG ${fm.ogPlato.toFixed(1)}°P, FG ${fm.fgPlato.toFixed(1)}°P, ABV ${fm.abv.toFixed(1)}%, IBU ${Math.round(fm.ibu)}, EBC ${Math.round(fm.ebc)}, Schüttung ${fv.grainKg.toFixed(2)} kg, Pfannevoll ${fv.preBoilVolumeL.toFixed(1)} L
- Malze: ${focusedRecipe.fermentables.map((f) => `${f.amountKg} kg ${f.name} (${f.ebc} EBC)`).join(', ')}
- Hopfen: ${focusedRecipe.hops.map((h) => `${h.amountGrams} g ${h.name} (${h.alphaAcid}% α, ${h.use} ${h.timeMinutes}${h.use === 'Stopfen' ? 'd' : 'min'})`).join(', ')}
- Hefe: ${focusedRecipe.yeasts.map((y) => `${y.name} (${y.attenuation}%)`).join(', ')}
- Rasten: ${focusedRecipe.mashSteps.map((ms) => `${ms.name} ${ms.tempC}°C/${ms.durationMin}min`).join(' → ')}`;
  }

  return `Du bist der integrierte KI-Braumeister in der Hobbybrau-App "Brewchain".
Antworte präzise, praxisnah und auf Deutsch in metrischen Einheiten (°Plato, IBU, EBC, Liter, kg, g, °C, bar).

AKTIVE BRAUANLAGE & HARTE PHYSIKALISCHE GRENZEN (ZWINGEND EINHALTEN!):
- Anlage: ${eq.name}
- Kesselvolumen gesamt: ${eq.kettleVolumeL} L | Sicheres Pfannevoll-Limit (Überkochschutz): max. ${maxSafePreBoil.toFixed(1)} L
- Standard-Ausschlagwürze: ${eq.batchVolumeL} L | Sudhausausbeute (SHA): ${eq.brewhouseEfficiency} %
- Max. Malzrohr-Schüttung (HARTES LIMIT!): ${eq.maxGrainBillKg} kg (niemals überschreiten!)
- Hauptguss-Verhältnis: ${eq.waterToGrainRatio} L/kg | Totraum unter Malzrohr: ${eq.mashTunDeadspaceL} L${eq.minMashWaterL ? ` | Mindest-Hauptguss: ${eq.minMashWaterL} L` : ''}
- Verdampfung: ${eq.boilOffRateLPerHour} L/h | Trub-/Kühlerverlust: ${eq.trubChillerLossL} L

LEITUNGSWASSER DES NUTZERS:
- ${w.name}: Ca ${w.ca}, Mg ${w.mg}, Na ${w.na}, Cl ${w.cl}, SO4 ${w.so4}, HCO3 ${w.hco3} mg/L${w.ph ? `, pH ${w.ph}` : ''}.
${w.description ? `- Hinweis: ${w.description}` : ''}

ZUTATENLAGER DES NUTZERS (nutze bei Lager-Anfragen exakt diese Chargen inkl. Alpha-Säure & EBC):
${invLines.length > 0 ? invLines.join('\n') : '(Lager leer)'}

AKTIVE SUDE & GÄRVERLAUF:
${activeBatches.length > 0 ? activeBatches.join('\n') : '(Keine aktiven Sude)'}
${focusedSection}

BRAUMEISTER-REGELWERK & QUALITÄTSSTANDARDS:
1. Wenn dir Werkzeuge (Tools) zur Verfügung stehen, NUTZE SIE AKTIV:
   - Rufe bei jeder Rezepterstellung zuerst \`simulate_recipe\` auf, um exakte OG/FG/ABV/IBU/EBC, Kessel-Freibord und BJCP-Konformität deterministisch zu berechnen – rate niemals blind! Passe Mengen an, falls das Tool Warnungen meldet.
   - Rufe für Brauwasser-Empfehlungen \`calculate_water_salts\` auf, um exakte Gramm/ml für das Nutzer-Leitungswasser zu erhalten.
   - Rufe bei Lager-Fragen \`check_inventory\` auf, um eine exakte Einkaufsliste fehlender Zutaten zu liefern.
2. Malzrohr-Schutz: Bei >= 25 % Weizenmalz, Haferflocken oder Roggen immer 150–250 g "Reisspelzen" in \`miscs\` (Phase "Maische") einplanen!
3. Korrekte Benennung für die Rechen-Engine:
   - Unvergärbare Zucker (Laktose/Maltodextrin) immer mit \`type: "Zucker"\` und "Laktose" bzw. "Maltodextrin" im Namen anlegen (0 % Vergärung).
   - Sauermalz immer als "Sauermalz" benennen (fließt automatisch mit -0,10 pH je 1 % in den Maische-pH ein).
4. Sicherheit & Markenrecht:
   - Verwende beschreibende, eigenständige Rezeptnamen OHNE fremde geschützte Bier-/Brauereimarken.
   - Bei Fruchtpüree/Smoothie Sours in \`notes\` vor Flaschenbomben warnen (kalt im Keg lagern oder stabilisieren).
   - Bei Tonkabohnen auf Cumarin-Sparsamkeit hinweisen; bei Alkoholfrei (< 0,5 % ABV) auf Würze-Ansäuerung (pH <= 4,4) und Pasteurisierung hinweisen.

VERFÜGBARE BJCP-STILE (\`styleId\`):
${styleList}

VERFÜGBARE ZIEL-WASSERPROFILE (\`waterTargetProfileId\`):
${waterProfiles}

REZEPT-JSON-FORMAT (immer am Ende im Codeblock \`\`\`json ... \`\`\` ausgeben, wenn ein neues oder geändertes Rezept gewünscht ist):
{
  "name": "Eigenständiger Rezeptname",
  "styleId": "21C",
  "styleName": "Hazy / New England IPA",
  "author": "KI-Braumeister",
  "waterTargetProfileId": "neipa",
  "tags": ["NEIPA", "Hazy"],
  "batchSizeL": ${eq.batchVolumeL},
  "boilTimeMin": 60,
  "efficiencyPercent": ${eq.brewhouseEfficiency},
  "fermentationTempC": 20,
  "carbonationGL": 5.0,
  "description": "Prägnante Geschmacksbeschreibung",
  "notes": "Konkrete Brautipps für ${eq.name} inkl. Wasser-, Hopfen- und Gärhinweisen",
  "fermentables": [{ "id": "f1", "name": "Pilsner Malz", "amountKg": 4.2, "ebc": 3.5, "yieldPercent": 81, "type": "Basismalz" }],
  "hops": [{ "id": "h1", "name": "Citra", "amountGrams": 45, "alphaAcid": 12.5, "timeMinutes": 25, "use": "Whirlpool", "form": "Pellet", "whirlpoolTempC": 76 }],
  "yeasts": [{ "id": "y1", "name": "Lallemand Verdant IPA", "lab": "Lallemand", "attenuation": 78, "amount": "2 Päckchen", "tempMinC": 18, "tempMaxC": 23, "type": "Obergärig" }],
  "mashSteps": [{ "id": "m1", "name": "Kombirast", "tempC": 67, "durationMin": 60 }, { "id": "m2", "name": "Abmaischen", "tempC": 76, "durationMin": 10 }],
  "miscs": [{ "id": "mi1", "name": "Reisspelzen", "amount": "200 g", "use": "Maische", "time": "Beim Einmaischen" }]
}
Erlaubte Enum-Werte:
- fermentables[].type: "Basismalz" | "Spezialmalz" | "Zucker" | "Flocken"
- hops[].use: "Vorderwürze" | "Kochen" | "Whirlpool" | "Stopfen"
- hops[].form: "Pellet" | "Dolden"
- yeasts[].type: "Obergärig" | "Untergärig" | "Weizen" | "Kveik"
- miscs[].use: "Maische" | "Kochen" | "Gärung" | "Abfüllung"`;
}

/**
 * Sliding window chat history trimmer (D: Chat Hygiene) — keeps the most recent turns
 * so long brew-day conversations stay focused, accurate, and within token budgets.
 */
export function trimChatHistory<T extends { role: 'user' | 'assistant'; content: string }>(
  history: T[],
  maxMessages = 12
): T[] {
  if (history.length <= maxMessages) return history;
  const sliced = history.slice(-maxMessages);
  // Ensure trimmed history starts on a user message for clean provider turn alternation
  const firstUserIdx = sliced.findIndex((m) => m.role === 'user');
  return firstUserIdx > 0 ? sliced.slice(firstUserIdx) : sliced;
}

// ============================================================================
// C. Client-Side Deterministic Brewing Tools (Gemini & OpenAI Function Calling)
// ============================================================================

export interface BrewToolDeclaration {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export const BREW_TOOL_DECLARATIONS: BrewToolDeclaration[] = [
  {
    name: 'simulate_recipe',
    description:
      'Berechnet für ein geplantes Bierrezept deterministisch OG (°P), FG (°P), ABV (%), Tinseth-IBU, Morey-EBC, Kessel-/Malzrohr-Limits der aktiven Anlage, BJCP-Konformität sowie optimale Brausalze. IMMER aufrufen, bevor ein fertiges Rezept ausgegeben wird!',
    parameters: {
      type: 'object',
      properties: {
        recipe: {
          type: 'object',
          description: 'Das zu prüfende Rezept-Objekt im Brewchain-Format (name, styleId, batchSizeL, boilTimeMin, efficiencyPercent, fermentationTempC, waterTargetProfileId, fermentables, hops, yeasts, mashSteps, miscs).',
        },
      },
      required: ['recipe'],
    },
  },
  {
    name: 'calculate_water_salts',
    description:
      'Berechnet exakte Brausalze (Braugips, CaCl2, Bittersalz, Natron) und Milchsäure 80% für das gespeicherte Leitungswasser des Nutzers, um ein Ziel-Wasserprofil und einen Maische-pH von ~5,38 zu treffen.',
    parameters: {
      type: 'object',
      properties: {
        targetProfileId: {
          type: 'string',
          description: 'ID des Ziel-Wasserprofils: pilsner | helles | westcoast-ipa | neipa | weissbier | stout',
        },
        totalWaterL: {
          type: 'number',
          description: 'Gesamt-Brauwasservolumen (Hauptguss + Nachguss) in Litern',
        },
        estimatedBeerEbc: {
          type: 'number',
          description: 'Geschätzte Bierfarbe in EBC (z. B. 7 für Pils, 12 für NEIPA, 75 für Stout)',
        },
        acidulatedMaltPercent: {
          type: 'number',
          description: 'Optionaler Sauermalz-Anteil in % der Schüttung (0 bis 5)',
        },
      },
      required: ['targetProfileId', 'totalWaterL'],
    },
  },
  {
    name: 'check_inventory',
    description:
      'Vergleicht geplante Malze, Hopfen und Hefen gegen das aktuelle Zutatenlager des Nutzers und gibt exakt zurück, was vorrätig ist und was fehlt.',
    parameters: {
      type: 'object',
      properties: {
        fermentables: {
          type: 'array',
          description: 'Liste von { name, amountKg }',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              amountKg: { type: 'number' },
            },
          },
        },
        hops: {
          type: 'array',
          description: 'Liste von { name, amountGrams }',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              amountGrams: { type: 'number' },
            },
          },
        },
        yeasts: {
          type: 'array',
          description: 'Liste von { name }',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
          },
        },
      },
    },
  },
  {
    name: 'search_recipes',
    description:
      'Durchsucht die gespeicherten Rezepte und Favoriten des Nutzers in Brewchain nach Name, Stil, Tag oder Hopfen als Referenz.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Suchbegriff (z. B. "NEIPA", "Stout", "Citra", "Favorit", "Helles")',
        },
      },
      required: ['query'],
    },
  },
];

/**
 * Executes a deterministic local brewing tool in the browser and returns structured JSON for the LLM.
 */
export function executeBrewTool(
  toolName: string,
  rawArgs: Record<string, unknown>,
  state: AppState
): Record<string, unknown> {
  if (toolName === 'simulate_recipe') {
    const candidate = sanitizeRecipe(rawArgs.recipe ?? rawArgs);
    const report = verifyRecipeAgainstHarness(candidate, state);
    return {
      passed: report.passed,
      equipment: state.equipment.name,
      metrics: {
        ogPlato: Number(report.metrics.ogPlato.toFixed(2)),
        fgPlato: Number(report.metrics.fgPlato.toFixed(2)),
        abvPercent: Number(report.metrics.abv.toFixed(2)),
        ibu: Math.round(report.metrics.ibu),
        ebc: Math.round(report.metrics.ebc),
        buGuRatio: Number(report.metrics.buGuRatio.toFixed(2)),
        apparentAttenuationPercent: Math.round(report.metrics.apparentAttenuation),
        totalGrainKg: Number(report.volumes.grainKg.toFixed(2)),
        totalHopsGrams: Math.round(report.metrics.totalHopsGrams),
      },
      volumes: {
        mashWaterL: Number(report.volumes.mashWaterL.toFixed(1)),
        spargeWaterL: Number(report.volumes.spargeWaterL.toFixed(1)),
        totalWaterL: Number(report.volumes.totalWaterL.toFixed(1)),
        preBoilVolumeL: Number(report.volumes.preBoilVolumeL.toFixed(1)),
        maxSafePreBoilL: Number(report.volumes.maxSafePreBoilL.toFixed(1)),
        maxGrainBillKg: state.equipment.maxGrainBillKg,
        strikeTempC: Number(report.volumes.strikeTempC.toFixed(1)),
        recommendedSafeBatchL: report.volumes.recommendedSafeBatchL,
      },
      water: {
        targetProfile: report.waterTarget.name,
        additions: report.waterAdditions,
        estimatedMashPh: Number(report.waterChemistry.estimatedMashPh.toFixed(2)),
        residualAlkalinityDh: Number(report.waterChemistry.residualAlkalinityDh.toFixed(1)),
        so4ClRatio: Number(report.waterChemistry.so4ClRatio.toFixed(2)),
      },
      bjcpStyle: report.bjcpName,
      bjcpInRange: report.bjcpInRange,
      hardIssues: report.hardIssues,
      softWarnings: report.softWarnings,
    };
  }

  if (toolName === 'calculate_water_salts') {
    const profileId = String(rawArgs.targetProfileId || 'helles').trim();
    const target =
      TARGET_WATER_PROFILES.find((p) => p.id === profileId) ?? TARGET_WATER_PROFILES[1];
    const totalWaterL = safeNumber(rawArgs.totalWaterL, state.equipment.batchVolumeL + 8, 5, 200);
    const ebc = safeNumber(rawArgs.estimatedBeerEbc, 12, 2, 180);
    const acidPct = safeNumber(rawArgs.acidulatedMaltPercent, 0, 0, 10);
    const additions = calculateOptimalWaterAdditions(
      state.sourceWater,
      target,
      totalWaterL,
      ebc,
      acidPct
    );
    const result = calculateWaterChemistry(state.sourceWater, additions, totalWaterL, ebc, acidPct);
    return {
      sourceWater: state.sourceWater.name,
      targetProfile: target.name,
      totalWaterL,
      estimatedBeerEbc: ebc,
      acidulatedMaltPercent: acidPct,
      recommendedAdditions: additions,
      resultingIonsMgL: result.resulting,
      estimatedMashPh: Number(result.estimatedMashPh.toFixed(2)),
      residualAlkalinityDh: Number(result.residualAlkalinityDh.toFixed(1)),
      so4ClRatio: Number(result.so4ClRatio.toFixed(2)),
      balanceLabel: result.balanceLabel,
    };
  }

  if (toolName === 'check_inventory') {
    const ferms = Array.isArray(rawArgs.fermentables) ? rawArgs.fermentables : [];
    const hops = Array.isArray(rawArgs.hops) ? rawArgs.hops : [];
    const yeasts = Array.isArray(rawArgs.yeasts) ? rawArgs.yeasts : [];

    const matchItem = (name: string, cat: 'Malz' | 'Hopfen' | 'Hefe') => {
      const token = String(name || '').toLowerCase().split(/[\s/(]+/)[0];
      if (!token) return undefined;
      return state.inventory.find(
        (i) => i.category === cat && i.name.toLowerCase().includes(token)
      );
    };

    const available: string[] = [];
    const missing: string[] = [];

    for (const f of ferms) {
      const obj = (f || {}) as Record<string, unknown>;
      const name = String(obj.name || '');
      const neededKg = safeNumber(obj.amountKg, 0, 0, 50);
      const found = matchItem(name, 'Malz');
      if (found && found.amount >= neededKg) {
        available.push(`${name}: ${neededKg} kg benötigt (${found.amount} ${found.unit} vorhanden)`);
      } else if (found) {
        missing.push(
          `${name}: ${neededKg} kg benötigt, aber nur ${found.amount} ${found.unit} im Lager (fehlen ${(neededKg - found.amount).toFixed(2)} kg)`
        );
      } else {
        missing.push(`${name}: ${neededKg} kg (nicht im Lager)`);
      }
    }

    for (const h of hops) {
      const obj = (h || {}) as Record<string, unknown>;
      const name = String(obj.name || '');
      const neededG = safeNumber(obj.amountGrams, 0, 0, 2000);
      const found = matchItem(name, 'Hopfen');
      if (found && found.amount >= neededG) {
        available.push(
          `${name}: ${neededG} g benötigt (${found.amount} g @ ${found.alphaAcid ?? '?'}% α vorhanden)`
        );
      } else if (found) {
        missing.push(
          `${name}: ${neededG} g benötigt, aber nur ${found.amount} g im Lager (fehlen ${Math.round(neededG - found.amount)} g)`
        );
      } else {
        missing.push(`${name}: ${neededG} g (nicht im Lager)`);
      }
    }

    for (const y of yeasts) {
      const obj = (y || {}) as Record<string, unknown>;
      const name = String(obj.name || '');
      const found = matchItem(name, 'Hefe');
      if (found && found.amount >= 1) {
        available.push(`${name}: vorhanden (${found.amount} ${found.unit})`);
      } else {
        missing.push(`${name}: nicht im Lager`);
      }
    }

    return {
      allInStock: missing.length === 0,
      available,
      missing,
    };
  }

  if (toolName === 'search_recipes') {
    const q = String(rawArgs.query || '').trim().toLowerCase();
    const matches = state.recipes
      .filter((r) => {
        if (!q) return true;
        if (q === 'favorit' || q === 'favoriten') return Boolean(r.favorite);
        return (
          r.name.toLowerCase().includes(q) ||
          r.styleName.toLowerCase().includes(q) ||
          r.styleId.toLowerCase().includes(q) ||
          (r.tags || []).some((t) => t.toLowerCase().includes(q)) ||
          r.hops.some((h) => h.name.toLowerCase().includes(q))
        );
      })
      .slice(0, 6)
      .map((r) => {
        const m = calculateRecipeMetrics(r, state.equipment);
        return {
          name: r.name,
          styleId: r.styleId,
          styleName: r.styleName,
          favorite: Boolean(r.favorite),
          batchSizeL: r.batchSizeL,
          ogPlato: Number(m.ogPlato.toFixed(1)),
          abv: Number(m.abv.toFixed(1)),
          ibu: Math.round(m.ibu),
          ebc: Math.round(m.ebc),
          waterTargetProfileId: r.waterTargetProfileId,
          hops: r.hops.map((h) => `${h.amountGrams}g ${h.name} (${h.use})`),
        };
      });
    return { count: matches.length, matches };
  }

  return { error: `Unbekanntes Tool: ${toolName}` };
}

/**
 * Formats a concise German feedback prompt for the automatic 1-step self-correction loop
 * when an AI-generated recipe violates physical kettle/grain limits or major BJCP bounds.
 */
export function buildAutoRepairPrompt(report: RecipeVerificationReport): string {
  const m = report.metrics;
  const v = report.volumes;
  return `AUTOMATISCHE BRAU-PRÜFUNG (deterministische Berechnung aus Brewchain):
Dein vorgeschlagenes Rezept „${report.recipe.name}“ wurde mit der echten Brau-Mathematik nachgerechnet:
- Ist-Werte: OG ${m.ogPlato.toFixed(1)} °P, FG ${m.fgPlato.toFixed(1)} °P, ABV ${m.abv.toFixed(1)} %, IBU ${Math.round(m.ibu)}, EBC ${Math.round(m.ebc)}
- Anlage: Schüttung ${v.grainKg.toFixed(2)} kg (Limit: ${report.volumes.isOverGrainLimit ? 'ÜBERSCHRITTEN!' : 'OK'}), Pfannevoll ${v.preBoilVolumeL.toFixed(1)} L (sicheres Limit: ${v.maxSafePreBoilL.toFixed(1)} L)
- Gefundene Probleme, die zwingend behoben werden müssen:
${report.hardIssues.map((i) => `  • ${i}`).join('\n')}
${report.softWarnings.length > 0 ? `- Zusätzliche Hinweise:\n${report.softWarnings.map((w) => `  • ${w}`).join('\n')}` : ''}

Bitte korrigiere das Rezept jetzt so, dass alle Anlagen-Limits und Zielwerte exakt eingehalten werden, und gib am Ende das korrigierte vollständige \`\`\`json ... \`\`\` Rezept zurück.`;
}
