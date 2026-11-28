import { AppState, Batch } from '../types/brewing';
import {
  ALL_BUILT_IN_RECIPES,
  DEFAULT_GRAINFATHER_G30,
  DEFAULT_SOURCE_WATER,
  STARTER_INVENTORY,
  STARTER_RECIPES,
} from '../data/defaults';
import { safeJsonParse, sanitizeAppState } from './security';

const STORAGE_KEY = 'brewchain_g30_state_v1';
const AI_KEY_SESSION_STORAGE = 'brewchain_ai_key_session_v1';
const AI_KEY_LOCAL_STORAGE = 'brewchain_ai_key_local_v1';
const AI_KEY_REMEMBER_PREF = 'brewchain_ai_key_remember_v1';

const SAMPLE_BATCH: Batch = {
  id: 'batch-sample-1',
  batchNumber: 1,
  name: 'Sud #1 – Münchner Helles G30',
  recipeId: STARTER_RECIPES[0].id,
  recipeSnapshot: STARTER_RECIPES[0],
  status: 'Gärung',
  brewDate: new Date(Date.now() - 6 * 86400_000).toISOString().slice(0, 10),
  measuredOGPlato: 12.1,
  measuredVolumeL: 22.8,
  mashPhMeasured: 5.38,
  checklistDone: {
    water: true,
    milling: true,
    mashin: true,
    sparge: true,
    boil: true,
    chill: true,
    pitch: true,
  },
  readings: [
    { id: 'r1', timestamp: new Date(Date.now() - 6 * 86400_000).toISOString(), gravityPlato: 12.1, tempC: 9.8, source: 'Manuell', note: 'Anstellen mit 2x W-34/70' },
    { id: 'r2', timestamp: new Date(Date.now() - 5 * 86400_000).toISOString(), gravityPlato: 11.4, tempC: 10.1, source: 'iSpindel', note: 'Gärung angekommen' },
    { id: 'r3', timestamp: new Date(Date.now() - 4 * 86400_000).toISOString(), gravityPlato: 9.2, tempC: 10.4, source: 'iSpindel' },
    { id: 'r4', timestamp: new Date(Date.now() - 3 * 86400_000).toISOString(), gravityPlato: 6.8, tempC: 10.6, source: 'iSpindel', note: 'Hochkräusen' },
    { id: 'r5', timestamp: new Date(Date.now() - 2 * 86400_000).toISOString(), gravityPlato: 4.5, tempC: 11.2, source: 'iSpindel' },
    { id: 'r6', timestamp: new Date(Date.now() - 1 * 86400_000).toISOString(), gravityPlato: 3.1, tempC: 13.5, source: 'iSpindel', note: 'Diacetylrast gestartet' },
    { id: 'r7', timestamp: new Date().toISOString(), gravityPlato: 2.4, tempC: 14.0, source: 'iSpindel', note: 'Fast endvergoren' },
  ],
  notes: 'Läutern im G30 lief super sauber (25 Min). Treberbett war locker, Stammwürze genau im Ziel.',
  inventoryDeducted: false,
};

export function getRememberApiKeyPref(): boolean {
  try {
    return localStorage.getItem(AI_KEY_REMEMBER_PREF) === '1';
  } catch {
    return false;
  }
}

export function setRememberApiKeyPref(remember: boolean, currentKey: string): void {
  try {
    localStorage.setItem(AI_KEY_REMEMBER_PREF, remember ? '1' : '0');
    const clean = String(currentKey || '').trim();
    if (remember) {
      sessionStorage.removeItem(AI_KEY_SESSION_STORAGE);
      if (clean) localStorage.setItem(AI_KEY_LOCAL_STORAGE, clean);
      else localStorage.removeItem(AI_KEY_LOCAL_STORAGE);
    } else {
      localStorage.removeItem(AI_KEY_LOCAL_STORAGE);
      if (clean) sessionStorage.setItem(AI_KEY_SESSION_STORAGE, clean);
      else sessionStorage.removeItem(AI_KEY_SESSION_STORAGE);
    }
  } catch {
    // ignore storage quota/privacy mode errors
  }
}

function loadStoredApiKey(legacyKey?: string): string {
  try {
    const sess = sessionStorage.getItem(AI_KEY_SESSION_STORAGE);
    if (sess) return sess;
    const loc = localStorage.getItem(AI_KEY_LOCAL_STORAGE);
    if (loc) return loc;
    // One-time seamless migration for existing users who saved a key in v1 state
    if (legacyKey && legacyKey.trim()) {
      localStorage.setItem(AI_KEY_REMEMBER_PREF, '1');
      localStorage.setItem(AI_KEY_LOCAL_STORAGE, legacyKey.trim());
      return legacyKey.trim();
    }
  } catch {
    // ignore
  }
  return '';
}

export function createDefaultState(): AppState {
  return {
    equipment: { ...DEFAULT_GRAINFATHER_G30 },
    recipes: ALL_BUILT_IN_RECIPES,
    batches: [SAMPLE_BATCH],
    inventory: STARTER_INVENTORY,
    sourceWater: { ...DEFAULT_SOURCE_WATER },
    aiSettings: {
      provider: 'gemini',
      apiKey: '',
      model: 'gemini-3.8-flash',
      ollamaUrl: 'http://localhost:11434',
    },
  };
}

const CATALOG_VERSION_KEY = 'brewchain_catalog_v7_legal_clean';

export function loadAppState(): AppState {
  const def = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(CATALOG_VERSION_KEY, '1');
      return {
        ...def,
        aiSettings: { ...def.aiSettings, apiKey: loadStoredApiKey() },
      };
    }
    const parsedRaw = safeJsonParse<Record<string, unknown>>(raw, 15 * 1024 * 1024);
    const sanitized = sanitizeAppState(parsedRaw, def);
    const savedWater = sanitized.sourceWater;
    const useNewDefaultWater =
      !savedWater ||
      savedWater.id === 'source-default' ||
      savedWater.id === 'source-uebach-palenberg';

    let recipes = sanitized.recipes;
    // One-time non-destructive merge + trademark-safe title/metadata refresh for built-in recipes
    if (!localStorage.getItem(CATALOG_VERSION_KEY)) {
      const builtInById = new Map(ALL_BUILT_IN_RECIPES.map((r) => [r.id, r]));
      recipes = recipes.map((r) => {
        const cleanBuiltIn = builtInById.get(r.id);
        if (!cleanBuiltIn) return r;
        return {
          ...r,
          name: cleanBuiltIn.name,
          author: cleanBuiltIn.author,
          source: cleanBuiltIn.source,
          tags: cleanBuiltIn.tags,
          description: cleanBuiltIn.description,
          notes: cleanBuiltIn.notes,
        };
      });
      const existingIds = new Set(recipes.map((r) => r.id));
      const newOnes = ALL_BUILT_IN_RECIPES.filter((r) => !existingIds.has(r.id));
      recipes = [...recipes, ...newOnes];
      localStorage.setItem(CATALOG_VERSION_KEY, '1');
    }

    const activeApiKey = loadStoredApiKey(sanitized.aiSettings.apiKey);

    return {
      ...sanitized,
      recipes,
      sourceWater: useNewDefaultWater ? def.sourceWater : savedWater,
      aiSettings: {
        ...sanitized.aiSettings,
        apiKey: activeApiKey,
      },
    };
  } catch {
    return def;
  }
}

export function saveAppState(state: AppState): void {
  try {
    const remember = getRememberApiKeyPref();
    const key = state.aiSettings.apiKey.trim();
    if (remember) {
      if (key) localStorage.setItem(AI_KEY_LOCAL_STORAGE, key);
      else localStorage.removeItem(AI_KEY_LOCAL_STORAGE);
      sessionStorage.removeItem(AI_KEY_SESSION_STORAGE);
    } else {
      if (key) sessionStorage.setItem(AI_KEY_SESSION_STORAGE, key);
      else sessionStorage.removeItem(AI_KEY_SESSION_STORAGE);
      localStorage.removeItem(AI_KEY_LOCAL_STORAGE);
    }

    // Never persist the secret API key inside the main state JSON blob
    const stateWithoutSecret: AppState = {
      ...state,
      aiSettings: {
        ...state.aiSettings,
        apiKey: '',
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateWithoutSecret));
  } catch (e) {
    console.error('Fehler beim Speichern in localStorage:', e);
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
