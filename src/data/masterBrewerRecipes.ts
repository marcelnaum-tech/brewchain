import { Recipe } from '../types/brewing';
import { BEER_LOGO_PRESETS } from '../lib/imageUtils';

const logo = (id: string) => BEER_LOGO_PRESETS.find((p) => p.id === id)?.dataUrl;

/**
 * 10 weitere Meister-Rezepte aus der Braumeister-Prüfung:
 * Trappisten-Quadrupel, Weizenbock, Münchner Dunkel, Maibock, Irish Red Ale,
 * Böhmisches Dunkel, Milkshake IPA, 0,5 % Alkoholfreies Craft-IPA, Leipziger Gose & Dortmunder Export.
 */
export const MASTER_BREWER_RECIPES: Recipe[] = [
  {
    id: 'rec-westvleteren-quadrupel',
    name: 'Trappisten-Quadrupel (Westvleteren 12 Stil)',
    styleId: '26D',
    styleName: 'Belgisches Dark Strong Ale / Quadrupel',
    author: 'Braumeister-Auswahl (St. Sixtus Inspiriert)',
    source: 'Meister-Rezeptbuch',
    imageUrl: logo('belgian-crown'),
    tags: ['Belgisch', 'Quadrupel', 'Trappist', 'Stark', 'Dunkel'],
    batchSizeL: 19,
    boilTimeMin: 75,
    efficiencyPercent: 70,
    fermentationTempC: 22,
    carbonationGL: 6.2,
    description: 'Eines der berühmtesten Biere der Welt: komplexes 9,8 % Trappisten-Quadrupel mit dunklem belgischem Kandissirup, Trockenfeige, Pflaume und feiner Würze.',
    notes: 'Dunklen Kandissirup (D-180) erst 10 min vor Kochende einrühren. Bei 19 °C anstellen und langsam auf 25 °C steigen lassen. Reift über 6–12 Monate zu absoluter Weltklasse!',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Belgisches Pilsner Malz', amountKg: 5.6, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'CaraMünch II', amountKg: 0.4, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f3', name: 'Biscuit Malz', amountKg: 0.22, ebc: 50, yieldPercent: 76, type: 'Spezialmalz' },
      { id: 'f4', name: 'Special B', amountKg: 0.18, ebc: 300, yieldPercent: 72, type: 'Spezialmalz' },
      { id: 'f5', name: 'Chocolate Malt', amountKg: 0.08, ebc: 900, yieldPercent: 68, type: 'Spezialmalz' },
      { id: 'f6', name: 'Dunkler Belgischer Kandissirup (D-180)', amountKg: 0.85, ebc: 350, yieldPercent: 80, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Brewer’s Gold / Northern Brewer', amountGrams: 26, alphaAcid: 7.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Mittelfrüh', amountGrams: 25, alphaAcid: 4.2, timeMinutes: 30, use: 'Kochen', form: 'Pellet' },
      { id: 'h3', name: 'Styrian Goldings', amountGrams: 25, alphaAcid: 4.5, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Wyeast 3787 Trappist High Gravity / SafBrew BE-256', lab: 'Wyeast / Fermentis', attenuation: 83, amount: '2 Päckchen / Starter', tempMinC: 19, tempMaxC: 26, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast (Trockener Abgang)', tempC: 63, durationMin: 45 },
      { id: 'm2', name: 'Verzuckerungsrast', tempC: 72, durationMin: 20 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-27T22:00:00Z',
    updatedAt: '2026-11-27T22:00:00Z'
  },
  {
    id: 'rec-aventinus-weizenbock',
    name: 'Bayerischer Weizen-Doppelbock (Aventinus Stil)',
    styleId: '10C',
    styleName: 'Weizenbock',
    author: 'Braumeister-Auswahl (Tap 6 Inspiriert)',
    source: 'Meister-Rezeptbuch',
    imageUrl: logo('wheat-gold'),
    tags: ['Weizen', 'Bock', 'Weizenbock', 'Dunkel', 'Stark'],
    batchSizeL: 21,
    boilTimeMin: 75,
    efficiencyPercent: 69,
    fermentationTempC: 18,
    carbonationGL: 6.4,
    description: 'Rubin-mahagonifarbener bayerischer Weizen-Doppelbock (8,1 % ABV) mit reifer Banane, Gewürznelke, dunklen Rosinen und samtigem Malzkörper.',
    notes: 'Wegen >50 % Weizenanteil und hoher Schüttung sind 300 g Reisspelzen im Malzrohr Pflicht! Relativ kühl bei 17–18 °C vergären für edle Harmonie.',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Weizenmalz dunkel', amountKg: 3.9, ebc: 17, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Münchner Malz Typ II', amountKg: 2.9, ebc: 23, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'CaraMünch II', amountKg: 0.3, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Carafa Spezial II', amountKg: 0.1, ebc: 1150, yieldPercent: 65, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Tradition', amountGrams: 24, alphaAcid: 5.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Hersbrucker', amountGrams: 12, alphaAcid: 3.2, timeMinutes: 10, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Wyeast 3068 Weihenstephan / Lallemand Munich Classic', lab: 'Wyeast / Lallemand', attenuation: 78, amount: '2 Päckchen', tempMinC: 17, tempMaxC: 22, type: 'Weizen' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Ferulasäurerast', tempC: 45, durationMin: 15 },
      { id: 'm2', name: 'Maltoserast', tempC: 63, durationMin: 35 },
      { id: 'm3', name: 'Verzuckerungsrast', tempC: 72, durationMin: 25 },
      { id: 'm4', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '300 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-27T22:02:00Z',
    updatedAt: '2026-11-27T22:02:00Z'
  },
  {
    id: 'rec-muenchner-dunkel',
    name: 'Altbayerisches Münchner Dunkel',
    styleId: '8A',
    styleName: 'Münchner Dunkel',
    author: 'Braumeister-Auswahl',
    source: 'Meister-Rezeptbuch',
    imageUrl: logo('dark-stout'),
    tags: ['Lager', 'Dunkel', 'Münchner Dunkel', 'Bayern'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 5.0,
    description: 'Das traditionelle Ur-Bier Münchens: kastanienbraun, herrlich brotig-malzig durch Münchner Malz Typ II & Melanoidin, aber niemals süß oder röstig-scharf.',
    notes: 'Carafa Spezial III sorgt nur für die tiefe Farbe ohne Röstbittere. 4 Wochen kalt lagern.',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Münchner Malz Typ II', amountKg: 3.8, ebc: 23, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f2', name: 'Pilsner Malz', amountKg: 1.0, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f3', name: 'Melanoidinmalz', amountKg: 0.3, ebc: 70, yieldPercent: 78, type: 'Spezialmalz' },
      { id: 'f4', name: 'Carafa Spezial III', amountKg: 0.1, ebc: 1300, yieldPercent: 65, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Perle', amountGrams: 24, alphaAcid: 7.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Mittelfrüh', amountGrams: 15, alphaAcid: 4.2, timeMinutes: 10, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 80, amount: '2 Päckchen', tempMinC: 9, tempMaxC: 14, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast', tempC: 63, durationMin: 30 },
      { id: 'm2', name: 'Verzuckerungsrast', tempC: 72, durationMin: 30 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-27T22:04:00Z',
    updatedAt: '2026-11-27T22:04:00Z'
  },
  {
    id: 'rec-maibock-heller-bock',
    name: 'Frühlings-Maibock (Heller Bock)',
    styleId: '6C',
    styleName: 'Heller Bock / Maibock',
    author: 'Braumeister-Auswahl',
    source: 'Meister-Rezeptbuch',
    imageUrl: logo('bavaria-lager'),
    tags: ['Lager', 'Maibock', 'Bock', 'Stark'],
    batchSizeL: 21,
    boilTimeMin: 70,
    efficiencyPercent: 71,
    fermentationTempC: 10,
    carbonationGL: 5.1,
    description: 'Goldgelber, kräftiger Frühlings-Bock (6,8 % ABV) mit feiner Honig-Malznote und eleganter, spürbarer Hallertauer Edelhopfenblume.',
    notes: 'Im Februar/März brauen, kalt reifen lassen und pünktlich im Mai anstechen!',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 3.3, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Wiener Malz', amountKg: 1.8, ebc: 8, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'Münchner Malz Typ I', amountKg: 1.0, ebc: 15, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f4', name: 'CaraPils', amountKg: 0.2, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 18, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Mittelfrüh', amountGrams: 32, alphaAcid: 4.2, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 81, amount: '2–3 Päckchen', tempMinC: 9, tempMaxC: 14, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast', tempC: 63, durationMin: 35 },
      { id: 'm2', name: 'Verzuckerungsrast', tempC: 72, durationMin: 25 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-27T22:06:00Z',
    updatedAt: '2026-11-27T22:06:00Z'
  },
  {
    id: 'rec-irish-red-ale',
    name: 'Kilkenny-Stil Ruby Irish Red Ale',
    styleId: '15A',
    styleName: 'Irish Red Ale',
    author: 'Braumeister-Auswahl',
    source: 'Meister-Rezeptbuch',
    imageUrl: logo('hop-cone'),
    tags: ['Ale', 'Irish Red', 'Irisch', 'Malzig'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 18,
    carbonationGL: 4.4,
    description: 'Tief rubinrotes, extrem süffiges irisches Pub-Ale mit sanfter Karamell-Toffee-Note und trocken-leicht geröstetem Finish.',
    notes: 'Die exakt 65 g Röstgerste zaubern das leuchtende Rubinrot ins Glas, ohne dass es wie ein Stout schmeckt!',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Maris Otter Pale Ale Malz', amountKg: 4.3, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'CaraAmber / Crystal 60L', amountKg: 0.3, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f3', name: 'Gerstenflocken', amountKg: 0.2, ebc: 3.5, yieldPercent: 76, type: 'Flocken' },
      { id: 'f4', name: 'Röstgerste (für Rubinrot)', amountKg: 0.065, ebc: 1100, yieldPercent: 60, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'East Kent Goldings', amountGrams: 35, alphaAcid: 5.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'East Kent Goldings', amountGrams: 15, alphaAcid: 5.2, timeMinutes: 10, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Nottingham / SafAle S-04', lab: 'Lallemand / Fermentis', attenuation: 78, amount: '1 Päckchen', tempMinC: 16, tempMaxC: 20, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 66, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-27T22:08:00Z',
    updatedAt: '2026-11-27T22:08:00Z'
  },
  {
    id: 'rec-czech-dark-lager',
    name: 'Prager Tmavý Ležák (Böhmisches Dunkel)',
    styleId: '8A',
    styleName: 'Münchner Dunkel',
    author: 'Braumeister-Auswahl (U Fleků Stil)',
    source: 'Meister-Rezeptbuch',
    imageUrl: logo('dark-stout'),
    tags: ['Lager', 'Dunkel', 'Tschechisch'],
    batchSizeL: 23,
    boilTimeMin: 70,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 4.9,
    description: 'Samtiges Prager Dunkelbier wie im traditionsreichen Brauhaus U Fleků: dunkle Schokolade, Karamell und würziger Saazer Hopfen auf weichem Wasser.',
    notes: 'Dein weiches Roetgen-Wasser passt hierfür ohne große Korrektur fast 1:1 wie das Wasser in Böhmen!',
    waterTargetProfileId: 'pilsner',
    fermentables: [
      { id: 'f1', name: 'Böhmisches Pilsner Malz', amountKg: 3.1, ebc: 4, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f2', name: 'Münchner Malz Typ II', amountKg: 1.2, ebc: 23, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'CaraBohemian / CaraMünch II', amountKg: 0.45, ebc: 140, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Carafa Spezial II', amountKg: 0.22, ebc: 1150, yieldPercent: 65, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Saazer (Žatecký)', amountGrams: 45, alphaAcid: 3.6, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Saazer (Žatecký)', amountGrams: 30, alphaAcid: 3.6, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70 / S-23', lab: 'Fermentis', attenuation: 79, amount: '2 Päckchen', tempMinC: 9, tempMaxC: 13, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast', tempC: 63, durationMin: 30 },
      { id: 'm2', name: 'Verzuckerungsrast', tempC: 72, durationMin: 30 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-27T22:10:00Z',
    updatedAt: '2026-11-27T22:10:00Z'
  },
  {
    id: 'rec-mango-milkshake-ipa',
    name: 'Mango-Vanille Milkshake NEIPA',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'Braumeister-Auswahl (Omnipollo × Tired Hands Stil)',
    source: 'Meister-Rezeptbuch',
    imageUrl: logo('neipa-haze'),
    tags: ['NEIPA', 'Hazy', 'Milkshake IPA', 'Mango', 'Laktose'],
    batchSizeL: 21,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 20,
    carbonationGL: 4.8,
    description: 'Cremiges Milkshake NEIPA mit Laktose, echter Bourbon-Vanille, Mango-Püree und geballter Citra-Mosaic-Hopfenfrucht.',
    notes: 'Dank der neuen Laktose-Formel berechnet Brewchain Restextrakt & Alkohol exakt (Laktose bleibt zu 100 % unvergoren). Nach Fruchtzugabe im Keg kalt lagern oder ausgären lassen!',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Golden Promise / Pale Ale Malz', amountKg: 4.2, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Weizenmalz hell', amountKg: 0.75, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f3', name: 'Haferflocken', amountKg: 0.75, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f4', name: 'Laktose / Milchzucker (15 min Kochen)', amountKg: 0.45, ebc: 0, yieldPercent: 76, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Mosaic', amountGrams: 50, alphaAcid: 11.8, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h2', name: 'Citra', amountGrams: 50, alphaAcid: 12.5, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h3', name: 'Citra', amountGrams: 70, alphaAcid: 12.5, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h4', name: 'Mosaic', amountGrams: 70, alphaAcid: 11.8, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Verdant IPA', lab: 'Lallemand', attenuation: 78, amount: '2 Päckchen', tempMinC: 18, tempMaxC: 23, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 67, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Mango-Püree (aseptisch)', amount: '1,2 kg', use: 'Gärung', time: 'An Tag 5 der Gärung' },
      { id: 'mi3', name: 'Bourbon-Vanilleschoten', amount: '2 Stk', use: 'Gärung', time: 'Mit dem Mango-Püree' }
    ],
    createdAt: '2026-11-27T22:12:00Z',
    updatedAt: '2026-11-27T22:12:00Z'
  },
  {
    id: 'rec-alkoholfrei-craft-ipa',
    name: '0,5 % Tropen-Craft-IPA (Alkoholfrei / LA-01)',
    styleId: '18B',
    styleName: 'Alkoholfreies / Micro Craft IPA',
    author: 'Braumeister-Auswahl (SafBrew LA-01)',
    source: 'Meister-Rezeptbuch',
    imageUrl: logo('hop-cone'),
    tags: ['IPA', 'Alkoholfrei', 'Low ABV', 'Sommer'],
    batchSizeL: 22,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 20,
    carbonationGL: 5.2,
    description: 'Volles Zitrus- & Tropenfrucht-IPA mit nur ~0,5 % Alkohol dank hoch eingemaischter Würze (74 °C) und maltose-negativer Spezialhefe SafBrew LA-01!',
    notes: 'SICHERHEITSHINWEIS Braumeister: Würze mit Milchsäure bereits vor Kochende auf pH ~4,3–4,5 absenken (Lebensmittelsicherheit bei wenig Alkohol!). Flaschen nach Karbonisierung zwingend bei 65 °C für 20 min im Wasserbad/Einkocher pasteurisieren oder im Keg bei 2 °C zwangskarbonisieren!',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Pale Ale Malz', amountKg: 1.1, ebc: 6, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 0.3, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'CaraMünch I', amountKg: 0.25, ebc: 90, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'CaraPils', amountKg: 0.25, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Citra', amountGrams: 35, alphaAcid: 12.5, timeMinutes: 20, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h2', name: 'Simcoe', amountGrams: 25, alphaAcid: 13.0, timeMinutes: 20, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h3', name: 'Citra', amountGrams: 45, alphaAcid: 12.5, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' },
      { id: 'h4', name: 'Mosaic', amountGrams: 45, alphaAcid: 11.8, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafBrew LA-01 (maltose-negativ)', lab: 'Fermentis', attenuation: 15, amount: '1 Päckchen', tempMinC: 18, tempMaxC: 22, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Hoch-Kurz-Maische (Wenig Maltose)', tempC: 74, durationMin: 40 },
      { id: 'm2', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Milchsäure 80% (Würze-Ansäuerung auf pH 4,4)', amount: '6 ml', use: 'Kochen', time: '5 min vor Kochende' }
    ],
    createdAt: '2026-11-27T22:14:00Z',
    updatedAt: '2026-11-27T22:14:00Z'
  },
  {
    id: 'rec-leipziger-gose',
    name: 'Traditionelle Leipziger Gose',
    styleId: '23A',
    styleName: 'Gose (Klassisch)',
    author: 'Braumeister-Auswahl',
    source: 'Meister-Rezeptbuch',
    imageUrl: logo('wheat-gold'),
    tags: ['Weizen', 'Sour', 'Gose', 'Sommer'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 71,
    fermentationTempC: 21,
    carbonationGL: 5.8,
    description: 'Historisches mitteldeutsches Weizen-Sauerbier: erfrischend zitronig-mildsauer mit 15 g Koriander und einer feinen Prise Steinsalz.',
    notes: 'Kein Fruchtpüree, keine Laktose – der pure, super durstlöschende Sommer-Klassiker!',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Weizenmalz hell', amountKg: 2.5, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f2', name: 'Pilsner Malz', amountKg: 1.9, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f3', name: 'Dextrose (für Philly-Sour-Säure)', amountKg: 0.2, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Tradition', amountGrams: 14, alphaAcid: 5.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Philly Sour', lab: 'Lallemand', attenuation: 80, amount: '2 Päckchen', tempMinC: 20, tempMaxC: 25, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 65, durationMin: 55 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Meersalz / Steinsalz (unjodiert)', amount: '16 g', use: 'Kochen', time: '10 min vor Kochende' },
      { id: 'mi3', name: 'Koriandersamen (frisch angestoßen)', amount: '15 g', use: 'Kochen', time: '10 min vor Kochende' }
    ],
    createdAt: '2026-11-27T22:16:00Z',
    updatedAt: '2026-11-27T22:16:00Z'
  },
  {
    id: 'rec-dortmunder-export',
    name: 'Dortmunder Helles Export',
    styleId: '5C',
    styleName: 'Deutsches Helles Exportbier',
    author: 'Braumeister-Auswahl',
    source: 'Meister-Rezeptbuch',
    imageUrl: logo('bavaria-lager'),
    tags: ['Lager', 'Export', 'Dortmund'],
    batchSizeL: 23,
    boilTimeMin: 65,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 5.1,
    description: 'Kräftiger als ein Helles, runder als ein Pils: das goldgelbe Ruhrgebiets-Original mit 5,5 % ABV und mineralisch-trockenem Abgang.',
    notes: 'Dortmunder Wasser ist traditionell sulfatreich – deshalb ist hier das West-Coast-/Sulfat-Wasserprofil hinterlegt!',
    waterTargetProfileId: 'westcoast-ipa',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 4.3, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Münchner Malz Typ I', amountKg: 0.75, ebc: 15, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'CaraPils', amountKg: 0.2, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Perle', amountGrams: 26, alphaAcid: 7.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Tradition', amountGrams: 20, alphaAcid: 5.5, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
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
    createdAt: '2026-11-27T22:18:00Z',
    updatedAt: '2026-11-27T22:18:00Z'
  }
];
