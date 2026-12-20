import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, Flame, RefreshCw, RotateCcw, ShieldCheck, Smartphone, Sparkles, Upload } from 'lucide-react';
import { AiProvider, AiSettings, AppState, EquipmentProfile } from '../types/brewing';
import { DEFAULT_GRAINFATHER_G30, EQUIPMENT_PRESETS, SPEIDEL_BRAUMEISTER_10L } from '../data/defaults';
import { downloadTextFile, getRememberApiKeyPref, setRememberApiKeyPref } from '../lib/storage';
import { AvailableGeminiModel, callAiAssistant, fetchAvailableGeminiModels } from '../lib/aiClient';
import { MAX_IMPORT_BYTES, safeJsonParse, sanitizeAppState } from '../lib/security';

interface SettingsViewProps {
  state: AppState;
  onUpdateEquipment: (eq: EquipmentProfile) => void;
  onUpdateAiSettings: (ai: AiSettings) => void;
  onRestoreBackup: (state: AppState) => void;
}

const DEFAULT_MODELS: Record<AiProvider, string> = {
  gemini: 'gemini-3.8-flash',
  anthropic: 'claude-3-5-sonnet-latest',
  openai: 'gpt-4o-mini',
  ollama: 'llama3.1',
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onUpdateEquipment,
  onUpdateAiSettings,
  onRestoreBackup,
}) => {
  const backupRef = useRef<HTMLInputElement>(null);
  const [testStatus, setTestStatus] = useState<{ ok?: boolean; msg: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [liveModels, setLiveModels] = useState<AvailableGeminiModel[]>([]);
  const [onlyFreeTier, setOnlyFreeTier] = useState(true);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);
  const [rememberKeyLocally, setRememberKeyLocally] = useState<boolean>(() => getRememberApiKeyPref());
  const [includeApiKeyInBackup, setIncludeApiKeyInBackup] = useState(false);
  const eq = state.equipment;
  const ai = state.aiSettings;

  const handleLoadGeminiModels = async () => {
    if (!ai.apiKey.trim()) return;
    setLoadingModels(true);
    setModelsError(null);
    try {
      const list = await fetchAvailableGeminiModels(ai.apiKey);
      setLiveModels(list);
    } catch (err) {
      setModelsError(err instanceof Error ? err.message : 'Modelle konnten nicht geladen werden.');
    } finally {
      setLoadingModels(false);
    }
  };

  useEffect(() => {
    if (ai.provider === 'gemini' && ai.apiKey.trim().length > 15 && liveModels.length === 0) {
      handleLoadGeminiModels();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ai.provider, ai.apiKey]);

  const handleTestAi = async () => {
    setTesting(true);
    setTestStatus(null);
    try {
      const reply = await callAiAssistant(
        ai,
        [{ role: 'user', content: 'Antworte nur mit: Verbindung zu Brewchain OK!' }],
        state
      );
      setTestStatus({ ok: true, msg: reply.slice(0, 100) });
    } catch (err) {
      setTestStatus({ ok: false, msg: err instanceof Error ? err.message : 'Verbindung fehlgeschlagen.' });
    } finally {
      setTesting(false);
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      alert('Backup-Datei ist zu groß (max. 5 MB erlaubt).');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = safeJsonParse<Record<string, unknown>>(String(reader.result || ''));
        if (!parsed || !Array.isArray(parsed.recipes) || typeof parsed.equipment !== 'object') {
          throw new Error('Ungültiges Backup.');
        }
        const sanitized = sanitizeAppState(parsed, state);
        onRestoreBackup({
          ...sanitized,
          aiSettings: {
            ...sanitized.aiSettings,
            // Preserve local API key if backup had it stripped for security
            apiKey: sanitized.aiSettings.apiKey || state.aiSettings.apiKey,
          },
        });
        alert('Backup erfolgreich geprüft und wiederhergestellt!');
      } catch {
        alert('Backup-Datei ungültig oder beschädigt.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-stone-100 sm:text-2xl">Brauanlage (G30 / Speidel BM 10L) &amp; Setup</h1>
        <p className="text-xs text-stone-400">
          Wähle deine Anlage (Grainfather G30 oder Speidel Braumeister 10L), kalibriere Überkoch-Freibord, KI-Modell &amp; Backups
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Equipment Profile */}
        <div className="glass-card space-y-4 rounded-3xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-100">
              <Flame className="h-4 w-4 text-amber-400" />
              Aktive Brauanlage wählen
            </h2>
            <div className="flex gap-1.5">
              <button
                onClick={() => onUpdateEquipment({ ...DEFAULT_GRAINFATHER_G30 })}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-700 px-2 py-1 text-[10px] text-stone-300 hover:bg-stone-800"
              >
                <RotateCcw className="h-3 w-3" /> G30
              </button>
              <button
                onClick={() => onUpdateEquipment({ ...SPEIDEL_BRAUMEISTER_10L })}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-700 px-2 py-1 text-[10px] text-stone-300 hover:bg-stone-800"
              >
                <RotateCcw className="h-3 w-3" /> BM 10L
              </button>
            </div>
          </div>

          {/* Preset Selector Cards */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {EQUIPMENT_PRESETS.map((preset) => {
              const selected =
                eq.id === preset.id ||
                (!eq.id && preset.id === 'grainfather-g30') ||
                eq.name === preset.name;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onUpdateEquipment({ ...preset })}
                  className={`rounded-2xl border p-3 text-left transition ${
                    selected
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-100 shadow-md shadow-amber-500/10'
                      : 'border-white/[0.08] bg-zinc-950/60 text-zinc-300 hover:border-white/20'
                  }`}
                >
                  <div className="font-bold">{preset.id === 'speidel-bm10' ? 'Speidel BM 10L' : 'Grainfather G30'}</div>
                  <div className="mt-1 text-[10px] text-zinc-400">
                    Kessel {preset.kettleVolumeL} L · Ziel {preset.batchVolumeL} L · max. {preset.maxGrainBillKg} kg Malz
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="col-span-2">
              <label className="text-stone-400">Anlagenname</label>
              <input
                value={eq.name}
                onChange={(e) => onUpdateEquipment({ ...eq, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-3 py-2 text-stone-100"
              />
            </div>
            {[
              { key: 'kettleVolumeL', label: 'Kesselvolumen gesamt (L)', step: '0.5' },
              { key: 'boilHeadroomL', label: 'Überkoch-Freibord / Reserve (L)', step: '0.2' },
              { key: 'batchVolumeL', label: 'Standard Ausschlagwürze (L)', step: '0.5' },
              { key: 'maxGrainBillKg', label: 'Max. Malzrohr-Schüttung (kg)', step: '0.1' },
              { key: 'mashTunDeadspaceL', label: 'Totraum unter Malzrohr (L)', step: '0.1' },
              { key: 'waterToGrainRatio', label: 'Hauptguss-Verhältnis (L/kg)', step: '0.1' },
              { key: 'grainAbsorptionLPerKg', label: 'Malz-Wasserbindung (L/kg)', step: '0.05' },
              { key: 'boilOffRateLPerHour', label: 'Verdampfungsrate (L/h)', step: '0.1' },
              { key: 'trubChillerLossL', label: 'Trub- & Kühlerverlust (L)', step: '0.1' },
              { key: 'brewhouseEfficiency', label: 'Sudhausausbeute (%)', step: '1' },
            ].map((f) => (
              <div key={f.key}>
                <label className="text-stone-400">{f.label}</label>
                <input
                  type="number"
                  step={f.step}
                  value={(eq[f.key as keyof EquipmentProfile] as number | undefined) ?? (f.key === 'boilHeadroomL' ? 2.5 : 0)}
                  onChange={(e) =>
                    onUpdateEquipment({ ...eq, [f.key]: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-1.5 text-stone-100"
                />
              </div>
            ))}
            <label className="col-span-2 mt-1 flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/[0.08] bg-zinc-950/60 p-3 text-[11px] text-zinc-300">
              <input
                type="checkbox"
                checked={eq.useInfusionStrikeTemp === true}
                onChange={(e) => onUpdateEquipment({ ...eq, useInfusionStrikeTemp: e.target.checked })}
                className="mt-0.5 rounded border-stone-600 bg-stone-900 text-amber-500"
              />
              <span>
                <strong className="text-zinc-100">Unbeheizter Maischebottich / Thermoport (Strike-Zuschlag)</strong>
                <span className="mt-0.5 block text-[10px] text-zinc-400">
                  Aus (empfohlen für Grainfather G30 &amp; Speidel BM10L): Einmaischtemperatur = 1. Rasttemperatur. An: berechnet erhöhten Aufguss-Zuschlag für unbeheizte Kühlboxen.
                </span>
              </span>
            </label>
          </div>
        </div>

        {/* AI + Backup + Android APK info */}
        <div className="space-y-5">
          <div className="glass-card space-y-3 rounded-3xl p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-100">
              <Sparkles className="h-4 w-4 text-purple-400" />
              KI-Braumeister Konfiguration (Optional)
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-stone-400">Anbieter</label>
                <select
                  value={ai.provider}
                  onChange={(e) => {
                    const p = e.target.value as AiProvider;
                    onUpdateAiSettings({ ...ai, provider: p, model: DEFAULT_MODELS[p] });
                  }}
                  className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
                >
                  <option value="gemini">Google Gemini (Empfohlen)</option>
                  <option value="anthropic">Anthropic Claude</option>
                  <option value="openai">OpenAI GPT</option>
                  <option value="ollama">Lokal (Ollama)</option>
                </select>
              </div>
              <div>
                <label className="text-stone-400">Modell-ID</label>
                <input
                  value={ai.model}
                  onChange={(e) => onUpdateAiSettings({ ...ai, model: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
                />
              </div>
              {ai.provider === 'ollama' ? (
                <div className="col-span-2">
                  <label className="text-stone-400">Ollama URL</label>
                  <input
                    value={ai.ollamaUrl}
                    onChange={(e) => onUpdateAiSettings({ ...ai, ollamaUrl: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
                  />
                </div>
              ) : (
                <div className="col-span-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-stone-400">API-Key (bleibt lokal im Browser/Gerät)</label>
                    {ai.provider === 'gemini' && (
                      <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400 hover:text-amber-300"
                      >
                        AI Studio öffnen <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={ai.apiKey}
                      onChange={(e) => {
                        onUpdateAiSettings({ ...ai, apiKey: e.target.value });
                        setTestStatus(null);
                      }}
                      placeholder="AIza... hier einfügen"
                      className="flex-1 rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-2 text-stone-100"
                    />
                    <button
                      type="button"
                      onClick={handleTestAi}
                      disabled={testing || !ai.apiKey.trim()}
                      className="btn-primary shrink-0 rounded-lg px-3 py-2 text-xs disabled:opacity-40"
                    >
                      {testing ? 'Teste...' : 'Testen'}
                    </button>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-zinc-400">
                    <input
                      type="checkbox"
                      checked={rememberKeyLocally}
                      onChange={(e) => {
                        const next = e.target.checked;
                        setRememberKeyLocally(next);
                        setRememberApiKeyPref(next, ai.apiKey);
                      }}
                      className="rounded border-stone-600 bg-stone-900 text-amber-500"
                    />
                    <span>API-Key dauerhaft auf diesem Gerät merken (sonst nur bis zum Schließen des Tabs)</span>
                  </label>
                  {ai.provider === 'gemini' && (
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-zinc-400">
                          {liveModels.length > 0
                            ? `${(onlyFreeTier ? liveModels.filter((m) => m.likelyFreeTier) : liveModels).length} Modelle angezeigt:`
                            : 'Schnellwahl (Free-Tier-tauglich):'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {liveModels.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setOnlyFreeTier((v) => !v)}
                              className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                                onlyFreeTier
                                  ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                                  : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              {onlyFreeTier ? 'Nur Free Tier' : 'Alle (inkl. Paid)'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleLoadGeminiModels}
                            disabled={loadingModels || !ai.apiKey.trim()}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-[10px] font-semibold text-sky-300 hover:bg-sky-500/20 disabled:opacity-40"
                          >
                            <RefreshCw className={`h-3 w-3 ${loadingModels ? 'animate-spin' : ''}`} />
                            {loadingModels ? 'Lade...' : 'Aktualisieren'}
                          </button>
                        </div>
                      </div>

                      {modelsError && (
                        <div className="rounded-lg bg-red-500/10 px-2.5 py-1.5 text-[10px] text-red-300">
                          {modelsError}
                        </div>
                      )}

                      {liveModels.length > 0 ? (
                        <div className="grid max-h-48 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                          {(onlyFreeTier ? liveModels.filter((m) => m.likelyFreeTier) : liveModels).map((m) => {
                            const active = ai.model === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  onUpdateAiSettings({ ...ai, model: m.id });
                                  setTestStatus(null);
                                }}
                                title={m.description || m.id}
                                className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition ${
                                  active
                                    ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                                    : 'border-white/[0.07] bg-zinc-950/60 text-zinc-300 hover:border-white/20 hover:text-white'
                                }`}
                              >
                                <div className="flex w-full items-center justify-between gap-1">
                                  <span className="truncate font-mono text-[11px] font-semibold leading-tight">
                                    {m.id}
                                  </span>
                                  <span
                                    className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                      m.likelyFreeTier
                                        ? 'bg-emerald-500/20 text-emerald-300'
                                        : 'bg-zinc-800 text-zinc-400'
                                    }`}
                                  >
                                    {m.likelyFreeTier ? 'Free' : 'Paid'}
                                  </span>
                                </div>
                                <span className="mt-0.5 line-clamp-1 text-[10px] text-zinc-400">
                                  {m.displayName}
                                  {m.inputTokenLimit ? ` · ${Math.round(m.inputTokenLimit / 1000)}k` : ''}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            'gemini-3.8-flash',
                            'gemini-3.5-flash-lite',
                            'gemini-3.1-pro-preview',
                            'gemini-2.5-pro',
                            'gemini-2.5-flash',
                            'gemini-3.1-flash-lite',
                          ].map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => onUpdateAiSettings({ ...ai, model: m })}
                              className={`rounded-md px-2 py-0.5 font-mono text-[10px] transition ${
                                ai.model === m
                                  ? 'bg-amber-500/25 text-amber-300 ring-1 ring-amber-400/40'
                                  : 'bg-white/[0.05] text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {testStatus && (
                    <div
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] ${
                        testStatus.ok
                          ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30'
                          : 'bg-red-500/15 text-red-300 ring-1 ring-red-400/30'
                      }`}
                    >
                      {testStatus.ok && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                      <span>{testStatus.msg}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

            <div className="glass-card space-y-3 rounded-3xl p-5">
            <h2 className="text-sm font-semibold text-stone-100">Datensicherung (Lokal / Offline)</h2>
            <p className="text-xs text-stone-400">
              Alle Rezepte, Sude, Gärkurven und Lagerbestände liegen lokal auf deinem Gerät. Dein geheimer API-Key wird beim Export standardmäßig <strong>nicht</strong> mitgespeichert.
            </p>
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-zinc-400">
              <input
                type="checkbox"
                checked={includeApiKeyInBackup}
                onChange={(e) => setIncludeApiKeyInBackup(e.target.checked)}
                className="rounded border-stone-600 bg-stone-900 text-amber-500"
              />
              <span>API-Key im Backup einschließen (nur für private verschlüsselte Sicherungen empfohlen)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const exportPayload: AppState = includeApiKeyInBackup
                    ? state
                    : {
                        ...state,
                        aiSettings: { ...state.aiSettings, apiKey: '' },
                      };
                  downloadTextFile(
                    `brewchain-backup-${new Date().toISOString().slice(0, 10)}.json`,
                    JSON.stringify(exportPayload, null, 2)
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-400"
              >
                <Download className="h-4 w-4" /> Backup exportieren
              </button>
              <input ref={backupRef} type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
              <button
                onClick={() => backupRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-4 py-2 text-xs text-stone-200 hover:bg-stone-700"
              >
                <Upload className="h-4 w-4" /> Backup einspielen
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-xs text-stone-300 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-emerald-300">
                <Smartphone className="h-4 w-4" />
                Auf dem Handy installieren &amp; App-Version (v1.8)
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    if ('serviceWorker' in navigator) {
                      const regs = await navigator.serviceWorker.getRegistrations();
                      await Promise.all(regs.map((r) => r.unregister()));
                    }
                    if ('caches' in window) {
                      const names = await caches.keys();
                      await Promise.all(names.map((n) => caches.delete(n)));
                    }
                  } finally {
                    window.location.reload();
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                title="Löscht nur den App-Cache (deine Rezepte & Sude bleiben erhalten) und lädt die neueste Version"
              >
                <RefreshCw className="h-3 w-3" /> App-Update erzwingen
              </button>
            </div>
            <p>
              <strong>Weg 1 (Schnellster Weg – PWA):</strong> GitHub Pages aktivieren, Seite in Chrome/Safari öffnen → „Zum Startbildschirm hinzufügen“. Aktualisiert sich automatisch!
            </p>
            <p>
              <strong>Weg 2 (Echte Android APK via GitHub Actions):</strong> Repo auf GitHub pushen → unter dem Reiter <em>Actions → Build Android APK</em> die fertige <code>Brewchain.apk</code> herunterladen und auf dem Android-Handy installieren.
            </p>
          </div>

          <div className="glass-card space-y-2 rounded-3xl p-5 text-[11px] leading-relaxed text-zinc-400">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              Rechtliches, Datenschutz (DSGVO) &amp; Hobbybrauer-Hinweise
            </div>
            <p>
              <strong className="text-zinc-300">Datenschutz:</strong> Brewchain speichert alle Rezepte, Sude, Wasserwerte und Lagerbestände ausschließlich lokal auf deinem Gerät (keine Cookies, kein Tracking, keine externen Google Fonts). Externe Anfragen erfolgen nur aktiv auf deinen Wunsch beim Nutzen deines eigenen KI-API-Keys (Google/OpenAI/Anthropic) oder beim Klick auf den Online-Rezeptkatalog (jsDelivr/unpkg). Bei Nutzung über GitHub Pages verarbeitet GitHub technische Zugriffslogs.
            </p>
            <p>
              <strong className="text-zinc-300">Marken-Hinweis (§ 23 MarkenG):</strong> Brewchain ist eine unabhängige, nicht-kommerzielle Hobbybrauer-App. Es besteht keinerlei Verbindung zu oder Billigung durch Markeninhaber wie Grainfather, Speidel, Brewfather, Fermentis, Lallemand, Weyermann oder andere genannte Hersteller.
            </p>
            <p>
              <strong className="text-zinc-300">Deutsches Biersteuerrecht (Zoll) &amp; Verantwortung:</strong> Haus- und Hobbybrauer in Deutschland dürfen bis zu <strong>200 Liter pro Kalenderjahr</strong> steuerfrei für den Eigenbedarf brauen – der Braubeginn ist vorab formlos beim zuständigen <strong>Hauptzollamt</strong> anzuzeigen. Selbstgebrautes Bier darf nicht verkauft werden. Alkohol verantwortungsvoll genießen (ab 16/18 Jahren).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
