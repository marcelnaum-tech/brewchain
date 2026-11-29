import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  Droplets,
  Headphones,
  Mic,
  Send,
  Settings,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { AppState, Recipe } from '../types/brewing';
import {
  AiChatMessage,
  callAiAssistantWithHarness,
  callGeminiWithAudio,
  extractRecipeFromAiText,
} from '../lib/aiClient';
import { verifyRecipeAgainstHarness } from '../lib/aiHarness';
import { ebcToHex } from '../lib/brewingMath';
import {
  ActiveAudioRecorder,
  createGermanRecognizer,
  isMediaRecorderSupported,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakGerman,
  SpeechRecognitionLike,
  startMicRecording,
  stopSpeaking,
} from '../lib/voiceUtils';

interface AiAssistantViewProps {
  state: AppState;
  onImportRecipe: (recipe: Recipe) => void;
  onGoToSettings: () => void;
}

const TOOL_LABELS: Record<string, string> = {
  simulate_recipe: 'Rezept-Simulator',
  calculate_water_salts: 'Wasser-Salzrechner',
  check_inventory: 'Lager-Check',
  search_recipes: 'Rezeptbuch-Suche',
};

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  state,
  onImportRecipe,
  onGoToSettings,
}) => {
  const eq = state.equipment;
  const [focusedRecipeId, setFocusedRecipeId] = useState<string>('');
  const focusedRecipe = useMemo(
    () => state.recipes.find((r) => r.id === focusedRecipeId) ?? null,
    [state.recipes, focusedRecipeId]
  );

  const quickPrompts = useMemo(() => {
    const vol = eq.batchVolumeL;
    const eqShort = eq.id === 'speidel-bm10' ? 'Speidel BM 10L' : eq.name;
    return [
      `Erstelle mir ein süffiges NEIPA (${vol} L) passend für meinen ${eqShort} aus meinem Zutatenlager – prüfe Kessel-Limit & Brausalze!`,
      'Analysiere meinen aktuellen Gärverlauf und sag mir, wann ich abfüllen oder eine Diacetylrast starten sollte.',
      `Berechne die exakten Brausalze für mein Leitungswasser für ein knackiges West Coast IPA (${vol} L).`,
      `Prüfe mein Zutatenlager und schlag ein Bier vor, das ich sofort ohne Einkauf im ${eqShort} brauen kann.`,
    ];
  }, [eq.batchVolumeL, eq.id, eq.name]);

  const [messages, setMessages] = useState<AiChatMessage[]>(() => [
    {
      role: 'assistant',
      content: `Hallo Braumeister! Ich bin direkt mit deiner Rechen-Engine verbunden und kenne deine Anlage (${eq.name}, max. ${eq.maxGrainBillKg} kg Malz / ${eq.batchVolumeL} L), dein Wasser (${state.sourceWater.name}), dein Zutatenlager und deine Gärkurven. Jedes neue Rezept rechne ich live nach und prüfe es auf Überkoch- & BJCP-Limits!`,
    },
  ]);
  const [input, setInput] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Voice states
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [handsFreeMode, setHandsFreeMode] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);

  const micRecorderRef = useRef<ActiveAudioRecorder | null>(null);
  const recognizerRef = useRef<SpeechRecognitionLike | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const handsFreeRef = useRef(false);
  const messagesRef = useRef(messages);

  handsFreeRef.current = handsFreeMode;
  messagesRef.current = messages;

  const useNativeGeminiAudio =
    state.aiSettings.provider === 'gemini' && isMediaRecorderSupported();
  const ttsSupported = isSpeechSynthesisSupported();
  const isConfigured =
    state.aiSettings.provider === 'ollama' || state.aiSettings.apiKey.trim().length > 5;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (ttsSupported) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      stopSpeaking();
      micRecorderRef.current?.cancel();
      try {
        recognizerRef.current?.abort();
      } catch {
        // ignore
      }
    };
  }, [ttsSupported]);

  const stopAllVoice = (disableHandsFree = false) => {
    if (disableHandsFree) setHandsFreeMode(false);
    micRecorderRef.current?.cancel();
    micRecorderRef.current = null;
    try {
      recognizerRef.current?.abort();
    } catch {
      // ignore
    }
    setRecording(false);
    setAudioLevel(0);
    setInterimTranscript('');
    stopSpeaking();
    setSpeakingIdx(null);
  };

  const handleSpeakMessage = (text: string, idx: number, continueListeningAfter = false) => {
    if (!ttsSupported) return;
    if (speakingIdx === idx) {
      stopSpeaking();
      setSpeakingIdx(null);
      return;
    }
    speakGerman(text, {
      onStart: () => setSpeakingIdx(idx),
      onEnd: () => {
        setSpeakingIdx(null);
        if (continueListeningAfter && handsFreeRef.current) {
          window.setTimeout(() => beginVoiceCapture(true), 400);
        }
      },
      onError: () => setSpeakingIdx(null),
    });
  };

  const sendMessage = async (text: string, fromVoice = false) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError(null);
    setSavedNotice(null);
    stopSpeaking();
    setSpeakingIdx(null);

    const nextHistory: AiChatMessage[] = [...messagesRef.current, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setInterimTranscript('');
    setLoading(true);

    try {
      const result = await callAiAssistantWithHarness(state.aiSettings, nextHistory, state, {
        focusedRecipe,
        enableTools: true,
        enableAutoRepair: true,
      });
      const updated: AiChatMessage[] = [
        ...nextHistory,
        {
          role: 'assistant',
          content: result.reply,
          toolsUsed: result.toolsUsed,
          autoRepaired: result.autoRepaired,
          verification: result.verification,
        },
      ];
      setMessages(updated);

      if ((autoSpeak || fromVoice || handsFreeRef.current) && ttsSupported) {
        handleSpeakMessage(result.reply, updated.length - 1, handsFreeRef.current);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Anfrage fehlgeschlagen.');
      if (handsFreeRef.current) setHandsFreeMode(false);
    } finally {
      setLoading(false);
    }
  };

  const beginVoiceCapture = async (autoStopOnSilence = false) => {
    if (!isConfigured) {
      setError('Bitte hinterlege zuerst deinen Gemini API-Key in den Einstellungen.');
      return;
    }

    if (recording) {
      if (micRecorderRef.current) {
        micRecorderRef.current.stop();
        micRecorderRef.current = null;
      } else {
        try {
          recognizerRef.current?.stop();
        } catch {
          // ignore
        }
      }
      setRecording(false);
      return;
    }

    stopSpeaking();
    setSpeakingIdx(null);
    setError(null);
    setSavedNotice(null);

    if (useNativeGeminiAudio) {
      setRecording(true);
      const active = await startMicRecording({
        autoStopOnSilence,
        onLevel: (lvl) => setAudioLevel(lvl),
        onCancel: () => {
          setRecording(false);
          setAudioLevel(0);
        },
        onError: (msg) => {
          setRecording(false);
          setAudioLevel(0);
          setError(msg);
          if (handsFreeRef.current) setHandsFreeMode(false);
        },
        onComplete: async (audio) => {
          setRecording(false);
          setAudioLevel(0);
          setLoading(true);
          const priorHistory = [...messagesRef.current];
          setMessages([...priorHistory, { role: 'user', content: '🎙️ Sprachnachricht wird ausgewertet...' }]);

          try {
            const result = await callGeminiWithAudio(
              state.aiSettings,
              priorHistory,
              state,
              audio.base64,
              audio.mimeType,
              focusedRecipe
            );
            const updated: AiChatMessage[] = [
              ...priorHistory,
              { role: 'user', content: `🎙️ ${result.transcript}` },
              {
                role: 'assistant',
                content: result.reply,
                toolsUsed: result.toolsUsed,
                autoRepaired: result.autoRepaired,
                verification: result.verification,
              },
            ];
            setMessages(updated);
            if ((autoSpeak || handsFreeRef.current) && ttsSupported) {
              handleSpeakMessage(result.reply, updated.length - 1, handsFreeRef.current);
            }
          } catch (err) {
            setMessages(priorHistory);
            setError(err instanceof Error ? err.message : 'Sprachnachricht konnte nicht verarbeitet werden.');
            if (handsFreeRef.current) setHandsFreeMode(false);
          } finally {
            setLoading(false);
          }
        },
      });

      if (!active) {
        setRecording(false);
      } else {
        micRecorderRef.current = active;
      }
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      setError('Direktes Sprechen ohne Chrome-Sprachdienst funktioniert am besten mit Google Gemini (native Audio-Unterstützung).');
      return;
    }
    const rec = createGermanRecognizer();
    if (!rec) return;
    recognizerRef.current = rec;
    let finalSpoken = '';

    rec.onstart = () => {
      setRecording(true);
      setInterimTranscript('');
    };
    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) finalSpoken += transcript;
        else interim += transcript;
      }
      setInterimTranscript((finalSpoken + ' ' + interim).trim());
    };
    rec.onerror = (ev) => {
      setRecording(false);
      setInterimTranscript('');
      if (ev.error === 'network') {
        setError('Der Browser-Sprachdienst ist blockiert. Wechsle in den Einstellungen auf „Google Gemini“ – dort funktioniert direkte Mikrofon-Aufnahme überall!');
      } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        setError(`Spracherkennung Fehler: ${ev.error}`);
      }
      setHandsFreeMode(false);
    };
    rec.onend = () => {
      setRecording(false);
      const spoken = finalSpoken.trim();
      setInterimTranscript('');
      if (spoken) sendMessage(spoken, true);
    };
    rec.start();
  };

  const toggleHandsFree = () => {
    if (handsFreeMode) {
      stopAllVoice(true);
    } else {
      if (!isConfigured) {
        setError('Bitte hinterlege zuerst deinen Gemini API-Key in den Einstellungen.');
        return;
      }
      setAutoSpeak(true);
      setHandsFreeMode(true);
      beginVoiceCapture(true);
    }
  };

  return (
    <div className="flex h-[calc(100vh-10.5rem)] flex-col space-y-3 lg:h-[calc(100vh-4.5rem)]">
      {/* Header + Voice Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-white sm:text-2xl">
            <Sparkles className="h-5 w-5 text-amber-400" />
            KI-Braumeister
          </h1>
          <p className="text-xs text-zinc-400">
            Modell: <strong className="text-amber-300">{state.aiSettings.model}</strong> ·{' '}
            <span>{eq.name}</span> ·{' '}
            <span className="text-emerald-300">Brau-Tools &amp; Live-Verifikation aktiv</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleHandsFree}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              handsFreeMode
                ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-lg shadow-rose-500/30'
                : 'border border-amber-400/30 bg-amber-500/12 text-amber-300 hover:bg-amber-500/20'
            }`}
            title="Freisprech-Gespräch: Automatische Stille-Erkennung, KI antwortet per Sprache und hört danach wieder zu"
          >
            <Headphones className="h-3.5 w-3.5" />
            {handsFreeMode ? 'Gespräch beenden' : 'Freisprechen'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (autoSpeak) {
                stopSpeaking();
                setSpeakingIdx(null);
              }
              setAutoSpeak((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              autoSpeak
                ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {autoSpeak ? 'Vorlesen An' : 'Stumm'}
          </button>

          <button
            onClick={onGoToSettings}
            className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
          >
            <Settings className="h-3.5 w-3.5" /> API-Key
          </button>
        </div>
      </div>

      {/* Optional Reference Recipe Context Bar */}
      <div className="glass-card flex flex-wrap items-center gap-2 rounded-2xl px-3.5 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-300">
          <BookOpen className="h-3.5 w-3.5 text-amber-400" />
          Kontext-Rezept:
        </span>
        <select
          value={focusedRecipeId}
          onChange={(e) => setFocusedRecipeId(e.target.value)}
          className="min-w-[200px] flex-1 rounded-xl border border-white/10 bg-zinc-950/80 px-2.5 py-1.5 text-xs text-zinc-100"
        >
          <option value="">— Kein bestimmtes Rezept (frei brauen / neu entwerfen) —</option>
          {state.recipes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.favorite ? '★ ' : ''}
              {r.name} ({r.batchSizeL} L)
            </option>
          ))}
        </select>
        {focusedRecipe && (
          <button
            type="button"
            onClick={() => setFocusedRecipeId('')}
            className="rounded-lg bg-white/[0.06] px-2 py-1 text-[10px] text-zinc-400 hover:text-white"
          >
            Lösen
          </button>
        )}
      </div>

      {/* Live Audio Recording / Speaking Banner */}
      {(recording || speakingIdx !== null || handsFreeMode) && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs ${
            recording
              ? 'border-rose-400/40 bg-rose-500/15 text-rose-100'
              : speakingIdx !== null
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-3">
            {recording ? (
              <div className="flex h-5 items-end gap-0.5">
                {[0.5, 0.85, 1, 0.7, 0.45].map((mult, idx) => (
                  <span
                    key={idx}
                    className="w-1 rounded-full bg-rose-400 transition-all duration-75"
                    style={{ height: `${Math.max(22, Math.min(100, audioLevel * 100 * mult + 18))}%` }}
                  />
                ))}
              </div>
            ) : (
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  speakingIdx !== null ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
                }`}
              />
            )}
            <span className="font-semibold">
              {recording
                ? interimTranscript
                  ? `Ich höre: „${interimTranscript}“`
                  : handsFreeMode
                    ? 'Ich höre zu – sprich einfach, nach kurzer Pause sende ich automatisch...'
                    : 'Aufnahme läuft – sprich jetzt und tippe dann auf „Senden“'
                : speakingIdx !== null
                  ? 'KI-Braumeister spricht...'
                  : 'Freisprech-Modus aktiv'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {recording && (
              <button
                type="button"
                onClick={() => beginVoiceCapture(false)}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1 text-[11px] font-bold text-zinc-950 hover:bg-amber-400"
              >
                <Send className="h-3 w-3" /> Senden
              </button>
            )}
            <button
              type="button"
              onClick={() => stopAllVoice(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black/55"
            >
              {recording ? <X className="h-3 w-3" /> : <Square className="h-3 w-3 fill-current" />}
              {recording ? 'Abbrechen' : 'Stopp'}
            </button>
          </div>
        </div>
      )}

      {!isConfigured && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <strong>Noch kein API-Key hinterlegt.</strong> Trage in den{' '}
          <button onClick={onGoToSettings} className="font-bold underline">
            Einstellungen
          </button>{' '}
          deinen <strong>Google Gemini API-Key</strong> ein, um direkt per Sprache mit dem KI-Braumeister zu reden.
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {savedNotice}
        </div>
      )}

      {/* Dynamic Equipment-Aware Quick Prompts */}
      <div className="flex flex-wrap gap-1.5">
        {quickPrompts.map((q, i) => (
          <button
            key={i}
            onClick={() => sendMessage(q, false)}
            disabled={loading}
            className="rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-left text-[11px] text-zinc-300 transition hover:border-amber-400/40 hover:text-amber-200"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div className="glass-card flex-1 space-y-3 overflow-y-auto rounded-3xl p-4">
        {messages.map((m, idx) => {
          const parsedRecipe = m.role === 'assistant' ? extractRecipeFromAiText(m.content) : null;
          const report =
            m.verification ?? (parsedRecipe ? verifyRecipeAgainstHarness(parsedRecipe, state) : undefined);
          const isSpeakingThis = speakingIdx === idx;
          const saltParts = report
            ? [
                report.waterAdditions.caso4Grams > 0 ? `${report.waterAdditions.caso4Grams} g Braugips` : '',
                report.waterAdditions.cacl2Grams > 0 ? `${report.waterAdditions.cacl2Grams} g CaCl₂` : '',
                report.waterAdditions.mgso4Grams > 0 ? `${report.waterAdditions.mgso4Grams} g Bittersalz` : '',
                report.waterAdditions.nahco3Grams > 0 ? `${report.waterAdditions.nahco3Grams} g Natron` : '',
                report.waterAdditions.lacticAcid80Ml > 0 ? `${report.waterAdditions.lacticAcid80Ml} ml Milchsäure 80%` : '',
              ].filter(Boolean)
            : [];

          return (
            <div
              key={idx}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              {/* Harness Tool & Auto-Repair Pills */}
              {m.role === 'assistant' && ((m.toolsUsed && m.toolsUsed.length > 0) || m.autoRepaired) && (
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  {m.toolsUsed?.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-500/12 px-2 py-0.5 text-[10px] font-semibold text-sky-300"
                    >
                      <Wrench className="h-2.5 w-2.5" />
                      {TOOL_LABELS[t] || t}
                    </span>
                  ))}
                  {m.autoRepaired && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Auto-korrigiert auf Anlagen-/BJCP-Limits
                    </span>
                  )}
                </div>
              )}

              <div
                className={`max-w-[92%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 font-semibold text-zinc-950 shadow-md shadow-amber-500/20'
                    : 'glass-inset text-zinc-200'
                }`}
              >
                {m.content}
                {m.role === 'assistant' && ttsSupported && (
                  <div className="mt-2.5 flex items-center gap-2 border-t border-white/[0.06] pt-2">
                    <button
                      type="button"
                      onClick={() => handleSpeakMessage(m.content, idx, false)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                        isSpeakingThis
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : 'bg-white/[0.05] text-zinc-400 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {isSpeakingThis ? (
                        <>
                          <Square className="h-2.5 w-2.5 fill-current" /> Stopp
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3 w-3" /> Vorlesen
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Deterministic Verified Recipe Preview Card */}
              {parsedRecipe && report && (
                <div className="glass-card relative mt-2 w-full max-w-xl overflow-hidden rounded-2xl border border-amber-400/25 p-4 text-xs">
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
                    style={{ background: `linear-gradient(90deg, ${ebcToHex(report.metrics.ebc)}, transparent 85%)` }}
                  />
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-white">{parsedRecipe.name}</div>
                      <div className="text-[11px] text-zinc-400">
                        {report.bjcpName} · {parsedRecipe.batchSizeL} L · {eq.name}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        report.passed
                          ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35'
                          : 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/35'
                      }`}
                    >
                      {report.passed ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Kessel- &amp; Rechen-Check OK
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-3 w-3" /> Hinweis prüfen
                        </>
                      )}
                    </span>
                  </div>

                  {/* Real brewingMath.ts KPIs */}
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
                    <div className="glass-inset rounded-xl py-1.5">
                      <div className="text-[9px] text-zinc-500">OG</div>
                      <div className="metric-num font-bold text-zinc-100">{report.metrics.ogPlato.toFixed(1)}°P</div>
                    </div>
                    <div className="glass-inset rounded-xl py-1.5">
                      <div className="text-[9px] text-zinc-500">FG</div>
                      <div className="metric-num font-bold text-zinc-300">{report.metrics.fgPlato.toFixed(1)}°P</div>
                    </div>
                    <div className="glass-inset rounded-xl py-1.5">
                      <div className="text-[9px] text-zinc-500">ABV</div>
                      <div className="metric-num font-bold text-amber-300">{report.metrics.abv.toFixed(1)}%</div>
                    </div>
                    <div className="glass-inset rounded-xl py-1.5">
                      <div className="text-[9px] text-zinc-500">IBU</div>
                      <div className="metric-num font-bold text-emerald-300">{Math.round(report.metrics.ibu)}</div>
                    </div>
                    <div className="glass-inset rounded-xl py-1.5">
                      <div className="text-[9px] text-zinc-500">EBC</div>
                      <div className="metric-num font-bold text-orange-300">{Math.round(report.metrics.ebc)}</div>
                    </div>
                    <div className="glass-inset rounded-xl py-1.5">
                      <div className="text-[9px] text-zinc-500">Schüttung</div>
                      <div className="metric-num font-bold text-sky-300">{report.volumes.grainKg.toFixed(2)} kg</div>
                    </div>
                  </div>

                  {/* Water Chemistry Summary for user's local water */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-sky-500/8 px-3 py-2 text-[11px] text-sky-200 ring-1 ring-sky-400/20">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Droplets className="h-3.5 w-3.5 text-sky-400" />
                      {report.waterTarget.name} ({report.volumes.totalWaterL.toFixed(1)} L, pH ~{report.waterChemistry.estimatedMashPh.toFixed(2)}):
                    </span>
                    <span className="text-zinc-300">
                      {saltParts.length > 0 ? saltParts.join(' · ') : 'Quellwasser passt direkt'}
                    </span>
                  </div>

                  {/* Issues / Warnings if any */}
                  {(report.hardIssues.length > 0 || report.softWarnings.length > 0) && (
                    <div className="mt-2 space-y-1 text-[11px]">
                      {report.hardIssues.map((issue, i) => (
                        <div key={`h-${i}`} className="rounded-lg bg-red-500/12 px-2.5 py-1 text-red-300">
                          ⚠ {issue}
                        </div>
                      ))}
                      {report.softWarnings.map((warn, i) => (
                        <div key={`s-${i}`} className="rounded-lg bg-amber-500/10 px-2.5 py-1 text-amber-200">
                          ℹ {warn}
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() => {
                      onImportRecipe(parsedRecipe);
                      setSavedNotice(`Geprüftes Rezept „${parsedRecipe.name}“ wurde in deine Rezepte übernommen!`);
                    }}
                    className="btn-primary mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Geprüftes Rezept „{parsedRecipe.name}“ übernehmen
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-amber-300 animate-pulse">
            <Sparkles className="h-3.5 w-3.5" /> KI-Braumeister rechnet mit deinen Brau-Tools &amp; prüft Kessel-Limits...
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input + Prominent Mic Button */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (recording) {
            beginVoiceCapture(false);
          } else {
            sendMessage(input, false);
          }
        }}
        className="flex items-center gap-2"
      >
        <button
          type="button"
          onClick={() => beginVoiceCapture(false)}
          disabled={loading}
          title={recording ? 'Aufnahme beenden & senden' : 'Sprechen (Gemini Direkt-Audio)'}
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition ${
            recording
              ? 'animate-pulse bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-500/40'
              : 'border border-amber-400/35 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
          }`}
        >
          {recording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-5 w-5" />}
        </button>

        <input
          value={recording && interimTranscript ? interimTranscript : input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            recording
              ? 'Aufnahme läuft – sprich jetzt und tippe dann auf Senden...'
              : 'Sprich über das Mikrofon oder tippe deine Braufrage...'
          }
          className="glass-card h-12 flex-1 rounded-2xl px-4 text-sm text-white placeholder-zinc-500"
        />

        <button
          type="submit"
          disabled={loading || (!recording && !input.trim())}
          className="btn-primary flex h-12 items-center justify-center gap-1.5 rounded-2xl px-5 text-sm disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};
