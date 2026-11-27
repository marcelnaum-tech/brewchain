import React, { useEffect, useState } from 'react';
import { BookOpen, Calculator, Droplets, RotateCcw } from 'lucide-react';
import { EquipmentProfile, Recipe, WaterAdditions, WaterProfile } from '../types/brewing';
import { DEFAULT_SOURCE_WATER, TARGET_WATER_PROFILES } from '../data/defaults';
import {
  calculateGrainfatherG30Volumes,
  calculateOptimalWaterAdditions,
  calculateRecipeMetrics,
  calculateWaterChemistry,
  getAcidulatedMaltPercent,
} from '../lib/brewingMath';

interface WaterViewProps {
  sourceWater: WaterProfile;
  recipes: Recipe[];
  equipment: EquipmentProfile;
  initialRecipeId: string | null;
  onUpdateSourceWater: (w: WaterProfile) => void;
}

export const WaterView: React.FC<WaterViewProps> = ({
  sourceWater,
  recipes,
  equipment,
  initialRecipeId,
  onUpdateSourceWater,
}) => {
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(initialRecipeId || '');
  const [targetId, setTargetId] = useState(TARGET_WATER_PROFILES[1].id);
  const [waterVolumeL, setWaterVolumeL] = useState(28);
  const [beerEbc, setBeerEbc] = useState(10);
  const [acidMaltPct, setAcidMaltPct] = useState(0);
  const [calcNotice, setCalcNotice] = useState<string | null>(null);
  const [additions, setAdditions] = useState<WaterAdditions>({
    caso4Grams: 1.0,
    cacl2Grams: 3.0,
    mgso4Grams: 0,
    naclGrams: 0,
    nahco3Grams: 0,
    lacticAcid80Ml: 0,
  });

  const applyRecipeWaterContext = (recipeId: string, autoCalculate = false) => {
    setSelectedRecipeId(recipeId);
    const rec = recipes.find((r) => r.id === recipeId);
    if (!rec) return;

    const vols = calculateGrainfatherG30Volumes(rec, equipment);
    const metrics = calculateRecipeMetrics(rec, equipment);
    const roundedVol = Math.round(vols.totalWaterL * 10) / 10;
    const roundedEbc = Math.max(3, Math.round(metrics.ebc));
    const roundedAcidPct = Math.round(getAcidulatedMaltPercent(rec) * 10) / 10;
    const profileId =
      rec.waterTargetProfileId && TARGET_WATER_PROFILES.some((p) => p.id === rec.waterTargetProfileId)
        ? rec.waterTargetProfileId
        : TARGET_WATER_PROFILES[1].id;

    setWaterVolumeL(roundedVol);
    setBeerEbc(roundedEbc);
    setAcidMaltPct(roundedAcidPct);
    setTargetId(profileId);

    if (autoCalculate) {
      const targetProfile = TARGET_WATER_PROFILES.find((p) => p.id === profileId) ?? TARGET_WATER_PROFILES[0];
      const optimal = calculateOptimalWaterAdditions(
        sourceWater,
        targetProfile,
        roundedVol,
        roundedEbc,
        roundedAcidPct
      );
      setAdditions(optimal);
      setCalcNotice(
        `Brausalze & Säure automatisch für „${rec.name}“ (${targetProfile.name}, ${roundedVol} L${roundedAcidPct > 0 ? `, inkl. ${roundedAcidPct}% Sauermalz` : ''}) berechnet!`
      );
    } else {
      setCalcNotice(null);
    }
  };

  useEffect(() => {
    if (initialRecipeId) {
      applyRecipeWaterContext(initialRecipeId, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRecipeId]);

  const target = TARGET_WATER_PROFILES.find((t) => t.id === targetId) ?? TARGET_WATER_PROFILES[0];
  const calc = calculateWaterChemistry(sourceWater, additions, waterVolumeL, beerEbc, acidMaltPct);

  const handleAutoCalculate = () => {
    const optimal = calculateOptimalWaterAdditions(
      sourceWater,
      target,
      waterVolumeL,
      beerEbc,
      acidMaltPct
    );
    setAdditions(optimal);
    setCalcNotice(
      `Optimal berechnet für ${target.name} (${waterVolumeL} L, ${beerEbc} EBC${acidMaltPct > 0 ? `, ${acidMaltPct}% Sauermalz` : ''}) – Ziel Maische-pH ~5,38!`
    );
  };

  const ions: { key: keyof Pick<WaterProfile, 'ca' | 'mg' | 'na' | 'cl' | 'so4' | 'hco3'>; label: string }[] = [
    { key: 'ca', label: 'Calcium (Ca²⁺)' },
    { key: 'mg', label: 'Magnesium (Mg²⁺)' },
    { key: 'na', label: 'Natrium (Na⁺)' },
    { key: 'cl', label: 'Chlorid (Cl⁻)' },
    { key: 'so4', label: 'Sulfat (SO₄²⁻)' },
    { key: 'hco3', label: 'Hydrogencarbonat (HCO₃⁻)' },
  ];

  const phOk = calc.estimatedMashPh >= 5.2 && calc.estimatedMashPh <= 5.55;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-stone-100 sm:text-2xl">Brauwasser-Aufbereitung</h1>
          <p className="text-xs text-stone-400">
            Rezept wählen → hinterlegtes Wasserprofil laden → Brausalze &amp; Milchsäure per 1-Klick berechnen
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAutoCalculate}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Calculator className="h-3.5 w-3.5" />
            Brausalze berechnen
          </button>
          <button
            type="button"
            onClick={() => {
              setAdditions({
                caso4Grams: 0,
                cacl2Grams: 0,
                mgso4Grams: 0,
                naclGrams: 0,
                nahco3Grams: 0,
                lacticAcid80Ml: 0,
              });
              setCalcNotice(null);
            }}
            className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Zurücksetzen
          </button>
        </div>
      </div>

      {/* Recipe Water Profile Selector Bar */}
      <div className="glass-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 text-xs">
          <BookOpen className="h-4 w-4 shrink-0 text-amber-400" />
          <span className="font-semibold text-zinc-200">Wasserprofil aus Rezept laden:</span>
        </div>
        <div className="flex flex-1 flex-wrap items-center gap-2 sm:max-w-xl">
          <select
            value={selectedRecipeId}
            onChange={(e) => applyRecipeWaterContext(e.target.value, false)}
            className="min-w-[220px] flex-1 rounded-xl border border-white/15 bg-zinc-950/80 px-3 py-2 text-xs text-zinc-100"
          >
            <option value="">— Rezept auswählen (übernimmt Profil, Liter &amp; EBC) —</option>
            {recipes.map((r) => {
              const wp = TARGET_WATER_PROFILES.find((p) => p.id === r.waterTargetProfileId);
              return (
                <option key={r.id} value={r.id}>
                  {r.name} ({wp ? wp.name : 'Standard'})
                </option>
              );
            })}
          </select>
          <button
            type="button"
            onClick={handleAutoCalculate}
            className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
          >
            Berechnen
          </button>
        </div>
      </div>

      {calcNotice && (
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-300">
          ✓ {calcNotice}
        </div>
      )}

      {/* KPI Banner */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Geschätzter Maische-pH</div>
          <div className={`metric-num mt-2 text-3xl font-bold ${phOk ? 'text-emerald-400' : 'text-amber-400'}`}>
            {calc.estimatedMashPh.toFixed(2)}
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">Optimal: 5,20 – 5,55</div>
        </div>
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Restalkalität (RA)</div>
          <div className="metric-num mt-2 text-3xl font-bold text-sky-300">{calc.residualAlkalinityDh.toFixed(1)} °dH</div>
          <div className="mt-1 text-[11px] text-zinc-500">Helle Biere: -2 bis +2 °dH</div>
        </div>
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Sulfat : Chlorid</div>
          <div className="metric-num mt-2 text-3xl font-bold text-amber-300">{calc.so4ClRatio.toFixed(2)} : 1</div>
          <div className="mt-1 text-[11px] text-zinc-400">{calc.balanceLabel}</div>
        </div>
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Gesamt-Brauwasser</div>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="number"
              step="0.5"
              value={waterVolumeL}
              onChange={(e) => setWaterVolumeL(Number(e.target.value))}
              className="metric-num w-20 rounded-xl border border-white/10 bg-zinc-950/75 px-2.5 py-1 text-xl font-bold text-white"
            />
            <span className="text-sm text-zinc-400">Liter</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500">
            <span>Farbe:</span>
            <input
              type="number"
              value={beerEbc}
              onChange={(e) => setBeerEbc(Math.max(0, Number(e.target.value)))}
              className="metric-num w-12 rounded-lg border border-white/10 bg-zinc-950/75 px-1.5 text-zinc-200"
            />
            <span>EBC · Sauermalz:</span>
            <input
              type="number"
              step="0.5"
              min="0"
              max="10"
              value={acidMaltPct}
              onChange={(e) => setAcidMaltPct(Math.max(0, Number(e.target.value)))}
              className="metric-num w-12 rounded-lg border border-white/10 bg-zinc-950/75 px-1.5 text-zinc-200"
              title="Sauermalz-Anteil in % der Schüttung (ca. -0,10 pH je 1%)"
            />
            <span>%</span>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Source Water */}
        <div className="glass-card space-y-3 rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-100">
              <Droplets className="h-4 w-4 text-sky-400" />
              1. Dein Leitungswasser (mg/L)
            </h2>
            <button
              onClick={() => onUpdateSourceWater({ ...DEFAULT_SOURCE_WATER })}
              className="rounded-lg border border-stone-700 px-2 py-1 text-[10px] text-stone-300 hover:bg-stone-800"
              title="Offizielle Wasserwerte WAG Roetgen 2025 wiederherstellen"
            >
              Roetgen 2025
            </button>
          </div>
          <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 px-3 py-2 text-[11px]">
            <div className="font-semibold text-sky-200">{sourceWater.name}</div>
            {sourceWater.description && (
              <div className="mt-0.5 text-stone-400">{sourceWater.description}</div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {ions.map((ion) => (
              <div key={ion.key}>
                <label className="text-stone-400">{ion.label}</label>
                <input
                  type="number"
                  step="0.1"
                  value={sourceWater[ion.key]}
                  onChange={(e) =>
                    onUpdateSourceWater({ ...sourceWater, [ion.key]: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-1.5 text-stone-100"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Salt & Acid Additions */}
        <div className="glass-card space-y-3 rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-stone-100">2. Brausalze &amp; Milchsäure</h2>
            <button
              type="button"
              onClick={handleAutoCalculate}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/30 hover:bg-amber-500/30"
            >
              <Calculator className="h-3 w-3" /> Auto-Berechnung
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {[
              { key: 'caso4Grams', label: 'Braugips (CaSO₄ · 2H₂O)', unit: 'g', hint: 'Erhöht Sulfat (Hopfenbittere) & Ca' },
              { key: 'cacl2Grams', label: 'Calciumchlorid (CaCl₂ · 2H₂O)', unit: 'g', hint: 'Erhöht Chlorid (Malzfülle / NEIPA) & Ca' },
              { key: 'mgso4Grams', label: 'Bittersalz (MgSO₄ · 7H₂O)', unit: 'g', hint: 'Erhöht Magnesium & Sulfat' },
              { key: 'naclGrams', label: 'Kochsalz (NaCl, unjodiert)', unit: 'g', hint: 'Rundet Vollmundigkeit ab' },
              { key: 'nahco3Grams', label: 'Natron (NaHCO₃)', unit: 'g', hint: 'Hebt Maische-pH bei dunklen Stouts' },
              { key: 'lacticAcid80Ml', label: 'Milchsäure 80%', unit: 'ml', hint: 'Senkt Restalkalität & Maische-pH' },
            ].map((field) => {
              const val = additions[field.key as keyof WaterAdditions] ?? 0;
              return (
                <div key={field.key} className="rounded-xl bg-[#14110f] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-stone-200">{field.label}</div>
                      <div className="text-[10px] text-stone-500">{field.hint}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={val}
                        onChange={(e) =>
                          setAdditions({ ...additions, [field.key]: Math.max(0, Number(e.target.value)) })
                        }
                        className="metric-num w-16 rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-right font-semibold text-amber-300"
                      />
                      <span className="w-5 text-stone-400">{field.unit}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Target Profile Comparison */}
        <div className="glass-card space-y-3 rounded-3xl p-5">
          <h2 className="text-sm font-semibold text-stone-100">3. Ziel-Wasserprofil Vergleich</h2>
          <select
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="w-full rounded-xl border border-stone-700 bg-[#14110f] px-3 py-2 text-xs text-stone-100"
          >
            {TARGET_WATER_PROFILES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {target.description && <p className="text-[11px] text-stone-400">{target.description}</p>}

          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-4 px-2 text-[10px] uppercase text-stone-500">
              <span>Ion</span>
              <span className="text-right">Quelle</span>
              <span className="text-right">Ergebnis</span>
              <span className="text-right">Ziel</span>
            </div>
            {ions.map((ion) => {
              const resVal = calc.resulting[ion.key];
              const tgtVal = target[ion.key];
              const diff = Math.abs(resVal - tgtVal);
              const close = diff <= Math.max(20, tgtVal * 0.25);
              return (
                <div
                  key={ion.key}
                  className="grid grid-cols-4 items-center rounded-lg bg-[#14110f] px-2.5 py-2"
                >
                  <span className="font-medium text-stone-300">{ion.key.toUpperCase()}</span>
                  <span className="metric-num text-right text-stone-500">{sourceWater[ion.key]}</span>
                  <span className={`metric-num text-right font-bold ${close ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {resVal}
                  </span>
                  <span className="metric-num text-right text-stone-400">{tgtVal}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
