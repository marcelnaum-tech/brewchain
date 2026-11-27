import { BjcpStyle, EquipmentProfile, InventoryItem, Recipe, WaterProfile } from '../types/brewing';
import { EXTRA_RECIPES } from './extraRecipes';
import { COMMUNITY_RECIPES } from './communityRecipes';
import { MASTER_BREWER_RECIPES } from './masterBrewerRecipes';

export const DEFAULT_GRAINFATHER_G30: EquipmentProfile = {
  id: 'grainfather-g30',
  name: 'Grainfather G30 (220V EU)',
  kettleVolumeL: 30,
  boilHeadroomL: 3.0,
  batchVolumeL: 23,
  mashTunDeadspaceL: 3.5,
  waterToGrainRatio: 2.7,
  grainAbsorptionLPerKg: 0.8,
  boilOffRateLPerHour: 3.0,
  trubChillerLossL: 2.0,
  coolingShrinkagePercent: 4,
  brewhouseEfficiency: 72,
  maxGrainBillKg: 9.0,
  grainTempC: 20,
};

export const SPEIDEL_BRAUMEISTER_10L: EquipmentProfile = {
  id: 'speidel-bm10',
  name: 'Speidel Braumeister 10L',
  kettleVolumeL: 15,
  boilHeadroomL: 2.0,
  minMashWaterL: 10.5,
  batchVolumeL: 10,
  mashTunDeadspaceL: 2.2,
  waterToGrainRatio: 3.8,
  grainAbsorptionLPerKg: 0.8,
  boilOffRateLPerHour: 1.5,
  trubChillerLossL: 0.8,
  coolingShrinkagePercent: 4,
  brewhouseEfficiency: 73,
  maxGrainBillKg: 2.8,
  grainTempC: 20,
};

export const EQUIPMENT_PRESETS: EquipmentProfile[] = [
  DEFAULT_GRAINFATHER_G30,
  SPEIDEL_BRAUMEISTER_10L,
];

export const BJCP_STYLES: BjcpStyle[] = [
  {
    id: '4A',
    code: '4A',
    name: 'Münchner Helles',
    category: 'Helle Lagerbiere',
    ogMin: 1.044, ogMax: 1.048,
    fgMin: 1.006, fgMax: 1.012,
    ibuMin: 16, ibuMax: 22,
    ebcMin: 6, ebcMax: 10,
    abvMin: 4.7, abvMax: 5.4,
    description: 'Malzbetontes, sauberes und süffiges bayerisches Lager mit feiner Edelhopfennote.'
  },
  {
    id: '5D',
    code: '5D',
    name: 'Deutsches Pils',
    category: 'Helle Bitterbiere',
    ogMin: 1.044, ogMax: 1.050,
    fgMin: 1.008, fgMax: 1.013,
    ibuMin: 22, ibuMax: 40,
    ebcMin: 4, ebcMax: 10,
    abvMin: 4.4, abvMax: 5.2,
    description: 'Schlankes, knackig bitteres, strohgelbes untergäriges Bier mit floralem Edelhopfen.'
  },
  {
    id: '3B',
    code: '3B',
    name: 'Böhmisches Pilsner',
    category: 'Tschechische Lager',
    ogMin: 1.044, ogMax: 1.060,
    fgMin: 1.013, fgMax: 1.017,
    ibuMin: 30, ibuMax: 45,
    ebcMin: 7, ebcMax: 12,
    abvMin: 4.2, abvMax: 5.8,
    description: 'Vollmundigeres Pilsner mit weichem Wasserprofil und würzigem Saazer Hopfen.'
  },
  {
    id: '10A',
    code: '10A',
    name: 'Bayerisches Weißbier',
    category: 'Deutsche Weizenbiere',
    ogMin: 1.044, ogMax: 1.053,
    fgMin: 1.008, fgMax: 1.014,
    ibuMin: 8, ibuMax: 15,
    ebcMin: 4, ebcMax: 12,
    abvMin: 4.3, abvMax: 5.6,
    description: 'Spritziges, naturtrübes Weizenbier mit typischen Bananen- und Nelkenaromen.'
  },
  {
    id: '5B',
    code: '5B',
    name: 'Kölsch',
    category: 'Helle Hybridbiere',
    ogMin: 1.044, ogMax: 1.050,
    fgMin: 1.007, fgMax: 1.011,
    ibuMin: 18, ibuMax: 30,
    ebcMin: 7, ebcMax: 10,
    abvMin: 4.4, abvMax: 5.2,
    description: 'Feines, helles, kalt gereiftes obergäriges Bier mit zarter Fruchtigkeit.'
  },
  {
    id: '7B',
    code: '7B',
    name: 'Altbier',
    category: 'Bernsteinfarbene Biere',
    ogMin: 1.044, ogMax: 1.052,
    fgMin: 1.008, fgMax: 1.014,
    ibuMin: 25, ibuMax: 50,
    ebcMin: 22, ebcMax: 34,
    abvMin: 4.3, abvMax: 5.5,
    description: 'Kupferfarbenes, gut gehopftes und gleichzeitig malziges obergäriges Bier aus dem Rheinland.'
  },
  {
    id: '18B',
    code: '18B',
    name: 'American Pale Ale',
    category: 'Pale Ales',
    ogMin: 1.045, ogMax: 1.060,
    fgMin: 1.010, fgMax: 1.015,
    ibuMin: 30, ibuMax: 50,
    ebcMin: 10, ebcMax: 20,
    abvMin: 4.5, abvMax: 6.2,
    description: 'Erfrischendes, hopfenaromatisches Ale mit Zitrus- und Piniennoten auf solider Malzbasis.'
  },
  {
    id: '21A',
    code: '21A',
    name: 'American IPA (West Coast)',
    category: 'IPAs',
    ogMin: 1.056, ogMax: 1.070,
    fgMin: 1.008, fgMax: 1.014,
    ibuMin: 40, ibuMax: 70,
    ebcMin: 12, ebcMax: 28,
    abvMin: 5.5, abvMax: 7.5,
    description: 'Klares, trockenes, kräftig gehopftes IPA mit intensiven Zitrus-, Harz- und Tropenfruchtnoten.'
  },
  {
    id: '21C',
    code: '21C',
    name: 'Hazy / New England IPA',
    category: 'IPAs',
    ogMin: 1.060, ogMax: 1.085,
    fgMin: 1.010, fgMax: 1.018,
    ibuMin: 25, ibuMax: 60,
    ebcMin: 6, ebcMax: 14,
    abvMin: 6.0, abvMax: 9.0,
    description: 'Saftiges, trübes, seidiges IPA mit moderater Bittere und massivem Whirlpool-/Stopfhopfen.'
  },
  {
    id: '15B',
    code: '15B',
    name: 'Irish Stout',
    category: 'Dunkle Biere / Stouts',
    ogMin: 1.036, ogMax: 1.044,
    fgMin: 1.007, fgMax: 1.011,
    ibuMin: 25, ibuMax: 45,
    ebcMin: 50, ebcMax: 80,
    abvMin: 4.0, abvMax: 4.5,
    description: 'Tiefschwarzes, trockenes Röstbier mit cremiger Schaumkrone und Kaffee-/Kakaonoten.'
  },
  {
    id: '6A',
    code: '6A',
    name: 'Märzen / Festbier',
    category: 'Bernsteinfarbene Lager',
    ogMin: 1.054, ogMax: 1.060,
    fgMin: 1.010, fgMax: 1.014,
    ibuMin: 18, ibuMax: 24,
    ebcMin: 16, ebcMax: 34,
    abvMin: 5.6, abvMax: 6.3,
    description: 'Brotiges, elegant malziges bayerisches Lagerbier mit sauberem, trockenem Abgang.'
  },
  {
    id: '24A',
    code: '24A',
    name: 'Belgisches Witbier',
    category: 'Belgische Ales',
    ogMin: 1.044, ogMax: 1.052,
    fgMin: 1.008, fgMax: 1.012,
    ibuMin: 8, ibuMax: 20,
    ebcMin: 4, ebcMax: 8,
    abvMin: 4.5, abvMax: 5.5,
    description: 'Sommerliches belgisches Weizenbier verfeinert mit Koriander und Bitterorangenschalen.'
  },
  {
    id: '7A',
    code: '7A',
    name: 'Wiener Lager',
    category: 'Bernsteinfarbene Lager',
    ogMin: 1.048, ogMax: 1.055,
    fgMin: 1.010, fgMax: 1.014,
    ibuMin: 18, ibuMax: 30,
    ebcMin: 18, ebcMax: 30,
    abvMin: 4.7, abvMax: 5.5,
    description: 'Bernsteinfarbenes Lager mit eleganter Toastmalznote und trocken-sauberem Abgang.'
  },
  {
    id: '8B',
    code: '8B',
    name: 'Deutsches Schwarzbier',
    category: 'Dunkle Lagerbiere',
    ogMin: 1.046, ogMax: 1.052,
    fgMin: 1.010, fgMax: 1.016,
    ibuMin: 20, ibuMax: 30,
    ebcMin: 35, ebcMax: 65,
    abvMin: 4.4, abvMax: 5.4,
    description: 'Tiefschwarzes, schlankes untergäriges Bier mit feinen Röst- und Schokoladennoten.'
  },
  {
    id: '9A',
    code: '9A',
    name: 'Doppelbock',
    category: 'Starke Lagerbiere',
    ogMin: 1.072, ogMax: 1.112,
    fgMin: 1.016, fgMax: 1.024,
    ibuMin: 16, ibuMax: 26,
    ebcMin: 12, ebcMax: 50,
    abvMin: 7.0, abvMax: 10.0,
    description: 'Malzgewaltiges, wärmendes bayerisches Starkbier mit intensiven Karamell- und Brotaromen.'
  },
  {
    id: '9C',
    code: '9C',
    name: 'Baltic Porter',
    category: 'Starke Lagerbiere',
    ogMin: 1.060, ogMax: 1.090,
    fgMin: 1.016, fgMax: 1.024,
    ibuMin: 20, ibuMax: 40,
    ebcMin: 34, ebcMax: 65,
    abvMin: 6.5, abvMax: 9.5,
    description: 'Samtiges, kalt vergorenes dunkles Starkbier mit Schokolade, Lakritz und Trockenfrucht.'
  },
  {
    id: '10B',
    code: '10B',
    name: 'Dunkles Weißbier',
    category: 'Deutsche Weizenbiere',
    ogMin: 1.044, ogMax: 1.057,
    fgMin: 1.008, fgMax: 1.014,
    ibuMin: 10, ibuMax: 18,
    ebcMin: 28, ebcMax: 45,
    abvMin: 4.3, abvMax: 5.6,
    description: 'Dunkles bayerisches Hefeweizen mit Bananen-, Nelken- und brotigen Karamellnoten.'
  },
  {
    id: '11C',
    code: '11C',
    name: 'Strong Bitter / ESB',
    category: 'Britische Bitters',
    ogMin: 1.048, ogMax: 1.060,
    fgMin: 1.010, fgMax: 1.016,
    ibuMin: 30, ibuMax: 50,
    ebcMin: 16, ebcMax: 36,
    abvMin: 4.6, abvMax: 6.2,
    description: 'Vollmundiges britisches Pub-Ale mit Maris-Otter-Keksnoten und blumigen UK-Hopfen.'
  },
  {
    id: '22A',
    code: '22A',
    name: 'Double IPA',
    category: 'Starke IPAs',
    ogMin: 1.065, ogMax: 1.085,
    fgMin: 1.008, fgMax: 1.018,
    ibuMin: 60, ibuMax: 120,
    ebcMin: 12, ebcMax: 28,
    abvMin: 7.5, abvMax: 10.0,
    description: 'Kräftiges, trockenes und extrem hopfenbetontes Imperial/Double IPA.'
  },
  {
    id: '23A',
    code: '23A',
    name: 'Berliner Weisse',
    category: 'Europäische Sauerbiere',
    ogMin: 1.028, ogMax: 1.032,
    fgMin: 1.003, fgMax: 1.006,
    ibuMin: 3, ibuMax: 8,
    ebcMin: 4, ebcMax: 8,
    abvMin: 2.8, abvMax: 4.2,
    description: 'Spritziges, leichtes, erfrischend säuerliches Sommer-Weizenbier (pur oder mit Frucht).'
  },
  {
    id: '25B',
    code: '25B',
    name: 'Belgisches Saison',
    category: 'Belgische Farmhouse Ales',
    ogMin: 1.048, ogMax: 1.065,
    fgMin: 1.002, fgMax: 1.008,
    ibuMin: 20, ibuMax: 35,
    ebcMin: 10, ebcMax: 28,
    abvMin: 5.0, abvMax: 7.0,
    description: 'Hochvergorenes, pfeffrig-fruchtiges und sehr erfrischendes belgisches Farmhouse Ale.'
  },
  {
    id: '32A',
    code: '32A',
    name: 'Rauchbier (Märzen)',
    category: 'Rauchbiere',
    ogMin: 1.050, ogMax: 1.057,
    fgMin: 1.012, fgMax: 1.016,
    ibuMin: 20, ibuMax: 30,
    ebcMin: 24, ebcMax: 44,
    abvMin: 4.8, abvMax: 6.0,
    description: 'Fränkisches Märzen veredelt mit Buchenholz-Rauchmalz für feine Schinken-/Lagerfeuernoten.'
  },
  {
    id: '27S',
    code: '27S',
    name: 'Smoothie / Pastry Sour (Lassi Gose)',
    category: 'Moderne Frucht-Sauerbiere',
    ogMin: 1.052, ogMax: 1.070,
    fgMin: 1.014, fgMax: 1.024,
    ibuMin: 4, ibuMax: 12,
    ebcMin: 5, ebcMax: 22,
    abvMin: 4.8, abvMax: 7.0,
    description: 'Dickflüssiges, cremig-fruchtiges Pastry-/Smoothie-Sauerbier mit Weizen, Hafer, Laktose, Meersalz und massiven Fruchtpüree-Gaben (z. B. Omnipollo Bianca Stil).'
  },
  {
    id: '20C',
    code: '20C',
    name: 'Imperial / Pastry Stout',
    category: 'Starke dunkle Biere',
    ogMin: 1.085, ogMax: 1.125,
    fgMin: 1.020, fgMax: 1.038,
    ibuMin: 35, ibuMax: 85,
    ebcMin: 60, ebcMax: 120,
    abvMin: 8.5, abvMax: 13.0,
    description: 'Tiefschwarzes, ölig-vollmundiges Starkbier voller Schokolade, Espresso, Karamell und Dessert-Noten (z. B. Lervig 3 Bean Stout, Omnipollo Noa).'
  },
  {
    id: '5C',
    code: '5C',
    name: 'Deutsches Helles Exportbier',
    category: 'Helle Lagerbiere',
    ogMin: 1.048, ogMax: 1.056,
    fgMin: 1.010, fgMax: 1.015,
    ibuMin: 20, ibuMax: 30,
    ebcMin: 8, ebcMax: 14,
    abvMin: 4.8, abvMax: 6.0,
    description: 'Goldgelbes Dortmunder Exportbier mit ausgewogenem Malzkörper und mineralisch-trockenem Hopfenabgang.'
  },
  {
    id: '6C',
    code: '6C',
    name: 'Heller Bock / Maibock',
    category: 'Starke Lagerbiere',
    ogMin: 1.064, ogMax: 1.072,
    fgMin: 1.011, fgMax: 1.018,
    ibuMin: 23, ibuMax: 35,
    ebcMin: 12, ebcMax: 22,
    abvMin: 6.3, abvMax: 7.4,
    description: 'Kräftiger, heller Frühlingsbock mit feiner Honig-Malznote und eleganter Edelhopfenbittere.'
  },
  {
    id: '8A',
    code: '8A',
    name: 'Münchner Dunkel',
    category: 'Dunkle Lagerbiere',
    ogMin: 1.048, ogMax: 1.056,
    fgMin: 1.010, fgMax: 1.016,
    ibuMin: 18, ibuMax: 28,
    ebcMin: 28, ebcMax: 55,
    abvMin: 4.5, abvMax: 5.6,
    description: 'Kastanienbraunes, brotig-malziges bayerisches oder böhmisches Dunkelbier ohne scharfe Röstbittere.'
  },
  {
    id: '10C',
    code: '10C',
    name: 'Weizenbock',
    category: 'Deutsche Weizenbiere',
    ogMin: 1.064, ogMax: 1.090,
    fgMin: 1.015, fgMax: 1.022,
    ibuMin: 15, ibuMax: 30,
    ebcMin: 12, ebcMax: 50,
    abvMin: 6.5, abvMax: 9.0,
    description: 'Kräftiges Weizen-Starkbier (z. B. Aventinus Stil) mit reifer Banane, Gewürznelke und dunkler Malzfülle.'
  },
  {
    id: '15A',
    code: '15A',
    name: 'Irish Red Ale',
    category: 'Irische Biere',
    ogMin: 1.036, ogMax: 1.046,
    fgMin: 1.010, fgMax: 1.014,
    ibuMin: 18, ibuMax: 28,
    ebcMin: 18, ebcMax: 28,
    abvMin: 3.8, abvMax: 5.0,
    description: 'Rubinrotes, süffiges irisches Ale mit Karamell-Toffee-Note und trockenem Abgang.'
  },
  {
    id: '26D',
    code: '26D',
    name: 'Belgisches Dark Strong Ale / Quadrupel',
    category: 'Belgische Starkbiere',
    ogMin: 1.075, ogMax: 1.110,
    fgMin: 1.010, fgMax: 1.024,
    ibuMin: 20, ibuMax: 35,
    ebcMin: 24, ebcMax: 75,
    abvMin: 8.0, abvMax: 12.0,
    description: 'Komplexes Trappisten-Quadrupel (z. B. Westvleteren 12 Stil) mit dunklem Kandissirup, Trockenfrucht und feiner Würze.'
  }
];

export const TARGET_WATER_PROFILES: WaterProfile[] = [
  {
    id: 'pilsner',
    name: 'Pilsner / Sehr weich',
    description: 'Ideal für Böhmisches & Deutsches Pils, feine Hopfenbittere.',
    ca: 45, mg: 5, na: 8, cl: 40, so4: 60, hco3: 25
  },
  {
    id: 'helles',
    name: 'Münchner Helles / Malzig',
    description: 'Weich und rund, betont helles Malz ohne kratzige Bittere.',
    ca: 55, mg: 8, na: 10, cl: 70, so4: 45, hco3: 40
  },
  {
    id: 'westcoast-ipa',
    name: 'West Coast IPA (Hopfenbetont)',
    description: 'Hohes Sulfat-zu-Chlorid-Verhältnis für knackige, trockene Bittere.',
    ca: 110, mg: 15, na: 15, cl: 55, so4: 220, hco3: 30
  },
  {
    id: 'neipa',
    name: 'NEIPA (Saftig / Weich)',
    description: 'Chloridbetont (2:1 Cl:SO4) für seidiges Mundgefühl und Tropenfrucht.',
    ca: 95, mg: 10, na: 15, cl: 160, so4: 75, hco3: 35
  },
  {
    id: 'weissbier',
    name: 'Bayerisches Weißbier',
    description: 'Ausgewogen weich für klassische Hefeweizen-Esternoten.',
    ca: 50, mg: 8, na: 10, cl: 55, so4: 45, hco3: 45
  },
  {
    id: 'stout',
    name: 'Irish Stout / Porter',
    description: 'Etwas mehr Karbonatpuffern gegen die Säure der Röstmalze.',
    ca: 75, mg: 12, na: 25, cl: 80, so4: 70, hco3: 140
  }
];

export const DEFAULT_SOURCE_WATER: WaterProfile = {
  id: 'source-uebach-palenberg-roetgen-2025',
  name: 'Übach-Palenberg (WAG Filterwerk Roetgen 2025)',
  description:
    'WAG Roetgen TW Netzeinspeisung (01.01.–31.12.2025, Stand 09.02.2026): GH 3,7 °dH (weich), KH 2,4 °dH, KS4,3 0,828 mmol/L, pH 8,95. Chlor ges. 0,16 mg/L / Chlordioxid 0,06 mg/L (Tipp: vorab entchloren, z. B. ¼ Campden-Tablette auf 30 L).',
  ca: 21,
  mg: 3.1,
  na: 13,
  cl: 17,
  so4: 24,
  hco3: 52,
  ph: 8.95
};

export const STARTER_RECIPES: Recipe[] = [
  {
    id: 'rec-helles-g30',
    name: 'Münchner Helles G30',
    styleId: '4A',
    styleName: 'Münchner Helles',
    author: 'Brewchain Starter (MMuM-inspiriert)',
    source: 'Integrierte G30-Bibliothek',
    batchSizeL: 23,
    boilTimeMin: 70,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 5.2,
    description: 'Klassisches, glasklares Münchner Helles mit feiner Malzsüße und edler Hallertauer Hopfennote – exakt skaliert für den Grainfather G30.',
    notes: 'Bei 9 °C anstellen, nach 70 % Vergärung auf 14 °C Diacetylrast anheben, anschließend mind. 4 Wochen bei 2 °C lagern.',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz (Weyermann)', amountKg: 4.3, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Münchner Malz Typ I', amountKg: 0.45, ebc: 15, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'CaraPils', amountKg: 0.2, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' },
      { id: 'f4', name: 'Sauermalz', amountKg: 0.12, ebc: 6, yieldPercent: 58, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 12, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Mittelfrüh', amountGrams: 22, alphaAcid: 4.2, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 82, amount: '2 Päckchen (23 g)', tempMinC: 9, tempMaxC: 15, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Einmaischen & Eiweißrast', tempC: 57, durationMin: 10 },
      { id: 'm2', name: 'Maltoserast', tempC: 63, durationMin: 35 },
      { id: 'm3', name: 'Verzuckerungsrast', tempC: 72, durationMin: 25 },
      { id: 'm4', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Irish Moss', amount: '4 g', use: 'Kochen', time: '10 min vor Kochende' }
    ],
    createdAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-11-01T10:00:00Z'
  },
  {
    id: 'rec-punk-apa-g30',
    name: 'Craft Punk IPA (DIY-Dog Stil)',
    styleId: '21A',
    styleName: 'American IPA (West Coast)',
    author: 'DIY Dog Inspiriert (G30 Edition)',
    source: 'BrewDog DIY Dog Konzept',
    batchSizeL: 21,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 19,
    carbonationGL: 5.0,
    description: 'Fruchtig-harziges Modern IPA mit Chinook, Simcoe, Amarillo und Nelson Sauvin – volle Hopfenexplosion dank Whirlpool & Kalthopfung.',
    notes: 'Whirlpool bei 80 °C für 20 Minuten. Stopfhopfen nach Abklingen der Hauptgärung (ca. Tag 5) für 4 Tage geben, dann Cold Crash bei 2 °C.',
    waterTargetProfileId: 'westcoast-ipa',
    fermentables: [
      { id: 'f1', name: 'Maris Otter Pale Ale Malz', amountKg: 5.1, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'CaraHell', amountKg: 0.25, ebc: 25, yieldPercent: 75, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Chinook', amountGrams: 18, alphaAcid: 12.6, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Ahtanum', amountGrams: 20, alphaAcid: 5.8, timeMinutes: 15, use: 'Kochen', form: 'Pellet' },
      { id: 'h3', name: 'Simcoe', amountGrams: 35, alphaAcid: 13.0, timeMinutes: 20, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 80 },
      { id: 'h4', name: 'Amarillo', amountGrams: 40, alphaAcid: 9.2, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h5', name: 'Nelson Sauvin', amountGrams: 35, alphaAcid: 12.0, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle US-05', lab: 'Fermentis', attenuation: 81, amount: '1 Päckchen (11,5 g)', tempMinC: 18, tempMaxC: 22, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Trocken)', tempC: 65, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Hefenährsalz', amount: '2 g', use: 'Kochen', time: '10 min vor Kochende' }
    ],
    createdAt: '2026-11-02T10:00:00Z',
    updatedAt: '2026-11-02T10:00:00Z'
  },
  {
    id: 'rec-weissbier-g30',
    name: 'Triticum Bayerisches Weißbier',
    styleId: '10A',
    styleName: 'Bayerisches Weißbier',
    author: 'Brewchain Starter',
    source: 'Integrierte G30-Bibliothek',
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 20,
    carbonationGL: 6.5,
    description: 'Vollmundiges Hefeweizen mit ausgewogener Banane-Nelke-Balance. Mit 45 °C Ferulasäurerast und Reisspelzen für problemloses Läutern im G30.',
    notes: 'Tipp für den Grainfather G30: 250 g Reisspelzen untermischen, damit der hohe Weizenanteil nicht die Pumpe verstopft! Nicht zu kalt vergären für Banane (20–21 °C).',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Weizenmalz hell', amountKg: 2.75, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f2', name: 'Pilsner Malz', amountKg: 1.75, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f3', name: 'Münchner Malz Typ II', amountKg: 0.45, ebc: 23, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f4', name: 'CaraMünch II', amountKg: 0.15, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Tradition', amountGrams: 18, alphaAcid: 5.5, timeMinutes: 60, use: 'Vorderwürze', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Hersbrucker', amountGrams: 12, alphaAcid: 3.2, timeMinutes: 10, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Wyeast 3068 Weihenstephan / WB-06', lab: 'Wyeast / Lallemand Munich Classic', attenuation: 77, amount: '1 Päckchen / Starter', tempMinC: 18, tempMaxC: 24, type: 'Weizen' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Ferulasäurerast (Nelke)', tempC: 45, durationMin: 15 },
      { id: 'm2', name: 'Eiweißrast', tempC: 55, durationMin: 10 },
      { id: 'm3', name: 'Maltoserast', tempC: 63, durationMin: 30 },
      { id: 'm4', name: 'Verzuckerungsrast', tempC: 72, durationMin: 25 },
      { id: 'm5', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen (G30 Läuterhilfe)', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-03T10:00:00Z',
    updatedAt: '2026-11-03T10:00:00Z'
  },
  {
    id: 'rec-neipa-g30',
    name: 'Juicy Citra-Mosaic NEIPA',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'Brewchain Starter',
    source: 'Integrierte G30-Bibliothek',
    batchSizeL: 21,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 20,
    carbonationGL: 4.8,
    description: 'Saftig-trübe Tropenfruchtbombe mit Haferflocken, Weizenmalz und massiver Whirlpool- & Biotransformations-Stopfung.',
    notes: 'Sauerstoffkontakt nach der Gärung strikt vermeiden! Erste Stopfgabe (Citra) an Tag 2 während aktiver Hochkräusen, zweite Gabe nach Abschluss der Hauptgärung.',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Pale Ale Malz', amountKg: 4.4, ebc: 6, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 0.9, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'Weizenmalz hell', amountKg: 0.7, ebc: 4, yieldPercent: 82, type: 'Basismalz' }
    ],
    hops: [
      { id: 'h1', name: 'Magnum', amountGrams: 8, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Citra', amountGrams: 50, alphaAcid: 12.5, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 78 },
      { id: 'h3', name: 'Mosaic', amountGrams: 50, alphaAcid: 11.8, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 78 },
      { id: 'h4', name: 'Citra', amountGrams: 75, alphaAcid: 12.5, timeMinutes: 5, use: 'Stopfen', form: 'Pellet' },
      { id: 'h5', name: 'Mosaic', amountGrams: 75, alphaAcid: 11.8, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Verdant IPA', lab: 'Lallemand', attenuation: 78, amount: '2 Päckchen (22 g)', tempMinC: 18, tempMaxC: 23, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Vollmundig)', tempC: 67, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-04T10:00:00Z',
    updatedAt: '2026-11-04T10:00:00Z'
  },
  {
    id: 'rec-bohemian-pils',
    name: 'Böhmisches Ur-Pilsner',
    styleId: '3B',
    styleName: 'Böhmisches Pilsner',
    author: 'Brewchain Starter',
    source: 'Integrierte G30-Bibliothek',
    batchSizeL: 23,
    boilTimeMin: 75,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 5.0,
    description: 'Goldgelbes tschechisches Pilsner mit weichem Brauwasser, 100 % Saazer Hopfen und feiner Malzfülle.',
    notes: 'Wasser möglichst weich einstellen (Restalkalität < 0 °dH). 75 Min kochen für saubere DMS-Austreibung.',
    waterTargetProfileId: 'pilsner',
    fermentables: [
      { id: 'f1', name: 'Böhmisches Tennen-Pilsner Malz', amountKg: 4.8, ebc: 4, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f2', name: 'CaraPils', amountKg: 0.3, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' },
      { id: 'f3', name: 'Melanoidinmalz', amountKg: 0.15, ebc: 70, yieldPercent: 78, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Saazer (Žatecký)', amountGrams: 55, alphaAcid: 3.6, timeMinutes: 60, use: 'Vorderwürze', form: 'Pellet' },
      { id: 'h2', name: 'Saazer (Žatecký)', amountGrams: 40, alphaAcid: 3.6, timeMinutes: 20, use: 'Kochen', form: 'Pellet' },
      { id: 'h3', name: 'Saazer (Žatecký)', amountGrams: 35, alphaAcid: 3.6, timeMinutes: 5, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 80, amount: '2 Päckchen', tempMinC: 9, tempMaxC: 14, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Eiweißrast', tempC: 54, durationMin: 10 },
      { id: 'm2', name: 'Maltoserast', tempC: 63, durationMin: 30 },
      { id: 'm3', name: 'Verzuckerungsrast', tempC: 72, durationMin: 30 },
      { id: 'm4', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-05T10:00:00Z',
    updatedAt: '2026-11-05T10:00:00Z'
  },
  {
    id: 'rec-irish-stout',
    name: 'Dublin Dry Irish Stout',
    styleId: '15B',
    styleName: 'Irish Stout',
    author: 'Brewchain Starter',
    source: 'Integrierte G30-Bibliothek',
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 19,
    carbonationGL: 4.0,
    description: 'Schlankes, trockenes, tiefschwarzes irisches Stout mit gerösteter Gerste, seidigen Gerstenflocken und feinen Espresso-Noten.',
    notes: 'Röstgerste optional erst zur Verzuckerungsrast (oder beim Abmaischen) zugeben für noch sanftere Röstnoten ohne Schärfe.',
    waterTargetProfileId: 'stout',
    fermentables: [
      { id: 'f1', name: 'Maris Otter Pale Ale Malz', amountKg: 3.4, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Gerstenflocken', amountKg: 0.75, ebc: 3.5, yieldPercent: 76, type: 'Flocken' },
      { id: 'f3', name: 'Röstgerste', amountKg: 0.42, ebc: 1100, yieldPercent: 60, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'East Kent Goldings', amountGrams: 55, alphaAcid: 5.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle S-04 / WLP004 Irish Ale', lab: 'Fermentis', attenuation: 76, amount: '1 Päckchen', tempMinC: 17, tempMaxC: 21, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 66, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-06T10:00:00Z',
    updatedAt: '2026-11-06T10:00:00Z'
  }
];

export const ALL_BUILT_IN_RECIPES: Recipe[] = [
  ...STARTER_RECIPES,
  ...EXTRA_RECIPES,
  ...COMMUNITY_RECIPES,
  ...MASTER_BREWER_RECIPES,
];

export const STARTER_INVENTORY: InventoryItem[] = [
  { id: 'inv1', name: 'Pilsner Malz (Weyermann)', category: 'Malz', amount: 18.5, unit: 'kg', minThreshold: 5, ebc: 3.5, supplier: 'Weyermann' },
  { id: 'inv2', name: 'Maris Otter Pale Ale Malz', category: 'Malz', amount: 12.0, unit: 'kg', minThreshold: 4, ebc: 5.5, supplier: 'Crisp' },
  { id: 'inv3', name: 'Weizenmalz hell', category: 'Malz', amount: 4.5, unit: 'kg', minThreshold: 2, ebc: 4, supplier: 'Weyermann' },
  { id: 'inv4', name: 'Münchner Malz Typ I', category: 'Malz', amount: 3.2, unit: 'kg', minThreshold: 1, ebc: 15, supplier: 'Weyermann' },
  { id: 'inv5', name: 'CaraPils', category: 'Malz', amount: 1.5, unit: 'kg', minThreshold: 0.5, ebc: 4, supplier: 'Weyermann' },
  { id: 'inv6', name: 'Hallertauer Mittelfrüh', category: 'Hopfen', amount: 180, unit: 'g', minThreshold: 50, alphaAcid: 4.2, harvestYear: '2025' },
  { id: 'inv7', name: 'Citra', category: 'Hopfen', amount: 250, unit: 'g', minThreshold: 100, alphaAcid: 12.5, harvestYear: '2025' },
  { id: 'inv8', name: 'Mosaic', category: 'Hopfen', amount: 150, unit: 'g', minThreshold: 100, alphaAcid: 11.8, harvestYear: '2025' },
  { id: 'inv9', name: 'Hallertauer Magnum', category: 'Hopfen', amount: 90, unit: 'g', minThreshold: 30, alphaAcid: 12.5, harvestYear: '2025' },
  { id: 'inv10', name: 'Saflager W-34/70', category: 'Hefe', amount: 4, unit: 'Päckchen', minThreshold: 2, supplier: 'Fermentis' },
  { id: 'inv11', name: 'SafAle US-05', category: 'Hefe', amount: 3, unit: 'Päckchen', minThreshold: 2, supplier: 'Fermentis' },
  { id: 'inv12', name: 'Milchsäure 80%', category: 'Sonstiges', amount: 200, unit: 'ml', minThreshold: 50 },
  { id: 'inv13', name: 'Braugips (CaSO4)', category: 'Sonstiges', amount: 250, unit: 'g', minThreshold: 50 },
  { id: 'inv14', name: 'Calciumchlorid (CaCl2)', category: 'Sonstiges', amount: 200, unit: 'g', minThreshold: 50 }
];
