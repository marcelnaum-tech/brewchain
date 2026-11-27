import { Recipe } from '../types/brewing';
import { BEER_LOGO_PRESETS } from '../lib/imageUtils';

const logo = (id: string) => BEER_LOGO_PRESETS.find((p) => p.id === id)?.dataUrl;

/**
 * Erweiterte G30-Rezeptbibliothek:
 * - 7 zusätzliche, authentische New England IPA (NEIPA) Rezepte
 * - 10 weitere Klassiker & Craft-Biere (insgesamt 22+ Rezepte ab Werk)
 */
export const EXTRA_RECIPES: Recipe[] = [
  // ===================== NEIPA COLLECTION =====================
  {
    id: 'rec-neipa-julius-g30',
    name: 'Julius-Stil Orange Mango NEIPA',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'Brewchain NEIPA Collection (Tree House Inspiriert)',
    source: 'Integrierte NEIPA-Bibliothek',
    imageUrl: logo('neipa-haze'),
    tags: ['NEIPA', 'Hazy', 'Citra', 'Fruchtig'],
    batchSizeL: 21,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 20,
    carbonationGL: 4.8,
    description: 'Legendärer New-England-Klassiker voller reifer Orange, Mango und Pfirsich mit samtig-weichem Mundgefühl und leuchtender Trübung.',
    notes: 'Wasserprofil stark chloridbetont (Cl:SO4 ca. 2,5:1). Mit Übach-Palenberg Wasser ca. 5 g CaCl2 + 1,5 g Braugips auf 28 L. Erste Stopfgabe an Tag 3, zweite an Tag 7. Sauerstoff strikt vermeiden!',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Golden Promise / Pale Ale Malz', amountKg: 4.6, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken (zart)', amountKg: 0.95, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'Weizenmalz hell', amountKg: 0.5, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f4', name: 'CaraPils', amountKg: 0.25, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' },
      { id: 'f5', name: 'Dextrose (Koch-Ende)', amountKg: 0.2, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Magnum / Apollo', amountGrams: 10, alphaAcid: 13.0, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Citra', amountGrams: 55, alphaAcid: 12.5, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 75 },
      { id: 'h3', name: 'Amarillo', amountGrams: 40, alphaAcid: 9.0, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 75 },
      { id: 'h4', name: 'Simcoe', amountGrams: 25, alphaAcid: 12.8, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 75 },
      { id: 'h5', name: 'Citra', amountGrams: 85, alphaAcid: 12.5, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h6', name: 'Amarillo', amountGrams: 50, alphaAcid: 9.0, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle S-04 / Wyeast 1318 London Ale III', lab: 'Fermentis / Wyeast', attenuation: 77, amount: '2 Päckchen', tempMinC: 18, tempMaxC: 22, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Saftig)', tempC: 67, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen (G30 Läuterhilfe)', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-10T10:00:00Z',
    updatedAt: '2026-11-10T10:00:00Z'
  },
  {
    id: 'rec-neipa-juicy-bits-g30',
    name: 'Juicy Bits Stil (Mosaic-Citra-El Dorado NEIPA)',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'Brewchain NEIPA Collection (WeldWerks Inspiriert)',
    source: 'Integrierte NEIPA-Bibliothek',
    imageUrl: logo('neipa-haze'),
    tags: ['NEIPA', 'Hazy', 'Mosaic', 'El Dorado'],
    batchSizeL: 21,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 20,
    carbonationGL: 4.8,
    description: 'Extrem cremiges, hellgelbes NEIPA mit Ananas, Zitrus und reifem Steinobst durch Mosaic, Citra & El Dorado im kühlen 74 °C Whirlpool.',
    notes: 'Vor Whirlpool auf 74 °C herunterkühlen, damit kaum Bitterkeit entsteht. 2. Stopfgabe nach Soft-Crash auf 15 °C für klares Tropenfrucht-Aroma ohne Hop-Burn.',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 4.2, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Weizenmalz hell', amountKg: 0.9, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f3', name: 'Haferflocken', amountKg: 0.9, ebc: 3, yieldPercent: 75, type: 'Flocken' }
    ],
    hops: [
      { id: 'h1', name: 'Citra', amountGrams: 15, alphaAcid: 12.5, timeMinutes: 10, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Mosaic', amountGrams: 45, alphaAcid: 11.8, timeMinutes: 30, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 74 },
      { id: 'h3', name: 'Citra', amountGrams: 45, alphaAcid: 12.5, timeMinutes: 30, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 74 },
      { id: 'h4', name: 'El Dorado', amountGrams: 45, alphaAcid: 14.5, timeMinutes: 30, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 74 },
      { id: 'h5', name: 'Mosaic', amountGrams: 60, alphaAcid: 11.8, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h6', name: 'Citra', amountGrams: 60, alphaAcid: 12.5, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h7', name: 'El Dorado', amountGrams: 50, alphaAcid: 14.5, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Wyeast 1318 London Ale III / Verdant IPA', lab: 'Wyeast / Lallemand', attenuation: 77, amount: '2 Päckchen', tempMinC: 18, tempMaxC: 23, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 68, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '250 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-11T10:00:00Z',
    updatedAt: '2026-11-11T10:00:00Z'
  },
  {
    id: 'rec-neipa-galaxy-strata-g30',
    name: 'Galaxy-Strata Tropen-NEIPA',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'Brewchain NEIPA Collection',
    source: 'Integrierte NEIPA-Bibliothek',
    imageUrl: logo('neipa-haze'),
    tags: ['NEIPA', 'Hazy', 'Galaxy', 'Strata'],
    batchSizeL: 21,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 20,
    carbonationGL: 4.8,
    description: 'Intensive Maracuja, Erdbeere und leichte Dankness durch das Dream-Team aus australischem Galaxy und Oregon Strata.',
    notes: 'Galaxy erst im späten Stopfen kurz (2–3 Tage bei 15 °C) einsetzen, um pflanzlichen Hop-Burn zu vermeiden.',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Maris Otter Pale Ale Malz', amountKg: 4.5, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 0.95, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'Weizenmalz hell', amountKg: 0.65, ebc: 4, yieldPercent: 82, type: 'Basismalz' }
    ],
    hops: [
      { id: 'h1', name: 'Columbus (CTZ)', amountGrams: 12, alphaAcid: 14.0, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Strata', amountGrams: 50, alphaAcid: 12.2, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h3', name: 'Citra', amountGrams: 40, alphaAcid: 12.5, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h4', name: 'Galaxy', amountGrams: 75, alphaAcid: 14.2, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' },
      { id: 'h5', name: 'Strata', amountGrams: 75, alphaAcid: 12.2, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' }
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
    createdAt: '2026-11-12T10:00:00Z',
    updatedAt: '2026-11-12T10:00:00Z'
  },
  {
    id: 'rec-neipa-sabro-nectaron-g30',
    name: 'Sabro-Nectaron Piña Colada NEIPA',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'Brewchain NEIPA Collection (MMuM-Stil)',
    source: 'Integrierte NEIPA-Bibliothek',
    imageUrl: logo('neipa-haze'),
    tags: ['NEIPA', 'Hazy', 'Sabro', 'Nectaron'],
    batchSizeL: 21,
    boilTimeMin: 60,
    efficiencyPercent: 71,
    fermentationTempC: 20,
    carbonationGL: 5.0,
    description: 'Exotische Kokosnuss-Noten von Sabro kombiniert mit neuseeländischem Nectaron (Ananas, weißer Pfirsich, Passionsfrucht).',
    notes: 'Sabro nicht überdosieren – das Verhältnis 1:2 (Sabro zu Nectaron/Vic Secret) ergibt perfekte Piña-Colada-Harmonie ohne Holzigkeit.',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 4.1, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Hafermalz', amountKg: 0.85, ebc: 4, yieldPercent: 68, type: 'Basismalz' },
      { id: 'f3', name: 'Haferflocken', amountKg: 0.6, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f4', name: 'Weizenmalz hell', amountKg: 0.45, ebc: 4, yieldPercent: 82, type: 'Basismalz' }
    ],
    hops: [
      { id: 'h1', name: 'Nectaron', amountGrams: 50, alphaAcid: 11.2, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h2', name: 'Sabro', amountGrams: 25, alphaAcid: 14.0, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h3', name: 'Nectaron', amountGrams: 80, alphaAcid: 11.2, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h4', name: 'Sabro', amountGrams: 40, alphaAcid: 14.0, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h5', name: 'Vic Secret', amountGrams: 40, alphaAcid: 15.5, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' }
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
    createdAt: '2026-11-13T10:00:00Z',
    updatedAt: '2026-11-13T10:00:00Z'
  },
  {
    id: 'rec-neipa-kveik-turbo-g30',
    name: 'Voss Kveik 7-Tage Turbo-NEIPA',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'Brewchain NEIPA Collection',
    source: 'Integrierte NEIPA-Bibliothek',
    imageUrl: logo('neipa-haze'),
    tags: ['NEIPA', 'Hazy', 'Kveik', 'Schnell'],
    batchSizeL: 22,
    boilTimeMin: 45,
    efficiencyPercent: 72,
    fermentationTempC: 34,
    carbonationGL: 5.0,
    description: 'Schnelles, zitrusbetontes NEIPA mit norwegischer Voss Kveik: natürliche Orangen-Ester bei 34 °C, in 3 Tagen durchgegoren!',
    notes: 'Perfekt ohne aktive Gärkühlung! Würze im G30 nur auf 35 °C herunterkühlen, 1 Päckchen Voss Kveik anstellen und Gäreimer warm einpacken.',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 4.3, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 0.8, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'Weizenmalz hell', amountKg: 0.6, ebc: 4, yieldPercent: 82, type: 'Basismalz' }
    ],
    hops: [
      { id: 'h1', name: 'Citra', amountGrams: 40, alphaAcid: 12.5, timeMinutes: 20, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 78 },
      { id: 'h2', name: 'Azacca', amountGrams: 40, alphaAcid: 11.5, timeMinutes: 20, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 78 },
      { id: 'h3', name: 'Citra', amountGrams: 60, alphaAcid: 12.5, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' },
      { id: 'h4', name: 'Azacca', amountGrams: 60, alphaAcid: 11.5, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Voss Kveik', lab: 'Lallemand', attenuation: 79, amount: '1 Päckchen (11 g)', tempMinC: 25, tempMaxC: 40, type: 'Kveik' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 67, durationMin: 50 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Hefenährsalz (wichtig für Kveik!)', amount: '4 g', use: 'Kochen', time: '10 min vor Kochende' }
    ],
    createdAt: '2026-11-14T10:00:00Z',
    updatedAt: '2026-11-14T10:00:00Z'
  },
  {
    id: 'rec-neipa-double-g30',
    name: 'Haze Monster Double NEIPA (DIPA)',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'Brewchain NEIPA Collection',
    source: 'Integrierte NEIPA-Bibliothek',
    imageUrl: logo('neipa-haze'),
    tags: ['NEIPA', 'Hazy', 'Double IPA', 'Stark'],
    batchSizeL: 20,
    boilTimeMin: 60,
    efficiencyPercent: 68,
    fermentationTempC: 20,
    carbonationGL: 4.6,
    description: 'Kraftvolles 8,2 % Double NEIPA am oberen Limit des Grainfather G30 – vollgepackt mit 380 g Citra, Mosaic, Galaxy & Nelson Sauvin.',
    notes: 'G30-Hinweis: Bei 7,2 kg Schüttung langsam einmaischen, 300 g Reisspelzen verwenden und Umwälzpumpe stark drosseln. Dextrose erst 10 min vor Kochende zugeben.',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Golden Promise / Pale Ale Malz', amountKg: 5.4, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 1.0, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'Weizenmalz hell', amountKg: 0.8, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f4', name: 'Dextrose', amountKg: 0.45, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Columbus (CTZ)', amountGrams: 15, alphaAcid: 14.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Citra', amountGrams: 60, alphaAcid: 12.5, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h3', name: 'Mosaic', amountGrams: 60, alphaAcid: 11.8, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h4', name: 'Galaxy', amountGrams: 80, alphaAcid: 14.0, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h5', name: 'Citra', amountGrams: 85, alphaAcid: 12.5, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
      { id: 'h6', name: 'Nelson Sauvin', amountGrams: 80, alphaAcid: 12.0, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Verdant IPA', lab: 'Lallemand', attenuation: 78, amount: '2 Päckchen (22 g)', tempMinC: 18, tempMaxC: 23, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 66, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '300 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-15T10:00:00Z',
    updatedAt: '2026-11-15T10:00:00Z'
  },
  {
    id: 'rec-neipa-session-g30',
    name: 'Sunshine Session Hazy NEIPA (4,5 %)',
    styleId: '21C',
    styleName: 'Hazy / New England IPA',
    author: 'Brewchain NEIPA Collection',
    source: 'Integrierte NEIPA-Bibliothek',
    imageUrl: logo('neipa-haze'),
    tags: ['NEIPA', 'Hazy', 'Session', 'Sommer'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 19,
    carbonationGL: 5.0,
    description: 'Leicht trinkbares Session NEIPA mit vollem, cremigem Körper trotz nur ~4,5 % Alkohol – dank hoher 69 °C Kombirast und viel Hafer.',
    notes: 'Ideal für den Sommer! Idaho 7 & Citra bringen Mandarine, Aprikose und Schwarztee-Note.',
    waterTargetProfileId: 'neipa',
    fermentables: [
      { id: 'f1', name: 'Pale Ale Malz', amountKg: 3.0, ebc: 6, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 0.85, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'Weizenmalz hell', amountKg: 0.55, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f4', name: 'CaraPils', amountKg: 0.25, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Idaho 7', amountGrams: 40, alphaAcid: 13.0, timeMinutes: 20, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h2', name: 'Citra', amountGrams: 40, alphaAcid: 12.5, timeMinutes: 20, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
      { id: 'h3', name: 'Idaho 7', amountGrams: 60, alphaAcid: 13.0, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' },
      { id: 'h4', name: 'Citra', amountGrams: 60, alphaAcid: 12.5, timeMinutes: 3, use: 'Stopfen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Windsor / Verdant IPA', lab: 'Lallemand', attenuation: 72, amount: '1 Päckchen', tempMinC: 18, tempMaxC: 22, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Hohe Kombirast (Körper)', tempC: 69, durationMin: 55 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '200 g', use: 'Maische', time: 'Beim Einmaischen' }
    ],
    createdAt: '2026-11-16T10:00:00Z',
    updatedAt: '2026-11-16T10:00:00Z'
  },

  // ===================== WEITERE KLASSIKER & CRAFT-BIERE =====================
  {
    id: 'rec-german-pils-g30',
    name: 'Norddeutsches Herb-Pils',
    styleId: '5D',
    styleName: 'Deutsches Pils',
    author: 'Brewchain Bibliothek',
    source: 'Integrierte G30-Bibliothek',
    imageUrl: logo('bavaria-lager'),
    tags: ['Lager', 'Pils', 'Klassiker'],
    batchSizeL: 23,
    boilTimeMin: 75,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 5.4,
    description: 'Glasklares, knackig-trockenes Pils nach norddeutscher Art mit kräftigen 38 IBU und edlem Tettnanger Aroma.',
    notes: 'Perfekt für das sehr weiche Übach-Palenberg Wasser! Etwas Braugips (3 g) betont die knackige Bittere.',
    waterTargetProfileId: 'pilsner',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz (Weyermann)', amountKg: 4.5, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'CaraPils', amountKg: 0.2, ebc: 4, yieldPercent: 75, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 22, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Tettnanger', amountGrams: 30, alphaAcid: 4.2, timeMinutes: 15, use: 'Kochen', form: 'Pellet' },
      { id: 'h3', name: 'Tettnanger', amountGrams: 25, alphaAcid: 4.2, timeMinutes: 5, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Saflager W-34/70', lab: 'Fermentis', attenuation: 83, amount: '2 Päckchen', tempMinC: 9, tempMaxC: 14, type: 'Untergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast (Trocken)', tempC: 62, durationMin: 40 },
      { id: 'm2', name: 'Verzuckerungsrast', tempC: 72, durationMin: 20 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-17T10:00:00Z',
    updatedAt: '2026-11-17T10:00:00Z'
  },
  {
    id: 'rec-koelsch-g30',
    name: 'Rheinisches Dom-Kölsch',
    styleId: '5B',
    styleName: 'Kölsch',
    author: 'Brewchain Bibliothek',
    source: 'Integrierte G30-Bibliothek',
    imageUrl: logo('bavaria-lager'),
    tags: ['Kölsch', 'Obergärig', 'Klassiker'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 16,
    carbonationGL: 5.3,
    description: 'Feines, helles, süffiges Kölsch mit 10 % Weizenmalz, zarter Birnen-Fruchtigkeit und eiskalter Reifung.',
    notes: 'Möglichst kühl obergärig vergären (15–16 °C), danach 3 Wochen bei 2 °C klären lassen.',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 4.2, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Weizenmalz hell', amountKg: 0.45, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
      { id: 'f3', name: 'Wiener Malz', amountKg: 0.25, ebc: 8, yieldPercent: 80, type: 'Basismalz' }
    ],
    hops: [
      { id: 'h1', name: 'Spalter Select', amountGrams: 28, alphaAcid: 5.2, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Mittelfrüh', amountGrams: 18, alphaAcid: 4.2, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Köln / WLP029 Kölsch', lab: 'Lallemand / White Labs', attenuation: 80, amount: '2 Päckchen', tempMinC: 15, tempMaxC: 18, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast', tempC: 63, durationMin: 35 },
      { id: 'm2', name: 'Verzuckerungsrast', tempC: 72, durationMin: 25 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-17T11:00:00Z',
    updatedAt: '2026-11-17T11:00:00Z'
  },
  {
    id: 'rec-altbier-g30',
    name: 'Düsseldorfer Kupfer-Altbier',
    styleId: '7B',
    styleName: 'Altbier',
    author: 'Brewchain Bibliothek',
    source: 'Integrierte G30-Bibliothek',
    imageUrl: logo('dark-stout'),
    tags: ['Altbier', 'Obergärig', 'Klassiker'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 16,
    carbonationGL: 5.0,
    description: 'Tief kupferfarbenes rheinisches Altbier mit kerniger Spalter Hopfenbittere und feinen Karamell- & Brotnoten.',
    notes: 'Röstmalz (Carafa Spezial II) erst zur Verzuckerungsrast geben für weiche Farbe ohne Aschegeschmack.',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Münchner Malz Typ I', amountKg: 3.1, ebc: 15, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f2', name: 'Pilsner Malz', amountKg: 1.4, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f3', name: 'CaraMünch II', amountKg: 0.35, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f4', name: 'Carafa Spezial II', amountKg: 0.08, ebc: 1150, yieldPercent: 65, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Spalter Select', amountGrams: 42, alphaAcid: 5.5, timeMinutes: 60, use: 'Vorderwürze', form: 'Pellet' },
      { id: 'h2', name: 'Spalter Select', amountGrams: 22, alphaAcid: 5.5, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle K-97 / Wyeast 1007 German Ale', lab: 'Fermentis / Wyeast', attenuation: 79, amount: '1 Päckchen', tempMinC: 15, tempMaxC: 20, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast', tempC: 63, durationMin: 35 },
      { id: 'm2', name: 'Verzuckerungsrast', tempC: 72, durationMin: 25 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-17T12:00:00Z',
    updatedAt: '2026-11-17T12:00:00Z'
  },
  {
    id: 'rec-sierra-apa-g30',
    name: 'Cascade Classic American Pale Ale',
    styleId: '18B',
    styleName: 'American Pale Ale',
    author: 'Brewchain Bibliothek (Sierra Nevada Stil)',
    source: 'Integrierte G30-Bibliothek',
    imageUrl: logo('hop-cone'),
    tags: ['Pale Ale', 'IPA', 'Cascade', 'Klassiker'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 19,
    carbonationGL: 5.0,
    description: 'Der Urvater aller Craft Pale Ales: herrliche Grapefruit- & Pinien-Aromen von 100 % Cascade auf ausgewogener Karamellmalz-Basis.',
    notes: 'Ein extrem dankbares Alltags-Rezept für den Grainfather G30.',
    waterTargetProfileId: 'westcoast-ipa',
    fermentables: [
      { id: 'f1', name: 'Pale Ale Malz', amountKg: 4.8, ebc: 6, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'CaraAmber / Crystal 60L', amountKg: 0.4, ebc: 70, yieldPercent: 74, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Magnum', amountGrams: 14, alphaAcid: 12.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Perle', amountGrams: 18, alphaAcid: 7.5, timeMinutes: 30, use: 'Kochen', form: 'Pellet' },
      { id: 'h3', name: 'Cascade', amountGrams: 35, alphaAcid: 6.5, timeMinutes: 10, use: 'Kochen', form: 'Pellet' },
      { id: 'h4', name: 'Cascade', amountGrams: 55, alphaAcid: 6.5, timeMinutes: 15, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 80 }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle US-05', lab: 'Fermentis', attenuation: 81, amount: '1 Päckchen', tempMinC: 18, tempMaxC: 22, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast', tempC: 67, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-18T10:00:00Z',
    updatedAt: '2026-11-18T10:00:00Z'
  },
  {
    id: 'rec-maerzen-g30',
    name: 'Münchner Oktoberfest Märzen',
    styleId: '6A',
    styleName: 'Märzen / Festbier',
    author: 'Brewchain Bibliothek',
    source: 'Integrierte G30-Bibliothek',
    imageUrl: logo('bavaria-lager'),
    tags: ['Lager', 'Märzen', 'Herbst'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 72,
    fermentationTempC: 10,
    carbonationGL: 5.0,
    description: 'Bernsteinfarbenes, herrlich brotiges bayerisches Märzen mit Wiener & Münchner Malz und samtig-trockenem Abgang.',
    notes: 'Mindestens 5 Wochen kalt bei 1–3 °C lagern für volle Rundheit.',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Wiener Malz', amountKg: 2.8, ebc: 8, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f2', name: 'Münchner Malz Typ I', amountKg: 1.8, ebc: 15, yieldPercent: 80, type: 'Basismalz' },
      { id: 'f3', name: 'Pilsner Malz', amountKg: 0.9, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f4', name: 'CaraMünch II', amountKg: 0.25, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Hallertauer Tradition', amountGrams: 35, alphaAcid: 5.8, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Hallertauer Mittelfrüh', amountGrams: 18, alphaAcid: 4.2, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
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
    createdAt: '2026-11-18T11:00:00Z',
    updatedAt: '2026-11-18T11:00:00Z'
  },
  {
    id: 'rec-witbier-g30',
    name: 'Belgisches Sommer-Witbier',
    styleId: '24A',
    styleName: 'Belgisches Witbier',
    author: 'Brewchain Bibliothek',
    source: 'Integrierte G30-Bibliothek',
    imageUrl: logo('belgian-crown'),
    tags: ['Belgisch', 'Weizen', 'Sommer'],
    batchSizeL: 23,
    boilTimeMin: 60,
    efficiencyPercent: 70,
    fermentationTempC: 20,
    carbonationGL: 5.8,
    description: 'Erfrischendes, blass-trübes belgisches Witbier mit Weizenflocken, frisch gemörsertem Koriander und Bitterorangenschalen.',
    notes: 'Reisspelzen im G30 Pflicht wegen der Weizenflocken! Koriander nur leicht anmörsern und 5 min vor Kochende zugeben.',
    waterTargetProfileId: 'weissbier',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 2.5, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Weizenflocken', amountKg: 1.8, ebc: 3.5, yieldPercent: 76, type: 'Flocken' },
      { id: 'f3', name: 'Haferflocken', amountKg: 0.35, ebc: 3, yieldPercent: 75, type: 'Flocken' }
    ],
    hops: [
      { id: 'h1', name: 'Saazer / East Kent Goldings', amountGrams: 30, alphaAcid: 4.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'Lallemand Wit / SafBrew T-58', lab: 'Lallemand / Fermentis', attenuation: 78, amount: '1 Päckchen', tempMinC: 18, tempMaxC: 23, type: 'Weizen' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Eiweißrast', tempC: 52, durationMin: 15 },
      { id: 'm2', name: 'Kombirast', tempC: 66, durationMin: 60 },
      { id: 'm3', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [
      { id: 'mi1', name: 'Reisspelzen', amount: '300 g', use: 'Maische', time: 'Beim Einmaischen' },
      { id: 'mi2', name: 'Bitterorangenschalen (Curaçao)', amount: '22 g', use: 'Kochen', time: '5 min vor Kochende' },
      { id: 'mi3', name: 'Koriandersamen (gemörsert)', amount: '14 g', use: 'Kochen', time: '5 min vor Kochende' }
    ],
    createdAt: '2026-11-18T12:00:00Z',
    updatedAt: '2026-11-18T12:00:00Z'
  },
  {
    id: 'rec-oatmeal-stout-g30',
    name: 'Samtiges Schoko-Hafer-Stout',
    styleId: '15B',
    styleName: 'Irish Stout',
    author: 'Brewchain Bibliothek',
    source: 'Integrierte G30-Bibliothek',
    imageUrl: logo('dark-stout'),
    tags: ['Stout', 'Dunkel', 'Winter'],
    batchSizeL: 22,
    boilTimeMin: 60,
    efficiencyPercent: 71,
    fermentationTempC: 19,
    carbonationGL: 4.2,
    description: 'Cremig-dunkles Oatmeal Stout mit Zartbitterschokolade-, Espresso- und Karamellnoten – perfekt für kalte Abende.',
    notes: 'Bei dem weichen Übach-Palenberg Wasser 2 g Natron (NaHCO3) in die Maische geben, damit der Maische-pH trotz Röstmalzen nicht unter 5,2 fällt.',
    waterTargetProfileId: 'stout',
    fermentables: [
      { id: 'f1', name: 'Maris Otter Pale Ale Malz', amountKg: 4.1, ebc: 5.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Haferflocken', amountKg: 0.65, ebc: 3, yieldPercent: 75, type: 'Flocken' },
      { id: 'f3', name: 'Chocolate Malt', amountKg: 0.35, ebc: 900, yieldPercent: 68, type: 'Spezialmalz' },
      { id: 'f4', name: 'CaraMünch II', amountKg: 0.35, ebc: 120, yieldPercent: 74, type: 'Spezialmalz' },
      { id: 'f5', name: 'Röstgerste', amountKg: 0.2, ebc: 1100, yieldPercent: 60, type: 'Spezialmalz' }
    ],
    hops: [
      { id: 'h1', name: 'Fuggle / East Kent Goldings', amountGrams: 50, alphaAcid: 4.8, timeMinutes: 60, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafAle S-04', lab: 'Fermentis', attenuation: 75, amount: '1 Päckchen', tempMinC: 17, tempMaxC: 21, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Kombirast (Vollmundig)', tempC: 68, durationMin: 60 },
      { id: 'm2', name: 'Abmaischen', tempC: 76, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-18T13:00:00Z',
    updatedAt: '2026-11-18T13:00:00Z'
  },
  {
    id: 'rec-tripel-g30',
    name: 'Belgisches Kloster-Tripel (8,4 %)',
    styleId: '24A',
    styleName: 'Belgisches Tripel',
    author: 'Brewchain Bibliothek',
    source: 'Integrierte G30-Bibliothek',
    imageUrl: logo('belgian-crown'),
    tags: ['Belgisch', 'Stark', 'Spezial'],
    batchSizeL: 21,
    boilTimeMin: 75,
    efficiencyPercent: 70,
    fermentationTempC: 21,
    carbonationGL: 6.2,
    description: 'Goldenes, hochvergorenes belgisches Abtei-Tripel mit hellem Kandiszucker, würziger Phenolnote und trügerischer Süffigkeit.',
    notes: 'Bei 19 °C anstellen und langsam über 4 Tage auf 23 °C kommen lassen, damit die Hefe sauber durchgärt.',
    waterTargetProfileId: 'helles',
    fermentables: [
      { id: 'f1', name: 'Pilsner Malz', amountKg: 5.8, ebc: 3.5, yieldPercent: 81, type: 'Basismalz' },
      { id: 'f2', name: 'Heller Kandiszucker / Haushaltszucker', amountKg: 0.95, ebc: 0, yieldPercent: 100, type: 'Zucker' }
    ],
    hops: [
      { id: 'h1', name: 'Styrian Goldings', amountGrams: 40, alphaAcid: 4.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
      { id: 'h2', name: 'Saazer', amountGrams: 30, alphaAcid: 3.6, timeMinutes: 15, use: 'Kochen', form: 'Pellet' }
    ],
    yeasts: [
      { id: 'y1', name: 'SafBrew BE-256 / Lallemand Abbaye', lab: 'Fermentis / Lallemand', attenuation: 84, amount: '2 Päckchen', tempMinC: 18, tempMaxC: 24, type: 'Obergärig' }
    ],
    mashSteps: [
      { id: 'm1', name: 'Maltoserast (Hochvergärbar)', tempC: 63, durationMin: 45 },
      { id: 'm2', name: 'Verzuckerungsrast', tempC: 72, durationMin: 20 },
      { id: 'm3', name: 'Abmaischen', tempC: 78, durationMin: 10 }
    ],
    miscs: [],
    createdAt: '2026-11-18T14:00:00Z',
    updatedAt: '2026-11-18T14:00:00Z'
  }
];
