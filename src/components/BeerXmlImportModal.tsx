import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  FileCode2,
  Scale,
  Upload,
  X,
} from 'lucide-react';
import { EquipmentProfile, Recipe } from '../types/brewing';
import {
  calculateGrainfatherG30Volumes,
  calculateRecipeMetrics,
  ebcToHex,
  scaleRecipeToVolume,
} from '../lib/brewingMath';
import { parseBeerXml } from '../lib/recipeImporters';
import { MAX_XML_BYTES } from '../lib/security';

interface BeerXmlImportModalProps {
  equipment: EquipmentProfile;
  onImport: (recipes: Recipe[], openFirst?: boolean) => void;
  onClose: () => void;
}

export const BeerXmlImportModal: React.FC<BeerXmlImportModalProps> = ({
  equipment,
  onImport,
  onClose,
}) => {
  const [mode, setMode] = useState<'file' | 'paste'>('file');
  const [dragActive, setDragActive] = useState(false);
  const [sourceFilename, setSourceFilename] = useState<string>('');
  const [pasteXml, setPasteXml] = useState('');
  const [parsedRecipes, setParsedRecipes] = useState<Recipe[]>([]);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [scaleToEquipment, setScaleToEquipment] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadXmlText = (xmlText: string, label: string) => {
    setError(null);
    try {
      const list = parseBeerXml(xmlText);
      setParsedRecipes(list);
      setSourceFilename(label);
      const allSelected: Record<string, boolean> = {};
      for (const r of list) allSelected[r.id] = true;
      setSelectedIds(allSelected);

      // Suggest scaling automatically if any imported recipe overflows the active kettle/grain tube
      const needsScale = list.some((r) => {
        const vol = calculateGrainfatherG30Volumes(r, equipment);
        return vol.isOverBoilLimit || vol.isOverGrainLimit || vol.isOverMashLimit;
      });
      setScaleToEquipment(needsScale);
    } catch (err) {
      setParsedRecipes([]);
      setError(err instanceof Error ? err.message : 'BeerXML konnte nicht gelesen werden.');
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_XML_BYTES) {
      setError('BeerXML-Datei ist zu groß (max. 2 MB erlaubt).');
      return;
    }
    try {
      let text = '';
      if (typeof file.text === 'function') {
        text = await file.text();
      } else {
        text = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
          reader.onload = () => resolve(String(reader.result || ''));
          reader.readAsText(file);
        });
      }
      loadXmlText(text, file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Datei konnte nicht gelesen werden.');
    }
  };

  const previewRecipes = useMemo(() => {
    if (!scaleToEquipment) return parsedRecipes;
    return parsedRecipes.map((r) => {
      const prelim = calculateGrainfatherG30Volumes(r, equipment);
      const targetL =
        prelim.isOverBoilLimit || prelim.isOverGrainLimit || prelim.isOverMashLimit
          ? prelim.recommendedSafeBatchL
          : equipment.batchVolumeL;
      return scaleRecipeToVolume(r, targetL, equipment.brewhouseEfficiency);
    });
  }, [parsedRecipes, scaleToEquipment, equipment]);

  const selectedList = useMemo(
    () => previewRecipes.filter((r) => selectedIds[r.id] !== false),
    [previewRecipes, selectedIds]
  );

  const handleConfirmImport = () => {
    if (selectedList.length === 0) return;
    onImport(selectedList, selectedList.length === 1);
    onClose();
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-3 pt-4 backdrop-blur-md sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="BeerXML 1.0 Import"
    >
      <div className="glass-card relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-amber-400/30 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-zinc-950 shadow-lg shadow-amber-500/25">
              <FileCode2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white sm:text-lg">
                BeerXML 1.0 Import <span className="ml-1 rounded-md bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">v1.8</span>
              </h2>
              <p className="text-[11px] text-zinc-400">
                Kompatibel mit Brewfather, Grainfather Community, Brewer&apos;s Friend, BeerSmith &amp; Müggelland (.xml / .beerxml)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-glass rounded-xl p-2 text-zinc-400 hover:text-white"
            aria-label="Schließen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {/* Mode Tabs */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('file')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                mode === 'file'
                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Upload className="h-3.5 w-3.5" /> Datei / Drag &amp; Drop
            </button>
            <button
              type="button"
              onClick={() => setMode('paste')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                mode === 'paste'
                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <ClipboardPaste className="h-3.5 w-3.5" /> BeerXML-Code einfügen
            </button>
          </div>

          {mode === 'file' ? (
            <div className="space-y-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className={`relative rounded-2xl border-2 border-dashed p-6 text-center transition ${
                  dragActive
                    ? 'border-amber-400 bg-amber-500/15'
                    : 'border-white/15 bg-zinc-950/60 hover:border-amber-400/45 hover:bg-zinc-900/70'
                }`}
              >
                {/* IMPORTANT for Android Chrome/WebView: omit accept attribute completely so Android SAF does not grey out files */}
                <input
                  id="beerxml-file-input"
                  ref={fileRef}
                  type="file"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  aria-label="BeerXML-Datei auswählen"
                />
                <Upload className="mx-auto h-8 w-8 text-amber-400" />
                <div className="mt-2.5 text-sm font-bold text-white">
                  BeerXML-Datei hierher ziehen oder antippen
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  Wähle deine <code>.xml</code>- oder <code>.beerxml</code>-Datei aus <strong>Downloads / Interner Speicher</strong> (max. 2 MB)
                </p>
                <span className="btn-primary pointer-events-none mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" /> Datei auswählen
                </span>
                {sourceFilename && (
                  <div className="mt-3 block">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                      <Check className="h-3.5 w-3.5" /> Geladen: {sourceFilename}
                    </span>
                  </div>
                )}
              </div>

              {/* Direct visible native input fallback WITHOUT accept attribute */}
              <div className="glass-inset flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-[11px] text-zinc-400">
                <span>Direkte Dateiauswahl (Android-kompatibel):</span>
                <input
                  type="file"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                  className="max-w-full text-[11px] text-zinc-200 file:mr-2.5 file:cursor-pointer file:rounded-lg file:border-0 file:bg-amber-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-amber-300 hover:file:bg-amber-500/30"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <textarea
                rows={7}
                value={pasteXml}
                onChange={(e) => setPasteXml(e.target.value)}
                placeholder={'<?xml version="1.0" encoding="UTF-8"?>\n<RECIPES>\n  <RECIPE>...</RECIPE>\n</RECIPES>'}
                className="w-full rounded-2xl border border-white/10 bg-zinc-950/80 p-3.5 font-mono text-xs text-zinc-200"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    setError(null);
                    try {
                      const clip = await navigator.clipboard.readText();
                      if (!clip.trim()) {
                        setError('Zwischenablage ist leer.');
                        return;
                      }
                      setPasteXml(clip);
                      loadXmlText(clip, 'Zwischenablage (BeerXML)');
                    } catch {
                      setError('Bitte den XML-Text oben manuell in das Textfeld einfügen (lange tippen → Einfügen).');
                    }
                  }}
                  className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" /> Aus Zwischenablage einfügen &amp; laden
                </button>
                <button
                  type="button"
                  onClick={() => loadXmlText(pasteXml, 'Zwischenablage (BeerXML)')}
                  disabled={!pasteXml.trim()}
                  className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
                >
                  <FileCode2 className="h-3.5 w-3.5 text-amber-400" /> BeerXML prüfen
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs text-red-300">
              ⚠ {error}
            </div>
          )}

          {/* Parsed Recipe Preview List */}
          {previewRecipes.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs">
                <label className="flex cursor-pointer items-center gap-2.5 font-semibold text-amber-100">
                  <input
                    type="checkbox"
                    checked={scaleToEquipment}
                    onChange={(e) => setScaleToEquipment(e.target.checked)}
                    className="rounded border-stone-600 bg-stone-900 text-amber-500"
                  />
                  <Scale className="h-4 w-4 text-amber-400" />
                  <span>
                    Direkt auf aktive Anlage skalieren ({equipment.name} · {equipment.batchVolumeL} L, SHA {equipment.brewhouseEfficiency}%)
                  </span>
                </label>
                <span className="text-[11px] text-amber-300">
                  {selectedList.length} / {previewRecipes.length} ausgewählt
                </span>
              </div>

              <div className="space-y-2.5">
                {previewRecipes.map((rec) => {
                  const m = calculateRecipeMetrics(rec, equipment);
                  const vol = calculateGrainfatherG30Volumes(rec, equipment);
                  const hex = ebcToHex(m.ebc);
                  const checked = selectedIds[rec.id] !== false;
                  const hasLimitWarn =
                    vol.isOverBoilLimit || vol.isOverGrainLimit || vol.isOverMashLimit;

                  return (
                    <div
                      key={rec.id}
                      className={`glass-inset relative overflow-hidden rounded-2xl border p-4 text-xs transition ${
                        checked ? 'border-white/15' : 'border-white/5 opacity-55'
                      }`}
                    >
                      <div
                        className="pointer-events-none absolute inset-x-0 top-0 h-1"
                        style={{ background: `linear-gradient(90deg, ${hex}, transparent 85%)` }}
                      />
                      <div className="flex items-start justify-between gap-3">
                        <label className="flex cursor-pointer items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedIds((prev) => ({ ...prev, [rec.id]: e.target.checked }))
                            }
                            className="mt-1 rounded border-stone-600 bg-stone-900 text-amber-500"
                          />
                          <div>
                            <div className="text-sm font-bold text-white">{rec.name}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-400">
                              {rec.styleName} ({rec.styleId}) · {rec.batchSizeL} L · {rec.boilTimeMin} min Kochen ·{' '}
                              {rec.fermentables.length} Malze · {rec.hops.length} Hopfen · {rec.mashSteps.length} Rasten
                              {rec.miscs.length > 0 ? ` · ${rec.miscs.length} Zusätze` : ''}
                              {(() => {
                                const wp = rec.hops.find((h) => h.use === 'Whirlpool' && h.whirlpoolTempC);
                                return wp ? ` · Whirlpool @ ${wp.whirlpoolTempC} °C` : '';
                              })()}
                            </div>
                          </div>
                        </label>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            hasLimitWarn
                              ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/35'
                              : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35'
                          }`}
                        >
                          {hasLimitWarn ? (
                            <>
                              <AlertTriangle className="h-3 w-3" /> Skaliert besser
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Passt in {equipment.kettleVolumeL} L
                            </>
                          )}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-5 gap-2 text-center">
                        <div className="rounded-xl bg-white/[0.03] py-1.5">
                          <div className="text-[9px] text-zinc-500">OG</div>
                          <div className="metric-num font-bold text-zinc-100">{m.ogPlato.toFixed(1)}°P</div>
                        </div>
                        <div className="rounded-xl bg-white/[0.03] py-1.5">
                          <div className="text-[9px] text-zinc-500">ABV</div>
                          <div className="metric-num font-bold text-amber-300">{m.abv.toFixed(1)}%</div>
                        </div>
                        <div className="rounded-xl bg-white/[0.03] py-1.5">
                          <div className="text-[9px] text-zinc-500">IBU</div>
                          <div className="metric-num font-bold text-emerald-300">{Math.round(m.ibu)}</div>
                        </div>
                        <div className="rounded-xl bg-white/[0.03] py-1.5">
                          <div className="text-[9px] text-zinc-500">EBC</div>
                          <div className="metric-num font-bold text-orange-300">{Math.round(m.ebc)}</div>
                        </div>
                        <div className="rounded-xl bg-white/[0.03] py-1.5">
                          <div className="text-[9px] text-zinc-500">Schüttung</div>
                          <div className="metric-num font-bold text-sky-300">{vol.grainKg.toFixed(2)} kg</div>
                        </div>
                      </div>

                      {vol.warnings.length > 0 && (
                        <div className="mt-2 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                          ⚠ {vol.warnings[0]}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-zinc-950/60 px-5 py-3.5 sm:px-6">
          <span className="text-[11px] text-zinc-400">
            XML-Sicherheitsprüfung (XXE-/Größen-Schutz) aktiv
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-glass rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={selectedList.length === 0}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs disabled:opacity-40"
            >
              <Upload className="h-3.5 w-3.5" />
              {selectedList.length > 0
                ? `${selectedList.length} Rezept${selectedList.length > 1 ? 'e' : ''} importieren`
                : 'BeerXML importieren'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
