/**
 * Universal German Voice Engine for Brewchain:
 * 1) Direct Microphone Audio Recorder (MediaRecorder + Live Volume + Optional Auto-Silence Stop)
 *    -> Works in EVERY browser, Webview, PWA & Android APK with Gemini Native Audio!
 * 2) Browser SpeechRecognition fallback for non-Gemini providers
 * 3) German SpeechSynthesis (Text-to-Speech) with smart Markdown/JSON stripping
 */

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: {
    resultIndex: number;
    results: ArrayLike<{
      isFinal: boolean;
      0: { transcript: string };
    }>;
  }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function createGermanRecognizer(): SpeechRecognitionLike | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = 'de-DE';
  rec.continuous = false;
  rec.interimResults = true;
  return rec;
}

export function isMediaRecorderSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

export interface RecordedAudio {
  base64: string;
  mimeType: string;
  durationMs: number;
}

export interface ActiveAudioRecorder {
  stop: () => void;
  cancel: () => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || '');
      const comma = dataUrl.indexOf(',');
      resolve(comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl);
    };
    reader.onerror = () => reject(new Error('Audio konnte nicht kodiert werden.'));
    reader.readAsDataURL(blob);
  });
}

function pickRecorderMimeType(): string {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/ogg',
    'audio/mp4',
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c)) {
      return c;
    }
  }
  return '';
}

function normalizeGeminiAudioMime(rawMime: string): string {
  const base = rawMime.split(';')[0].trim().toLowerCase();
  if (base === 'audio/mp4' || base === 'audio/x-m4a') return 'audio/m4a';
  if (base === 'audio/webm' || base === 'audio/ogg' || base === 'audio/wav' || base === 'audio/mp3') {
    return base;
  }
  return 'audio/webm';
}

/**
 * Records microphone audio cleanly with live audio-level callbacks and optional auto-silence stop.
 */
export async function startMicRecording(options: {
  autoStopOnSilence?: boolean;
  onLevel?: (level01: number) => void;
  onComplete: (audio: RecordedAudio) => void;
  onCancel?: () => void;
  onError: (msg: string) => void;
}): Promise<ActiveAudioRecorder | null> {
  if (!isMediaRecorderSupported()) {
    options.onError('Dein Browser unterstützt keine Mikrofonaufnahme (MediaRecorder).');
    return null;
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    const name = (err as { name?: string })?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      options.onError('Mikrofonzugriff wurde verweigert. Bitte erlaube das Mikrofon oben in der Browser-Adressleiste.');
    } else if (name === 'NotFoundError') {
      options.onError('Kein Mikrofon gefunden. Bitte prüfe dein angeschlossenes Mikrofon.');
    } else {
      options.onError('Mikrofon konnte nicht gestartet werden.');
    }
    return null;
  }

  const chosenMime = pickRecorderMimeType();
  const recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
  const chunks: BlobPart[] = [];
  const startedAt = Date.now();
  let cancelled = false;
  let stopped = false;

  // Setup live audio level analyser (+ optional silence detection for hands-free mode)
  let audioCtx: AudioContext | null = null;
  let rafId = 0;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtx();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);

    let heardSpeech = false;
    let silenceSince = 0;

    const tick = () => {
      if (stopped) return;
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const normalized = Math.min(1, rms * 5.5);
      options.onLevel?.(normalized);

      if (options.autoStopOnSilence) {
        const now = Date.now();
        if (rms > 0.025) {
          heardSpeech = true;
          silenceSince = 0;
        } else if (heardSpeech && now - startedAt > 1200) {
          if (!silenceSince) silenceSince = now;
          else if (now - silenceSince > 1700) {
            stopRecording();
            return;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  } catch {
    // Visual meter optional
  }

  const cleanup = () => {
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    stream.getTracks().forEach((t) => t.stop());
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
    options.onLevel?.(0);
  };

  const stopRecording = () => {
    if (stopped) return;
    stopped = true;
    if (recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanup();
    }
  };

  const cancelRecording = () => {
    cancelled = true;
    stopRecording();
  };

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  recorder.onstop = async () => {
    const durationMs = Date.now() - startedAt;
    cleanup();
    if (cancelled) {
      options.onCancel?.();
      return;
    }
    if (chunks.length === 0 || durationMs < 250) {
      options.onError('Aufnahme war zu kurz – bitte sprich kurz und tippe dann auf Senden.');
      return;
    }
    try {
      const rawMime = recorder.mimeType || chosenMime || 'audio/webm';
      const blob = new Blob(chunks, { type: rawMime });
      const base64 = await blobToBase64(blob);
      options.onComplete({
        base64,
        mimeType: normalizeGeminiAudioMime(rawMime),
        durationMs,
      });
    } catch (err) {
      options.onError(err instanceof Error ? err.message : 'Audio konnte nicht verarbeitet werden.');
    }
  };

  recorder.onerror = () => {
    cleanup();
    options.onError('Fehler bei der Audioaufnahme.');
  };

  recorder.start(250);

  return {
    stop: stopRecording,
    cancel: cancelRecording,
  };
}

// ============================================================================
// Text-to-Speech (German SpeechSynthesis)
// ============================================================================

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Removes JSON recipe code blocks and Markdown syntax so spoken responses sound natural.
 */
export function cleanTextForSpeech(raw: string): string {
  const hadJson = /```json[\s\S]*?```/i.test(raw);
  let text = raw
    .replace(/```json[\s\S]*?```/gi, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/#{1,6}\s*/g, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (hadJson) {
    text = `${text ? text + ' ' : ''}Das fertige Rezept liegt unten zum 1-Klick-Import bereit.`;
  }
  return text;
}

function pickBestGermanVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  const german = voices.filter((v) => v.lang.toLowerCase().startsWith('de'));
  if (german.length === 0) return null;

  const preferred = german.find((v) =>
    /google|katja|amala|conrad|killian|anna|petra|natural/i.test(v.name)
  );
  return preferred || german[0];
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakGerman(
  rawText: string,
  callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: () => void }
): void {
  if (!isSpeechSynthesisSupported()) {
    callbacks?.onEnd?.();
    return;
  }

  const cleaned = cleanTextForSpeech(rawText);
  if (!cleaned) {
    callbacks?.onEnd?.();
    return;
  }

  stopSpeaking();

  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.lang = 'de-DE';
  utterance.rate = 1.02;
  utterance.pitch = 1.0;

  const voice = pickBestGermanVoice();
  if (voice) utterance.voice = voice;

  utterance.onstart = () => callbacks?.onStart?.();
  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onError?.();

  window.speechSynthesis.speak(utterance);
}
