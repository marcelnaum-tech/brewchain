import { AiSettings, AppState, Recipe } from '../types/brewing';
import { safeJsonParse, sanitizeOllamaUrl, sanitizeRecipe } from './security';
import {
  BREW_TOOL_DECLARATIONS,
  buildAutoRepairPrompt,
  buildBraumeisterSystemPrompt,
  executeBrewTool,
  RecipeVerificationReport,
  trimChatHistory,
  verifyRecipeAgainstHarness,
} from './aiHarness';

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
  toolsUsed?: string[];
  autoRepaired?: boolean;
  verification?: RecipeVerificationReport;
}

export interface AiAssistantResult {
  reply: string;
  toolsUsed: string[];
  autoRepaired: boolean;
  verification?: RecipeVerificationReport;
}

export interface AiCallOptions {
  focusedRecipe?: Recipe | null;
  enableTools?: boolean;
  enableAutoRepair?: boolean;
}

function validateModelId(raw: string, fallback: string): string {
  const trimmed = String(raw || '').trim() || fallback;
  if (!/^[a-zA-Z0-9._:-]+$/.test(trimmed)) {
    throw new Error('Ungültige Modell-ID.');
  }
  return trimmed;
}

// ============================================================================
// Low-level Provider Dispatchers (with Gemini & OpenAI Tool-Calling Loops)
// ============================================================================

async function runGeminiTurn(
  apiKey: string,
  model: string,
  systemText: string,
  contents: Array<{ role: string; parts: Record<string, unknown>[] }>,
  state: AppState,
  enableTools: boolean
): Promise<{ reply: string; toolsUsed: string[] }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const toolsUsed: string[] = [];
  const workingContents = [...contents];

  // Gemma models generally do not support Gemini functionDeclarations
  let useTools = enableTools && !model.toLowerCase().startsWith('gemma-');
  const maxToolRounds = 4;

  for (let round = 0; round <= maxToolRounds; round++) {
    const body: Record<string, unknown> = {
      system_instruction: { parts: [{ text: systemText }] },
      contents: workingContents,
    };
    if (useTools && round < maxToolRounds) {
      body.tools = [{ functionDeclarations: BREW_TOOL_DECLARATIONS }];
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    // Graceful fallback if a specific Gemini/experimental model rejects tool declarations
    if (
      !res.ok &&
      useTools &&
      res.status === 400 &&
      /tool|function|declaration/i.test(String(data.error?.message || ''))
    ) {
      useTools = false;
      continue;
    }

    if (!res.ok) {
      throw new Error(
        formatGeminiError(data.error?.message || `Gemini API Fehler (${res.status})`, model)
      );
    }

    const candidateContent = data.candidates?.[0]?.content;
    const parts: Record<string, unknown>[] = Array.isArray(candidateContent?.parts)
      ? candidateContent.parts
      : [];

    const functionCalls = parts
      .map((p) => p.functionCall as { name?: string; args?: Record<string, unknown> } | undefined)
      .filter((fc): fc is { name: string; args?: Record<string, unknown> } => Boolean(fc?.name));

    if (functionCalls.length > 0 && useTools && round < maxToolRounds) {
      // Preserve exact model content (including thought signatures if present)
      workingContents.push({ role: 'model', parts });

      const responseParts: Record<string, unknown>[] = functionCalls.map((fc) => {
        if (!toolsUsed.includes(fc.name)) toolsUsed.push(fc.name);
        const result = executeBrewTool(fc.name, fc.args || {}, state);
        return {
          functionResponse: {
            name: fc.name,
            response: result,
          },
        };
      });

      workingContents.push({ role: 'user', parts: responseParts });
      continue;
    }

    const textReply = parts
      .map((p) => (typeof p.text === 'string' ? p.text : ''))
      .filter(Boolean)
      .join('\n')
      .trim();

    return {
      reply: textReply || 'Keine Antwort erhalten.',
      toolsUsed,
    };
  }

  return { reply: 'Keine Antwort erhalten.', toolsUsed };
}

async function runOpenAiTurn(
  apiKey: string,
  model: string,
  systemText: string,
  history: AiChatMessage[],
  state: AppState,
  enableTools: boolean
): Promise<{ reply: string; toolsUsed: string[] }> {
  const toolsUsed: string[] = [];
  const messages: Record<string, unknown>[] = [
    { role: 'system', content: systemText },
    ...history.map((m) => ({ role: m.role, content: m.content })),
  ];

  const openAiTools = BREW_TOOL_DECLARATIONS.map((t) => ({
    type: 'function',
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));

  const maxToolRounds = 4;
  for (let round = 0; round <= maxToolRounds; round++) {
    const body: Record<string, unknown> = { model, messages };
    if (enableTools && round < maxToolRounds) {
      body.tools = openAiTools;
      body.tool_choice = 'auto';
    }

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `OpenAI Fehler (${res.status})`);

    const msg = data.choices?.[0]?.message;
    const toolCalls: Array<{
      id: string;
      function?: { name?: string; arguments?: string };
    }> = Array.isArray(msg?.tool_calls) ? msg.tool_calls : [];

    if (toolCalls.length > 0 && enableTools && round < maxToolRounds) {
      messages.push(msg);
      for (const tc of toolCalls) {
        const fnName = tc.function?.name || '';
        if (!fnName) continue;
        if (!toolsUsed.includes(fnName)) toolsUsed.push(fnName);
        let parsedArgs: Record<string, unknown> = {};
        try {
          parsedArgs = safeJsonParse<Record<string, unknown>>(tc.function?.arguments || '{}');
        } catch {
          parsedArgs = {};
        }
        const result = executeBrewTool(fnName, parsedArgs, state);
        messages.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: JSON.stringify(result),
        });
      }
      continue;
    }

    return {
      reply: String(msg?.content || 'Keine Antwort erhalten.'),
      toolsUsed,
    };
  }

  return { reply: 'Keine Antwort erhalten.', toolsUsed };
}

async function dispatchRawTurn(
  settings: AiSettings,
  trimmedHistory: AiChatMessage[],
  systemText: string,
  state: AppState,
  enableTools: boolean
): Promise<{ reply: string; toolsUsed: string[] }> {
  if (settings.provider === 'gemini') {
    const key = settings.apiKey.trim();
    if (!key) {
      throw new Error('Bitte hinterlege zuerst deinen Google Gemini API-Key in den Einstellungen.');
    }
    const model = validateModelId(settings.model, 'gemini-3.8-flash');
    const contents = trimmedHistory.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
    return runGeminiTurn(key, model, systemText, contents, state, enableTools);
  }

  if (settings.provider === 'openai') {
    const key = settings.apiKey.trim();
    if (!key) throw new Error('Bitte hinterlege zuerst deinen OpenAI API-Key.');
    const model = validateModelId(settings.model, 'gpt-4o-mini');
    return runOpenAiTurn(key, model, systemText, trimmedHistory, state, enableTools);
  }

  if (settings.provider === 'anthropic') {
    if (!settings.apiKey.trim()) throw new Error('Bitte hinterlege zuerst deinen Anthropic API-Key.');
    const model = validateModelId(settings.model, 'claude-3-5-sonnet-latest');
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
        system: systemText,
        messages: trimmedHistory.map((m) => ({ role: m.role, content: m.content })),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `Claude Fehler (${res.status})`);
    return {
      reply: data.content?.[0]?.text || 'Keine Antwort erhalten.',
      toolsUsed: [],
    };
  }

  // Local Ollama (restricted to localhost / private LAN)
  const base = sanitizeOllamaUrl(settings.ollamaUrl);
  const model = validateModelId(settings.model, 'llama3.1');
  const res = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      messages: [
        { role: 'system', content: systemText },
        ...trimmedHistory.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Ollama Fehler (${res.status})`);
  return {
    reply: data.message?.content || 'Keine Antwort erhalten.',
    toolsUsed: [],
  };
}

// ============================================================================
// Public AI Assistant Entry Points (with Full Harness + Deterministic Auto-Repair)
// ============================================================================

/**
 * Full Braumeister AI call:
 * (A) Dynamic equipment/inventory/fermentation harness
 * (B) Deterministic brewingMath.ts verification + 1-step automatic self-repair if limits violated
 * (C) Local browser Tool-Calling (simulate_recipe, calculate_water_salts, check_inventory, search_recipes)
 * (D) Sliding-window chat history hygiene
 */
export async function callAiAssistantWithHarness(
  settings: AiSettings,
  history: AiChatMessage[],
  state: AppState,
  options: AiCallOptions = {}
): Promise<AiAssistantResult> {
  const enableTools = options.enableTools ?? true;
  const enableAutoRepair = options.enableAutoRepair ?? true;

  const systemText = buildBraumeisterSystemPrompt(state, options.focusedRecipe);
  const trimmedHistory = trimChatHistory(history, 12);

  const first = await dispatchRawTurn(settings, trimmedHistory, systemText, state, enableTools);
  let reply = first.reply;
  const toolsUsed = [...first.toolsUsed];
  let autoRepaired = false;

  const extracted = extractRecipeFromAiText(reply);
  let verification = extracted ? verifyRecipeAgainstHarness(extracted, state) : undefined;

  // Deterministic 1-step self-correction loop if the generated recipe breaks kettle/grain limits or major BJCP bounds
  if (enableAutoRepair && verification && !verification.passed) {
    try {
      const repairHistory: AiChatMessage[] = [
        ...trimmedHistory,
        { role: 'assistant', content: reply },
        { role: 'user', content: buildAutoRepairPrompt(verification) },
      ];
      const repairedTurn = await dispatchRawTurn(
        settings,
        repairHistory,
        systemText,
        state,
        enableTools
      );
      for (const t of repairedTurn.toolsUsed) {
        if (!toolsUsed.includes(t)) toolsUsed.push(t);
      }
      const repairedRecipe = extractRecipeFromAiText(repairedTurn.reply);
      if (repairedRecipe) {
        reply = repairedTurn.reply;
        verification = verifyRecipeAgainstHarness(repairedRecipe, state);
        autoRepaired = true;
      }
    } catch {
      // Keep original reply + verification warnings if repair turn fails
    }
  }

  return {
    reply,
    toolsUsed,
    autoRepaired,
    verification,
  };
}

/**
 * Simple text wrapper kept backwards-compatible for connection testing in SettingsView.
 */
export async function callAiAssistant(
  settings: AiSettings,
  history: AiChatMessage[],
  state: AppState
): Promise<string> {
  const result = await callAiAssistantWithHarness(settings, history, state, {
    enableTools: false,
    enableAutoRepair: false,
  });
  return result.reply;
}

export interface GeminiAudioResult extends AiAssistantResult {
  transcript: string;
}

export async function callGeminiWithAudio(
  settings: AiSettings,
  history: AiChatMessage[],
  state: AppState,
  audioBase64: string,
  mimeType: string,
  focusedRecipe?: Recipe | null
): Promise<GeminiAudioResult> {
  const key = settings.apiKey.trim();
  if (!key) {
    throw new Error('Bitte hinterlege zuerst deinen Google Gemini API-Key in den Einstellungen.');
  }
  const model = validateModelId(settings.model, 'gemini-3.8-flash');
  const baseSystem = buildBraumeisterSystemPrompt(state, focusedRecipe);
  const voiceInstruction = `${baseSystem}

WICHTIG FÜR SPRACHNACHRICHTEN:
Der Nutzer hat eine Sprachnachricht auf Deutsch aufgenommen.
Du darfst bei Bedarf zuerst deine Brau-Werkzeuge (z. B. simulate_recipe, calculate_water_salts, check_inventory) aufrufen.
Gib deine finale Antwort exakt in diesem Format zurück:
TRANSKRIPT: <kurze wortgetreue Abschrift dessen, was der Nutzer gesagt hat>
ANTWORT: <deine hilfreiche, klare und gut vorlesbare Antwort auf Deutsch; falls ein Rezept gewünscht wurde, füge am Ende wie gewohnt den \`\`\`json ... \`\`\` Block an>`;

  const trimmedHistory = trimChatHistory(history, 10);
  const contents: Array<{ role: string; parts: Record<string, unknown>[] }> = [
    ...trimmedHistory.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    {
      role: 'user',
      parts: [
        { inline_data: { mime_type: mimeType, data: audioBase64 } },
        {
          text: 'Bitte höre dir meine deutsche Sprachnachricht an, transkribiere sie kurz und antworte direkt als KI-Braumeister.',
        },
      ],
    },
  ];

  const turn = await runGeminiTurn(key, model, voiceInstruction, contents, state, true);
  const toolsUsed = [...turn.toolsUsed];
  const rawText = turn.reply;

  let transcript = '🎙️ Sprachnachricht';
  let reply = rawText.trim() || 'Keine Antwort erhalten.';

  const match = rawText.match(/TRANSKRIPT:\s*([\s\S]*?)\nANTWORT:\s*([\s\S]*)/i);
  if (match) {
    transcript = match[1].trim();
    reply = match[2].trim();
  }

  let autoRepaired = false;
  const extracted = extractRecipeFromAiText(reply);
  let verification = extracted ? verifyRecipeAgainstHarness(extracted, state) : undefined;

  if (verification && !verification.passed) {
    try {
      const repairHistory: AiChatMessage[] = [
        ...trimmedHistory,
        { role: 'user', content: transcript },
        { role: 'assistant', content: reply },
        { role: 'user', content: buildAutoRepairPrompt(verification) },
      ];
      const repairedTurn = await dispatchRawTurn(settings, repairHistory, baseSystem, state, true);
      for (const t of repairedTurn.toolsUsed) {
        if (!toolsUsed.includes(t)) toolsUsed.push(t);
      }
      const repairedRecipe = extractRecipeFromAiText(repairedTurn.reply);
      if (repairedRecipe) {
        reply = repairedTurn.reply;
        verification = verifyRecipeAgainstHarness(repairedRecipe, state);
        autoRepaired = true;
      }
    } catch {
      // Keep original voice reply + verification warnings
    }
  }

  return {
    transcript,
    reply,
    toolsUsed,
    autoRepaired,
    verification,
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

  const url = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100';
  const res = await fetch(url, {
    headers: { 'x-goog-api-key': key },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || `Modelle konnten nicht geladen werden (${res.status})`);
  }

  const rawModels: any[] = Array.isArray(data.models) ? data.models : [];
  const filtered = rawModels
    .filter((m) => {
      const methods: string[] = m.supportedGenerationMethods || [];
      const id = String(m.name || '').replace(/^models\//, '');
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
    const obj = safeJsonParse<Record<string, unknown>>(match[1], 512_000);
    if (!obj || typeof obj !== 'object' || !obj.name || !Array.isArray(obj.fermentables)) return null;
    return sanitizeRecipe({
      ...obj,
      id: `rec-ai-${Date.now()}`,
      author: obj.author || 'KI-Braumeister',
      source: 'KI-Assistent',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return null;
  }
}
