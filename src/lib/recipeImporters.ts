import { Fermentable, HopAddition, HopUse, MashStep, Recipe, YeastAddition } from '../types/brewing';
import { assertSafeXmlInput, safeJsonParse, sanitizeRecipe } from './security';

function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

// ============================================================================
// 1. Universal Recipe Importer: BeerXML (.xml), Brewfather JSON, MMuM JSON,
//    PunkAPI/DIY Dog JSON, & Brewchain Native JSON
// ============================================================================

export function parseImportedRecipes(rawText: string, filename = ''): Recipe[] {
  const trimmed = rawText.trim();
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

// --- BeerXML 1.0 Parser ---
function getTagText(el: Element, tag: string, fallback = ''): string {
  const node = el.getElementsByTagName(tag)[0];
  return node?.textContent?.trim() ?? fallback;
}

function parseBeerXml(xmlStr: string): Recipe[] {
  assertSafeXmlInput(xmlStr);
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlStr, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('Ungültige XML-Syntax in der BeerXML-Datei.');
  }
  const recipeNodes = Array.from(doc.getElementsByTagName('RECIPE')).slice(0, 200);
  if (recipeNodes.length === 0) {
    throw new Error('Keine <RECIPE>-Elemente in der BeerXML-Datei gefunden.');
  }

  return recipeNodes.map((node) => {
    const fermentables: Fermentable[] = Array.from(node.getElementsByTagName('FERMENTABLE')).map((f) => ({
      id: uid('f'),
      name: getTagText(f, 'NAME', 'Malz'),
      amountKg: Number(getTagText(f, 'AMOUNT', '0')),
      ebc: Number(getTagText(f, 'COLOR', '3')) * 1.97,
      yieldPercent: Number(getTagText(f, 'YIELD', '80')),
      type: getTagText(f, 'TYPE').toLowerCase().includes('sugar') ? 'Zucker' : 'Basismalz',
    }));

    const hops: HopAddition[] = Array.from(node.getElementsByTagName('HOP')).map((h) => {
      const rawUse = getTagText(h, 'USE', 'Boil').toLowerCase();
      let use: HopUse = 'Kochen';
      if (rawUse.includes('first')) use = 'Vorderwürze';
      else if (rawUse.includes('aroma') || rawUse.includes('whirlpool')) use = 'Whirlpool';
      else if (rawUse.includes('dry')) use = 'Stopfen';
      const kg = Number(getTagText(h, 'AMOUNT', '0'));
      return {
        id: uid('h'),
        name: getTagText(h, 'NAME', 'Hopfen'),
        amountGrams: Math.round(kg * 1000 * 10) / 10,
        alphaAcid: Number(getTagText(h, 'ALPHA', '5')),
        timeMinutes: Number(getTagText(h, 'TIME', '60')),
        use,
        form: getTagText(h, 'FORM', 'Pellet').toLowerCase().includes('leaf') ? 'Dolden' : 'Pellet',
      };
    });

    const yeasts: YeastAddition[] = Array.from(node.getElementsByTagName('YEAST')).map((y) => ({
      id: uid('y'),
      name: getTagText(y, 'NAME', 'Hefe'),
      lab: getTagText(y, 'LABORATORY', 'Import'),
      attenuation: Number(getTagText(y, 'ATTENUATION', '78')),
      amount: '1 Päckchen',
      tempMinC: Number(getTagText(y, 'MIN_TEMPERATURE', '16')),
      tempMaxC: Number(getTagText(y, 'MAX_TEMPERATURE', '22')),
      type: getTagText(y, 'TYPE').toLowerCase().includes('lager') ? 'Untergärig' : 'Obergärig',
    }));

    const mashSteps: MashStep[] = Array.from(node.getElementsByTagName('MASH_STEP')).map((m) => ({
      id: uid('m'),
      name: getTagText(m, 'NAME', 'Rast'),
      tempC: Number(getTagText(m, 'STEP_TEMP', '65')),
      durationMin: Number(getTagText(m, 'STEP_TIME', '60')),
    }));

    return sanitizeRecipe({
      id: uid('rec'),
      name: getTagText(node, 'NAME', 'BeerXML Rezept'),
      styleId: '4A',
      styleName: getTagText(node, 'STYLE') ? getTagText(node.getElementsByTagName('STYLE')[0], 'NAME', 'BeerXML') : 'BeerXML',
      author: getTagText(node, 'BREWER', 'BeerXML Import'),
      source: 'BeerXML Import',
      batchSizeL: Number(getTagText(node, 'BATCH_SIZE', '23')),
      boilTimeMin: Number(getTagText(node, 'BOIL_TIME', '60')),
      efficiencyPercent: Number(getTagText(node, 'EFFICIENCY', '72')),
      fermentationTempC: Number(getTagText(node, 'PRIMARY_TEMP', '19')),
      carbonationGL: 5.0,
      description: getTagText(node, 'NOTES', ''),
      notes: getTagText(node, 'TASTE_NOTES', ''),
      fermentables,
      hops,
      yeasts,
      mashSteps: mashSteps.length > 0 ? mashSteps : [{ id: uid('m'), name: 'Kombirast', tempC: 66, durationMin: 60 }],
      miscs: [],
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
        <TYPE>${f.type === 'Zucker' ? 'Sugar' : 'Grain'}</TYPE>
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
        <TIME>${h.timeMinutes}</TIME>
        <FORM>${h.form === 'Dolden' ? 'Leaf' : 'Pellet'}</FORM>
      </HOP>`
    )
    .join('\n');

  const yeastXml = recipe.yeasts
    .map(
      (y) => `      <YEAST>
        <NAME>${escXml(y.name)}</NAME>
        <VERSION>1</VERSION>
        <TYPE>${y.type === 'Untergärig' ? 'Lager' : 'Ale'}</TYPE>
        <FORM>Dry</FORM>
        <AMOUNT>0.0115</AMOUNT>
        <LABORATORY>${escXml(y.lab)}</LABORATORY>
        <MIN_TEMPERATURE>${y.tempMinC}</MIN_TEMPERATURE>
        <MAX_TEMPERATURE>${y.tempMaxC}</MAX_TEMPERATURE>
        <ATTENUATION>${y.attenuation}</ATTENUATION>
      </YEAST>`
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
    <NOTES>${escXml(recipe.description + (recipe.notes ? '\n' + recipe.notes : ''))}</NOTES>
    <STYLE>
      <NAME>${escXml(recipe.styleName)}</NAME>
      <VERSION>1</VERSION>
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
    <MASH>
      <NAME>Grainfather G30 Maischplan</NAME>
      <VERSION>1</VERSION>
      <GRAIN_TEMP>20</GRAIN_TEMP>
      <MASH_STEPS>
${mashXml}
      </MASH_STEPS>
    </MASH>
  </RECIPE>
</RECIPES>`;
}
