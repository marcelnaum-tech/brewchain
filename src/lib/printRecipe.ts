import { EquipmentProfile, Recipe, WaterProfile } from '../types/brewing';
import { TARGET_WATER_PROFILES } from '../data/defaults';
import {
  calculateCarbonation,
  calculateGrainfatherG30Volumes,
  calculateOptimalWaterAdditions,
  calculateRecipeMetrics,
  calculateWaterChemistry,
  ebcToHex,
  getAcidulatedMaltPercent,
} from './brewingMath';
import { safeNumber, sanitizeImageUrl } from './security';

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmt(value: unknown, decimals?: number, fallback = 0): string {
  const n = safeNumber(value, fallback);
  return decimals !== undefined ? n.toFixed(decimals) : String(Math.round(n * 100) / 100);
}

/**
 * Generates a clean, ink-friendly, CSP-hardened DIN A4 HTML brew sheet (ingredients, calculated brewing salts,
 * yeast, miscs/fruits & complete step-by-step brewing process) and invokes browser print safely without inline JS.
 */
export function printRecipeSheet(
  recipe: Recipe,
  equipment: EquipmentProfile,
  sourceWater: WaterProfile
): void {
  const m = calculateRecipeMetrics(recipe, equipment);
  const vol = calculateGrainfatherG30Volumes(recipe, equipment);
  const acidPct = getAcidulatedMaltPercent(recipe);
  const targetWater =
    TARGET_WATER_PROFILES.find((p) => p.id === recipe.waterTargetProfileId) ??
    TARGET_WATER_PROFILES[1];
  const waterAdds = calculateOptimalWaterAdditions(
    sourceWater,
    targetWater,
    vol.totalWaterL,
    m.ebc,
    acidPct
  );
  const waterResult = calculateWaterChemistry(
    sourceWater,
    waterAdds,
    vol.totalWaterL,
    m.ebc,
    acidPct
  );
  const carb = calculateCarbonation(
    safeNumber(recipe.carbonationGL, 5.0),
    Math.max(18, safeNumber(recipe.fermentationTempC, 19)),
    safeNumber(recipe.batchSizeL, 23),
    5,
    m.ogPlato,
    m.fgPlato
  );

  const totalGrain = recipe.fermentables.reduce((s, f) => s + safeNumber(f.amountKg, 0), 0);
  const safeLogoUrl = sanitizeImageUrl(recipe.imageUrl);

  const vwhHops = recipe.hops.filter((h) => h.use === 'Vorderwürze');
  const boilHops = recipe.hops
    .filter((h) => h.use === 'Kochen')
    .sort((a, b) => safeNumber(b.timeMinutes, 0) - safeNumber(a.timeMinutes, 0));
  const wpHops = recipe.hops.filter((h) => h.use === 'Whirlpool');
  const dryHops = recipe.hops.filter((h) => h.use === 'Stopfen');

  const mashMiscs = recipe.miscs.filter((mi) => mi.use === 'Maische');
  const boilMiscs = recipe.miscs.filter((mi) => mi.use === 'Kochen');
  const fermMiscs = recipe.miscs.filter((mi) => mi.use === 'Gärung' || mi.use === 'Abfüllung');

  const saltList = [
    { name: 'Braugips (CaSO₄ · 2H₂O)', amount: waterAdds.caso4Grams, unit: 'g' },
    { name: 'Calciumchlorid (CaCl₂ · 2H₂O)', amount: waterAdds.cacl2Grams, unit: 'g' },
    { name: 'Bittersalz (MgSO₄ · 7H₂O)', amount: waterAdds.mgso4Grams, unit: 'g' },
    { name: 'Kochsalz (NaCl, unjodiert)', amount: waterAdds.naclGrams, unit: 'g' },
    { name: 'Natron (NaHCO₃)', amount: waterAdds.nahco3Grams, unit: 'g' },
    { name: 'Milchsäure 80 %', amount: waterAdds.lacticAcid80Ml, unit: 'ml' },
  ].filter((s) => s.amount > 0);

  const html = `<!doctype html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline';" />
  <title>Brauprotokoll – ${esc(recipe.name)}</title>
  <style>
    @page { size: A4; margin: 13mm 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #18181b;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 10.5pt;
      line-height: 1.42;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 14px;
      border-bottom: 2.5px solid #d97706;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .header-left { display: flex; gap: 12px; align-items: center; }
    .logo-box {
      width: 52px; height: 52px; border-radius: 10px; overflow: hidden;
      border: 1px solid #d4d4d8; flex-shrink: 0; display: flex;
      align-items: center; justify-content: center; font-weight: 800; color: #fff;
    }
    .logo-box img { width: 100%; height: 100%; object-fit: cover; }
    h1 { margin: 0; font-size: 17pt; line-height: 1.15; color: #09090b; }
    .sub { font-size: 9.5pt; color: #52525b; margin-top: 3px; }
    .meta-right { text-align: right; font-size: 9pt; color: #3f3f46; white-space: nowrap; }
    .meta-right div { margin-bottom: 3px; }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 6px;
      margin-bottom: 14px;
    }
    .kpi {
      border: 1px solid #e4e4e7;
      border-radius: 7px;
      padding: 6px 8px;
      background: #fafafa;
      text-align: center;
    }
    .kpi-label { font-size: 7.5pt; text-transform: uppercase; color: #71717a; letter-spacing: 0.04em; }
    .kpi-val { font-size: 11.5pt; font-weight: 700; color: #09090b; margin-top: 2px; }
    h2 {
      font-size: 11.5pt;
      margin: 14px 0 6px;
      padding-bottom: 3px;
      border-bottom: 1px solid #e4e4e7;
      color: #92400e;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 9.2pt; margin-bottom: 6px; }
    th {
      text-align: left; font-size: 8pt; text-transform: uppercase; color: #52525b;
      border-bottom: 1.5px solid #d4d4d8; padding: 4px 5px;
    }
    td { border-bottom: 1px solid #f0f0f2; padding: 4px 5px; vertical-align: top; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .chk { width: 18px; text-align: center; font-size: 11pt; }
    .step-list { list-style: none; padding: 0; margin: 0; }
    .step-item {
      border: 1px solid #e4e4e7;
      border-radius: 8px;
      padding: 8px 10px;
      margin-bottom: 8px;
      page-break-inside: avoid;
    }
    .step-title { font-weight: 700; color: #09090b; margin-bottom: 3px; }
    .step-body { font-size: 9.3pt; color: #27272a; }
    .step-body ul { margin: 4px 0 0 16px; padding: 0; }
    .step-body li { margin-bottom: 2px; }
    .warn {
      border: 1px solid #f59e0b;
      background: #fffbeb;
      color: #92400e;
      border-radius: 7px;
      padding: 6px 9px;
      font-size: 8.8pt;
      margin-bottom: 10px;
    }
    .log-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-top: 6px;
    }
    .log-cell {
      border: 1px solid #d4d4d8;
      border-radius: 6px;
      padding: 6px 8px;
      height: 42px;
      font-size: 8pt;
      color: #52525b;
    }
    .notes-area {
      border: 1px solid #d4d4d8;
      border-radius: 6px;
      padding: 8px;
      min-height: 48px;
      margin-top: 8px;
      font-size: 9pt;
      color: #3f3f46;
      white-space: pre-wrap;
    }
    .footer {
      margin-top: 12px;
      font-size: 8pt;
      color: #71717a;
      display: flex;
      justify-content: space-between;
      border-top: 1px solid #e4e4e7;
      padding-top: 5px;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-left">
      <div class="logo-box" style="background:${ebcToHex(m.ebc)}">
        ${safeLogoUrl ? `<img src="${esc(safeLogoUrl)}" alt="Logo" />` : `${Math.round(m.ebc)}`}
      </div>
      <div>
        <h1>${esc(recipe.name)}</h1>
        <div class="sub">${esc(recipe.styleName)} · Anlage: <strong>${esc(equipment.name)}</strong> · Ausschlagwürze: <strong>${fmt(recipe.batchSizeL, 1, 23)} L</strong> (SHA ${fmt(recipe.efficiencyPercent, 0, 72)}%)</div>
        ${recipe.description ? `<div class="sub">${esc(recipe.description)}</div>` : ''}
      </div>
    </div>
    <div class="meta-right">
      <div><strong>Braudatum:</strong> ______________</div>
      <div><strong>Sud-Nr.:</strong> ________</div>
      <div><strong>Kochzeit:</strong> ${fmt(recipe.boilTimeMin, 0, 60)} min</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi"><div class="kpi-label">Stammwürze</div><div class="kpi-val">${m.ogPlato.toFixed(1)} °P</div></div>
    <div class="kpi"><div class="kpi-label">Restextrakt</div><div class="kpi-val">${m.fgPlato.toFixed(1)} °P</div></div>
    <div class="kpi"><div class="kpi-label">Alkohol</div><div class="kpi-val">${m.abv.toFixed(1)} %</div></div>
    <div class="kpi"><div class="kpi-label">Bittere</div><div class="kpi-val">${Math.round(m.ibu)} IBU</div></div>
    <div class="kpi"><div class="kpi-label">Farbe</div><div class="kpi-val">${Math.round(m.ebc)} EBC</div></div>
    <div class="kpi"><div class="kpi-label">Ziel-CO₂</div><div class="kpi-val">${fmt(recipe.carbonationGL, 1, 5.0)} g/L</div></div>
  </div>

  ${
    vol.warnings.length > 0
      ? `<div class="warn"><strong>⚠ Anlagen-Hinweis (${esc(equipment.name)}):</strong> ${vol.warnings.map(esc).join(' · ')}</div>`
      : ''
  }

  <h2>1. Zutatenliste</h2>
  <div class="two-col">
    <div>
      <table>
        <thead><tr><th class="chk">☐</th><th>Malze / Schüttung (${totalGrain.toFixed(2)} kg)</th><th class="num">Menge</th><th class="num">%</th></tr></thead>
        <tbody>
          ${recipe.fermentables
            .map((f) => {
              const kg = safeNumber(f.amountKg, 0);
              const pct = totalGrain > 0 ? (kg / totalGrain) * 100 : 0;
              return `<tr><td class="chk">☐</td><td>${esc(f.name)} <span style="color:#71717a">(${fmt(f.ebc)} EBC)</span></td><td class="num"><strong>${kg.toFixed(2)} kg</strong></td><td class="num">${pct.toFixed(0)}%</td></tr>`;
            })
            .join('')}
        </tbody>
      </table>

      <table>
        <thead><tr><th class="chk">☐</th><th>Hefe</th><th>Menge</th><th class="num">Temp.</th></tr></thead>
        <tbody>
          ${recipe.yeasts
            .map(
              (y) =>
                `<tr><td class="chk">☐</td><td><strong>${esc(y.name)}</strong> <span style="color:#71717a">(${esc(y.lab)})</span></td><td>${esc(y.amount)}</td><td class="num">${fmt(recipe.fermentationTempC, 0, 19)} °C</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <div>
      <table>
        <thead><tr><th class="chk">☐</th><th>Hopfen (${Math.round(m.totalHopsGrams)} g)</th><th>Gabe</th><th class="num">Menge</th></tr></thead>
        <tbody>
          ${recipe.hops
            .map(
              (h) =>
                `<tr><td class="chk">☐</td><td>${esc(h.name)} <span style="color:#71717a">(${fmt(h.alphaAcid, 1, 5)}% α)</span></td><td>${esc(h.use)} (${fmt(h.timeMinutes, 0, 60)}${h.use === 'Stopfen' ? ' d' : ' min'}${h.use === 'Whirlpool' && h.whirlpoolTempC ? ` @ ${fmt(h.whirlpoolTempC, 0, 80)}°C` : ''})</td><td class="num"><strong>${fmt(h.amountGrams, 0, 0)} g</strong></td></tr>`
            )
            .join('')}
        </tbody>
      </table>

      <table>
        <thead><tr><th class="chk">☐</th><th>Brausalze &amp; Säure (${esc(targetWater.name)})</th><th class="num">Menge</th></tr></thead>
        <tbody>
          ${
            saltList.length > 0
              ? saltList
                  .map(
                    (s) =>
                      `<tr><td class="chk">☐</td><td>${esc(s.name)}</td><td class="num"><strong>${fmt(s.amount)} ${esc(s.unit)}</strong></td></tr>`
                  )
                  .join('')
              : `<tr><td class="chk">☐</td><td colspan="2">Keine Salze/Säure erforderlich (Quellwasser passt direkt).</td></tr>`
          }
          <tr><td class="chk"></td><td colspan="2" style="font-size:8.2pt;color:#52525b;">Basis: ${esc(sourceWater.name)} (${vol.totalWaterL.toFixed(1)} L ges.) → gesch. Maische-pH <strong>${waterResult.estimatedMashPh.toFixed(2)}</strong>, RA ${waterResult.residualAlkalinityDh.toFixed(1)} °dH, SO₄:Cl ${waterResult.so4ClRatio.toFixed(2)}:1. Tipp: Vorab entchloren (¼ Campden-Tab / über Nacht stehen lassen).</td></tr>
        </tbody>
      </table>
    </div>
  </div>

  ${
    recipe.miscs.length > 0
      ? `<table>
          <thead><tr><th class="chk">☐</th><th>Weitere Zusätze, Fruchtpürees &amp; Gewürze</th><th>Phase</th><th>Zeitpunkt</th><th class="num">Menge</th></tr></thead>
          <tbody>
            ${recipe.miscs
              .map(
                (mi) =>
                  `<tr><td class="chk">☐</td><td><strong>${esc(mi.name)}</strong></td><td>${esc(mi.use)}</td><td>${esc(mi.time)}</td><td class="num"><strong>${esc(mi.amount)}</strong></td></tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : ''
  }

  <h2>2. Brauprozess Schritt für Schritt (${esc(equipment.name)})</h2>
  <ol class="step-list">
    <li class="step-item">
      <div class="step-title">☐ Schritt 1 – Brauwasser &amp; Vorbereitung</div>
      <div class="step-body">
        Gesamt-Brauwasser <strong>${vol.totalWaterL.toFixed(1)} L</strong> abmessen:
        <strong>Hauptguss ${vol.mashWaterL.toFixed(1)} L</strong> in den Kessel füllen,
        <strong>Nachguss ${vol.spargeWaterL.toFixed(1)} L</strong> separat auf <strong>78 °C</strong> erhitzen.
        ${saltList.length > 0 ? `Berechnete Brausalze/Milchsäure (${saltList.map((s) => `${fmt(s.amount)} ${esc(s.unit)} ${esc(s.name.split(' ')[0])}`).join(', ')}) gründlich einrühren.` : ''}
        Malz schroten (nicht zu fein für sauberes Läutern im Malzrohr).
        ${mashMiscs.length > 0 ? ` Maische-Zusätze bereitlegen: ${mashMiscs.map((x) => `<strong>${esc(x.amount)} ${esc(x.name)}</strong>`).join(', ')}.` : ''}
      </div>
    </li>

    <li class="step-item">
      <div class="step-title">☐ Schritt 2 – Einmaischen &amp; Maischplan</div>
      <div class="step-body">
        Hauptguss auf Einmaischtemperatur <strong>${vol.strikeTempC.toFixed(1)} °C</strong> aufheizen, Malzrohr einsetzen, Malz klumpenfrei einrühren (Gesamtmaischevolumen: ${vol.mashVolumeWithGrainL.toFixed(1)} / ${fmt(equipment.kettleVolumeL, 0, 30)} L) und Umwälzpumpe leicht gedrosselt starten.
        <table style="margin-top:5px;">
          <thead><tr><th class="chk">☐</th><th>Rast</th><th class="num">Temperatur</th><th class="num">Dauer</th><th>Uhrzeit / Notiz</th></tr></thead>
          <tbody>
            ${recipe.mashSteps
              .map(
                (ms) =>
                  `<tr><td class="chk">☐</td><td><strong>${esc(ms.name)}</strong></td><td class="num"><strong>${fmt(ms.tempC, 0, 66)} °C</strong></td><td class="num">${fmt(ms.durationMin, 0, 60)} min</td><td>_________________</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </li>

    <li class="step-item">
      <div class="step-title">☐ Schritt 3 – Läutern &amp; Anschwänzen</div>
      <div class="step-body">
        Pumpe ausschalten, Malzrohr anheben und abtropfen lassen. Langsam mit <strong>${vol.spargeWaterL.toFixed(1)} L Nachgusswasser (78 °C)</strong> anschwänzen, bis das Pfannevoll-Volumen von <strong>${vol.preBoilVolumeL.toFixed(1)} L</strong> erreicht ist
        (verbleibender Überkoch-Freibord im ${fmt(equipment.kettleVolumeL, 0, 30)}-L-Kessel: <strong>${vol.boilHeadroomRemainingL.toFixed(1)} L</strong>).
        ${vwhHops.length > 0 ? `<br/><strong>Vorderwürzehopfung (jetzt zugeben):</strong> ${vwhHops.map((h) => `${fmt(h.amountGrams, 0, 0)} g ${esc(h.name)}`).join(', ')}.` : ''}
      </div>
    </li>

    <li class="step-item">
      <div class="step-title">☐ Schritt 4 – Würzekochen (${fmt(recipe.boilTimeMin, 0, 60)} Minuten)</div>
      <div class="step-body">
        Würze ohne Deckel wallend aufkochen (bei ~95 °C Eiweißbruch beobachten – Überkochgefahr!). Zeitplan während des Kochens:
        <ul>
          ${boilHops.map((h) => `<li>☐ <strong>${fmt(h.timeMinutes, 0, 60)} min vor Kochende:</strong> ${fmt(h.amountGrams, 0, 0)} g ${esc(h.name)} (${fmt(h.alphaAcid, 1, 5)}% α)</li>`).join('')}
          ${boilMiscs.map((mi) => `<li>☐ <strong>${esc(mi.time)}:</strong> ${esc(mi.amount)} ${esc(mi.name)}</li>`).join('')}
          ${boilHops.length === 0 && boilMiscs.length === 0 ? '<li>☐ Keine Kochgaben – sauber wallend durchkochen.</li>' : ''}
        </ul>
      </div>
    </li>

    <li class="step-item">
      <div class="step-title">☐ Schritt 5 – Whirlpool, Kühlen &amp; Anstellen</div>
      <div class="step-body">
        ${
          wpHops.length > 0
            ? `Heizung aus, Würze auf <strong>${fmt(wpHops[0].whirlpoolTempC ?? 78, 0, 78)} °C</strong> kühlen, Whirlpool-Hopfen zugeben (${wpHops.map((h) => `<strong>${fmt(h.amountGrams, 0, 0)} g ${esc(h.name)}</strong>`).join(', ')}) und <strong>${Math.max(...wpHops.map((h) => safeNumber(h.timeMinutes, 15)))} min</strong> ziehen lassen.<br/>`
            : ''
        }
        Gegenstromkühler/Kühlspirale kurz sterilisieren und die Würze zügig auf Anstelltemperatur <strong>${fmt(recipe.fermentationTempC, 0, 19)} °C</strong> abkühlen. Zielmenge im Gäreimer: <strong>${fmt(recipe.batchSizeL, 1, 23)} L</strong>. Stammwürze messen (Ziel: <strong>${m.ogPlato.toFixed(1)} °P</strong> / ${m.ogSg.toFixed(3)} SG), belüften und Hefe (<strong>${recipe.yeasts.map((y) => `${esc(y.amount)} ${esc(y.name)}`).join(', ')}</strong>) anstellen.
      </div>
    </li>

    <li class="step-item">
      <div class="step-title">☐ Schritt 6 – Gärung, Stopfen &amp; Abfüllung</div>
      <div class="step-body">
        Hauptgärung bei <strong>${fmt(recipe.fermentationTempC, 0, 19)} °C</strong> bis Restextrakt stabil (Ziel: ca. <strong>${m.fgPlato.toFixed(1)} °P</strong>).
        ${
          dryHops.length > 0 || fermMiscs.length > 0
            ? `<ul>
                ${dryHops.map((h) => `<li>☐ <strong>Stopfen (${fmt(h.timeMinutes, 0, 4)} Tage):</strong> ${fmt(h.amountGrams, 0, 0)} g ${esc(h.name)}</li>`).join('')}
                ${fermMiscs.map((mi) => `<li>☐ <strong>${esc(mi.time)}:</strong> ${esc(mi.amount)} ${esc(mi.name)}</li>`).join('')}
              </ul>`
            : ''
        }
        <strong>Karbonisierung (${fmt(recipe.carbonationGL, 1, 5.0)} g/L CO₂):</strong>
        Flaschengärung ca. <strong>${Math.round(carb.tableSugarGramsTotal)} g Haushaltszucker</strong> (${carb.tableSugarPerLiter.toFixed(1)} g/L), alternativ <strong>${carb.speiseMlTotal} ml Speise</strong> (ca. ${carb.speiseMlPer500ml} ml/0,5L) oder Keg-Zwangskarbonisierung bei 5 °C mit <strong>${carb.kegPressureBar.toFixed(2)} bar</strong>.
      </div>
    </li>
  </ol>

  <h2>3. Brautag-Messwerte &amp; Notizen</h2>
  <div class="log-grid">
    <div class="log-cell">Maische-pH gemessen:</div>
    <div class="log-cell">Stammwürze OG (°P):</div>
    <div class="log-cell">Ausschlagwürze (L):</div>
    <div class="log-cell">Restextrakt FG (°P):</div>
  </div>
  <div class="notes-area">${recipe.notes ? `<strong>Rezept-Tipps:</strong>\n${esc(recipe.notes)}` : 'Eigene Brautag- & Verkostungsnotizen:'}</div>

  <div class="footer">
    <span>Erstellt mit Brewchain · ${esc(equipment.name)}</span>
    <span>Gedruckt am ${new Date().toLocaleDateString('de-DE')}</span>
  </div>
</body>
</html>`;

  // Open CSP-protected print popup without opener reference or inline scripts; fallback to sandboxed iframe
  const popup = window.open('', '_blank', 'width=900,height=1050');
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
        // Ignore if user closed print window early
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
