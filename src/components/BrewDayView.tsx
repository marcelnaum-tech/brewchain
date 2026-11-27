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
  Volume2,
} from 'lucide-react';
import { Batch, EquipmentProfile, Recipe } from '../types/brewing';
import {
  calculateActualEfficiency,
  calculateGrainfatherG30Volumes,
  calculateRecipeMetrics,
} from '../lib/brewingMath';
import { playBrewAlarm } from '../lib/audioAlert';

interface BrewDayViewProps {
  batches: Batch[];
  recipes: Recipe[];
  equipment: EquipmentProfile;
  activeBatchId: string | null;
  onSelectBatch: (id: string) => void;
  onUpdateBatch: (batch: Batch) => void;
  onCreateBatch: (recipeId: string) => void;
  onDeductInventory: (batchId: string) => void;
}

interface TimerStep {
  id: string;
  phase: 'Maischen' | 'Kochen' | 'Whirlpool';
  title: string;
  detail: string;
  durationSec: number;
  alerts?: { atRemainingSec: number; label: string }[];
}

const G30_CHECKLIST = [
  { id: 'water', label: 'Brauwasser abmessen & ggf. mit Salzen/Milchsäure aufbereiten' },
  { id: 'milling', label: 'Malz schroten (G30 Empfehlung: nicht zu fein, ca. 1,2–1,4 mm Spalt)' },
  { id: 'mashin', label: 'Hauptguss auf Einmaischtemperatur heizen, Malzrohr & Bodenplatte einsetzen' },
  { id: 'recirc', label: 'Überlaufrohr prüfen, Oberplatte auflegen & Umwälzpumpe drosseln (leichter Fluss)' },
  { id: 'sparge', label: 'Nachgusswasser (78 °C) bereithalten, Malzrohr hochheben & langsam anschwänzen' },
  { id: 'boil', label: 'Aufkochen (bei ~95 °C Eiweißbruch beobachten – Überkochgefahr!), Hopfen nach Timer' },
  { id: 'chill', label: 'Gegenstromkühler 5 min mit heißer Würze sterilisieren, dann auf Anstelltemperatur kühlen' },
  { id: 'pitch', label: 'Stammwürze messen, Würze belüften, Hefe anstellen & Gärtracking starten' },
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const BrewDayView: React.FC<BrewDayViewProps> = ({
  batches,
  recipes,
  equipment,
  activeBatchId,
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
  const [stepIdx, setStepIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [running, setRunning] = useState(false);
  const [firedAlerts, setFiredAlerts] = useState<Record<string, boolean>>({});
  const [btStatus, setBtStatus] = useState<string>('Nicht verbunden');

  const steps: TimerStep[] = useMemo(() => {
    if (!batch) return [];
    const r = batch.recipeSnapshot;
    const list: TimerStep[] = r.mashSteps.map((ms) => ({
      id: `mash-${ms.id}`,
      phase: 'Maischen',
      title: `${ms.name} (${ms.tempC} °C)`,
      detail: `Grainfather G30 Solltemperatur: ${ms.tempC} °C für ${ms.durationMin} Minuten`,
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
  }, [batch]);

  // Reset timer when batch or step changes
  useEffect(() => {
    setRunning(false);
    setFiredAlerts({});
    setRemainingSec(steps[stepIdx]?.durationSec ?? 0);
  }, [batch?.id, stepIdx, steps]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playBrewAlarm(4);
          return 0;
        }
        const next = prev - 1;
        const curStep = steps[stepIdx];
        if (curStep?.alerts) {
          for (const al of curStep.alerts) {
            if (next === al.atRemainingSec && !firedAlerts[al.label]) {
              playBrewAlarm(3);
              setFiredAlerts((f) => ({ ...f, [al.label]: true }));
            }
          }
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, steps, stepIdx, firedAlerts]);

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
  const currentStep = steps[stepIdx];

  return (
    <div className="space-y-5">
      {/* Batch Selector + New Batch */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-stone-100 sm:text-2xl">{equipment.name} Brautag</h1>
          <p className="text-xs text-stone-400">
            Schritt-für-Schritt Timer, Wassermengen, Überkoch-Schutz &amp; Sudhausausbeute
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={batch.id}
            onChange={(e) => {
              onSelectBatch(e.target.value);
              setStepIdx(0);
            }}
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
                Schritt {stepIdx + 1} / {steps.length} · {currentStep.phase}
              </div>
              <h2 className="mt-2.5 text-2xl font-extrabold text-white">{currentStep.title}</h2>
              <p className="mt-1 text-xs text-zinc-300">{currentStep.detail}</p>
            </div>

            <div className="flex items-center gap-4">
              <div className="metric-num bg-gradient-to-b from-amber-200 to-amber-500 bg-clip-text text-5xl font-bold tracking-tight text-transparent sm:text-6xl">
                {formatTime(remainingSec)}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setRunning((r) => !r)}
                  className="btn-primary flex h-12 w-12 items-center justify-center rounded-2xl"
                  title={running ? 'Pause' : 'Start'}
                >
                  {running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                </button>
                <button
                  onClick={() => {
                    setRunning(false);
                    setRemainingSec(currentStep.durationSec);
                  }}
                  className="btn-glass flex h-10 w-10 items-center justify-center rounded-xl"
                  title="Zurücksetzen"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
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
                onClick={() => setStepIdx(idx)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  idx === stepIdx
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950 shadow-md shadow-amber-500/25'
                    : idx < stepIdx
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

      {/* Water Plan + Measurements + Bluetooth */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* G30 Water Plan */}
        <div className="glass-card rounded-3xl p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-stone-100">
            <Droplets className="h-4 w-4 text-sky-400" />
            G30 Wasser- & Schüttungsplan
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

        {/* Brewday Measurements & Actual BHE */}
        <div className="glass-card space-y-3 rounded-3xl p-5">
          <h3 className="text-sm font-semibold text-stone-100">Messwerte & Sudhausausbeute</h3>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="text-stone-400">Gemessene OG (°P)</label>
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
          <h3 className="mb-3 text-sm font-semibold text-stone-100">G30 Brautag-Checkliste</h3>
          <div className="space-y-2">
            {G30_CHECKLIST.map((item) => {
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
