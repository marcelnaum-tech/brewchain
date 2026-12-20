import { EquipmentProfile, Recipe, WaterAdditions, WaterProfile } from '../types/brewing';

// --- Gravity & Extract Conversions ---

export function sgToPlato(sg: number): number {
  if (sg <= 1.0) return 0;
  return -616.868 + 1111.14 * sg - 630.272 * sg * sg + 135.997 * sg * sg * sg;
}

export function platoToSg(plato: number): number {
  if (plato <= 0) return 1.0;
  return 1 + plato / (258.6 - (plato / 258.2) * 227.1);
}

/**
 * Sean Terrill refractometer correction for fermenting wort (Brix/Plato -> true Plato)
 */
export function correctRefractometerPlato(ogPlato: number, currentBrix: number): number {
  const ogBrix = ogPlato * 1.04;
  const sg =
    1.0 -
    0.0044993 * ogBrix +
    0.011774 * currentBrix +
    0.00027581 * ogBrix * ogBrix -
    0.0012717 * currentBrix * currentBrix -
    0.00000728 * ogBrix * ogBrix * ogBrix +
    0.000063293 * currentBrix * currentBrix * currentBrix;
  return Math.max(0, sgToPlato(sg));
}

/**
 * ASBC hydrometer temperature correction (converts °Plato read at `wortTempC` to true °Plato at `calTempC`, default 20 °C).
 */
export function correctHydrometerPlato(
  readingPlato: number,
  wortTempC: number,
  calTempC = 20
): number {
  if (readingPlato <= 0) return 0;
  const readingSg = platoToSg(readingPlato);
  const tF = wortTempC * 1.8 + 32;
  const cF = calTempC * 1.8 + 32;
  const poly = (f: number) =>
    1.00130346 -
    0.000134722124 * f +
    0.00000204052596 * f * f -
    0.00000000232820948 * f * f * f;
  const correctedSg = readingSg * (poly(tF) / poly(cF));
  return Math.max(0, sgToPlato(correctedSg));
}

/**
 * Returns the percentage (0–100) of Sauermalz / Acidulated Malt in the grain bill.
 */
export function getAcidulatedMaltPercent(recipe: Recipe): number {
  const nonSugar = recipe.fermentables.filter((f) => f.type !== 'Zucker');
  const totalGrain = nonSugar.reduce((acc, f) => acc + Math.max(0, f.amountKg), 0);
  if (totalGrain <= 0) return 0;
  const acidKg = nonSugar
    .filter((f) => /sauermalz|acidulated/i.test(f.name))
    .reduce((acc, f) => acc + Math.max(0, f.amountKg), 0);
  return (acidKg / totalGrain) * 100;
}

// --- EBC Beer Color Rendering ---

export function ebcToHex(ebc: number): string {
  const srm = ebc / 1.97;
  const palette: [number, string][] = [
    [1, '#FFE699'],
    [2, '#FFD878'],
    [3, '#FFCA5A'],
    [4, '#FFBF42'],
    [6, '#FBB123'],
    [8, '#F8A600'],
    [10, '#E58500'],
    [13, '#CF6900'],
    [17, '#BB5100'],
    [20, '#A13B00'],
    [24, '#8D2800'],
    [29, '#6C1700'],
    [35, '#4A0C00'],
    [40, '#2B0700'],
    [50, '#140402'],
  ];
  for (let i = 0; i < palette.length; i++) {
    if (srm <= palette[i][0]) return palette[i][1];
  }
  return '#0D0302';
}

// --- Core Recipe Metrics (Tinseth IBU, Morey EBC, Extract, ABV) ---

export interface RecipeMetrics {
  ogSg: number;
  ogPlato: number;
  fgSg: number;
  fgPlato: number;
  abv: number;
  ibu: number;
  ebc: number;
  srm: number;
  buGuRatio: number;
  totalGrainKg: number;
  totalHopsGrams: number;
  caloriesPer500ml: number;
  apparentAttenuation: number;
}

export function calculateRecipeMetrics(recipe: Recipe, equipment?: EquipmentProfile): RecipeMetrics {
  const batchL = Math.max(1, recipe.batchSizeL || 23);
  const eff = (recipe.efficiencyPercent || equipment?.brewhouseEfficiency || 72) / 100;

  // Total extract points split into grain, simple fermentable sugars (~98% atten) & unfermentable sugars (Lactose/Maltodextrin: 0% atten)
  let grainExtractKg = 0;
  let simpleSugarExtractKg = 0;
  let unfermentableExtractKg = 0;
  let totalGrainKg = 0;
  let mcu = 0;

  for (const f of recipe.fermentables) {
    const kg = Math.max(0, f.amountKg);
    const yieldFrac = (f.yieldPercent || 80) / 100;
    const isSugar = f.type === 'Zucker';
    const isUnfermentable =
      isSugar && /laktose|milchzucker|lactose|maltodextrin/i.test(f.name);

    // Sugars dissolve 100% independent of mash efficiency
    const extractKg = kg * yieldFrac * (isSugar ? 1.0 : eff);
    if (isUnfermentable) {
      unfermentableExtractKg += extractKg;
    } else if (isSugar) {
      simpleSugarExtractKg += extractKg;
    } else {
      grainExtractKg += extractKg;
      totalGrainKg += kg;
    }

    const lbs = kg * 2.20462;
    const lovibond = (f.ebc || 3) / 1.97;
    const gallons = batchL * 0.264172;
    mcu += (lbs * lovibond) / gallons;
  }

  const totalExtractKg = grainExtractKg + simpleSugarExtractKg + unfermentableExtractKg;

  // Approximate wort weight in kg (~batchL * SG) iteratively
  let ogPlato = 0;
  if (totalExtractKg > 0) {
    let estSg = 1.05;
    for (let i = 0; i < 4; i++) {
      ogPlato = (totalExtractKg / (batchL * estSg)) * 100;
      estSg = platoToSg(ogPlato);
    }
  }
  const ogSg = platoToSg(ogPlato);

  // Color via Morey Equation
  const srm = mcu > 0 ? 1.4922 * Math.pow(mcu, 0.6859) : 0;
  const ebc = srm * 1.97;

  // Attenuation (yeast avg + mash temp adjustment around 66°C; supports maltose-negative yeasts like LA-01 @ ~15%)
  const avgYeastAtten =
    recipe.yeasts.length > 0
      ? recipe.yeasts.reduce((acc, y) => acc + (y.attenuation || 75), 0) / recipe.yeasts.length
      : 75;

  const isLowAttenYeast = avgYeastAtten <= 35;
  const sacchSteps = recipe.mashSteps.filter((s) => s.tempC >= 60 && s.tempC <= 76);
  let mashAdj = 0;
  if (sacchSteps.length > 0) {
    const primary = sacchSteps.reduce((a, b) => (b.durationMin > a.durationMin ? b : a));
    mashAdj = (66 - primary.tempC) * (isLowAttenYeast ? 0.25 : 1.1);
  }
  const grainAtten = isLowAttenYeast
    ? Math.min(35, Math.max(8, avgYeastAtten + mashAdj))
    : Math.min(92, Math.max(55, avgYeastAtten + mashAdj));

  let fgPlato = 0;
  if (totalExtractKg > 0 && ogPlato > 0) {
    const grainPlato = ogPlato * (grainExtractKg / totalExtractKg);
    const simplePlato = ogPlato * (simpleSugarExtractKg / totalExtractKg);
    const unfermPlato = ogPlato * (unfermentableExtractKg / totalExtractKg);
    // Lactose/Maltodextrin stays 100% unfermented; simple sugars attenuate ~98% (apparent)
    fgPlato = Math.max(
      0,
      grainPlato * (1 - grainAtten / 100) + simplePlato * 0.02 + unfermPlato
    );
  }
  const apparentAttenuation =
    ogPlato > 0 ? Math.min(98, Math.max(0, ((ogPlato - fgPlato) / ogPlato) * 100)) : grainAtten;
  const fgSg = platoToSg(fgPlato);

  // ABV (standard formula accurate for craft gravity range)
  const abv = Math.max(0, ((76.08 * (ogSg - fgSg)) / (1.775 - ogSg)) * (fgSg / 0.794));

  // IBU (Tinseth Formula)
  const boilGravitySg = 1 + (ogSg - 1) * 0.9; // Pre-boil to post-boil average
  const bignessFactor = 1.65 * Math.pow(0.000125, boilGravitySg - 1);

  let ibu = 0;
  let totalHopsGrams = 0;

  for (const hop of recipe.hops) {
    const g = Math.max(0, hop.amountGrams);
    totalHopsGrams += g;
    if (hop.use === 'Stopfen') continue;

    let timeFactor = 0;
    if (hop.use === 'Kochen') {
      timeFactor = (1 - Math.exp(-0.04 * Math.max(0, hop.timeMinutes))) / 4.15;
    } else if (hop.use === 'Vorderwürze') {
      timeFactor = ((1 - Math.exp(-0.04 * Math.max(recipe.boilTimeMin, hop.timeMinutes))) / 4.15) * 1.1;
    } else if (hop.use === 'Whirlpool') {
      // Temperature-dependent isomerization factor for whirlpool/hopstand
      const wpTemp = hop.whirlpoolTempC ?? 80;
      const tempFactor = wpTemp >= 95 ? 0.55 : wpTemp >= 85 ? 0.35 : wpTemp >= 75 ? 0.18 : 0.08;
      timeFactor = ((1 - Math.exp(-0.04 * Math.max(0, hop.timeMinutes))) / 4.15) * tempFactor;
    }

    const pelletBoost = hop.form === 'Pellet' ? 1.1 : 1.0;
    const utilization = bignessFactor * timeFactor * pelletBoost;
    const mgPerLAlpha = (g * (hop.alphaAcid / 100) * 1000) / batchL;
    ibu += mgPerLAlpha * utilization;
  }

  const gravityPoints = (ogSg - 1) * 1000;
  const buGuRatio = gravityPoints > 0 ? ibu / gravityPoints : 0;

  // Calories per 500ml
  const realExtract = 0.1808 * ogPlato + 0.8192 * fgPlato;
  const abw = (0.79 * abv) / fgSg;
  const calPer100g = (6.9 * abw + 4.0 * (realExtract - 0.1)) * fgSg;
  const caloriesPer500ml = Math.max(0, Math.round(calPer100g * 5));

  return {
    ogSg,
    ogPlato,
    fgSg,
    fgPlato,
    abv,
    ibu,
    ebc,
    srm,
    buGuRatio,
    totalGrainKg,
    totalHopsGrams,
    caloriesPer500ml,
    apparentAttenuation,
  };
}

// --- Equipment Water, Volume & Anti-Boilover Calculator (G30 & Speidel BM10L) ---

export interface GrainfatherG30Volumes {
  mashWaterL: number;
  spargeWaterL: number;
  totalWaterL: number;
  preBoilVolumeL: number;
  postBoilHotVolumeL: number;
  fermenterVolumeL: number;
  mashVolumeWithGrainL: number;
  strikeTempC: number;
  infusionStrikeTempC: number;
  grainAbsorptionL: number;
  boilOffL: number;
  grainKg: number;
  maxSafePreBoilL: number;
  maxSafeMashL: number;
  boilHeadroomRemainingL: number;
  isOverBoilLimit: boolean;
  isOverMashLimit: boolean;
  isOverGrainLimit: boolean;
  recommendedSafeBatchL: number;
  warnings: string[];
}

export function calculateGrainfatherG30Volumes(
  recipe: Recipe,
  eq: EquipmentProfile
): GrainfatherG30Volumes {
  const grainKg = recipe.fermentables
    .filter((f) => f.type !== 'Zucker')
    .reduce((acc, f) => acc + Math.max(0, f.amountKg), 0);

  const batchL = Math.max(2, recipe.batchSizeL || eq.batchVolumeL);
  const boilHours = (recipe.boilTimeMin || 60) / 60;
  const boilOffL = eq.boilOffRateLPerHour * boilHours;
  const coolingFactor = 1 - (eq.coolingShrinkagePercent || 4) / 100;

  // Post-boil hot volume required to get batchL into fermenter after trub + shrinkage
  const postBoilColdNeededL = batchL + eq.trubChillerLossL;
  const postBoilHotVolumeL = postBoilColdNeededL / coolingFactor;
  const preBoilVolumeL = postBoilHotVolumeL + boilOffL;

  // Mash Water (G30 formula + optional Braumeister minMashWaterL floor)
  let mashWaterL = grainKg > 0 ? grainKg * eq.waterToGrainRatio + eq.mashTunDeadspaceL : batchL;
  if (eq.minMashWaterL && mashWaterL < eq.minMashWaterL) {
    mashWaterL = eq.minMashWaterL;
  }
  const grainAbsorptionL = grainKg * eq.grainAbsorptionLPerKg;

  // Sparge Water = Pre-boil - Mash Water + Grain Absorption
  const spargeWaterL = Math.max(0, preBoilVolumeL - mashWaterL + grainAbsorptionL);
  const totalWaterL = mashWaterL + spargeWaterL;

  // Total mash volume in kettle (~0.67 L displacement per kg grain)
  const mashVolumeWithGrainL = mashWaterL + grainKg * 0.67;

  // Safety headroom limits against boil-over & mash overflow
  const boilHeadroomL = eq.boilHeadroomL ?? (eq.kettleVolumeL <= 18 ? 2.0 : 3.0);
  const maxSafePreBoilL = Math.max(5, eq.kettleVolumeL - boilHeadroomL);
  const maxSafeMashL = Math.max(5, eq.kettleVolumeL - 1.5);
  const boilHeadroomRemainingL = eq.kettleVolumeL - preBoilVolumeL;

  const isOverBoilLimit = preBoilVolumeL > maxSafePreBoilL + 0.05;
  const isOverMashLimit = mashVolumeWithGrainL > maxSafeMashL + 0.05;
  const isOverGrainLimit = grainKg > eq.maxGrainBillKg + 0.05;

  // Compute exact maximum safe batch size (L) for this recipe & equipment so nothing boils over or overflows
  const maxBatchByBoil = Math.max(2, (maxSafePreBoilL - boilOffL) * coolingFactor - eq.trubChillerLossL);
  const grainPerLiter = grainKg / batchL;
  const maxBatchByGrain =
    grainPerLiter > 0 ? eq.maxGrainBillKg / grainPerLiter : maxBatchByBoil;
  const maxGrainByMashVol =
    (maxSafeMashL - eq.mashTunDeadspaceL) / (eq.waterToGrainRatio + 0.67);
  const maxBatchByMash =
    grainPerLiter > 0 && maxGrainByMashVol > 0 ? maxGrainByMashVol / grainPerLiter : maxBatchByBoil;

  const rawSafeBatch = Math.min(maxBatchByBoil, maxBatchByGrain, maxBatchByMash, eq.batchVolumeL);
  const recommendedSafeBatchL = Math.max(3, Math.floor(rawSafeBatch * 2) / 2);

  // Mash-in / Strike water temperature for first mash step:
  // Actively heated electric All-in-One systems (Grainfather G30, Speidel BM10L) heat directly to the
  // 1st mash step temperature (e.g. 69 °C) and maintain it via PID — no +6 °C Thermoport overshoot that
  // would denature beta-amylase on contact. Unheated coolers/Thermoports can opt into infusionStrikeTempC.
  const firstStepTemp = recipe.mashSteps[0]?.tempC ?? 65;
  const effectiveRatio = grainKg > 0 ? mashWaterL / grainKg : 3.5;
  const infusionStrikeTempC =
    grainKg > 0
      ? firstStepTemp + (0.41 / effectiveRatio) * (firstStepTemp - eq.grainTempC)
      : firstStepTemp;
  const strikeTempC = eq.useInfusionStrikeTemp ? infusionStrikeTempC : firstStepTemp;

  const warnings: string[] = [];
  if (isOverBoilLimit) {
    warnings.push(
      `Überkochgefahr! Pfannevoll (${preBoilVolumeL.toFixed(1)} L) überschreitet das sichere Kochlimit von ${maxSafePreBoilL.toFixed(1)} L im ${eq.name} (nur ${Math.max(0, boilHeadroomRemainingL).toFixed(1)} L Platz bis Kesselrand). Empfohlen: auf ${recommendedSafeBatchL.toFixed(1)} L skalieren.`
    );
  }
  if (isOverGrainLimit) {
    warnings.push(
      `Schüttung (${grainKg.toFixed(2)} kg) überschreitet das Malzrohr-Maximum von ${eq.maxGrainBillKg} kg (${eq.name})! Empfohlen: auf ${recommendedSafeBatchL.toFixed(1)} L skalieren oder teilweise mit Malzextrakt (DME) brauen.`
    );
  }
  if (isOverMashLimit) {
    warnings.push(
      `Gesamtmaischevolumen (${mashVolumeWithGrainL.toFixed(1)} L) überschreitet die sichere Maischegrenze (${maxSafeMashL.toFixed(1)} L) im ${eq.kettleVolumeL}-L-Kessel.`
    );
  }

  return {
    mashWaterL,
    spargeWaterL,
    totalWaterL,
    preBoilVolumeL,
    postBoilHotVolumeL,
    fermenterVolumeL: batchL,
    mashVolumeWithGrainL,
    strikeTempC,
    infusionStrikeTempC,
    grainAbsorptionL,
    boilOffL,
    grainKg,
    maxSafePreBoilL,
    maxSafeMashL,
    boilHeadroomRemainingL,
    isOverBoilLimit,
    isOverMashLimit,
    isOverGrainLimit,
    recommendedSafeBatchL,
    warnings,
  };
}

/**
 * Proportionally scales a recipe (fermentables, hops & numeric misc amounts) to a new target batch volume.
 */
export function scaleRecipeToVolume(
  recipe: Recipe,
  targetBatchL: number,
  targetEfficiency?: number
): Recipe {
  const safeTarget = Math.max(2, Math.round(targetBatchL * 2) / 2);
  const oldBatch = Math.max(1, recipe.batchSizeL || 20);
  const volFactor = safeTarget / oldBatch;
  const effRatio =
    targetEfficiency && recipe.efficiencyPercent
      ? recipe.efficiencyPercent / targetEfficiency
      : 1;

  const scaleMiscAmount = (amountStr: string, factor: number): string => {
    const match = amountStr.trim().match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
    if (!match) return amountStr;
    const num = Number(match[1].replace(',', '.'));
    if (isNaN(num)) return amountStr;
    const unit = match[2] || '';
    const scaled = num * factor;
    const formatted =
      scaled >= 10 ? String(Math.round(scaled)) : (Math.round(scaled * 10) / 10).toString().replace('.', ',');
    return `${formatted}${unit ? ' ' + unit : ''}`;
  };

  return {
    ...recipe,
    batchSizeL: safeTarget,
    efficiencyPercent: targetEfficiency ?? recipe.efficiencyPercent,
    fermentables: recipe.fermentables.map((f) => ({
      ...f,
      amountKg: Math.max(
        0.01,
        Math.round(f.amountKg * volFactor * (f.type === 'Zucker' ? 1 : effRatio) * 100) / 100
      ),
    })),
    hops: recipe.hops.map((h) => ({
      ...h,
      amountGrams: Math.max(1, Math.round(h.amountGrams * volFactor)),
    })),
    miscs: recipe.miscs.map((m) => ({
      ...m,
      amount: scaleMiscAmount(m.amount, volFactor),
    })),
    updatedAt: new Date().toISOString(),
  };
}

// --- Measured Brewhouse Efficiency ---

export function calculateActualEfficiency(
  recipe: Recipe,
  measuredOGPlato: number,
  measuredVolumeL: number
): number {
  const maxExtractKg = recipe.fermentables.reduce(
    (acc, f) => acc + Math.max(0, f.amountKg) * ((f.yieldPercent || 80) / 100),
    0
  );
  if (maxExtractKg <= 0 || measuredVolumeL <= 0 || measuredOGPlato <= 0) return 0;
  const ogSg = platoToSg(measuredOGPlato);
  const actualExtractKg = (measuredVolumeL * ogSg * measuredOGPlato) / 100;
  return Math.min(100, (actualExtractKg / maxExtractKg) * 100);
}

// --- Water Chemistry Calculator ---

export interface WaterChemistryResult {
  resulting: WaterProfile;
  residualAlkalinityDh: number;
  estimatedMashPh: number;
  so4ClRatio: number;
  balanceLabel: string;
}

export function calculateWaterChemistry(
  source: WaterProfile,
  additions: WaterAdditions,
  waterVolumeL: number,
  estimatedBeerEbc = 12,
  acidulatedMaltPercent = 0
): WaterChemistryResult {
  const vol = Math.max(1, waterVolumeL);

  // Ion contributions in mg/L per gram per liter (1 g in 1 L = 1000 mg/L):
  // CaSO4·2H2O (Gypsum): 232.8 mg Ca, 557.7 mg SO4 per g
  // CaCl2·2H2O: 272.6 mg Ca, 482.3 mg Cl per g
  // MgSO4·7H2O (Epsom): 98.6 mg Mg, 389.7 mg SO4 per g
  // NaCl: 393.4 mg Na, 606.6 mg Cl per g
  // NaHCO3 (Natron): 273.7 mg Na, 726.3 mg HCO3 per g
  const nahco3 = additions.nahco3Grams || 0;
  const ca = source.ca + (additions.caso4Grams * 232.8 + additions.cacl2Grams * 272.6) / vol;
  const mg = source.mg + (additions.mgso4Grams * 98.6) / vol;
  const na = source.na + (additions.naclGrams * 393.4 + nahco3 * 273.7) / vol;
  const cl = source.cl + (additions.cacl2Grams * 482.3 + additions.naclGrams * 606.6) / vol;
  const so4 = source.so4 + (additions.caso4Grams * 557.7 + additions.mgso4Grams * 389.7) / vol;

  // 1 ml of 80% lactic acid neutralizes ~650 mg HCO3; 1 g NaHCO3 adds ~726.3 mg HCO3
  const hco3FromNatron = (nahco3 * 726.3) / vol;
  const hco3Neutralized = (additions.lacticAcid80Ml * 650) / vol;
  const hco3 = Math.max(0, source.hco3 + hco3FromNatron - hco3Neutralized);

  // Carbonate hardness (°dH) = HCO3 / 21.8
  const khDh = hco3 / 21.8;
  // Residual alkalinity (°dH) = KH - (Ca / 25 + Mg / 30)  (Kolbach formula approximation)
  const residualAlkalinityDh = khDh - (ca / 25 + mg / 30);

  // Estimate mash pH: base pale mash ~5.64 + 0.028 * RA(°dH) - roast/crystal color shift - Weyermann Sauermalz (-0.10 pH per 1%)
  const colorShift = Math.min(0.45, Math.max(0, (estimatedBeerEbc - 6) * 0.006));
  const acidMaltShift = Math.min(0.6, Math.max(0, acidulatedMaltPercent) * 0.1);
  const estimatedMashPh = Math.max(
    4.8,
    Math.min(6.2, 5.64 + residualAlkalinityDh * 0.028 - colorShift - acidMaltShift)
  );

  const so4ClRatio = cl > 0 ? so4 / cl : so4 > 0 ? 10 : 1;
  let balanceLabel = 'Ausgewogen';
  if (so4ClRatio >= 2.2) balanceLabel = 'Sehr hopfig / trocken';
  else if (so4ClRatio >= 1.35) balanceLabel = 'Hopfenbetont';
  else if (so4ClRatio <= 0.6) balanceLabel = 'Sehr malzig / vollmundig';
  else if (so4ClRatio <= 0.85) balanceLabel = 'Malzbetont';

  return {
    resulting: {
      id: 'resulting',
      name: 'Aufbereitetes Brauwasser',
      ca: Math.round(ca),
      mg: Math.round(mg),
      na: Math.round(na),
      cl: Math.round(cl),
      so4: Math.round(so4),
      hco3: Math.round(hco3),
    },
    residualAlkalinityDh,
    estimatedMashPh,
    so4ClRatio,
    balanceLabel,
  };
}

/**
 * Automatically calculates optimal brewing salt & acid/baking-soda additions
 * to match the target beer water profile and hit an ideal mash pH (~5.38).
 */
export function calculateOptimalWaterAdditions(
  source: WaterProfile,
  target: WaterProfile,
  waterVolumeL: number,
  estimatedBeerEbc = 12,
  acidulatedMaltPercent = 0
): WaterAdditions {
  const vol = Math.max(1, waterVolumeL);
  const roundHalf = (v: number) => Math.max(0, Math.round(v * 2) / 2);

  // 1) Magnesium via Bittersalz (MgSO4·7H2O) — only up to needed SO4 so we don't overshoot SO4
  const needMg = Math.max(0, target.mg - source.mg);
  const needSo4Init = Math.max(0, target.so4 - source.so4);
  const mgso4ByMg = (needMg * vol) / 98.6;
  const mgso4BySo4 = (needSo4Init * vol) / 389.7;
  const mgso4Grams = roundHalf(Math.min(mgso4ByMg, mgso4BySo4));

  // 2) Remaining Sulfate via Braugips (CaSO4·2H2O)
  const so4FromEpsom = (mgso4Grams * 389.7) / vol;
  const remSo4 = Math.max(0, target.so4 - (source.so4 + so4FromEpsom));
  const caso4Grams = roundHalf((remSo4 * vol) / 557.7);

  // 3) Chloride via Calciumchlorid (CaCl2·2H2O)
  const needCl = Math.max(0, target.cl - source.cl);
  const cacl2Grams = roundHalf((needCl * vol) / 482.3);

  // 4) Check resulting mash pH after mineral salts & Sauermalz (target ideal mash pH = 5.38)
  const baseAdditions: WaterAdditions = {
    caso4Grams,
    cacl2Grams,
    mgso4Grams,
    naclGrams: 0,
    nahco3Grams: 0,
    lacticAcid80Ml: 0,
  };
  const baseCalc = calculateWaterChemistry(
    source,
    baseAdditions,
    vol,
    estimatedBeerEbc,
    acidulatedMaltPercent
  );

  let lacticAcid80Ml = 0;
  let nahco3Grams = 0;
  const targetMashPh = 5.38;

  if (baseCalc.estimatedMashPh > 5.42) {
    // Need to reduce HCO3 with 80% lactic acid
    // ΔpH = ΔRA * 0.028, ΔRA = ΔHCO3 / 21.8  => ΔHCO3 = (ΔpH / 0.028) * 21.8
    const deltaPh = baseCalc.estimatedMashPh - targetMashPh;
    const neededHco3Drop = Math.min(source.hco3, (deltaPh / 0.028) * 21.8);
    lacticAcid80Ml = roundHalf((neededHco3Drop * vol) / 650);
  } else if (baseCalc.estimatedMashPh < 5.28) {
    // Dark stout/roasted malts on soft water -> lift mash pH safely with Natron (NaHCO3)
    const deltaPh = targetMashPh - baseCalc.estimatedMashPh;
    const neededHco3Add = (deltaPh / 0.028) * 21.8;
    nahco3Grams = roundHalf((neededHco3Add * vol) / 726.3);
  }

  return {
    caso4Grams,
    cacl2Grams,
    mgso4Grams,
    naclGrams: 0,
    nahco3Grams,
    lacticAcid80Ml,
  };
}

// --- Carbonation Calculator ---

export interface CarbonationResult {
  residualCo2GL: number;
  tableSugarGramsTotal: number;
  tableSugarPerLiter: number;
  dextroseGramsTotal: number;
  speiseMlTotal: number;
  speiseMlPer500ml: number;
  kegPressureBar: number;
}

export function calculateCarbonation(
  targetCo2GL: number,
  fermentationMaxTempC: number,
  volumeL: number,
  servingTempC: number,
  ogPlato = 12,
  fgPlato = 3
): CarbonationResult {
  // Residual CO2 in g/L at fermentation temperature (Henry's law approximation)
  const tempF = fermentationMaxTempC * 1.8 + 32;
  const residualVols =
    3.0378 - 0.050062 * tempF + 0.00026555 * tempF * tempF;
  const residualCo2GL = Math.max(0.8, residualVols * 1.96);

  const missingCo2GL = Math.max(0, targetCo2GL - residualCo2GL);
  // Practical sucrose yield (~0.49 g CO2 per g sucrose accounting for ~5% yeast assimilation) -> 2.04 g/L per g/L CO2
  const tableSugarPerLiter = missingCo2GL * 2.04;
  const tableSugarGramsTotal = tableSugarPerLiter * volumeL;
  const dextroseGramsTotal = tableSugarGramsTotal * 1.1;

  // German Reinheitsgebot Speise (unfermented wort) calculation via Balling real-extract stoichiometry
  const safeOg = Math.max(4, ogPlato);
  const apparentDelta = Math.max(2, safeOg - Math.max(0, fgPlato));
  const realFermentableExtractGL = 10 * platoToSg(safeOg) * apparentDelta * 0.81;
  const netCo2PerLiterSpeise = Math.max(
    4,
    0.49 * realFermentableExtractGL - Math.max(0, targetCo2GL - 1.0)
  );
  const speiseLitersTotal = (missingCo2GL * Math.max(0, volumeL)) / netCo2PerLiterSpeise;
  const speiseMlTotal = Math.round(speiseLitersTotal * 1000);
  const speiseMlPer500ml =
    volumeL > 0 ? Math.round((speiseMlTotal / volumeL) * 0.5) : 0;

  // Keg pressure (bar) for target CO2 at servingTempC
  const targetVols = targetCo2GL / 1.96;
  const servF = servingTempC * 1.8 + 32;
  const psi =
    -16.6999 -
    0.0101059 * servF +
    0.00116512 * servF * servF +
    0.173354 * servF * targetVols +
    4.24267 * targetVols -
    0.0684226 * targetVols * targetVols;
  const kegPressureBar = Math.max(0, psi * 0.0689476);

  return {
    residualCo2GL,
    tableSugarGramsTotal,
    tableSugarPerLiter,
    dextroseGramsTotal,
    speiseMlTotal,
    speiseMlPer500ml,
    kegPressureBar,
  };
}
