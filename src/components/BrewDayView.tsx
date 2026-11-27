import React, { useEffect, useMemo, useState } from 'react';
import {
  Bluetooth,
  CheckCircle2,
  Circle,
  Droplets,
  Flame,
  PackageMinus,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Thermometer,
  Volume2,
} from 'lucide-react';
import { Batch, EquipmentProfile, Recipe } from '../types/brewing';
import {
  calculateActualEfficiency,
  calculateGrainfatherG30Volumes,
  calculateRecipeMetrics,
  correctHydrometerPlato,
} from '../lib/brewingMath';
import { playBrewAlarm } from '../lib/audioAlert';

export interface TimerStep {
  id: string;
  phase: 'Maischen' | 'Kochen' | 'Whirlpool';
  title: string;
  detail: string;
  durationSec: number;
  alerts?: { atRemainingSec: number; label: string }[];
}

export interface BrewTimerState {
  batchId: string | null;
  stepIdx: number;
  running: boolean;
  endTimeMs: number | null;
  remainingSec: number;
  firedAlerts: Record<string, boolean>;
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function buildBrewDaySteps(batch: Batch | null, equipmentName = 'Brauanlage'): TimerStep[] {
  if (!batch) return [];
  const r = batch.recipeSnapshot;
  const list: TimerStep[] = r.mashSteps.map((ms) => ({
    id: `mash-${ms.id}`,
    phase: 'Maischen',
    title: `${ms.name} (${ms.tempC} °C)`,
    detail: `${equipmentName} Solltemperatur: ${ms.tempC} °C für ${ms.durationMin} Minuten`,
    durationSec: Math.max(1, ms.durationMin) * 60,
  }));

  const boilHops = r.hops
    .filter((h) => h.use === 'Kochen' || h.use === 'Vorderwürze')
    .sort((a, b) => b.timeMinutes - a.timeMinutes);

  list.push({
    id: 'boil-main',
    phase: 'Kochen',
    title: `Würzekochen (${r.boilTimeMin} min)`,
    detail:
      boilHops.length > 0
        ? boilHops.map((h) => `${h.timeMinutes}m: ${h.amountGrams}g ${h.name}`).join(' · ')
        : 'Wallend kochen ohne Deckel',
    durationSec: Math.max(1, r.boilTimeMin) * 60,
    alerts: boilHops
      .filter((h) => h.use === 'Kochen')
      .map((h) => ({
        atRemainingSec: h.timeMinutes * 60,
        label: `Hopfengabe jetzt: ${h.amountGrams} g ${h.name} (${h.timeMinutes} min)`,
      })),
  });

  const wpHops = r.hops.filter((h) => h.use === 'Whirlpool');
  if (wpHops.length > 0) {
    const wpTime = Math.max(...wpHops.map((h) => h.timeMinutes || 15));
    const wpTemp = wpHops[0].whirlpoolTempC ?? 80;
    list.push({
      id: 'whirlpool',
      phase: 'Whirlpool',
      title: `Whirlpool / Hopstand (${wpTemp} °C)`,
      detail: wpHops.map((h) => `${h.amountGrams}g ${h.name}`).join(', '),
      durationSec: wpTime * 60,
    });
  }
  return list;
}

interface BrewDayViewProps {
  batches: Batch[];
  recipes: Recipe[];
  equipment: EquipmentProfile;
  activeBatchId: string | null;
  timer: BrewTimerState;
  onUpdateTimer: React.Dispatch<React.SetStateAction<BrewTimerState>>;
  onSelectBatch: (id: string) => void;
  onUpdateBatch: (batch: Batch) => void;
  onCreateBatch: (recipeId: string) => void;
  onDeductInventory: (batchId: string) => void;
}

const BREWDAY_CHECKLIST = [
  { id: 'water', label: 'Brauwasser abmessen & ggf. mit Salzen/Milchsäure aufbereiten' },
  { id: 'milling', label: 'Malz schroten (Malzrohr-Empfehlung: nicht zu fein, ca. 1,2–1,4 mm Spalt)' },
  { id: 'mashin', label: 'Hauptguss auf Einmaischtemperatur heizen, Malzrohr & Bodenplatte einsetzen' },
  { id: 'recirc', label: 'Überlaufrohr prüfen, Oberplatte auflegen & Umwälzpumpe sanft starten' },
  { id: 'sparge', label: 'Nachgusswasser (78 °C) bereithalten, Malzrohr hochheben & langsam anschwänzen' },
  { id: 'boil', label: 'Aufkochen (bei ~95 °C Eiweißbruch beobachten – Überkochgefahr!), Hopfen nach Timer' },
  { id: 'chill', label: 'Kühler 5 min mit heißer Würze sterilisieren, dann auf Anstelltemperatur kühlen' },
  { id: 'pitch', label: 'Stammwürze messen, Würze belüften, Hefe anstellen & Gärtracking starten' },
];

export const BrewDayView: React.FC<BrewDayViewProps> = ({
  batches,
  recipes,
  equipment,
  activeBatchId,
  timer,
  onUpdateTimer,
  onSelectBatch,
  onUpdateBatch,
  onCreateBatch,
  onDeductInventory,
}) => {
  const batch = useMemo(
    () => batches.find((b) => b.id === activeBatchId) ?? batches[0] ?? null,
    [batches, activeBatchId]
  );

  const [newRecipeId, setNewRecipeId] = useState(recipes[0]?.id ?? '');
  const [btStatus, setBtStatus] = useState<string>('Nicht verbunden');
  // Hydrometer 20°C temperature correction helper
  const [hydroReading, setHydroReading] = useState('11.5');
  const [hydroTempC, setHydroTempC] = useState('32');

  const steps = useMemo(
    () => buildBrewDaySteps(batch, equipment.name),
    [batch, equipment.name]
  );

  // Initialize timer only when switching to a different batch (preserves running timer across tab switches!)
  useEffect(() => {
    if (!batch) return;
    if (timer.batchId !== batch.id) {
      const firstDur = steps[0]?.durationSec ?? 0;
      onUpdateTimer({
        batchId: batch.id,
        stepIdx: 0,
        running: false,
        endTimeMs: null,
        remainingSec: firstDur,
        firedAlerts: {},
      });
    }
  }, [batch, steps, timer.batchId, onUpdateTimer]);

  const selectStep = (nextIdx: number) => {
    const safeIdx = Math.max(0, Math.min(steps.length - 1, nextIdx));
    const dur = steps[safeIdx]?.durationSec ?? 0;
    onUpdateTimer({
      batchId: batch?.id ?? null,
      stepIdx: safeIdx,
      running: false,
      endTimeMs: null,
      remainingSec: dur,
      firedAlerts: {},
    });
  };

  const toggleRunning = () => {
    onUpdateTimer((prev) => {
      if (prev.running) {
        const rem = prev.endTimeMs
          ? Math.max(0, Math.ceil((prev.endTimeMs - Date.now()) / 1000))
          : prev.remainingSec;
        return { ...prev, running: false, endTimeMs: null, remainingSec: rem };
      }
      const startSec =
        prev.remainingSec > 0 ? prev.remainingSec : (steps[prev.stepIdx]?.durationSec ?? 60);
      return {
        ...prev,
        running: true,
        remainingSec: startSec,
        endTimeMs: Date.now() + startSec * 1000,
      };
    });
  };

  const resetCurrentStep = () => {
    const dur = steps[timer.stepIdx]?.durationSec ?? 0;
    onUpdateTimer((prev) => ({
      ...prev,
      running: false,
      endTimeMs: null,
      remainingSec: dur,
      firedAlerts: {},
    }));
  };

  const handleConnectG30Bluetooth = async () => {
    const nav = navigator as unknown as {
      bluetooth?: { requestDevice: (opts: unknown) => Promise<{ name?: string }> };
    };
    if (!nav.bluetooth) {
      setBtStatus('Web Bluetooth nur in Chrome/Edge (Desktop & Android) verfügbar.');
      return;
    }
    try {
      setBtStatus('Suche nach Grainfather G30 Controller...');
      const device = await nav.bluetooth.requestDevice({
        filters: [{ namePrefix: 'Grainfather' }],
        optionalServices: ['0000cdd0-0000-1000-8000-00805f9b34fb'],
      });
      setBtStatus(`Verbunden: ${device.name || 'Grainfather G30'}`);
    } catch {
      setBtStatus('Verbindung abgebrochen oder kein G30 in Reichweite.');
    }
  };

  if (!batch) {
    return (
      <div className="rounded-2xl border border-stone-800 bg-[#1c1815] p-8 text-center">
        <p className="text-sm text-stone-400">Noch kein Sud vorhanden. Starte deinen ersten Brautag!</p>
        {recipes[0] && (
          <button
            onClick={() => onCreateBatch(recipes[0].id)}
            className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950"
          >
            Neuen Sud starten
          </button>
        )}
      </div>
    );
  }

  const metrics = calculateRecipeMetrics(batch.recipeSnapshot, equipment);
  const g30 = calculateGrainfatherG30Volumes(batch.recipeSnapshot, equipment);
  const actualEff =
    batch.measuredOGPlato && batch.measuredVolumeL
      ? calculateActualEfficiency(batch.recipeSnapshot, batch.measuredOGPlato, batch.measuredVolumeL)
      : null;
  const currentStep = steps[timer.stepIdx] ?? steps[0];

  const correctedHydroPlato = correctHydrometerPlato(
    Number(hydroReading.replace(',', '.')) || 0,
    Number(hydroTempC.replace(',', '.')) || 20,
    20
  );

  return (
    <div className="space-y-5">
      {/* Batch Selector + New Batch */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-stone-100 sm:text-2xl">{equipment.name} Brautag</h1>
          <p className="text-xs text-stone-400">
            Hintergrundfester Echtzeit-Timer (läuft bei Tab-Wechsel weiter), Wassermengen &amp; Spindel-Korrektur
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={batch.id}
            onChange={(e) => onSelectBatch(e.target.value)}
            className="rounded-xl border border-stone-700 bg-[#1c1815] px-3 py-2 text-xs text-stone-100"
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.status})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1">
            <select
              value={newRecipeId}
              onChange={(e) => setNewRecipeId(e.target.value)}
              className="max-w-[160px] rounded-xl border border-stone-700 bg-[#1c1815] px-2.5 py-2 text-xs text-stone-300"
            >
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <button
              onClick={() => newRecipeId && onCreateBatch(newRecipeId)}
              className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-400"
            >
              + Neuer Sud
            </button>
          </div>
        </div>
      </div>

      {/* Live Timer Hero */}
      {currentStep && (
        <div className="glass-card relative overflow-hidden rounded-3xl border-amber-400/25 p-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-500/20 blur-3xl" />
          <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/25">
                <Flame className="h-3.5 w-3.5" />
                Schritt {timer.stepIdx + 1} / {steps.length} · {currentStep.phase}
                {timer.running && <span className="ml-1 text-emerald-300">· Läuft im Hintergrund</span>}
              </div>
              <h2 className="mt-2.5 text-2xl font-extrabold text-white">{currentStep.title}</h2>
              <p className="mt-1 text-xs text-zinc-300">{currentStep.detail}</p>
            </div>

            <div className="flex items-center gap-4">
              <div className="metric-num bg-gradient-to-b from-amber-200 to-amber-500 bg-clip-text text-5xl font-bold tracking-tight text-transparent sm:text-6xl">
                {formatTime(timer.remainingSec)}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleRunning}
                  className="btn-primary flex h-12 w-12 items-center justify-center rounded-2xl"
                  title={timer.running ? 'Pause' : 'Start'}
                >
                  {timer.running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                </button>
                <button
                  onClick={resetCurrentStep}
                  className="btn-glass flex h-10 w-10 items-center justify-center rounded-xl"
                  title="Zurücksetzen"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  onClick={() => selectStep(timer.stepIdx + 1)}
                  className="btn-glass flex h-10 w-10 items-center justify-center rounded-xl"
                  title="Nächster Schritt"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <button
                  onClick={() => playBrewAlarm(2)}
                  className="btn-glass flex h-10 w-10 items-center justify-center rounded-xl"
                  title="Signalton testen"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Step timeline pills */}
          <div className="relative mt-5 flex flex-wrap gap-1.5">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => selectStep(idx)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  idx === timer.stepIdx
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950 shadow-md shadow-amber-500/25'
                    : idx < timer.stepIdx
                      ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25'
                      : 'bg-white/[0.05] text-zinc-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {idx + 1}. {s.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Water Plan + Measurements + Checklist */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Water Plan */}
        <div className="glass-card rounded-3xl p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-stone-100">
            <Droplets className="h-4 w-4 text-sky-400" />
            Wasser- &amp; Schüttungsplan
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between rounded-lg bg-[#14110f] px-3 py-2">
              <span className="text-stone-400">Hauptguss (inkl. {equipment.mashTunDeadspaceL} L Totraum)</span>
              <span className="font-bold text-sky-300">{g30.mashWaterL.toFixed(1)} L</span>
            </div>
            <div className="flex justify-between rounded-lg bg-[#14110f] px-3 py-2">
              <span className="text-stone-400">Einmaischtemperatur</span>
              <span className="font-bold text-amber-300">{g30.strikeTempC.toFixed(1)} °C</span>
            </div>
            <div className="flex justify-between rounded-lg bg-[#14110f] px-3 py-2">
              <span className="text-stone-400">Nachguss (78 °C)</span>
              <span className="font-bold text-sky-300">{g30.spargeWaterL.toFixed(1)} L</span>
            </div>
            <div className="flex justify-between rounded-lg bg-[#14110f] px-3 py-2">
              <span className="text-stone-400">Pfannevoll (Kochbeginn)</span>
              <span className="font-semibold text-stone-200">{g30.preBoilVolumeL.toFixed(1)} L</span>
            </div>
            <div className="flex justify-between rounded-lg bg-[#14110f] px-3 py-2">
              <span className="text-stone-400">Ziel Ausschlagwürze</span>
              <span className="font-semibold text-stone-200">{g30.fermenterVolumeL.toFixed(1)} L</span>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-stone-800 bg-[#14110f] p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-medium text-stone-200">
                <Bluetooth className="h-3.5 w-3.5 text-sky-400" />
                G30 Bluetooth (Beta)
              </span>
              <button
                onClick={handleConnectG30Bluetooth}
                className="rounded-lg bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-500/25"
              >
                Koppeln
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-stone-400">{btStatus}</p>
          </div>
        </div>

        {/* Brewday Measurements & Actual BHE + Hydrometer Temp Correction */}
        <div className="glass-card space-y-3 rounded-3xl p-5">
          <h3 className="text-sm font-semibold text-stone-100">Messwerte &amp; Sudhausausbeute</h3>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="text-stone-400">Gemessene OG (°P @ 20°C)</label>
              <input
                type="number"
                step="0.1"
                value={batch.measuredOGPlato ?? ''}
                placeholder={metrics.ogPlato.toFixed(1)}
                onChange={(e) =>
                  onUpdateBatch({
                    ...batch,
                    measuredOGPlato: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-1.5 text-stone-100"
              />
            </div>
            <div>
              <label className="text-stone-400">Ausschlagwürze (L)</label>
              <input
                type="number"
                step="0.1"
                value={batch.measuredVolumeL ?? ''}
                placeholder={String(batch.recipeSnapshot.batchSizeL)}
                onChange={(e) =>
                  onUpdateBatch({
                    ...batch,
                    measuredVolumeL: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-1.5 text-stone-100"
              />
            </div>
            <div>
              <label className="text-stone-400">Maische-pH</label>
              <input
                type="number"
                step="0.05"
                value={batch.mashPhMeasured ?? ''}
                placeholder="5.40"
                onChange={(e) =>
                  onUpdateBatch({
                    ...batch,
                    mashPhMeasured: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-1.5 text-stone-100"
              />
            </div>
            <div>
              <label className="text-stone-400">Sud-Status</label>
              <select
                value={batch.status}
                onChange={(e) => onUpdateBatch({ ...batch, status: e.target.value as Batch['status'] })}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2 py-1.5 text-stone-100"
              >
                <option value="Geplant">Geplant</option>
                <option value="Brautag">Brautag</option>
                <option value="Gärung">Gärung</option>
                <option value="Reifung">Reifung</option>
                <option value="Abgefüllt">Abgefüllt</option>
              </select>
            </div>
          </div>

          {/* Spindel Temperatur-Korrektur (20 °C Eichung) */}
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-2.5 text-xs">
            <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-amber-200">
              <span className="flex items-center gap-1">
                <Thermometer className="h-3.5 w-3.5 text-amber-400" />
                Spindel-Temperaturkorrektur (20 °C Eichung)
              </span>
              <span className="metric-num font-bold text-amber-300">= {correctedHydroPlato.toFixed(1)} °P</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <input
                value={hydroReading}
                onChange={(e) => setHydroReading(e.target.value)}
                className="metric-num w-16 rounded-lg border border-stone-700 bg-[#14110f] px-2 py-1 text-stone-100"
                title="Abgelesener Spindelwert in °P"
              />
              <span className="text-[11px] text-stone-400">°P bei</span>
              <input
                value={hydroTempC}
                onChange={(e) => setHydroTempC(e.target.value)}
                className="metric-num w-14 rounded-lg border border-stone-700 bg-[#14110f] px-2 py-1 text-stone-100"
                title="Würzetemperatur in °C"
              />
              <span className="text-[11px] text-stone-400">°C</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateBatch({
                    ...batch,
                    measuredOGPlato: Number(correctedHydroPlato.toFixed(1)),
                  })
                }
                className="ml-auto rounded-lg bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/30"
              >
                Als OG übernehmen
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs">
            <div className="text-stone-400">Berechnete tatsächliche Sudhausausbeute</div>
            <div className="mt-1 text-xl font-bold text-emerald-400">
              {actualEff !== null ? `${actualEff.toFixed(1)} %` : `Ziel: ${batch.recipeSnapshot.efficiencyPercent} %`}
            </div>
          </div>

          <button
            disabled={batch.inventoryDeducted}
            onClick={() => onDeductInventory(batch.id)}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
              batch.inventoryDeducted
                ? 'cursor-not-allowed bg-stone-800 text-stone-500'
                : 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
            }`}
          >
            <PackageMinus className="h-4 w-4" />
            {batch.inventoryDeducted
              ? 'Zutaten bereits vom Lager abgebucht'
              : 'Zutaten dieses Suds vom Lager abbuchen'}
          </button>
        </div>

        {/* Checklist */}
        <div className="glass-card rounded-3xl p-5">
          <h3 className="mb-3 text-sm font-semibold text-stone-100">Brautag-Checkliste</h3>
          <div className="space-y-2">
            {BREWDAY_CHECKLIST.map((item) => {
              const done = !!batch.checklistDone[item.id];
              return (
                <button
                  key={item.id}
                  onClick={() =>
                    onUpdateBatch({
                      ...batch,
                      checklistDone: { ...batch.checklistDone, [item.id]: !done },
                    })
                  }
                  className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                    done ? 'bg-emerald-500/10 text-stone-400 line-through' : 'bg-[#14110f] text-stone-200 hover:bg-stone-900'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-stone-600" />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
