import { EquipmentProfile, Recipe } from '../types/brewing';
import { calculateRecipeMetrics, ebcToHex } from './brewingMath';
import { safeNumber, sanitizeImageUrl } from './security';

export type LabelTheme = 'craft-dark' | 'classic-cream' | 'modern-accent' | 'minimal-bw';
export type LabelFormat = 'bottle-500' | 'bottle-330' | 'caps-26mm';

export interface LabelConfig {
  beerName: string;
  styleName: string;
  breweryName: string;
  tagline: string;
  bottledDate: string;
  bestBeforeDate: string;
  volumeLabel: string;
  ingredientsText: string;
  abvText: string;
  ogPlatoText: string;
  ibuText: string;
  ebcValue: number;
  imageUrl?: string;
  theme: LabelTheme;
  format: LabelFormat;
  showCutMarks: boolean;
  showLogo: boolean;
  showMetrics: boolean;
}

const BREWERY_STORAGE_KEY = 'brewchain_brewery_name_v1';

export function loadSavedBreweryName(): string {
  try {
    return localStorage.getItem(BREWERY_STORAGE_KEY) || 'Hausbrauerei Brewchain';
  } catch {
    return 'Hausbrauerei Brewchain';
  }
}

export function saveBreweryName(name: string): void {
  try {
    if (name.trim()) {
      localStorage.setItem(BREWERY_STORAGE_KEY, name.trim().slice(0, 80));
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Generates a realistic German ingredient & allergen declaration from a recipe.
 */
export function buildDefaultIngredientsText(recipe: Recipe): string {
  const parts: string[] = ['Brauwasser'];
  const fermNames = recipe.fermentables.map((f) => f.name.toLowerCase()).join(' ');

  const hasBarley =
    recipe.fermentables.some(
      (f) =>
        f.type !== 'Zucker' &&
        !/weizen|hafer|roggen|dinkel|mais|reis/i.test(f.name)
    ) || /gerste|pilsner|münchner|wiener|pale|maris|cara|röst|chocolate|biscuit|melanoidin/i.test(fermNames);

  if (hasBarley) parts.push('GERSTENMALZ');
  if (/weizen|wheat/i.test(fermNames)) parts.push('WEIZENMALZ');
  if (/hafer|oat/i.test(fermNames)) parts.push('HAFERFLOCKEN');
  if (/roggen|rye/i.test(fermNames)) parts.push('ROGGENMALZ');
  if (/dinkel|spelt/i.test(fermNames)) parts.push('DINKELMALZ');
  if (/laktose|milchzucker|lactose/i.test(fermNames)) parts.push('LAKTOSE (Milchzucker)');
  if (
    recipe.fermentables.some(
      (f) => f.type === 'Zucker' && !/laktose|milchzucker|lactose/i.test(f.name)
    )
  ) {
    parts.push('Zucker');
  }

  const hopNames = Array.from(
    new Set(
      recipe.hops
        .map((h) => h.name.split('(')[0].trim())
        .filter(Boolean)
    )
  ).slice(0, 4);
  parts.push(hopNames.length > 0 ? `Hopfen (${hopNames.join(', ')})` : 'Hopfen');

  // Add notable fruit/spice additions (exclude processing aids like Irish Moss / Rice Hulls / Lactic Acid)
  const notableMiscs = recipe.miscs
    .map((m) => m.name.split('(')[0].trim())
    .filter(
      (n) =>
        n &&
        !/reisspelz|irish moss|hefenährsalz|milchsäure|protafloc|whirlfloc|campden/i.test(n)
    )
    .slice(0, 3);
  if (notableMiscs.length > 0) {
    parts.push(...notableMiscs);
  }

  parts.push('Hefe');
  return parts.join(', ');
}

export function createDefaultLabelConfig(
  recipe: Recipe,
  equipment: EquipmentProfile,
  overrides?: {
    bottledDate?: string;
    measuredAbv?: number;
    measuredOgPlato?: number;
    batchNumber?: number;
  }
): LabelConfig {
  const metrics = calculateRecipeMetrics(recipe, equipment);
  const now = new Date();
  const bestBefore = new Date(now);
  bestBefore.setMonth(bestBefore.getMonth() + 6);

  const fmtDate = (d: Date) =>
    d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const bottledStr = overrides?.bottledDate
    ? (() => {
        const parsed = new Date(overrides.bottledDate);
        return Number.isNaN(parsed.getTime()) ? overrides.bottledDate : fmtDate(parsed);
      })()
    : fmtDate(now);

  const abv = overrides?.measuredAbv ?? metrics.abv;
  const og = overrides?.measuredOgPlato ?? metrics.ogPlato;

  const isDarkOrCraft =
    metrics.ebc >= 30 || ['21C', '20C', '27S', '22A', '26D'].includes(recipe.styleId);
  const defaultTheme: LabelTheme = isDarkOrCraft
    ? 'craft-dark'
    : ['4A', '5D', '3B', '10A', '5C', '6A'].includes(recipe.styleId)
      ? 'classic-cream'
      : 'modern-accent';

  return {
    beerName: recipe.name,
    styleName: recipe.styleName,
    breweryName: loadSavedBreweryName(),
    tagline: overrides?.batchNumber
      ? `Sud #${overrides.batchNumber} · Unfiltriert & handgebraut · Kühl lagern`
      : 'Unfiltriert & handgebraut · Kühl und dunkel lagern',
    bottledDate: bottledStr,
    bestBeforeDate: fmtDate(bestBefore),
    volumeLabel: '0,5 L',
    ingredientsText: buildDefaultIngredientsText(recipe),
    abvText: `${abv.toFixed(1).replace('.', ',')} % vol`,
    ogPlatoText: `${og.toFixed(1).replace('.', ',')} °P`,
    ibuText: `${Math.round(metrics.ibu)} IBU`,
    ebcValue: Math.round(metrics.ebc),
    imageUrl: sanitizeImageUrl(recipe.imageUrl),
    theme: defaultTheme,
    format: 'bottle-500',
    showCutMarks: true,
    showLogo: true,
    showMetrics: true,
  };
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getThemeColors(theme: LabelTheme, beerHex: string) {
  switch (theme) {
    case 'craft-dark':
      return {
        bg: '#111114',
        cardBorder: '#d97706',
        innerBorder: 'rgba(245, 158, 11, 0.35)',
        title: '#ffffff',
        accent: '#f59e0b',
        sub: '#d4d4d8',
        muted: '#a1a1aa',
        pillBg: 'rgba(255,255,255,0.08)',
        pillBorder: 'rgba(245, 158, 11, 0.3)',
        pillText: '#fde68a',
        bandBg: beerHex,
      };
    case 'classic-cream':
      return {
        bg: '#faf5ea',
        cardBorder: '#92400e',
        innerBorder: 'rgba(146, 64, 14, 0.32)',
        title: '#1c1917',
        accent: '#b45309',
        sub: '#44403c',
        muted: '#57534e',
        pillBg: 'rgba(180, 83, 9, 0.08)',
        pillBorder: 'rgba(180, 83, 9, 0.28)',
        pillText: '#78350f',
        bandBg: beerHex,
      };
    case 'modern-accent':
      return {
        bg: '#ffffff',
        cardBorder: '#18181b',
        innerBorder: 'rgba(24, 24, 27, 0.16)',
        title: '#09090b',
        accent: '#d97706',
        sub: '#3f3f46',
        muted: '#52525b',
        pillBg: '#f4f4f5',
        pillBorder: '#e4e4e7',
        pillText: '#18181b',
        bandBg: beerHex,
      };
    case 'minimal-bw':
    default:
      return {
        bg: '#ffffff',
        cardBorder: '#18181b',
        innerBorder: '#a1a1aa',
        title: '#000000',
        accent: '#18181b',
        sub: '#27272a',
        muted: '#52525b',
        pillBg: '#f4f4f5',
        pillBorder: '#27272a',
        pillText: '#000000',
        bandBg: '#18181b',
      };
  }
}

/**
 * Generates an ink-accurate, CSP-hardened DIN A4 HTML sheet of bottle labels or 26 mm bottle-cap stickers
 * and opens the browser print / Save-as-PDF dialog without any inline scripts.
 */
export function printBottleLabelsSheet(config: LabelConfig): void {
  const safeLogo = config.showLogo ? sanitizeImageUrl(config.imageUrl) : undefined;
  const ebcNum = safeNumber(config.ebcValue, 12, 1, 200);
  const beerHex = ebcToHex(ebcNum);
  const c = getThemeColors(config.theme, beerHex);

  const isCaps = config.format === 'caps-26mm';
  const is330 = config.format === 'bottle-330';

  const count = isCaps ? 48 : is330 ? 10 : 8;
  const cols = isCaps ? 6 : 2;
  const labelWmm = isCaps ? 26 : is330 ? 90 : 95;
  const labelHmm = isCaps ? 26 : is330 ? 54 : 67;

  const shortCapTitle =
    config.beerName.length > 18 ? `${config.beerName.slice(0, 17).trim()}…` : config.beerName;

  const singleBottleCardHtml = `
    <div class="label-card">
      <div class="accent-bar"></div>
      <div class="inner-frame">
        <div class="top-row">
          <span class="brewery">${esc(config.breweryName)}</span>
          <span class="vol">${esc(config.volumeLabel)}</span>
        </div>
        <div class="hero">
          ${
            config.showLogo
              ? safeLogo
                ? `<div class="logo-wrap"><img src="${esc(safeLogo)}" alt="Logo" /></div>`
                : `<div class="logo-wrap swatch"><span class="ebc-tag">${Math.round(ebcNum)}</span></div>`
              : ''
          }
          <div class="title-col">
            <div class="beer-name">${esc(config.beerName)}</div>
            <div class="style-name">${esc(config.styleName)}</div>
          </div>
        </div>
        ${
          config.showMetrics
            ? `<div class="metrics-row">
                 <span class="pill"><strong>${esc(config.abvText)}</strong></span>
                 <span class="pill">${esc(config.ogPlatoText)}</span>
                 <span class="pill">${esc(config.ibuText)}</span>
                 <span class="pill">${Math.round(ebcNum)} EBC</span>
               </div>`
            : ''
        }
        <div class="bottom-block">
          <div class="ingredients"><strong>Zutaten:</strong> ${esc(config.ingredientsText)}</div>
          <div class="footer-row">
            <span class="tagline">${esc(config.tagline)}</span>
            <span class="dates">Abgef.: ${esc(config.bottledDate)}${config.bestBeforeDate ? ` · MHD: ${esc(config.bestBeforeDate)}` : ''}</span>
          </div>
        </div>
      </div>
    </div>`;

  const singleCapCardHtml = `
    <div class="cap-circle">
      <div class="cap-ring">
        ${
          safeLogo
            ? `<img class="cap-logo" src="${esc(safeLogo)}" alt="" />`
            : `<div class="cap-dot"></div>`
        }
        <div class="cap-title">${esc(shortCapTitle)}</div>
        <div class="cap-abv">${esc(config.abvText)}</div>
        <div class="cap-date">${esc(config.bottledDate)}</div>
      </div>
    </div>`;

  const itemsHtml = Array.from({ length: count })
    .map(() => (isCaps ? singleCapCardHtml : singleBottleCardHtml))
    .join('');

  const html = `<!doctype html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline';" />
  <title>Bieretiketten DIN A4 – ${esc(config.beerName)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: ${isCaps ? '12mm 10mm' : '8mm 7mm'};
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    }
    .sheet {
      display: grid;
      grid-template-columns: repeat(${cols}, ${labelWmm}mm);
      gap: ${isCaps ? '4.5mm 6mm' : is330 ? '2.5mm 4mm' : '3.5mm 4mm'};
      justify-content: center;
      align-content: start;
      padding-top: ${isCaps ? '1mm' : '1mm'};
    }
    .label-card {
      width: ${labelWmm}mm;
      height: ${labelHmm}mm;
      background: ${c.bg};
      border: ${config.showCutMarks ? '0.35mm dashed #a1a1aa' : `0.4mm solid ${c.cardBorder}`};
      border-radius: 2.2mm;
      overflow: hidden;
      position: relative;
      display: flex;
      flex-direction: column;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .accent-bar {
      height: ${is330 ? '2.2mm' : '2.8mm'};
      width: 100%;
      background: ${c.bandBg};
      flex-shrink: 0;
    }
    .inner-frame {
      flex: 1;
      margin: ${is330 ? '1.8mm' : '2.2mm'};
      border: 0.35mm solid ${c.innerBorder};
      border-radius: 1.5mm;
      padding: ${is330 ? '1.8mm 2.4mm' : '2.4mm 3mm'};
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    .top-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: ${is330 ? '6.2pt' : '6.8pt'};
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: ${c.accent};
      border-bottom: 0.25mm solid ${c.innerBorder};
      padding-bottom: 1mm;
    }
    .vol {
      color: ${c.sub};
      letter-spacing: 0.03em;
    }
    .hero {
      display: flex;
      align-items: center;
      gap: ${is330 ? '2.4mm' : '3mm'};
      margin: ${is330 ? '1.2mm 0' : '1.6mm 0'};
    }
    .logo-wrap {
      width: ${is330 ? '12.5mm' : '15.5mm'};
      height: ${is330 ? '12.5mm' : '15.5mm'};
      border-radius: 2.2mm;
      overflow: hidden;
      flex-shrink: 0;
      border: 0.35mm solid ${c.innerBorder};
      display: flex;
      align-items: center;
      justify-content: center;
      background: ${c.bg};
    }
    .logo-wrap.swatch {
      background: ${beerHex};
    }
    .ebc-tag {
      background: rgba(0,0,0,0.55);
      color: #ffffff;
      font-size: 7pt;
      font-weight: 800;
      padding: 0.5mm 1.2mm;
      border-radius: 1mm;
    }
    .logo-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .title-col {
      min-width: 0;
      flex: 1;
    }
    .beer-name {
      font-size: ${is330 ? '10.5pt' : '12.2pt'};
      font-weight: 800;
      line-height: 1.12;
      color: ${c.title};
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .style-name {
      font-size: ${is330 ? '7pt' : '7.8pt'};
      font-weight: 600;
      color: ${c.accent};
      margin-top: 0.7mm;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .metrics-row {
      display: flex;
      flex-wrap: nowrap;
      gap: 1.4mm;
      margin: ${is330 ? '0.6mm 0' : '1mm 0'};
    }
    .pill {
      flex: 1;
      text-align: center;
      background: ${c.pillBg};
      border: 0.25mm solid ${c.pillBorder};
      color: ${c.pillText};
      border-radius: 1.2mm;
      padding: ${is330 ? '0.6mm 0.8mm' : '0.9mm 1mm'};
      font-size: ${is330 ? '6.4pt' : '7pt'};
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .bottom-block {
      border-top: 0.25mm solid ${c.innerBorder};
      padding-top: 1mm;
    }
    .ingredients {
      font-size: ${is330 ? '5.4pt' : '5.9pt'};
      line-height: 1.24;
      color: ${c.sub};
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .footer-row {
      margin-top: 0.9mm;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 2mm;
      font-size: ${is330 ? '5.1pt' : '5.6pt'};
      color: ${c.muted};
    }
    .tagline {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 52%;
    }
    .dates {
      font-weight: 600;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }

    /* 26 mm Bottle-Cap Stickers */
    .cap-circle {
      width: 26mm;
      height: 26mm;
      border-radius: 50%;
      background: ${c.bg};
      border: ${config.showCutMarks ? '0.35mm dashed #a1a1aa' : `0.45mm solid ${c.cardBorder}`};
      padding: 1.3mm;
      display: flex;
      align-items: center;
      justify-content: center;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .cap-ring {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      border: 0.45mm solid ${c.accent};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 1.2mm;
      overflow: hidden;
    }
    .cap-logo {
      width: 6.2mm;
      height: 6.2mm;
      border-radius: 50%;
      object-fit: cover;
      margin-bottom: 0.6mm;
    }
    .cap-dot {
      width: 5mm;
      height: 5mm;
      border-radius: 50%;
      background: ${beerHex};
      border: 0.3mm solid ${c.accent};
      margin-bottom: 0.8mm;
    }
    .cap-title {
      font-size: 5.2pt;
      font-weight: 800;
      line-height: 1.08;
      color: ${c.title};
      max-width: 19mm;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .cap-abv {
      font-size: 5pt;
      font-weight: 700;
      color: ${c.accent};
      margin-top: 0.5mm;
    }
    .cap-date {
      font-size: 4.2pt;
      color: ${c.muted};
      margin-top: 0.3mm;
      font-variant-numeric: tabular-nums;
    }
  </style>
</head>
<body>
  <div class="sheet">${itemsHtml}</div>
</body>
</html>`;

  const popup = window.open('', '_blank', 'width=940,height=1100');
  if (popup) {
    popup.opener = null;
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    setTimeout(() => {
      try {
        popup.focus();
        popup.print();
      } catch {
        // Ignore if popup was closed early
      }
    }, 300);
    return;
  }

  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', 'allow-modals allow-same-origin');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 2000);
    }, 300);
  }
}
