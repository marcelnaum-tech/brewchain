import { Recipe } from '../types/brewing';
import { BEER_LOGO_PRESETS } from '../lib/imageUtils';

const logo = (id: string) => BEER_LOGO_PRESETS.find((p) => p.id === id)?.dataUrl;

/**
 * 14 weitere authentische, auf den Grainfather G30 kalibrierte Braurezepte
 * (MMuM-Klassiker, internationale Craft-Kultrezepte & moderne Trendstile)
 */
export const COMMUNITY_RECIPES: Recipe[] = [
  {
    id: 'rec-heady-topper-g30',
    name: 'Heady Topper Stil Vermont DIPA',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'The Alchemist Inspiriert (G30 Edition)',
    source: 'Erweiterte Craft-Bibliothek',
    imageUrl: logo('neipa-haze'),
    tags: ['NEIPA', 'Hazy', 'Double IPA', 'Kult'],
    batchSizeL: 20,
    boilTimeMin: 60,
    efficiencyPercent: 69,
    fermentationTempC: 20,
    carbonationGL: 4.8,
    description: 'Der legendäre Urvater aller New England IPAs aus Vermont: harzig-fruchtige Pfirsich-, Pinien- & Zitrus-Explosion mit 8 % ABV.',
    notes: 'Original nutzt die Conan-Hefe (Vermont Ale / Verdant IPA als Trockenhefe-Ersatz). Zucker erst 10 min vor Kochende zugeben, damit das Bier trotz 8 % schön trinkbar bleibt.',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Maris Otter / Pearl Pale Ale Malz', amountKg: 5.8, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'CaraVienna / CaraHell', amountKg: 0.35, ebc: 25, yieldPercent: 75, type: 'Spezialmalz' },
      { id: 'f3', name: 'Weizenmalz hell', amountKg: 0.35, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f4', name: 'Rohrzucker / Dextrose', amountKg: 0.45, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 35, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Simcoe', amountGrams: 40, alphaAcid: 13.0, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 80 },
      { id: 'h3', name: 'Centennial', amountGrams: 40, alphaAcid: 9.8, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 80 },
      { id: 'h4', name: 'Columbus (CTZ)', amountGrams: 30, alphaAcid: 14.5, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 80 },
      { id: 'h5', name: 'Simcoe', amountGrams: 60, alphaAcid: 13.0, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h6', name: 'Centennial', amountGrams: 50, alphaAcid: 9.8, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h7', name: 'Chinook', amountGrams: 40, alphaAcid: 12.5, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Verdant IPA / Vermont Ale (Conan)', lab: 'Lallemand / Yeast Bay', attenuation: 79, amount: '2 Päckchen', tempMinC: 18, tempMaxC: 22, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 66, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-20T10:00:00Z'
  },
  {
    id: 'rec-nz-riwaka-neipa-g30',
    name: 'Neuseeland Riwaka-Motueka Hazy NEIPA',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'Brewchain NZ Hops Edition',
    source: 'Erweiterte NEIPA-Bibliothek',
    imageUrl: logo('neipa-haze'),
    tags: ['NEIPA', 'Hazy', 'Neuseeland', 'Riwaka', 'Motueka'],
    batchSizeL: 21,
    boilTimeMin: 60,
    efficiencyPercent: 71,
    fermentationTempC: 20,
    carbonationGL: 4.9,
    description: 'Saftiges Neuseeland-NEIPA mit Mojito-Limette, Stachelbeere, Pink Grapefruit und weißem Pfirsich durch Riwaka & Motueka.',
    notes: 'Perfekt für dein weiches Roetgen-Wasser: ~4,5 g CaCl2 + 1,5 g Braugips auf 28 L geben für maximale Cremigkeit.',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 4.3, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 0.95, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'Weizenmalz hell', amountKg: 0.7, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f4', name: 'CaraPils', amountKg: 0.2, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Motueka', amountGrams: 55, alphaAcid: 7.2, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h2', name: 'Riwaka', amountGrams: 55, alphaAcid: 5.5, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h3', name: 'Motueka', amountGrams: 75, alphaAcid: 7.2, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h4', name: 'Riwaka', amountGrams: 85, alphaAcid: 5.5, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Verdant IPA', lab: 'Lallemand', attenuation: 78, amount: '2 Päckchen', tempMinC: 18, tempMaxC: 23, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 67, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-20T11:00:00Z',
    updatedAt: '2026-11-20T11:00:00Z'
  },
  {
    id: 'rec-pliny-dipa-g30',
    name: 'Pliny the Elder Stil West Coast DIPA',
    styleId: '22A',
    styleName: 'Double IPA',
    author: 'Russian River Inspiriert (G30 Edition)',
    source: 'Erweiterte Craft-Bibliothek',
    imageUrl: logo('hop-cone'),
    tags: ['IPA', 'Double IPA', 'West Coast', 'Kult'],
    batchSizeL: 20,
    boilTimeMin: 75,
    efficiencyPercent: 70,
    fermentationTempC: 19,
    carbonationGL: 5.0,
    description: 'Die weltweit berühmteste West Coast Double IPA: kristallklar, knochentrocken, harzig-kiefrig und voller Zitrus-Power.',
    notes: 'Hohes Sulfat-Verhältnis (Braugips!) betont die knackige Bittere. Doppelte Kalthopfung mit Columbus, Centennial & Simcoe.',
    waterTargetProfileId: 'westcoast-ipa',
    fermentables: [
      { id: 'f1', name: 'Pale Ale Malz', amountKg: 5.7, ebc: 6, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'CaraPils', amountKg: 0.35, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' },
      { id: 'f3', name: 'CaraAmber (Crystal 45L)', amountKg: 0.15, ebc: 70, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Dextrose (Koch-Ende)', amountKg: 0.4, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Columbus (CTZ)', amountGrams: 55, alphaAcid: 14.5, timeMinutes: 75, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Columbus (CTZ)', amountGrams: 25, alphaAcid: 14.5, timeMinutes: 45, use: 'Kochen', form: 'Pellet' },
      { id: 'h3', name: 'Simcoe', amountGrams: 28, alphaAcid: 13.0, timeMinutes: 30, use: 'Kochen', form: 'Pellet' },
      { id: 'h4', name: 'Centennial', amountGrams: 35, alphaAcid: 9.8, timeMinutes: 15, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 85 },
      { id: 'h5', name: 'Simcoe', amountGrams: 55, alphaAcid: 13.0, timeMinutes: 15, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 85 },
      { id: 'h6', name: 'Columbus (CTZ)', amountGrams: 40, alphaAcid: 14.5, timeMinutes: 5, use: 'Stopfen', form: 'Pellet' },
      { id: 'h7', name: 'Centennial', amountGrams: 40, alphaAcid: 9.8, timeMinutes: 5, use: 'Stopfen', form: 'Pellet' },
      { id: 'h8', name: 'Simcoe', amountGrams: 40, alphaAcid: 13.0, timeMinutes: 5, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle US-05', lab: 'Fermentis', attenuation: 82, amount: '2 Päckchen (23 g)', tempMinC: 18, tempMaxC: 21, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Trocken)', tempC: 65, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Irish Moss', amount: '4 g', use: 'Kochen', time: '10 min vor Kochende' }
    ],
    createdAt: '2026-11-20T12:00:00Z',
    updatedAt: '2026-11-20T12:00:00Z'
  },
  {
    id: 'rec-cold-ipa-g30',
    name: 'Crispy NZ Cold IPA (Trendstil)',
    styleId: '21A',
    styleName: 'American IPA (West Coast)',
    author: 'Brewchain Modern Craft',
    source: 'Erweiterte Craft-Bibliothek',
    imageUrl: logo('hop-cone'),
    tags: ['IPA', 'Cold IPA', 'Lagerhefe', 'Crispy'],
    batchSizeL: 22,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 16,
    carbonationGL: 5.3,
    description: 'Ultrakracher moderner Craft-Stil: Pilsner + Reisflocken, sauber vergoren mit W-34/70 Lagerhefe bei 16 °C und massiver Riwaka/Citra-Hopfung.',
    notes: 'Lagerhefe W-34/70 bei 16 °C gärt blitzsauber und extrem trocken – der Hopfen strahlt wie auf einer weißen Leinwand!',
    waterTargetProfileId: 'westcoast-ipa',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 4.2, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Reisflocken', amountKg: 1.0, ebc: 1.5, yieldPercent: 79, type: 'Flocken' },
      { id: 'f3', name: 'Wiener Malz', amountKg: 0.45, ebc: 8, yieldPercent: 80, type: 'Basismalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 18, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Citra', amountGrams: 40, alphaAcid: 12.5, timeMinutes: 20, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 78 },
      { id: 'h3', name: 'Motueka', amountGrams: 40, alphaAcid: 7.2, timeMinutes: 20, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 78 },
      { id: 'h4', name: 'Riwaka', amountGrams: 50, alphaAcid: 5.5, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h5', name: 'Citra', amountGrams: 50, alphaAcid: 12.5, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 84, amount: '2 Päckchen', tempMinC: 14, tempMaxC: 18, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Sehr trocken)', tempC: 64, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '200 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-20T13:00:00Z',
    updatedAt: '2026-11-20T13:00:00Z'
  },
  {
    id: 'rec-kellerbier-g30',
    name: 'Fränkisches Helles Kellerbier (Zwickl)',
    styleId: '4A',
    styleName: 'Münchner Helles',
    author: 'MMuM-Community Inspiriert',
    source: 'Erweiterte Klassiker-Bibliothek',
    imageUrl: logo('bavaria-lager'),
    tags: ['Lager', 'Kellerbier', 'MMuM', 'Franken'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 4.8,
    description: 'Naturtrübes, herrlich süffiges fränkisches Landbier mit feiner Malzblume, stabilem Schaum und würziger Vorderwürzehopfung.',
    notes: 'Klassisch leicht moderat karbonisiert (4,6–4,9 g/L CO2) – schmeckt schon nach 3 Wochen Kaltlagerung hervorragend!',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 3.6, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Wiener Malz', amountKg: 1.0, ebc: 8, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'Weizenmalz hell', amountKg: 0.4, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f4', name: 'CaraMünch I', amountKg: 0.15, ebc: 90, yieldPercent: 74, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Perle', amountGrams: 22, alphaAcid: 7.2, timeMinutes: 60, use: 'Vorderwürze', form: 'Pellet' },
      { id: 'h2', name: 'Saazer (Žatecký)', amountGrams: 28, alphaAcid: 3.6, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 80, amount: '2 Päckchen', tempMinC: 9, tempMaxC: 14, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Eiweißrast', tempC: 55, durationMin: 10 },
      { id: 'm2', name: 'Maltoserast', tempC: 63, durationMin: 35 },
      { id: 'm3', name: 'Verzuckerungsrast', tempC: 72, durationMin: 25 },
      { id: 'm4', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-21T10:00:00Z',
    updatedAt: '2026-11-21T10:00:00Z'
  },
  {
    id: 'rec-schwarzbier-g30',
    name: 'Schwarze Seele – Deutsches Schwarzbier',
    styleId: '8B',
    styleName: 'Deutsches Schwarzbier',
    author: 'MMuM-Community Inspiriert',
    source: 'Erweiterte Klassiker-Bibliothek',
    imageUrl: logo('dark-stout'),
    tags: ['Lager', 'Schwarzbier', 'Dunkel', 'MMuM'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 5.0,
    description: 'Tiefschwarzes, dennoch schlankes und erfrischendes untergäriges Lager mit feiner Kaffeenote und null Röstschärfe.',
    notes: 'Profi-Tipp: Carafa Spezial II erst bei der 72 °C Verzuckerungsrast (oder zum Abmaischen) zugeben – gibt tiefe Farbe ohne bittere Asche!',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 3.1, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Münchner Malz Typ II', amountKg: 1.6, ebc: 23, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'CaraMünch II', amountKg: 0.25, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Carafa Spezial II (entspelzt)', amountKg: 0.24, ebc: 1150, yieldPercent: 65, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Perle', amountGrams: 26, alphaAcid: 7.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Mittelfrüh', amountGrams: 18, alphaAcid: 4.2, timeMinutes: 10, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 81, amount: '2 Päckchen', tempMinC: 9, tempMaxC: 14, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast', tempC: 63, durationMin: 35 },
      { id: 'm2', name: 'Verzuckerungsrast (+ Carafa)', tempC: 72, durationMin: 25 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-21T11:00:00Z',
    updatedAt: '2026-11-21T11:00:00Z'
  },
  {
    id: 'rec-doppelbock-g30',
    name: 'Bayerischer Dunkler Doppelbock',
    styleId: '9A',
    styleName: 'Doppelbock',
    author: 'MMuM-Community Inspiriert (Salvator-Stil)',
    source: 'Erweiterte Klassiker-Bibliothek',
    imageUrl: logo('dark-stout'),
    tags: ['Lager', 'Bock', 'Dunkel', 'Stark', 'Winter'],
    batchSizeL: 20,
    boilTimeMin: 75,
    efficiencyPercent: 69,
    fermentationTempC: 10,
    carbonationGL: 4.8,
    description: 'Flüssiges Brot der bayerischen Mönche: tief kastanienbraun, wärmend mit 7,8 % ABV, vollmundigem Toffee-, Brotrinden- & Trockenfrucht-Aroma.',
    notes: 'Bei 18 °P unbedingt ausreichend vitale Hefe (3 Päckchen W-34/70 oder frische Erntehefe!) anstellen und 6–8 Wochen kalt reifen.',
    waterTargetProfileId: 'stout',
    fermentables: [
      { id: 'f1', name: 'Münchner Malz Typ II', amountKg: 4.2, ebc: 23, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f2', name: 'Pilsner Malz', amountKg: 1.9, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f3', name: 'CaraMünch II', amountKg: 0.55, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Melanoidinmalz', amountKg: 0.3, ebc: 70, yieldPercent: 78, type: 'Spezialmalz' },
      { id: 'f5', name: 'Carafa Spezial II', amountKg: 0.08, ebc: 1150, yieldPercent: 65, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 18, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Saphir', amountGrams: 20, alphaAcid: 3.8, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70 / S-23', lab: 'Fermentis', attenuation: 78, amount: '3 Päckchen', tempMinC: 9, tempMaxC: 13, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast', tempC: 63, durationMin: 30 },
      { id: 'm2', name: 'Verzuckerungsrast (Vollmundig)', tempC: 72, durationMin: 35 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-21T12:00:00Z',
    updatedAt: '2026-11-21T12:00:00Z'
  },
  {
    id: 'rec-dunkelweizen-g30',
    name: 'Bayerisches Dunkles Weißbier',
    styleId: '10B',
    styleName: 'Dunkles Weißbier',
    author: 'Brewchain Bibliothek',
    source: 'Erweiterte Klassiker-Bibliothek',
    imageUrl: logo('wheat-gold'),
    tags: ['Weizen', 'Dunkel', 'Klassiker'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 20,
    carbonationGL: 6.4,
    description: 'Kastanienbraunes, samtiges Hefeweizen – vereint klassische Bananen- & Nelken-Hefenoten mit warmem Karamell & geröstetem Brot.',
    notes: 'Reisspelzen (250 g) für den Grainfather G30 mit einmaischen!',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Weizenmalz dunkel', amountKg: 2.9, ebc: 17, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Münchner Malz Typ II', amountKg: 1.7, ebc: 23, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'CaraWheat / CaraMünch II', amountKg: 0.35, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Carafa Spezial II', amountKg: 0.08, ebc: 1150, yieldPercent: 65, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Tradition', amountGrams: 18, alphaAcid: 5.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Munich Classic / Wyeast 3068', lab: 'Lallemand / Wyeast', attenuation: 77, amount: '1 Päckchen', tempMinC: 18, tempMaxC: 23, type: 'Weizen' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Ferulasäurerast', tempC: 45, durationMin: 15 },
      { id: 'm2', name: 'Maltoserast', tempC: 63, durationMin: 30 },
      { id: 'm3', name: 'Verzuckerungsrast', tempC: 72, durationMin: 25 },
      { id: 'm4', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-21T13:00:00Z',
    updatedAt: '2026-11-21T13:00:00Z'
  },
  {
    id: 'rec-vienna-lager-g30',
    name: 'Alt-Wiener Bernstein-Lager',
    styleId: '7A',
    styleName: 'Wiener Lager',
    author: 'Brewchain Bibliothek',
    source: 'Erweiterte Klassiker-Bibliothek',
    imageUrl: logo('bavaria-lager'),
    tags: ['Lager', 'Wiener Lager', 'Klassiker'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 5.0,
    description: 'Leuchtend kupfer-bernsteinfarbenes Lager mit eleganter Toast-Malznote, sauberem Körper und trocken-ausgewogenem Edelhopfen-Finish.',
    notes: 'Ein echter Allrounder – süffig wie ein Helles, aber aromatischer durch 75 % Wiener Malz.',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Wiener Malz (Weyermann)', amountKg: 3.9, ebc: 8, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f2', name: 'Münchner Malz Typ I', amountKg: 0.85, ebc: 15, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'CaraAmber', amountKg: 0.25, ebc: 70, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Carafa Spezial I', amountKg: 0.04, ebc: 900, yieldPercent: 65, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Tradition', amountGrams: 28, alphaAcid: 5.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Saazer (Žatecký)', amountGrams: 25, alphaAcid: 3.6, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 81, amount: '2 Päckchen', tempMinC: 9, tempMaxC: 14, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast', tempC: 63, durationMin: 35 },
      { id: 'm2', name: 'Verzuckerungsrast', tempC: 72, durationMin: 25 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-21T14:00:00Z',
    updatedAt: '2026-11-21T14:00:00Z'
  },
  {
    id: 'rec-rauchbier-g30',
    name: 'Bamberger Buchenholz-Rauchbier',
    styleId: '32A',
    styleName: 'Rauchbier (Märzen)',
    author: 'Brewchain Franken Spezial',
    source: 'Erweiterte Klassiker-Bibliothek',
    imageUrl: logo('dark-stout'),
    tags: ['Lager', 'Rauchbier', 'Franken', 'Spezial'],
    batchSizeL: 22,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 4.9,
    description: 'Authentisches fränkisches Rauch-Märzen mit 45 % Weyermann Buchenholz-Rauchmalz – harmonisch rauchig wie Schlenkerla-Einstieg.',
    notes: 'Wer es noch kräftiger mag, kann das Buchenholz-Rauchmalz bis auf 70 % hochdrehen. Passt genial zu Gegrilltem!',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Weyermann Buchenholz-Rauchmalz', amountKg: 2.5, ebc: 6, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f2', name: 'Münchner Malz Typ II', amountKg: 2.3, ebc: 23, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'CaraMünch II', amountKg: 0.35, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Carafa Spezial II', amountKg: 0.06, ebc: 1150, yieldPercent: 65, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Tradition', amountGrams: 30, alphaAcid: 5.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Mittelfrüh', amountGrams: 15, alphaAcid: 4.2, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 80, amount: '2 Päckchen', tempMinC: 9, tempMaxC: 14, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast', tempC: 63, durationMin: 35 },
      { id: 'm2', name: 'Verzuckerungsrast', tempC: 72, durationMin: 25 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-21T15:00:00Z',
    updatedAt: '2026-11-21T15:00:00Z'
  },
  {
    id: 'rec-saison-dupont-g30',
    name: 'Belgisches Saison Dupont-Stil',
    styleId: '25B',
    styleName: 'Belgisches Saison',
    author: 'Farmhouse Klassiker (G30 Edition)',
    source: 'Erweiterte Craft-Bibliothek',
    imageUrl: logo('belgian-crown'),
    tags: ['Belgisch', 'Saison', 'Sommer', 'Spezial'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 24,
    carbonationGL: 6.2,
    description: 'Goldenes, pfeffrig-würziges, knochentrockenes belgisches Farmhouse Ale mit spritziger Kohlensäure und frischem Limetten-Twist.',
    notes: 'Die Belle Saison Hefe liebt Wärme (22–26 °C) – perfekt im Hochsommer ohne Gärkühlschrank!',
    waterTargetProfileId: 'pilsner',
    fermentables: [
      { id: 'f1', name: 'Belgisches Pilsner Malz', amountKg: 4.7, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Wiener Malz', amountKg: 0.4, ebc: 8, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'Weizenmalz hell', amountKg: 0.35, ebc: 4, yieldPercent: 82, type: 'Basismalz' }
    ],
    hops: [
      { id: 'h1', name: 'East Kent Goldings', amountGrams: 35, alphaAcid: 5.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Styrian Goldings', amountGrams: 25, alphaAcid: 4.5, timeMinutes: 15, use: 'Kochen', form: 'Pellet' },
      { id: 'h3', name: 'Motueka', amountGrams: 25, alphaAcid: 7.2, timeMinutes: 5, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Belle Saison', lab: 'Lallemand', attenuation: 89, amount: '1 Päckchen (11 g)', tempMinC: 18, tempMaxC: 28, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Trocken)', tempC: 64, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-22T10:00:00Z',
    updatedAt: '2026-11-22T10:00:00Z'
  },
  {
    id: 'rec-english-esb-g30',
    name: 'London Pub Extra Special Bitter (ESB)',
    styleId: '11C',
    styleName: 'Strong Bitter / ESB',
    author: 'British Craft Klassiker',
    source: 'Erweiterte Klassiker-Bibliothek',
    imageUrl: logo('hop-cone'),
    tags: ['Ale', 'ESB', 'Britisch', 'Klassiker'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 19,
    carbonationGL: 4.2,
    description: 'Harmonisches britisches Pub-Ale voller Keks-, Karamell- & Orangenmarmeladen-Noten aus Maris Otter, Crystal und East Kent Goldings.',
    notes: 'Authentisch eher niedrig karbonisieren (4,0–4,3 g/L CO2) und nicht eiskalt (8–10 °C) trinken!',
    waterTargetProfileId: 'westcoast-ipa',
    fermentables: [
      { id: 'f1', name: 'Maris Otter Pale Ale Malz', amountKg: 4.9, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Crystal 60L / CaraAmber', amountKg: 0.45, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f3', name: 'Biscuit / Victory Malz', amountKg: 0.15, ebc: 50, yieldPercent: 76, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Target / Challenger', amountGrams: 24, alphaAcid: 8.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'East Kent Goldings', amountGrams: 28, alphaAcid: 5.2, timeMinutes: 15, use: 'Kochen', form: 'Pellet' },
      { id: 'h3', name: 'Fuggle', amountGrams: 25, alphaAcid: 4.5, timeMinutes: 5, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle S-04 / Lallemand ESB', lab: 'Fermentis / Lallemand', attenuation: 75, amount: '1 Päckchen', tempMinC: 17, tempMaxC: 21, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 67, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-22T11:00:00Z',
    updatedAt: '2026-11-22T11:00:00Z'
  },
  {
    id: 'rec-baltic-porter-g30',
    name: 'Ostsee Imperial Baltic Porter',
    styleId: '9C',
    styleName: 'Baltic Porter',
    author: 'Brewchain Winter Edition',
    source: 'Erweiterte Craft-Bibliothek',
    imageUrl: logo('dark-stout'),
    tags: ['Lager', 'Porter', 'Dunkel', 'Stark', 'Winter'],
    batchSizeL: 20,
    boilTimeMin: 75,
    efficiencyPercent: 69,
    fermentationTempC: 10,
    carbonationGL: 4.8,
    description: 'Seidiges, tiefschwarzes untergäriges Starkbier (7,7 %) mit Zartbitterschokolade, Trockenpflaume, Toffee und samtigem Abgang.',
    notes: 'Reift fantastisch über 2–6 Monate! Im G30 mit weichem Wasser 2 g Natron zur Maische geben, damit der pH stabil bei ~5,4 bleibt.',
    waterTargetProfileId: 'stout',
    fermentables: [
      { id: 'f1', name: 'Münchner Malz Typ I', amountKg: 3.8, ebc: 15, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f2', name: 'Pilsner Malz', amountKg: 2.0, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f3', name: 'CaraMünch II', amountKg: 0.5, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Special B', amountKg: 0.25, ebc: 300, yieldPercent: 72, type: 'Spezialmalz' },
      { id: 'f5', name: 'Chocolate Malt / Carafa Spezial II', amountKg: 0.35, ebc: 950, yieldPercent: 66, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 22, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Lubelski / Saazer', amountGrams: 25, alphaAcid: 4.0, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 79, amount: '3 Päckchen', tempMinC: 9, tempMaxC: 13, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 67, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-22T12:00:00Z',
    updatedAt: '2026-11-22T12:00:00Z'
  },
  {
    id: 'rec-berliner-weisse-g30',
    name: 'Himbeer Berliner Weisse (Philly Sour)',
    styleId: '23A',
    styleName: 'Berliner Weisse',
    author: 'Brewchain Sommer-Sour',
    source: 'Erweiterte Craft-Bibliothek',
    imageUrl: logo('belgian-crown'),
    tags: ['Weizen', 'Sour', 'Sommer', 'Spezial', 'Frucht'],
    batchSizeL: 23,
    boilTimeMin: 30,
    efficiencyPercent: 72,
    fermentationTempC: 22,
    carbonationGL: 6.0,
    description: 'Leuchtend pinkes, spritzig-frisches Sommer-Sauerbier mit nur 3,9 % ABV – super einfach im G30 dank Lallemand Philly Sour Hefe!',
    notes: 'Kein kompliziertes Kettle-Souring nötig! Philly Sour produziert Milchsäure und Alkohol in einem Schritt. 1,5 kg tiefgekühlte Himbeeren (aufgetaut) an Tag 4 zugeben.',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 1.9, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Weizenmalz hell', amountKg: 1.8, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f3', name: 'Dextrose (fördert Säurebildung)', amountKg: 0.2, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Mittelfrüh', amountGrams: 10, alphaAcid: 4.2, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Philly Sour', lab: 'Lallemand', attenuation: 80, amount: '2 Päckchen (22 g)', tempMinC: 20, tempMaxC: 25, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 65, durationMin: 50 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '200 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Himbeeren (TK, aufgetaut)', amount: '1,5 kg', use: 'Gärung', time: 'An Tag 4 (Nachgärung)' }
    ],
    createdAt: '2026-11-22T13:00:00Z',
    updatedAt: '2026-11-22T13:00:00Z'
  },

  // ===================== SMOOTHIE / PASTRY SOUR (OMNIPOLLO BIANCA STIL) =====================
  {
    id: 'rec-bianca-mango-lassi-g30',
    name: 'Omnipollo Bianca – Mango Lassi Gose Stil',
    styleId: '27S',
    styleName: 'Smoothie / Pastry Sour (Lassi Gose)',
    author: 'Omnipollo Bianca Inspiriert (G30 Edition)',
    source: 'Smoothie Sour Kollektion',
    imageUrl: logo('smoothie-sour'),
    tags: ['Smoothie Sour', 'Sour', 'Omnipollo', 'Bianca', 'Gose', 'Mango'],
    batchSizeL: 20,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 21,
    carbonationGL: 5.2,
    description: 'Der weltberühmte Omnipollo-Bianca-Klassiker: dickflüssig-cremige Mango-Lassi-Gose mit Laktose, einer Prise Meersalz, Vanille und 2 kg reifem Mango-Püree.',
    notes: 'Säuerung super einfach mit 2x Lallemand Philly Sour (220 g Dextrose im Kochkessel steigert die Milchsäure!) ODER klassisch als Kettle Sour (pH 3,4 mit Lactobacillus + US-05). Laktose & Meersalz 15 min vor Kochende zugeben. Mango-Püree & Vanilleschote nach der Hauptgärung geben. WICHTIG bei Smoothie Sours: Entweder im Keg kalt lagern ODER vor Flaschenabfüllung stabilisieren/pasteurisieren (sonst Flaschenbomben-Gefahr durch Restfruchtzucker)!',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 2.3, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Weizenmalz hell', amountKg: 1.45, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f3', name: 'Haferflocken (zart)', amountKg: 0.6, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f4', name: 'CaraPils', amountKg: 0.25, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' },
      { id: 'f5', name: 'Laktose / Milchzucker (15 min Kochen)', amountKg: 0.45, ebc: 0, yieldPercent: 76, type: 'Zucker' },
      { id: 'f6', name: 'Dextrose (Säure-Boost für Philly Sour)', amountKg: 0.22, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Mittelfrüh / Saazer', amountGrams: 12, alphaAcid: 4.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Philly Sour (oder Kettle Sour + US-05)', lab: 'Lallemand', attenuation: 72, amount: '2 Päckchen (22 g)', tempMinC: 20, tempMaxC: 24, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Cremiger Körper)', tempC: 68, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen (G30 Läuterhilfe)', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Meersalz (unjodiert)', amount: '14 g', use: 'Kochen', time: '10 min vor Kochende' },
      { id: 'mi3', name: 'Koriandersamen (leicht gemörsert)', amount: '8 g', use: 'Kochen', time: '10 min vor Kochende' },
      { id: 'mi4', name: 'Mango-Fruchtpüree (aseptisch / pasteurisiert)', amount: '2,0 kg', use: 'Gärung', time: 'Nach Hauptgärung (Tag 7)' },
      { id: 'mi5', name: 'Bourbon-Vanilleschote (aufgekratzt)', amount: '1 Stk', use: 'Gärung', time: 'Mit dem Mango-Püree' }
    ],
    createdAt: '2026-11-27T20:00:00Z',
    updatedAt: '2026-11-27T20:00:00Z'
  },
  {
    id: 'rec-bianca-blueberry-pancake-g30',
    name: 'Omnipollo Bianca – Blueberry Maple Pancake Lassi Gose',
    styleId: '27S',
    styleName: 'Smoothie / Pastry Sour (Lassi Gose)',
    author: 'Omnipollo Bianca Inspiriert (G30 Edition)',
    source: 'Smoothie Sour Kollektion',
    imageUrl: logo('smoothie-sour'),
    tags: ['Smoothie Sour', 'Sour', 'Omnipollo', 'Bianca', 'Blueberry', 'Pastry'],
    batchSizeL: 20,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 21,
    carbonationGL: 5.0,
    description: 'Tiefviolettes Kult-Pastry-Sour wie Blaubeer-Pfannkuchen mit Ahornsirup, Bourbon-Vanille, Laktose und feiner Gose-Salznote.',
    notes: 'Ahornsirup (dunkler Grade A) erst zusammen mit dem Blaubeer-Püree nach der Hauptgärung zugeben, damit das Ahorn-Aroma nicht ausgegast wird. WICHTIG: Bei unvergorenem Restpüree im Keg eiskalt lagern oder vor Abfüllung stabilisieren!',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 2.3, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Weizenmalz hell', amountKg: 1.4, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f3', name: 'Haferflocken', amountKg: 0.65, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f4', name: 'Biscuit / Victory Malz (Pancake-Note)', amountKg: 0.2, ebc: 50, yieldPercent: 75, type: 'Spezialmalz' },
      { id: 'f5', name: 'Laktose / Milchzucker (15 min Kochen)', amountKg: 0.5, ebc: 0, yieldPercent: 76, type: 'Zucker' },
      { id: 'f6', name: 'Dextrose', amountKg: 0.2, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Mittelfrüh', amountGrams: 10, alphaAcid: 4.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Philly Sour (oder Kettle Sour + US-05)', lab: 'Lallemand', attenuation: 71, amount: '2 Päckchen (22 g)', tempMinC: 20, tempMaxC: 24, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Vollmundig)', tempC: 68, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Meersalz', amount: '14 g', use: 'Kochen', time: '10 min vor Kochende' },
      { id: 'mi3', name: 'Heidelbeer-/Blaubeerpüree', amount: '1,8 kg', use: 'Gärung', time: 'Nach Hauptgärung (Tag 7)' },
      { id: 'mi4', name: 'Dunkler Ahornsirup (echt)', amount: '250 ml', use: 'Gärung', time: 'Nach Hauptgärung / Kaltseite' },
      { id: 'mi5', name: 'Bourbon-Vanilleschoten', amount: '2 Stk', use: 'Gärung', time: 'Nach Hauptgärung' }
    ],
    createdAt: '2026-11-27T20:05:00Z',
    updatedAt: '2026-11-27T20:05:00Z'
  },
  {
    id: 'rec-smoothie-pina-colada-g30',
    name: 'Piña Colada Tropical Smoothie Sour',
    styleId: '27S',
    styleName: 'Smoothie / Pastry Sour (Lassi Gose)',
    author: 'Brewchain Smoothie Sour Kollektion',
    source: 'Smoothie Sour Kollektion',
    imageUrl: logo('smoothie-sour'),
    tags: ['Smoothie Sour', 'Sour', 'Ananas', 'Kokos', 'Sommer'],
    batchSizeL: 20,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 21,
    carbonationGL: 5.2,
    description: 'Sonnengelbes Urlaubs-Smoothie-Sour vollgepackt mit süß-säuerlicher Ananas, gerösteter Kokosnuss, Laktose und cremiger Vanille.',
    notes: 'Kokoschips (ungesüßt!) vorab bei 160 °C im Backofen 6–8 min goldbraun rösten und auf Küchenpapier entfetten, dann im Hopfenbeutel in die Nachgärung geben – schont den Schaum!',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 2.35, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Weizenmalz hell', amountKg: 1.4, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f3', name: 'Haferflocken', amountKg: 0.65, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f4', name: 'Laktose / Milchzucker', amountKg: 0.45, ebc: 0, yieldPercent: 76, type: 'Zucker' },
      { id: 'f5', name: 'Dextrose', amountKg: 0.22, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Sabro (Kokos-Touch)', amountGrams: 10, alphaAcid: 14.0, timeMinutes: 15, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Philly Sour', lab: 'Lallemand', attenuation: 72, amount: '2 Päckchen (22 g)', tempMinC: 20, tempMaxC: 24, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 68, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Meersalz', amount: '10 g', use: 'Kochen', time: '10 min vor Kochende' },
      { id: 'mi3', name: 'Ananaspüree (aseptisch)', amount: '2,0 kg', use: 'Gärung', time: 'Nach Hauptgärung (Tag 7)' },
      { id: 'mi4', name: 'Kokoschips (geröstet, ungesüßt)', amount: '300 g', use: 'Gärung', time: '3–4 Tage im Hopfenbeutel' },
      { id: 'mi5', name: 'Bourbon-Vanilleschote', amount: '1 Stk', use: 'Gärung', time: 'Nach Hauptgärung' }
    ],
    createdAt: '2026-11-27T20:10:00Z',
    updatedAt: '2026-11-27T20:10:00Z'
  },
  {
    id: 'rec-smoothie-maracuja-guave-g30',
    name: 'Maracuja-Guave-Pfirsich Smoothie Sour',
    styleId: '27S',
    styleName: 'Smoothie / Pastry Sour (Lassi Gose)',
    author: 'Brewchain Smoothie Sour Kollektion',
    source: 'Smoothie Sour Kollektion',
    imageUrl: logo('smoothie-sour'),
    tags: ['Smoothie Sour', 'Sour', 'Maracuja', 'Guave', 'Tropisch'],
    batchSizeL: 20,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 21,
    carbonationGL: 5.3,
    description: 'Fruchtsaft-Explosion aus spritziger Maracuja, exotischer pinker Guave und samtigem Pfirsich auf seidiger Hafer-Weizen-Laktose-Basis.',
    notes: 'Maracuja bringt viel natürliche Eigensäure mit – deshalb Dextrose auf 150 g begrenzen, damit die Balance zwischen Süße und Säure perfekt bleibt!',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 2.3, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Weizenmalz hell', amountKg: 1.4, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f3', name: 'Haferflocken', amountKg: 0.7, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f4', name: 'Laktose / Milchzucker', amountKg: 0.5, ebc: 0, yieldPercent: 76, type: 'Zucker' },
      { id: 'f5', name: 'Dextrose', amountKg: 0.15, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Mittelfrüh', amountGrams: 10, alphaAcid: 4.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Philly Sour', lab: 'Lallemand', attenuation: 71, amount: '2 Päckchen (22 g)', tempMinC: 20, tempMaxC: 24, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 68, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Meersalz', amount: '12 g', use: 'Kochen', time: '10 min vor Kochende' },
      { id: 'mi3', name: 'Maracuja-Püree', amount: '1,0 kg', use: 'Gärung', time: 'Nach Hauptgärung (Tag 7)' },
      { id: 'mi4', name: 'Pink Guave- & Pfirsichpüree', amount: '1,2 kg', use: 'Gärung', time: 'Nach Hauptgärung (Tag 7)' }
    ],
    createdAt: '2026-11-27T20:15:00Z',
    updatedAt: '2026-11-27T20:15:00Z'
  },
  {
    id: 'rec-smoothie-berry-cheesecake-g30',
    name: 'Himbeer-Erdbeer Cheesecake Pastry Sour',
    styleId: '27S',
    styleName: 'Smoothie / Pastry Sour (Lassi Gose)',
    author: 'Brewchain Smoothie Sour Kollektion',
    source: 'Smoothie Sour Kollektion',
    imageUrl: logo('smoothie-sour'),
    tags: ['Smoothie Sour', 'Sour', 'Pastry', 'Himbeere', 'Erdbeere', 'Cheesecake'],
    batchSizeL: 20,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 21,
    carbonationGL: 5.0,
    description: 'Rubinrotes Dessert-Smoothie-Sour mit satter Himbeer- & Erdbeerfrucht, Keksboden-Aroma durch Biscuit-Malz, Laktose und Vanille.',
    notes: 'Bei Abfüllung ins Keg am besten ein schwimmendes Steigrohr (Floating Dip Tube) nutzen, damit Fruchtfasern nichts verstopfen!',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 2.2, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Weizenmalz hell', amountKg: 1.35, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f3', name: 'Haferflocken', amountKg: 0.65, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f4', name: 'Biscuit / Keksmalz', amountKg: 0.3, ebc: 50, yieldPercent: 75, type: 'Spezialmalz' },
      { id: 'f5', name: 'Laktose / Milchzucker', amountKg: 0.5, ebc: 0, yieldPercent: 76, type: 'Zucker' },
      { id: 'f6', name: 'Dextrose', amountKg: 0.2, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Mittelfrüh', amountGrams: 10, alphaAcid: 4.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Philly Sour', lab: 'Lallemand', attenuation: 71, amount: '2 Päckchen (22 g)', tempMinC: 20, tempMaxC: 24, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 68, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Meersalz', amount: '12 g', use: 'Kochen', time: '10 min vor Kochende' },
      { id: 'mi3', name: 'Himbeerpüree', amount: '1,3 kg', use: 'Gärung', time: 'Nach Hauptgärung (Tag 7)' },
      { id: 'mi4', name: 'Erdbeerpüree', amount: '1,0 kg', use: 'Gärung', time: 'Nach Hauptgärung (Tag 7)' },
      { id: 'mi5', name: 'Bourbon-Vanilleschoten', amount: '2 Stk', use: 'Gärung', time: 'Nach Hauptgärung' }
    ],
    createdAt: '2026-11-27T20:20:00Z',
    updatedAt: '2026-11-27T20:20:00Z'
  },

  // ===================== IMPERIAL & PASTRY STOUTS (LERVIG 3 BEAN / OMNIPOLLO NOA) =====================
  {
    id: 'rec-lervig-3-bean-stout',
    name: 'Lervig 3 Bean Stout Stil (Tonka · Vanille · Kakao)',
    styleId: '20C',
    styleName: 'Imperial / Pastry Stout',
    author: 'Lervig × Way Beer Inspiriert',
    source: 'Imperial & Pastry Stout Kollektion',
    imageUrl: logo('dark-stout'),
    tags: ['Stout', 'Imperial Stout', 'Pastry', 'Lervig', 'Tonka', 'Dunkel'],
    batchSizeL: 16,
    boilTimeMin: 90,
    efficiencyPercent: 65,
    fermentationTempC: 19,
    carbonationGL: 4.3,
    description: 'Legendäres 12 % Imperial Stout mit Tonkabohnen (Marzipan/Mandel/Zimt), Bourbon-Vanille und gerösteten Kakaonibs – tiefschwarz, samtig und wärmend.',
    notes: 'Auf 16 L skaliert, damit die Schüttung (8,4 kg) sicher ins G30-Malzrohr passt! Für den Speidel Braumeister 10L einfach oben auf „Sicher skalieren“ klicken (oder 50 % durch dunkles Malzextrakt ersetzen). Tonkabohnen sparsam dosieren (max. 1–1,5 Bohnen fein reiben) und zusammen mit Kakaonibs & Vanille 4 Tage in etwas Wodka einlegen, dann in die Nachgärung geben. Mind. 2–3 Monate reifen lassen!',
    waterTargetProfileId: 'stout',
    fermentables: [
      { id: 'f1', name: 'Pilsner / Maris Otter Basismalz', amountKg: 5.7, ebc: 4.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Münchner Malz Typ II', amountKg: 1.0, ebc: 23, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'Haferflocken (zart)', amountKg: 0.5, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f4', name: 'CaraAmber / Crystal 60L', amountKg: 0.35, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f5', name: 'Special B', amountKg: 0.35, ebc: 300, yieldPercent: 72, type: 'Spezialmalz' },
      { id: 'f6', name: 'Chocolate Malt', amountKg: 0.28, ebc: 900, yieldPercent: 68, type: 'Spezialmalz' },
      { id: 'f7', name: 'Carafa Spezial III (entspelzt)', amountKg: 0.25, ebc: 1300, yieldPercent: 65, type: 'Spezialmalz' },
      { id: 'f8', name: 'Brauner Rohrzucker / Dextrose (Koch-Ende)', amountKg: 0.4, ebc: 15, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 30, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle US-05 / Lallemand Nottingham', lab: 'Fermentis / Lallemand', attenuation: 77, amount: '3 Päckchen (34 g) + Hefenährsalz', tempMinC: 18, tempMaxC: 21, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Vollmundig)', tempC: 68, durationMin: 70 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Hefenährsalz', amount: '4 g', use: 'Kochen', time: '10 min vor Kochende' },
      { id: 'mi3', name: 'Kakaonibs (geröstet, in Wodka)', amount: '160 g', use: 'Gärung', time: 'Nachgärung 7–10 Tage' },
      { id: 'mi4', name: 'Bourbon-Vanilleschoten (aufgekratzt)', amount: '3 Stk', use: 'Gärung', time: 'Nachgärung 7–10 Tage' },
      { id: 'mi5', name: 'Tonkabohnen (fein gerieben, max.!)', amount: '1,5 Stk', use: 'Gärung', time: 'Nachgärung 5–7 Tage (abschmecken!)' }
    ],
    createdAt: '2026-11-27T21:05:00Z',
    updatedAt: '2026-11-27T21:05:00Z'
  },
  {
    id: 'rec-omnipollo-noa-stout',
    name: 'Omnipollo Noa – Pecan Mud Cake Stout Stil',
    styleId: '20C',
    styleName: 'Imperial / Pastry Stout',
    author: 'Omnipollo Noa Inspiriert',
    source: 'Imperial & Pastry Stout Kollektion',
    imageUrl: logo('dark-stout'),
    tags: ['Stout', 'Imperial Stout', 'Pastry', 'Omnipollo', 'Noa', 'Pecan', 'Dunkel'],
    batchSizeL: 16,
    boilTimeMin: 75,
    efficiencyPercent: 66,
    fermentationTempC: 19,
    carbonationGL: 4.2,
    description: 'Schwedisches Kult-Dessert-Stout (11 % ABV) wie flüssiger Pekannuss-Schokokuchen: dick, süß-cremig mit Laktose, dunklem Kandissirup, Pecan & Vanille.',
    notes: 'Maische-Temperatur hoch (68–69 °C) halten für ölig-süßen Körper! Pekannüsse bei 160 °C 12 min rösten, gut auf Küchenpapier entfetten (schont den Schaum) oder natürliches Pekannuss-Aroma beim Abfüllen dosieren. Bei unserem weichen Roetgen-Wasser 2–3 g Natron zur Maische geben (pH-Puffer).',
    waterTargetProfileId: 'stout',
    fermentables: [
      { id: 'f1', name: 'Maris Otter Pale Ale Malz', amountKg: 5.1, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 0.6, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'Münchner Malz Typ II', amountKg: 0.45, ebc: 23, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f4', name: 'CaraMünch III / Crystal 120L', amountKg: 0.45, ebc: 150, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f5', name: 'Chocolate Malt', amountKg: 0.3, ebc: 900, yieldPercent: 68, type: 'Spezialmalz' },
      { id: 'f6', name: 'Special B', amountKg: 0.22, ebc: 300, yieldPercent: 72, type: 'Spezialmalz' },
      { id: 'f7', name: 'Carafa Spezial III', amountKg: 0.22, ebc: 1300, yieldPercent: 65, type: 'Spezialmalz' },
      { id: 'f8', name: 'Laktose / Milchzucker (15 min Kochen)', amountKg: 0.45, ebc: 0, yieldPercent: 76, type: 'Zucker' },
      { id: 'f9', name: 'Dunkler Kandissirup / Muscovado-Zucker', amountKg: 0.4, ebc: 120, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 34, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle US-05 / SafAle S-04', lab: 'Fermentis', attenuation: 73, amount: '3 Päckchen + Hefenährsalz', tempMinC: 18, tempMaxC: 21, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Hohe Kombirast (Mud-Cake Körper)', tempC: 69, durationMin: 65 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Pekannüsse (geröstet & entfettet) oder Extrakt', amount: '250 g', use: 'Gärung', time: 'Nachgärung 6 Tage' },
      { id: 'mi3', name: 'Bourbon-Vanilleschoten (in Wodka)', amount: '3 Stk', use: 'Gärung', time: 'Nachgärung 7 Tage' },
      { id: 'mi4', name: 'Kakaonibs (geröstet)', amount: '110 g', use: 'Gärung', time: 'Nachgärung 7 Tage' }
    ],
    createdAt: '2026-11-27T21:10:00Z',
    updatedAt: '2026-11-27T21:10:00Z'
  },
  {
    id: 'rec-kbs-bourbon-coffee-stout',
    name: 'Bourbon Espresso Chocolate Imperial Stout (KBS-Stil)',
    styleId: '20C',
    styleName: 'Imperial / Pastry Stout',
    author: 'Founders KBS Inspiriert',
    source: 'Imperial & Pastry Stout Kollektion',
    imageUrl: logo('dark-stout'),
    tags: ['Stout', 'Imperial Stout', 'Bourbon', 'Kaffee', 'Dunkel'],
    batchSizeL: 17,
    boilTimeMin: 75,
    efficiencyPercent: 67,
    fermentationTempC: 19,
    carbonationGL: 4.4,
    description: 'Kraftvolles 10,5 % Coffee-Chocolate Imperial Stout gereift auf in Bourbon getränkten Eichenholzchips mit frischem Espresso-Cold-Brew.',
    notes: 'Eichenholzchips (Medium Toast) 2 Wochen vorher in gutem Bourbon einlegen. Espresso als kalten Cold-Brew erst beim Abfüllen nach Geschmack zugeben – niemals mitkochen (wird sonst bitter)!',
    waterTargetProfileId: 'stout',
    fermentables: [
      { id: 'f1', name: 'Maris Otter Pale Ale Malz', amountKg: 5.8, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 0.65, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'Chocolate Malt', amountKg: 0.4, ebc: 900, yieldPercent: 68, type: 'Spezialmalz' },
      { id: 'f4', name: 'Röstgerste', amountKg: 0.25, ebc: 1100, yieldPercent: 60, type: 'Spezialmalz' },
      { id: 'f5', name: 'CaraMünch II', amountKg: 0.35, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f6', name: 'Dextrose / Brauner Zucker', amountKg: 0.3, ebc: 10, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Columbus (CTZ)', amountGrams: 38, alphaAcid: 14.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Willamette / Fuggle', amountGrams: 25, alphaAcid: 5.0, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle US-05', lab: 'Fermentis', attenuation: 78, amount: '3 Päckchen', tempMinC: 18, tempMaxC: 21, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 67, durationMin: 65 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Eichenholz-Chips in Bourbon getränkt', amount: '50 g', use: 'Gärung', time: '2–3 Wochen Nachgärung' },
      { id: 'mi2', name: 'Espresso Cold-Brew (frisch)', amount: '300 ml', use: 'Abfüllung', time: 'Beim Abfüllen nach Geschmack' },
      { id: 'mi3', name: 'Kakaonibs (geröstet)', amount: '120 g', use: 'Gärung', time: 'Nachgärung 7 Tage' }
    ],
    createdAt: '2026-11-27T21:15:00Z',
    updatedAt: '2026-11-27T21:15:00Z'
  },
  {
    id: 'rec-coconut-bounty-pastry-stout',
    name: 'Coconut Bounty Pastry Stout (Kokos · Schoko)',
    styleId: '20C',
    styleName: 'Imperial / Pastry Stout',
    author: 'Brewchain Pastry Stout Kollektion',
    source: 'Imperial & Pastry Stout Kollektion',
    imageUrl: logo('dark-stout'),
    tags: ['Stout', 'Imperial Stout', 'Pastry', 'Kokos', 'Schoko', 'Dunkel'],
    batchSizeL: 18,
    boilTimeMin: 75,
    efficiencyPercent: 68,
    fermentationTempC: 19,
    carbonationGL: 4.3,
    description: 'Schokoladen-Kokos-Traum (9,3 % ABV) mit reichlich gerösteten Kokoschips, Laktose, Kakaonibs und Bourbon-Vanille.',
    notes: 'Perfekt auch für den Speidel Braumeister 10L (oben einfach auf „Sicher skalieren“ klicken – dann werden Malze, Hopfen, Kokos & Kakaonibs automatisch perfekt für 10 L umgerechnet!).',
    waterTargetProfileId: 'stout',
    fermentables: [
      { id: 'f1', name: 'Maris Otter Pale Ale Malz', amountKg: 5.1, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 0.6, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'CaraMünch II', amountKg: 0.4, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Chocolate Malt', amountKg: 0.35, ebc: 900, yieldPercent: 68, type: 'Spezialmalz' },
      { id: 'f5', name: 'Carafa Spezial III', amountKg: 0.2, ebc: 1300, yieldPercent: 65, type: 'Spezialmalz' },
      { id: 'f6', name: 'Laktose / Milchzucker', amountKg: 0.45, ebc: 0, yieldPercent: 76, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 30, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle S-04 / US-05', lab: 'Fermentis', attenuation: 75, amount: '2 Päckchen', tempMinC: 18, tempMaxC: 21, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Vollmundig)', tempC: 68, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Kokoschips (geröstet & entfettet)', amount: '350 g', use: 'Gärung', time: 'Nachgärung 4 Tage im Beutel' },
      { id: 'mi2', name: 'Kakaonibs', amount: '120 g', use: 'Gärung', time: 'Nachgärung 7 Tage' },
      { id: 'mi3', name: 'Bourbon-Vanilleschoten', amount: '2 Stk', use: 'Gärung', time: 'Nachgärung 7 Tage' }
    ],
    createdAt: '2026-11-27T21:20:00Z',
    updatedAt: '2026-11-27T21:20:00Z'
  }
];
