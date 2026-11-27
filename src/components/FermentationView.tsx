import React, { useMemo, useRef, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Plus, Sparkles, Tag, Trash2, Upload } from 'lucide-react';
import { Batch, EquipmentProfile, FermentationReading } from '../types/brewing';
import {
  calculateCarbonation,
  calculateRecipeMetrics,
  correctHydrometerPlato,
  correctRefractometerPlato,
  platoToSg,
  sgToPlato,
} from '../lib/brewingMath';
import { MAX_IMPORT_BYTES, safeJsonParse, safeNumber } from '../lib/security';
import { LabelGeneratorModal } from './LabelGeneratorModal';

interface FermentationViewProps {
  batches: Batch[];
  equipment: EquipmentProfile;
  activeBatchId: string | null;
  onSelectBatch: (id: string) => void;
  onUpdateBatch: (batch: Batch) => void;
  onDeleteBatch: (id: string) => void;
}

export const FermentationView: React.FC<FermentationViewProps> = ({
  batches,
  equipment,
  activeBatchId,
  onSelectBatch,
  onUpdateBatch,
  onDeleteBatch,
}) => {
  const batch = useMemo(
    () => batches.find((b) => b.id === activeBatchId) ?? batches[0] ?? null,
    [batches, activeBatchId]
  );

  const [readingValue, setReadingValue] = useState('');
  const [readingTemp, setReadingTemp] = useState('19');
  const [readingSource, setReadingSource] = useState<FermentationReading['source']>('Manuell');
  const [readingNote, setReadingNote] = useState('');

  // Carbonation calc state
  const [carbTarget, setCarbTarget] = useState(5.2);
  const [carbMaxTemp, setCarbMaxTemp] = useState(20);
  const [carbServeTemp, setCarbServeTemp] = useState(5);
  const [carbVol, setCarbVol] = useState(22);
  const [showLabelModal, setShowLabelModal] = useState(false);

  const sensorFileRef = useRef<HTMLInputElement>(null);

  if (!batch) {
    return (
      <div className="rounded-2xl border border-stone-800 bg-[#1c1815] p-8 text-center text-sm text-stone-400">
        Noch keine Sude zum Tracken vorhanden.
      </div>
    );
  }

  const metrics = calculateRecipeMetrics(batch.recipeSnapshot, equipment);
  const ogPlato = batch.measuredOGPlato ?? metrics.ogPlato;
  const lastReading = batch.readings[batch.readings.length - 1];
  const currentPlato = lastReading?.gravityPlato ?? ogPlato;
  const currentAbv =
    ogPlato > currentPlato
      ? ((76.08 * (platoToSg(ogPlato) - platoToSg(currentPlato))) / (1.775 - platoToSg(ogPlato))) *
        (platoToSg(currentPlato) / 0.794)
      : 0;
  const currentAtten = ogPlato > 0 ? ((ogPlato - currentPlato) / ogPlato) * 100 : 0;

  const chartData = batch.readings.map((r) => ({
    date: new Date(r.timestamp).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }),
    plato: Number(r.gravityPlato.toFixed(2)),
    temp: Number(r.tempC.toFixed(1)),
  }));

  const handleAddReading = (e: React.FormEvent) => {
    e.preventDefault();
    const rawVal = Number(readingValue.replace(',', '.'));
    if (isNaN(rawVal) || rawVal < 0) return;

    const tempParsed = safeNumber(readingTemp, 19, -2, 95);
    const finalPlato =
      readingSource === 'Refraktometer'
        ? correctRefractometerPlato(ogPlato, rawVal)
        : readingSource === 'Manuell'
          ? correctHydrometerPlato(rawVal > 1 && rawVal < 1.2 ? sgToPlato(rawVal) : rawVal, tempParsed, 20)
          : rawVal > 1 && rawVal < 1.2
            ? sgToPlato(rawVal)
            : rawVal;

    const next: FermentationReading = {
      id: `read-${Date.now()}`,
      timestamp: new Date().toISOString(),
      gravityPlato: Number(finalPlato.toFixed(2)),
      tempC: tempParsed,
      source: readingSource,
      note:
        readingSource === 'Refraktometer'
          ? `${readingNote ? readingNote + ' · ' : ''}Refr. Rohwert: ${rawVal}°Brix`
          : readingSource === 'Manuell' && Math.abs(tempParsed - 20) >= 1.5
            ? `${readingNote ? readingNote + ' · ' : ''}Spindel @ ${tempParsed}°C temp.-korrigiert`
            : readingNote || undefined,
    };

    onUpdateBatch({
      ...batch,
      measuredFGPlato: next.gravityPlato,
      readings: [...batch.readings, next],
    });
    setReadingValue('');
    setReadingNote('');
  };

  const handleSensorImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      alert('Sensor-Datei ist zu groß (max. 5 MB erlaubt).');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '').trim();
        const imported: FermentationReading[] = [];
        if (text.startsWith('[') || text.startsWith('{')) {
          const parsed = safeJsonParse<unknown>(text);
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          for (const rawRow of arr.slice(0, 20000)) {
            if (!rawRow || typeof rawRow !== 'object') continue;
            const row = rawRow as Record<string, unknown>;
            const gRaw = safeNumber(row.gravity ?? row.plato ?? row.SG, NaN);
            if (!Number.isFinite(gRaw) || gRaw < -2 || gRaw > 45) continue;
            const gravityPlato = gRaw > 0.9 && gRaw < 1.25 ? sgToPlato(gRaw) : gRaw;
            const tempVal = safeNumber(row.temperature ?? row.temp ?? row.tempC, 19, -5, 100);
            const tsRaw = String(row.timestamp ?? row.date ?? '');
            const ts = !Number.isNaN(Date.parse(tsRaw)) ? new Date(tsRaw).toISOString() : new Date().toISOString();
            imported.push({
              id: `sens-${Math.random().toString(36).slice(2, 8)}`,
              timestamp: ts,
              gravityPlato: Number(gravityPlato.toFixed(2)),
              tempC: Number(tempVal.toFixed(1)),
              source: 'iSpindel',
            });
          }
        } else {
          // Simple CSV: timestamp,gravity,temp
          const lines = text.split(/\r?\n/).slice(1, 20001);
          for (const line of lines) {
            const parts = line.split(/[;,]/);
            if (parts.length < 3) continue;
            const gRaw = safeNumber(parts[1], NaN);
            if (!Number.isFinite(gRaw) || gRaw < -2 || gRaw > 45) continue;
            const gravityPlato = gRaw > 0.9 && gRaw < 1.25 ? sgToPlato(gRaw) : gRaw;
            const tempVal = safeNumber(parts[2], 19, -5, 100);
            const tsRaw = parts[0]?.trim() || '';
            const ts = !Number.isNaN(Date.parse(tsRaw)) ? new Date(tsRaw).toISOString() : new Date().toISOString();
            imported.push({
              id: `sens-${Math.random().toString(36).slice(2, 8)}`,
              timestamp: ts,
              gravityPlato: Number(gravityPlato.toFixed(2)),
              tempC: Number(tempVal.toFixed(1)),
              source: 'iSpindel',
            });
          }
        }
        if (imported.length > 0) {
          // Downsample evenly if > 600 points so Recharts & localStorage stay snappy
          const maxPoints = 600;
          const sampled =
            imported.length > maxPoints
              ? imported.filter((_, idx) => idx % Math.ceil(imported.length / maxPoints) === 0 || idx === imported.length - 1)
              : imported;
          onUpdateBatch({ ...batch, readings: [...batch.readings, ...sampled].slice(-1200) });
        }
      } catch {
        alert('Sensor-Datei konnte nicht gelesen werden (erwartet JSON oder CSV mit timestamp,gravity,temp).');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const carb = calculateCarbonation(
    carbTarget,
    carbMaxTemp,
    carbVol,
    carbServeTemp,
    ogPlato,
    batch.measuredFGPlato ?? metrics.fgPlato
  );

  return (
    <div className="space-y-5">
      {showLabelModal && (
        <LabelGeneratorModal
          recipe={batch.recipeSnapshot}
          equipment={equipment}
          batchOverrides={{
            bottledDate: batch.bottlingDate || new Date().toISOString().slice(0, 10),
            measuredAbv: currentAbv > 0.2 ? currentAbv : undefined,
            measuredOgPlato: batch.measuredOGPlato,
            batchNumber: batch.batchNumber,
          }}
          onClose={() => setShowLabelModal(false)}
        />
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-stone-100 sm:text-2xl">Gärtracking & Karbonisierung</h1>
          <p className="text-xs text-stone-400">
            Verlaufskurven, Refraktometer-Alkoholfehler-Korrektur & iSpindel/Tilt-Import
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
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
          <input ref={sensorFileRef} type="file" accept=".json,.csv" onChange={handleSensorImport} className="hidden" />
          <button
            onClick={() => sensorFileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-medium text-stone-200 hover:bg-stone-700"
          >
            <Upload className="h-3.5 w-3.5 text-sky-400" />
            iSpindel / Tilt CSV/JSON
          </button>
          <button
            type="button"
            onClick={() => setShowLabelModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
            title="DIN-A4 Flaschenetiketten mit den gemessenen Werten dieses Suds drucken"
          >
            <Tag className="h-3.5 w-3.5" />
            Etiketten
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirm(`Sud „${batch.name}“ wirklich unwiderruflich löschen?`)) {
                onDeleteBatch(batch.id);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
            title="Diesen Sud löschen"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Sud löschen
          </button>
        </div>
      </div>

      {/* Live Fermentation KPIs */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Stammwürze (OG)</div>
          <div className="metric-num mt-2 text-3xl font-bold text-white">{ogPlato.toFixed(1)} °P</div>
          <div className="metric-num mt-1 text-[11px] text-zinc-500">{platoToSg(ogPlato).toFixed(3)} SG</div>
        </div>
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Aktueller Extrakt</div>
          <div className="metric-num mt-2 text-3xl font-bold text-amber-400">{currentPlato.toFixed(1)} °P</div>
          <div className="metric-num mt-1 text-[11px] text-zinc-500">Ziel: {metrics.fgPlato.toFixed(1)} °P</div>
        </div>
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Aktueller Alkohol</div>
          <div className="metric-num mt-2 text-3xl font-bold text-emerald-400">{currentAbv.toFixed(2)} %</div>
          <div className="metric-num mt-1 text-[11px] text-zinc-500">sEVG: {currentAtten.toFixed(0)} %</div>
        </div>
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Letzte Temperatur</div>
          <div className="metric-num mt-2 text-3xl font-bold text-sky-400">
            {lastReading ? `${lastReading.tempC.toFixed(1)} °C` : '–'}
          </div>
          <div className="metric-num mt-1 text-[11px] text-zinc-500">Ziel: {batch.recipeSnapshot.fermentationTempC} °C</div>
        </div>
      </div>

      {/* Chart + Add Measurement */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="glass-card rounded-3xl p-5 sm:p-6 lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-stone-100">
            <Activity className="h-4 w-4 text-amber-400" />
            Gärverlauf (°Plato & Temperatur)
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2c2520" />
                <XAxis dataKey="date" stroke="#78716c" fontSize={11} />
                <YAxis yAxisId="left" stroke="#f59e0b" fontSize={11} unit="°P" />
                <YAxis yAxisId="right" orientation="right" stroke="#38bdf8" fontSize={11} unit="°C" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#14110f',
                    borderColor: '#44403c',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="plato"
                  name="Extrakt (°P)"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="temp"
                  name="Temperatur (°C)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Add Reading Form */}
        <form onSubmit={handleAddReading} className="glass-card space-y-3 rounded-3xl p-5">
          <h2 className="text-sm font-semibold text-stone-100">Messwert eintragen</h2>
          <div className="text-xs">
            <label className="text-stone-400">Messmethode</label>
            <select
              value={readingSource}
              onChange={(e) => setReadingSource(e.target.value as FermentationReading['source'])}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
            >
              <option value="Manuell">Bierspindel (°Plato oder SG)</option>
              <option value="Refraktometer">Refraktometer (°Brix – auto. Alkoholfehler-Korrektur)</option>
              <option value="iSpindel">iSpindel</option>
              <option value="Tilt">Tilt Hydrometer</option>
              <option value="RAPT Pill">RAPT Pill</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="text-stone-400">
                {readingSource === 'Refraktometer' ? 'Ablesung (°Brix)' : 'Extrakt (°P / SG)'}
              </label>
              <input
                required
                value={readingValue}
                onChange={(e) => setReadingValue(e.target.value)}
                placeholder={readingSource === 'Refraktometer' ? 'z. B. 6.8' : 'z. B. 3.2'}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
              />
            </div>
            <div>
              <label className="text-stone-400">Temperatur (°C)</label>
              <input
                value={readingTemp}
                onChange={(e) => setReadingTemp(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
              />
            </div>
          </div>
          <div className="text-xs">
            <label className="text-stone-400">Notiz (optional)</label>
            <input
              value={readingNote}
              onChange={(e) => setReadingNote(e.target.value)}
              placeholder="z. B. Stopfhopfen gegeben / Diacetylrast"
              className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
            />
          </div>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-stone-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" /> Messwert speichern
          </button>

          {/* Readings Log */}
          <div className="max-h-44 space-y-1.5 overflow-y-auto pt-2">
            {[...batch.readings].reverse().map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-lg bg-[#14110f] px-2.5 py-1.5 text-[11px]"
              >
                <div>
                  <span className="font-semibold text-amber-300">{r.gravityPlato.toFixed(1)} °P</span>
                  <span className="mx-1.5 text-stone-600">·</span>
                  <span className="text-sky-300">{r.tempC.toFixed(1)} °C</span>
                  <span className="ml-2 text-stone-500">{new Date(r.timestamp).toLocaleDateString('de-DE')}</span>
                  {r.note && <div className="text-[10px] text-stone-400">{r.note}</div>}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBatch({ ...batch, readings: batch.readings.filter((x) => x.id !== r.id) })
                  }
                  className="text-stone-600 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </form>
      </div>

      {/* Carbonation Calculator */}
      <div className="glass-card rounded-3xl p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-stone-100">
          <Sparkles className="h-4 w-4 text-amber-400" />
          Karbonisierungsrechner (Flaschengärung & Keg)
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-stone-400">Ziel-CO₂ (g/L)</label>
              <input
                type="number"
                step="0.1"
                value={carbTarget}
                onChange={(e) => setCarbTarget(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
              />
            </div>
            <div>
              <label className="text-stone-400">Jungbier-Menge (L)</label>
              <input
                type="number"
                step="0.5"
                value={carbVol}
                onChange={(e) => setCarbVol(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
              />
            </div>
            <div>
              <label className="text-stone-400">Max. Gärtemperatur (°C)</label>
              <input
                type="number"
                value={carbMaxTemp}
                onChange={(e) => setCarbMaxTemp(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
              />
            </div>
            <div>
              <label className="text-stone-400">Keg-Lagertemperatur (°C)</label>
              <input
                type="number"
                value={carbServeTemp}
                onChange={(e) => setCarbServeTemp(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-[#14110f] p-3">
              <div className="text-stone-400">Haushaltszucker gesamt</div>
              <div className="mt-1 text-lg font-bold text-amber-300">
                {Math.round(carb.tableSugarGramsTotal)} g
              </div>
              <div className="text-[11px] text-stone-500">
                {carb.tableSugarPerLiter.toFixed(1)} g/L · {(carb.tableSugarPerLiter * 0.5).toFixed(1)} g / 0,5L
              </div>
            </div>
            <div className="rounded-xl bg-[#14110f] p-3">
              <div className="text-stone-400">Traubenzucker (Dextrose)</div>
              <div className="mt-1 text-lg font-bold text-stone-100">
                {Math.round(carb.dextroseGramsTotal)} g
              </div>
              <div className="text-[11px] text-stone-500">Rest-CO₂: {carb.residualCo2GL.toFixed(2)} g/L</div>
            </div>
            <div className="col-span-2 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-amber-200">Speise / Ungegorene Würze ({ogPlato.toFixed(1)} °P)</div>
                  <div className="text-[11px] text-stone-400">Reinheitsgebot-Flaschengärung ohne Zuckerzusatz</div>
                </div>
                <div className="text-right">
                  <div className="metric-num text-lg font-bold text-amber-300">{carb.speiseMlTotal} ml</div>
                  <div className="metric-num text-[11px] text-stone-400">ca. {carb.speiseMlPer500ml} ml / 0,5L Flasche</div>
                </div>
              </div>
            </div>
            <div className="col-span-2 rounded-xl border border-sky-500/20 bg-sky-500/5 p-3">
              <div className="flex items-center justify-between">
                <span className="text-stone-300">Zwangskarbonisierung im Keg (bei {carbServeTemp} °C)</span>
                <span className="text-lg font-bold text-sky-300">{carb.kegPressureBar.toFixed(2)} bar</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
