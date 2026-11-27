import React, { useState } from 'react';
import { Droplets, RotateCcw } from 'lucide-react';
import { WaterAdditions, WaterProfile } from '../types/brewing';
import { DEFAULT_SOURCE_WATER, TARGET_WATER_PROFILES } from '../data/defaults';
import { calculateWaterChemistry } from '../lib/brewingMath';

interface WaterViewProps {
  sourceWater: WaterProfile;
  onUpdateSourceWater: (w: WaterProfile) => void;
}

export const WaterView: React.FC<WaterViewProps> = ({ sourceWater, onUpdateSourceWater }) => {
  const [targetId, setTargetId] = useState(TARGET_WATER_PROFILES[1].id);
  const [waterVolumeL, setWaterVolumeL] = useState(28);
  const [beerEbc, setBeerEbc] = useState(10);
  const [additions, setAdditions] = useState<WaterAdditions>({
    caso4Grams: 1.0,
    cacl2Grams: 3.0,
    mgso4Grams: 0,
    naclGrams: 0,
    lacticAcid80Ml: 0,
  });

  const target = TARGET_WATER_PROFILES.find((t) => t.id === targetId) ?? TARGET_WATER_PROFILES[0];
  const calc = calculateWaterChemistry(sourceWater, additions, waterVolumeL, beerEbc);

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
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-stone-100 sm:text-2xl">Brauwasser-Aufbereitung</h1>
          <p className="text-xs text-stone-400">
            Salze, Milchsäure, Restalkalität (°dH), SO₄:Cl-Verhältnis & geschätzter Maische-pH
          </p>
        </div>
        <button
          onClick={() =>
            setAdditions({ caso4Grams: 0, cacl2Grams: 0, mgso4Grams: 0, naclGrams: 0, lacticAcid80Ml: 0 })
          }
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs text-stone-300 hover:bg-stone-700"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Zugaben zurücksetzen
        </button>
      </div>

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
              value={waterVolumeL}
              onChange={(e) => setWaterVolumeL(Number(e.target.value))}
              className="metric-num w-20 rounded-xl border border-white/10 bg-zinc-950/75 px-2.5 py-1 text-xl font-bold text-white"
            />
            <span className="text-sm text-zinc-400">Liter</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-zinc-500">
            <span>Bierfarbe:</span>
            <input
              type="number"
              value={beerEbc}
              onChange={(e) => setBeerEbc(Number(e.target.value))}
              className="metric-num w-12 rounded-lg border border-white/10 bg-zinc-950/75 px-1.5 text-zinc-200"
            />
            <span>EBC</span>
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
          <h2 className="text-sm font-semibold text-stone-100">2. Brausalze & Milchsäure</h2>
          <div className="space-y-2.5 text-xs">
            {[
              { key: 'caso4Grams', label: 'Braugips (CaSO₄ · 2H₂O)', unit: 'g', hint: 'Erhöht Sulfat (Hopfenbittere) & Ca' },
              { key: 'cacl2Grams', label: 'Calciumchlorid (CaCl₂ · 2H₂O)', unit: 'g', hint: 'Erhöht Chlorid (Malzfülle) & Ca' },
              { key: 'mgso4Grams', label: 'Bittersalz (MgSO₄ · 7H₂O)', unit: 'g', hint: 'Erhöht Magnesium & Sulfat' },
              { key: 'naclGrams', label: 'Kochsalz (NaCl, unjodiert)', unit: 'g', hint: 'Rundet Vollmundigkeit ab' },
              { key: 'lacticAcid80Ml', label: 'Milchsäure 80%', unit: 'ml', hint: 'Senkt Restalkalität & Maische-pH' },
            ].map((field) => {
              const val = additions[field.key as keyof WaterAdditions];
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
                        className="w-16 rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-right font-semibold text-amber-300"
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
                  <span className="text-right text-stone-500">{sourceWater[ion.key]}</span>
                  <span className={`text-right font-bold ${close ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {resVal}
                  </span>
                  <span className="text-right text-stone-400">{tgtVal}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
