import { AiSettings, AppState, Recipe } from '../types/brewing';

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPT = `Du bist der integrierte KI-Braumeister in der App "Brewchain" für einen Hobbybrauer mit einem Grainfather G30 (30 L Kessel, max. 9 kg Schüttung, 3,5 L Totraum unter dem Malzrohr, typisch 20-23 L Ausschlagwürze).
Antworte präzise, praxisnah und auf Deutsch. Verwende metrische Einheiten (°Plato, IBU, EBC, Liter, kg, g, °C).

Wenn der Nutzer ein neues oder angepasstes Bierrezept anfragt, gib zusätzlich zu deiner Erklärung am Ende ein gültiges JSON-Rezept im Codeblock \`\`\`json ... \`\`\` im folgenden Format zurück, damit die App es per 1-Klick importieren kann:
{
  "name": "Rezeptname",
  "styleId": "4A",
  "styleName": "Bierstil",
  "author": "KI-Braumeister",
  "batchSizeL": 23,
  "boilTimeMin": 60,
  "efficiencyPercent": 72,
  "fermentationTempC": 19,
  "carbonationGL": 5.0,
  "description": "Kurzbeschreibung",
  "notes": "G30 Brautipps",
  "fermentables": [{ "id": "f1", "name": "Pilsner Malz", "amountKg": 4.5, "ebc": 3.5, "yieldPercent": 81, "type": "Basismalz" }],
  "hops": [{ "id": "h1", "name": "Hallertauer Mittelfrüh", "amountGrams": 30, "alphaAcid": 4.5, "timeMinutes": 60, "use": "Kochen", "form": "Pellet" }],
  "yeasts": [{ "id": "y1", "name": "SafAle US-05", "lab": "Fermentis", "attenuation": 81, "amount": "1 Päckchen", "tempMinC": 18, "tempMaxC": 22, "type": "Obergärig" }],
  "mashSteps": [{ "id": "m1", "name": "Kombirast", "tempC": 66, "durationMin": 60 }],
  "miscs": []
}`;

export function buildContextSummary(state: AppState): string {
  const inv = state.inventory
    .map((i) => `${i.name}: ${i.amount} ${i.unit}`)
    .join(', ');
  const activeBatches = state.batches
    .filter((b) => b.status === 'Gärung' || b.status === 'Brautag')
    .map((b) => {
      const last = b.readings[b.readings.length - 1];
      return `${b.name} (${b.status}, OG ${b.measuredOGPlato ?? '?'}°P, aktuell ${last ? `${last.gravityPlato}°P @ ${last.tempC}°C` : 'keine Messwerte'})`;
    })
    .join(' | ');
  const w = state.sourceWater;
  return `AKTUELLER KONTEXT:
- Anlage: ${state.equipment.name}, Ausschlagwürze ${state.equipment.batchVolumeL} L, SHA ${state.equipment.brewhouseEfficiency}%, Verdampfung ${state.equipment.boilOffRateLPerHour} L/h.
- Leitungswasser: Ca ${w.ca}, Mg ${w.mg}, Na ${w.na}, Cl ${w.cl}, SO4 ${w.so4}, HCO3 ${w.hco3} mg/L.
- Lagerbestand: ${inv || 'leer'}
- Aktive Sude: ${activeBatches || 'keine'}`;
}

export async function callAiAssistant(
  settings: AiSettings,
  history: AiChatMessage[],
  state: AppState
): Promise<string> {
  const context = buildContextSummary(state);
  const fullSystem = `${SYSTEM_PROMPT}\n\n${context}`;

  if (settings.provider === 'gemini') {
    if (!settings.apiKey.trim()) throw new Error('Bitte hinterlege zuerst deinen Google Gemini API-Key in den Einstellungen.');
    const model = settings.model.trim() || 'gemini-3.8-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: fullSystem }] },
        contents: history.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(formatGeminiError(data.error?.message || `Gemini API Fehler (${res.status})`, model));
    return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Keine Antwort erhalten.';
  }

  if (settings.provider === 'openai') {
    if (!settings.apiKey.trim()) throw new Error('Bitte hinterlege zuerst deinen OpenAI API-Key.');
    const model = settings.model.trim() || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: fullSystem },
          ...history.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `OpenAI Fehler (${res.status})`);
    return data.choices?.[0]?.message?.content || 'Keine Antwort erhalten.';
  }

  if (settings.provider === 'anthropic') {
    if (!settings.apiKey.trim()) throw new Error('Bitte hinterlege zuerst deinen Anthropic API-Key.');
    const model = settings.model.trim() || 'claude-3-5-sonnet-latest';
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': settings.apiKey.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        system: fullSystem,
        messages: history.map((m) => ({ role: m.role, content: m.content })),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `Claude Fehler (${res.status})`);
    return data.content?.[0]?.text || 'Keine Antwort erhalten.';
  }

  // Local Ollama
  const base = (settings.ollamaUrl || 'http://localhost:11434').replace(/\/$/, '');
  const model = settings.model.trim() || 'llama3.1';
  const res = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      messages: [
        { role: 'system', content: fullSystem },
        ...history.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Ollama Fehler (${res.status})`);
  return data.message?.content || 'Keine Antwort erhalten.';
}

export async function callGeminiWithAudio(
  settings: AiSettings,
  history: AiChatMessage[],
  state: AppState,
  audioBase64: string,
  mimeType: string
): Promise<{ transcript: string; reply: string }> {
  if (!settings.apiKey.trim()) {
    throw new Error('Bitte hinterlege zuerst deinen Google Gemini API-Key in den Einstellungen.');
  }
  const model = settings.model.trim() || 'gemini-3.8-flash';
  const context = buildContextSummary(state);
  const voiceInstruction = `${SYSTEM_PROMPT}

${context}

WICHTIG FÜR SPRACHNACHRICHTEN:
Der Nutzer hat eine Sprachnachricht auf Deutsch aufgenommen.
Gib deine Antwort exakt in diesem Format zurück:
TRANSKRIPT: <kurze wortgetreue Abschrift dessen, was der Nutzer gesagt hat>
ANTWORT: <deine hilfreiche, klare und gut vorlesbare Antwort auf Deutsch; falls ein Rezept gewünscht wurde, füge am Ende wie gewohnt den \`\`\`json ... \`\`\` Block an>`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;

  const priorContents = history.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: voiceInstruction }] },
      contents: [
        ...priorContents,
        {
          role: 'user',
          parts: [
            { inline_data: { mime_type: mimeType, data: audioBase64 } },
            { text: 'Bitte höre dir meine deutsche Sprachnachricht an, transkribiere sie kurz und antworte direkt als KI-Braumeister.' },
          ],
        },
      ],
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(formatGeminiError(data.error?.message || `Gemini Audio Fehler (${res.status})`, model));
  }

  const rawText: string = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const match = rawText.match(/TRANSKRIPT:\s*([\s\S]*?)\nANTWORT:\s*([\s\S]*)/i);
  if (match) {
    return {
      transcript: match[1].trim(),
      reply: match[2].trim(),
    };
  }
  return {
    transcript: '🎙️ Sprachnachricht',
    reply: rawText.trim() || 'Keine Antwort erhalten.',
  };
}

export interface AvailableGeminiModel {
  id: string;
  displayName: string;
  description?: string;
  inputTokenLimit?: number;
  likelyFreeTier: boolean;
}

export function formatGeminiError(rawMessage: string, model: string): string {
  if (/limit:\s*0/i.test(rawMessage) && /free_tier/i.test(rawMessage)) {
    return `„${model}“ ist im kostenlosen Google Free Tier nicht enthalten (limit: 0 – benötigt Abrechnung/Billing in AI Studio). Wähle stattdessen ein Free-Tier-Modell wie gemini-3.8-flash, gemini-3.5-flash-lite, gemini-2.5-flash oder gemini-3.1-flash-lite.`;
  }
  if (/quota|rate-limit|429/i.test(rawMessage)) {
    return `Limit für „${model}“ kurzzeitig erreicht. Bitte kurz warten oder auf ein anderes Free-Tier-Modell (z. B. gemini-3.5-flash-lite oder gemini-2.5-flash) wechseln.`;
  }
  return rawMessage;
}

function isLikelyFreeTierModel(id: string): boolean {
  const lower = id.toLowerCase();
  if (lower.startsWith('gemini-4')) return false;
  if (lower.includes('-pro')) return false;
  if (lower.includes('flash') || lower.startsWith('gemma-')) return true;
  return false;
}

/**
 * Queries Google Gemini REST API for all generateContent-capable models unlocked for this API key.
 */
export async function fetchAvailableGeminiModels(apiKey: string): Promise<AvailableGeminiModel[]> {
  const key = apiKey.trim();
  if (!key) throw new Error('Bitte zuerst einen Gemini API-Key eintragen.');

  const url = `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(key)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || `Modelle konnten nicht geladen werden (${res.status})`);
  }

  const rawModels: any[] = Array.isArray(data.models) ? data.models : [];
  const filtered = rawModels
    .filter((m) => {
      const methods: string[] = m.supportedGenerationMethods || [];
      const id = String(m.name || '').replace(/^models\//, '');
      // Keep interactive chat/multimodal models; skip pure embedding/aqa/imagen/veo/tts-only
      if (!methods.includes('generateContent')) return false;
      if (/embed|aqa|imagen|veo|tts|robotics|computer-use/i.test(id)) return false;
      return true;
    })
    .map((m) => {
      const id = String(m.name || '').replace(/^models\//, '');
      return {
        id,
        displayName: String(m.displayName || m.name || '').replace(/^models\//, ''),
        description: typeof m.description === 'string' ? m.description : undefined,
        inputTokenLimit: typeof m.inputTokenLimit === 'number' ? m.inputTokenLimit : undefined,
        likelyFreeTier: isLikelyFreeTierModel(id),
      };
    });

  // Sort Free-Tier Flash models first, then other Gemini / Paid models
  filtered.sort((a, b) => {
    const score = (m: AvailableGeminiModel) => {
      const freeBonus = m.likelyFreeTier ? 200 : 0;
      const id = m.id;
      if (id === 'gemini-3.8-flash') return freeBonus + 98;
      if (id.startsWith('gemini-3.8')) return freeBonus + 96;
      if (id.startsWith('gemini-3.7')) return freeBonus + 93;
      if (id.startsWith('gemini-3.6')) return freeBonus + 91;
      if (id.startsWith('gemini-3.5')) return freeBonus + 89;
      if (id.startsWith('gemini-3.1-flash')) return freeBonus + 86;
      if (id.startsWith('gemini-2.5-flash')) return freeBonus + 84;
      if (id.startsWith('gemini-4')) return freeBonus + 80;
      if (id.startsWith('gemini-3')) return freeBonus + 78;
      if (id.startsWith('gemini-2.5')) return freeBonus + 75;
      if (id.startsWith('gemini-2.0')) return freeBonus + 65;
      if (id.startsWith('gemma-')) return freeBonus + 50;
      return freeBonus + 10;
    };
    const diff = score(b) - score(a);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });

  return filtered;
}

export function extractRecipeFromAiText(text: string): Recipe | null {
  const match = text.match(/```json\s*([\s\S]*?)```/i);
  if (!match) return null;
  try {
    const obj = JSON.parse(match[1]);
    if (!obj.name || !Array.isArray(obj.fermentables)) return null;
    return {
      id: `rec-ai-${Date.now()}`,
      name: obj.name,
      styleId: obj.styleId || '4A',
      styleName: obj.styleName || 'KI-Rezept',
      author: obj.author || 'KI-Braumeister',
      source: 'KI-Assistent',
      batchSizeL: Number(obj.batchSizeL ?? 23),
      boilTimeMin: Number(obj.boilTimeMin ?? 60),
      efficiencyPercent: Number(obj.efficiencyPercent ?? 72),
      fermentationTempC: Number(obj.fermentationTempC ?? 19),
      carbonationGL: Number(obj.carbonationGL ?? 5.0),
      description: obj.description || '',
      notes: obj.notes || '',
      fermentables: obj.fermentables || [],
      hops: obj.hops || [],
      yeasts: obj.yeasts || [],
      mashSteps: obj.mashSteps?.length ? obj.mashSteps : [{ id: 'm1', name: 'Kombirast', tempC: 66, durationMin: 60 }],
      miscs: obj.miscs || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
