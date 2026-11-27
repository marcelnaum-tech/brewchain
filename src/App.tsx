import React, { useEffect, useState } from 'react';
import {
  Activity,
  Beer,
  BookOpen,
  Droplets,
  Flame,
  LayoutDashboard,
  Package,
  Settings,
  Sparkles,
} from 'lucide-react';
import { AppState, Batch, Recipe } from './types/brewing';
import { loadAppState, saveAppState } from './lib/storage';
import { DashboardView } from './components/DashboardView';
import { RecipesView } from './components/RecipesView';
import { BrewDayView, BrewTimerState, buildBrewDaySteps, formatTime } from './components/BrewDayView';
import { FermentationView } from './components/FermentationView';
import { WaterView } from './components/WaterView';
import { InventoryView } from './components/InventoryView';
import { AiAssistantView } from './components/AiAssistantView';
import { SettingsView } from './components/SettingsView';
import { playBrewAlarm } from './lib/audioAlert';

type NavTab =
  | 'dashboard'
  | 'recipes'
  | 'brewday'
  | 'fermentation'
  | 'water'
  | 'inventory'
  | 'ai'
  | 'settings';

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Übersicht', shortLabel: 'Start', icon: LayoutDashboard },
  { id: 'recipes', label: 'Rezepte', shortLabel: 'Rezepte', icon: BookOpen },
  { id: 'brewday', label: 'G30 Brautag', shortLabel: 'Brautag', icon: Flame },
  { id: 'fermentation', label: 'Gärung & CO₂', shortLabel: 'Gärung', icon: Activity },
  { id: 'water', label: 'Wasserchemie', shortLabel: 'Wasser', icon: Droplets },
  { id: 'inventory', label: 'Zutatenlager', shortLabel: 'Lager', icon: Package },
  { id: 'ai', label: 'KI-Assistent', shortLabel: 'KI', icon: Sparkles },
  { id: 'settings', label: 'G30 & Setup', shortLabel: 'Setup', icon: Settings },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [tab, setTab] = useState<NavTab>('dashboard');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [waterRecipeId, setWaterRecipeId] = useState<string | null>(null);
  const [activeBatchId, setActiveBatchId] = useState<string | null>(() => loadAppState().batches[0]?.id ?? null);
  const [brewTimer, setBrewTimer] = useState<BrewTimerState>({
    batchId: null,
    stepIdx: 0,
    running: false,
    endTimeMs: null,
    remainingSec: 0,
    firedAlerts: {},
  });

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Wall-clock persistent Brew Day timer (keeps counting down & sounding alarms across all tabs & mobile lock screens)
  useEffect(() => {
    if (!brewTimer.running || !brewTimer.endTimeMs) return;
    const id = window.setInterval(() => {
      setBrewTimer((prev) => {
        if (!prev.running || !prev.endTimeMs) return prev;
        const nextRem = Math.max(0, Math.ceil((prev.endTimeMs - Date.now()) / 1000));
        if (nextRem <= 0) {
          playBrewAlarm(4);
          return { ...prev, running: false, endTimeMs: null, remainingSec: 0 };
        }
        const batch =
          state.batches.find((b) => b.id === prev.batchId) ?? state.batches[0] ?? null;
        const steps = buildBrewDaySteps(batch, state.equipment.name);
        const curStep = steps[prev.stepIdx];
        let nextFired = prev.firedAlerts;
        if (curStep?.alerts) {
          for (const al of curStep.alerts) {
            if (nextRem <= al.atRemainingSec && prev.remainingSec > al.atRemainingSec && !nextFired[al.label]) {
              playBrewAlarm(3);
              nextFired = { ...nextFired, [al.label]: true };
            }
          }
        }
        if (nextRem === prev.remainingSec && nextFired === prev.firedAlerts) return prev;
        return { ...prev, remainingSec: nextRem, firedAlerts: nextFired };
      });
    }, 500);
    return () => window.clearInterval(id);
  }, [brewTimer.running, brewTimer.endTimeMs, state.batches, state.equipment.name]);

  const handleSaveRecipe = (recipe: Recipe) => {
    setState((prev) => {
      const exists = prev.recipes.some((r) => r.id === recipe.id);
      return {
        ...prev,
        recipes: exists
          ? prev.recipes.map((r) => (r.id === recipe.id ? recipe : r))
          : [recipe, ...prev.recipes],
      };
    });
  };

  const handleDeleteRecipe = (id: string) => {
    setState((prev) => ({ ...prev, recipes: prev.recipes.filter((r) => r.id !== id) }));
  };

  const handleImportRecipes = (incoming: Recipe[]) => {
    setState((prev) => ({ ...prev, recipes: [...incoming, ...prev.recipes] }));
  };

  const handleCreateBatch = (recipeId: string) => {
    const recipe = state.recipes.find((r) => r.id === recipeId);
    if (!recipe) return;
    const nextNum = state.batches.reduce((max, b) => Math.max(max, b.batchNumber), 0) + 1;
    const newBatch: Batch = {
      id: `batch-${Date.now()}`,
      batchNumber: nextNum,
      name: `Sud #${nextNum} – ${recipe.name}`,
      recipeId: recipe.id,
      recipeSnapshot: JSON.parse(JSON.stringify(recipe)),
      status: 'Brautag',
      brewDate: new Date().toISOString().slice(0, 10),
      checklistDone: {},
      readings: [],
      notes: '',
      inventoryDeducted: false,
    };
    setState((prev) => ({ ...prev, batches: [newBatch, ...prev.batches] }));
    setActiveBatchId(newBatch.id);
    setTab('brewday');
  };

  const handleUpdateBatch = (updated: Batch) => {
    setState((prev) => ({
      ...prev,
      batches: prev.batches.map((b) => (b.id === updated.id ? updated : b)),
    }));
  };

  const handleDeleteBatch = (batchId: string) => {
    setState((prev) => {
      const remaining = prev.batches.filter((b) => b.id !== batchId);
      if (activeBatchId === batchId) {
        setActiveBatchId(remaining[0]?.id ?? null);
      }
      return { ...prev, batches: remaining };
    });
  };

  const handleDeductInventory = (batchId: string) => {
    const batch = state.batches.find((b) => b.id === batchId);
    if (!batch || batch.inventoryDeducted) return;

    setState((prev) => {
      const inv = prev.inventory.map((item) => {
        let deduct = 0;
        if (item.category === 'Malz') {
          for (const f of batch.recipeSnapshot.fermentables) {
            if (item.name.toLowerCase().includes(f.name.toLowerCase().split(' ')[0])) {
              deduct += f.amountKg;
            }
          }
        } else if (item.category === 'Hopfen') {
          for (const h of batch.recipeSnapshot.hops) {
            if (item.name.toLowerCase().includes(h.name.toLowerCase().split(' ')[0])) {
              deduct += h.amountGrams;
            }
          }
        } else if (item.category === 'Hefe') {
          for (const y of batch.recipeSnapshot.yeasts) {
            if (item.name.toLowerCase().includes(y.name.toLowerCase().split(' ')[0])) {
              deduct += 1;
            }
          }
        }
        return deduct > 0
          ? { ...item, amount: Math.max(0, Math.round((item.amount - deduct) * 100) / 100) }
          : item;
      });
      return {
        ...prev,
        inventory: inv,
        batches: prev.batches.map((b) => (b.id === batchId ? { ...b, inventoryDeducted: true } : b)),
      };
    });
  };

  const activeCount = state.batches.filter((b) => b.status === 'Gärung' || b.status === 'Brautag').length;
  const isBm10 = state.equipment.id === 'speidel-bm10' || state.equipment.kettleVolumeL <= 18;

  return (
    <div className="flex min-h-screen text-zinc-100">
      {/* Desktop Frosted Glass Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/[0.07] bg-zinc-950/75 p-4 backdrop-blur-2xl lg:flex">
        <div className="flex items-center gap-3 px-2 py-2.5">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 text-zinc-950 shadow-lg shadow-amber-500/25">
            <Beer className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-extrabold tracking-tight text-white">Brewchain</div>
            <div className="flex items-center gap-1.5 truncate text-[11px] font-medium text-amber-400/90">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <span className="truncate">{isBm10 ? 'Speidel BM 10L' : 'Grainfather G30'}</span>
            </div>
          </div>
        </div>

        <nav className="mt-6 flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  if (item.id !== 'recipes') setSelectedRecipeId(null);
                }}
                className={`group relative flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-amber-500/18 to-orange-500/5 text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-amber-400/25'
                    : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-amber-300 to-orange-500 shadow-[0_0_10px_#f59e0b]" />
                )}
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 transition ${
                      active ? 'text-amber-400' : 'text-zinc-500 group-hover:text-zinc-300'
                    }`}
                  />
                  {item.label}
                </span>
                {item.id === 'recipes' && (
                  <span className="metric-num rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-zinc-400">
                    {state.recipes.length}
                  </span>
                )}
                {item.id === 'brewday' && brewTimer.running && (
                  <span className="metric-num animate-pulse rounded-md bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 ring-1 ring-amber-400/35">
                    {formatTime(brewTimer.remainingSec)}
                  </span>
                )}
                {item.id === 'fermentation' && activeCount > 0 && (
                  <span className="metric-num rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    {activeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="glass-inset rounded-2xl p-3.5 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-zinc-200">Offline PWA bereit</span>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              Lokal
            </span>
          </div>
          <div className="mt-1 text-zinc-500">
            Übach-Palenberg Wasser · 0 € Abo
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Glass Top Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.07] bg-zinc-950/75 px-4 py-3 backdrop-blur-2xl lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 text-zinc-950 shadow-md shadow-amber-500/25">
              <Beer className="h-4 w-4 stroke-[2.3]" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white">Brewchain</div>
              <div className="flex items-center gap-1.5 text-[10px] font-medium text-amber-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {isBm10 ? 'Speidel BM 10L' : 'Grainfather G30'} · {state.equipment.batchVolumeL} L
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {brewTimer.running && (
              <button
                onClick={() => setTab('brewday')}
                className="metric-num inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/20 px-2.5 py-1.5 text-xs font-bold text-amber-200"
              >
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                {formatTime(brewTimer.remainingSec)}
              </button>
            )}
            <button
              onClick={() => setTab('settings')}
              className={`rounded-xl border p-2 transition ${
                tab === 'settings'
                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                  : 'border-white/[0.08] bg-white/[0.04] text-zinc-400 hover:text-white'
              }`}
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main key={tab} className="animate-fade-up mx-auto w-full max-w-7xl flex-1 p-4 pb-28 sm:p-6 lg:px-8 lg:py-7 lg:pb-10">
          {tab === 'dashboard' && (
            <DashboardView
              state={state}
              onNavigate={(t) => setTab(t as NavTab)}
              onStartBatchFromRecipe={handleCreateBatch}
              onSelectRecipe={(id) => {
                setSelectedRecipeId(id);
                setTab('recipes');
              }}
            />
          )}
          {tab === 'recipes' && (
            <RecipesView
              recipes={state.recipes}
              equipment={state.equipment}
              sourceWater={state.sourceWater}
              selectedRecipeId={selectedRecipeId}
              onSelectRecipe={setSelectedRecipeId}
              onSaveRecipe={handleSaveRecipe}
              onDeleteRecipe={handleDeleteRecipe}
              onImportRecipes={handleImportRecipes}
              onStartBatch={handleCreateBatch}
              onOpenWaterForRecipe={(recId) => {
                setWaterRecipeId(recId);
                setTab('water');
              }}
            />
          )}
          {tab === 'brewday' && (
            <BrewDayView
              batches={state.batches}
              recipes={state.recipes}
              equipment={state.equipment}
              activeBatchId={activeBatchId}
              timer={brewTimer}
              onUpdateTimer={setBrewTimer}
              onSelectBatch={setActiveBatchId}
              onUpdateBatch={handleUpdateBatch}
              onCreateBatch={handleCreateBatch}
              onDeductInventory={handleDeductInventory}
            />
          )}
          {tab === 'fermentation' && (
            <FermentationView
              batches={state.batches}
              equipment={state.equipment}
              activeBatchId={activeBatchId}
              onSelectBatch={setActiveBatchId}
              onUpdateBatch={handleUpdateBatch}
              onDeleteBatch={handleDeleteBatch}
            />
          )}
          {tab === 'water' && (
            <WaterView
              sourceWater={state.sourceWater}
              recipes={state.recipes}
              equipment={state.equipment}
              initialRecipeId={waterRecipeId}
              onUpdateSourceWater={(w) => setState((prev) => ({ ...prev, sourceWater: w }))}
            />
          )}
          {tab === 'inventory' && (
            <InventoryView
              items={state.inventory}
              onUpdateItems={(inv) => setState((prev) => ({ ...prev, inventory: inv }))}
            />
          )}
          {tab === 'ai' && (
            <AiAssistantView
              state={state}
              onImportRecipe={(rec) => {
                handleSaveRecipe(rec);
                setSelectedRecipeId(rec.id);
              }}
              onGoToSettings={() => setTab('settings')}
            />
          )}
          {tab === 'settings' && (
            <SettingsView
              state={state}
              onUpdateEquipment={(eq) => setState((prev) => ({ ...prev, equipment: eq }))}
              onUpdateAiSettings={(ai) => setState((prev) => ({ ...prev, aiSettings: ai }))}
              onRestoreBackup={(restored) => setState(restored)}
            />
          )}
        </main>

        {/* Floating Glass Mobile Dock */}
        <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 px-3 pb-3 lg:hidden">
          <nav className="safe-bottom pointer-events-auto mx-auto flex max-w-lg items-center justify-around rounded-2xl border border-white/[0.1] bg-zinc-900/85 px-1.5 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
            {NAV_ITEMS.slice(0, 7).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`relative flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-semibold transition-all ${
                    active
                      ? 'bg-amber-500/18 text-amber-300 ring-1 ring-amber-400/30'
                      : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
