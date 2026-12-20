export type HopUse = 'Vorderwürze' | 'Kochen' | 'Whirlpool' | 'Stopfen';
export type HopForm = 'Pellet' | 'Dolden';
export type BatchStatus = 'Geplant' | 'Brautag' | 'Gärung' | 'Reifung' | 'Abgefüllt';
export type InventoryCategory = 'Malz' | 'Hopfen' | 'Hefe' | 'Sonstiges';

export interface Fermentable {
  id: string;
  name: string;
  amountKg: number;
  ebc: number;
  yieldPercent: number; // e.g. 80% (~37 PPG)
  type: 'Basismalz' | 'Spezialmalz' | 'Zucker' | 'Flocken';
}

export interface HopAddition {
  id: string;
  name: string;
  amountGrams: number;
  alphaAcid: number;
  timeMinutes: number; // Boil time or Whirlpool time; for Dry Hop: days
  use: HopUse;
  form: HopForm;
  whirlpoolTempC?: number;
}

export interface YeastAddition {
  id: string;
  name: string;
  lab: string;
  attenuation: number; // %
  amount: string; // e.g. "2 Päckchen (23 g)"
  tempMinC: number;
  tempMaxC: number;
  type: 'Obergärig' | 'Untergärig' | 'Weizen' | 'Kveik';
}

export interface MashStep {
  id: string;
  name: string;
  tempC: number;
  durationMin: number;
}

export interface MiscAddition {
  id: string;
  name: string;
  amount: string;
  use: 'Maische' | 'Kochen' | 'Gärung' | 'Abfüllung';
  time: string;
}

export interface Recipe {
  id: string;
  name: string;
  styleId: string;
  styleName: string;
  author: string;
  source?: string;
  imageUrl?: string;
  favorite?: boolean;
  tags?: string[];
  batchSizeL: number;
  boilTimeMin: number;
  efficiencyPercent: number;
  fermentationTempC: number;
  carbonationGL: number;
  description: string;
  notes: string;
  fermentables: Fermentable[];
  hops: HopAddition[];
  yeasts: YeastAddition[];
  mashSteps: MashStep[];
  miscs: MiscAddition[];
  waterTargetProfileId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EquipmentProfile {
  id?: string;
  name: string;
  kettleVolumeL: number;          // Grainfather G30: 30 L | Speidel BM10L: 15 L
  boilHeadroomL?: number;         // Safety margin against boil-over (G30: 3.0 L | BM10L: 2.0 L)
  minMashWaterL?: number;         // Minimum mash water for upward-pump systems like BM10L
  batchVolumeL: number;           // Default target: 23 L | 10 L
  mashTunDeadspaceL: number;      // Grainfather G30 under-basket space: 3.5 L
  waterToGrainRatio: number;      // Official G30: 2.7 L/kg | BM10L: 4.0 L/kg
  grainAbsorptionLPerKg: number;  // 0.8 L/kg
  boilOffRateLPerHour: number;    // G30: 3.0 L/h | BM10L: 1.5 L/h
  trubChillerLossL: number;       // G30: 2.0 L | BM10L: 0.8 L
  coolingShrinkagePercent: number;// 4%
  brewhouseEfficiency: number;    // 72% | 73%
  maxGrainBillKg: number;         // G30: 9.0 kg | BM10L: 2.8 kg
  grainTempC: number;             // 20 °C
  useInfusionStrikeTemp?: boolean;// false (default) for actively heated G30 / BM10L; true for unheated cooler/Thermoport
}

export interface FermentationReading {
  id: string;
  timestamp: string;
  gravityPlato: number; // °P
  tempC: number;
  source: 'Manuell' | 'Refraktometer' | 'iSpindel' | 'Tilt' | 'RAPT Pill';
  note?: string;
}

export interface Batch {
  id: string;
  batchNumber: number;
  name: string;
  recipeId: string;
  recipeSnapshot: Recipe;
  status: BatchStatus;
  brewDate: string;
  bottlingDate?: string;
  measuredOGPlato?: number;
  measuredFGPlato?: number;
  measuredVolumeL?: number;
  mashPhMeasured?: number;
  checklistDone: Record<string, boolean>;
  readings: FermentationReading[];
  notes: string;
  inventoryDeducted?: boolean;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  amount: number;
  unit: 'kg' | 'g' | 'Päckchen' | 'ml' | 'Stk';
  minThreshold: number;
  alphaAcid?: number;
  ebc?: number;
  harvestYear?: string;
  supplier?: string;
  notes?: string;
}

export interface WaterProfile {
  id: string;
  name: string;
  description?: string;
  ca: number;   // mg/L
  mg: number;   // mg/L
  na: number;   // mg/L
  cl: number;   // mg/L
  so4: number;  // mg/L
  hco3: number; // mg/L
  ph?: number;
}

export interface WaterAdditions {
  caso4Grams: number; // Braugips
  cacl2Grams: number; // Calciumchlorid Dihydrat
  mgso4Grams: number; // Bittersalz
  naclGrams: number;  // Kochsalz
  nahco3Grams: number; // Natron (pH-Puffer für dunkle Stouts)
  lacticAcid80Ml: number; // Milchsäure 80%
}

export interface BjcpStyle {
  id: string;
  code: string;
  name: string;
  category: string;
  ogMin: number; // SG
  ogMax: number;
  fgMin: number;
  fgMax: number;
  ibuMin: number;
  ibuMax: number;
  ebcMin: number;
  ebcMax: number;
  abvMin: number;
  abvMax: number;
  description: string;
}

export type AiProvider = 'gemini' | 'openai' | 'anthropic' | 'ollama';

export interface AiSettings {
  provider: AiProvider;
  apiKey: string;
  model: string;
  ollamaUrl: string;
}

export interface AppState {
  equipment: EquipmentProfile;
  recipes: Recipe[];
  batches: Batch[];
  inventory: InventoryItem[];
  sourceWater: WaterProfile;
  aiSettings: AiSettings;
}
