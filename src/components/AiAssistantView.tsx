import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Headphones,
  Mic,
  Send,
  Settings,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AppState, Recipe } from '../types/brewing';
import {
  AiChatMessage,
  callAiAssistant,
  callGeminiWithAudio,
  extractRecipeFromAiText,
} from '../lib/aiClient';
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

const QUICK_PROMPTS = [
  'Erstelle mir ein süffiges NEIPA für meinen Grainfather G30 (21 L) aus meinem Zutatenlager!',
  'Analysiere meine aktuellen Gärwerte und sag mir, wann ich abfüllen oder eine Diacetylrast machen sollte.',
  'Optimiere mein weiches Übach-Palenberg Wasser mit CaCl2 und Braugips für ein NEIPA im G30.',
  'Gib mir 5 kurze Tipps, um beim Grainfather G30 meine Sudhausausbeute über 75 % zu heben.',
];

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  state,
  onImportRecipe,
  onGoToSettings,
}) => {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hallo Braumeister! Ich kenne dein Grainfather-G30-Profil, dein weiches Wasser aus Übach-Palenberg, dein Zutatenlager und deine laufenden Sude. Tippe auf das Mikrofon, sprich deine Frage und tippe zum Absenden – Gemini versteht dich direkt per Audio!',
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
      const reply = await callAiAssistant(state.aiSettings, nextHistory, state);
      const updated = [...nextHistory, { role: 'assistant' as const, content: reply }];
      setMessages(updated);

      if ((autoSpeak || fromVoice || handsFreeRef.current) && ttsSupported) {
        handleSpeakMessage(reply, updated.length - 1, handsFreeRef.current);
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

    // If currently recording, tapping mic finishes & sends the recording!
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

    // PREFERRED PATH: Direct Multimodal Gemini Audio (works in EVERY browser, Webview & Android APK!)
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
          // Show temporary voice bubble while Gemini listens
          setMessages([...priorHistory, { role: 'user', content: '🎙️ Sprachnachricht wird ausgewertet...' }]);

          try {
            const { transcript, reply } = await callGeminiWithAudio(
              state.aiSettings,
              priorHistory,
              state,
              audio.base64,
              audio.mimeType
            );
            const updated: AiChatMessage[] = [
              ...priorHistory,
              { role: 'user', content: `🎙️ ${transcript}` },
              { role: 'assistant', content: reply },
            ];
            setMessages(updated);
            if ((autoSpeak || handsFreeRef.current) && ttsSupported) {
              handleSpeakMessage(reply, updated.length - 1, handsFreeRef.current);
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

    // FALLBACK PATH (for OpenAI / Claude / Ollama): Browser Web Speech API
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
    <div className="flex h-[calc(100vh-10.5rem)] flex-col space-y-3.5 lg:h-[calc(100vh-4.5rem)]">
      {/* Header + Voice Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-white sm:text-2xl">
            <Sparkles className="h-5 w-5 text-amber-400" />
            KI-Braumeister
          </h1>
          <p className="text-xs text-zinc-400">
            Modell: <strong className="text-amber-300">{state.aiSettings.model}</strong> ·{' '}
            {useNativeGeminiAudio ? 'Gemini Direkt-Audio aktiv' : 'Spracheingabe & Vorlesen aktiv'}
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

      {/* Live Audio Recording / Speaking Banner with Sound Level Bars */}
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

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((q, i) => (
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
          const isSpeakingThis = speakingIdx === idx;
          return (
            <div
              key={idx}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-xs leading-relaxed ${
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
              {parsedRecipe && (
                <button
                  onClick={() => {
                    onImportRecipe(parsedRecipe);
                    setSavedNotice(`Rezept „${parsedRecipe.name}“ wurde in deine Rezepte übernommen!`);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30 hover:bg-emerald-500/30"
                >
                  <Download className="h-3.5 w-3.5" />
                  Rezept „{parsedRecipe.name}“ per 1-Klick übernehmen
                </button>
              )}
            </div>
          );
        })}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-amber-300 animate-pulse">
            <Sparkles className="h-3.5 w-3.5" /> KI-Braumeister hört zu &amp; antwortet...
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
