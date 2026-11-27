import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Beer,
  BookOpen,
  Droplets,
  Flame,
  Package,
  Plus,
  Sparkles,
  Thermometer,
  Upload,
} from 'lucide-react';
import { AppState } from '../types/brewing';
import { calculateRecipeMetrics, ebcToHex } from '../lib/brewingMath';
import { sanitizeImageUrl } from '../lib/security';

interface DashboardViewProps {
  state: AppState;
  onNavigate: (tab: string) => void;
  onStartBatchFromRecipe: (recipeId: string) => void;
  onSelectRecipe: (recipeId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onStartBatchFromRecipe,
  onSelectRecipe,
}) => {
  const activeBatches = state.batches.filter(
    (b) => b.status === 'Brautag' || b.status === 'Gärung' || b.status === 'Reifung'
  );
  const lowStock = state.inventory.filter((i) => i.amount <= i.minThreshold);

  return (
    <div className="space-y-6">
      {/* Modern Hero Bento Card */}
      <div className="glass-card relative overflow-hidden rounded-3xl p-6 sm:p-7">
        {/* Ambient copper glow orbs */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-amber-500/18 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-orange-600/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>{state.equipment.name}</span>
              <span className="text-amber-500/50">·</span>
              <span className="metric-num">{state.equipment.batchVolumeL} L</span>
              <span className="text-amber-500/50">·</span>
              <span className="metric-num">{state.equipment.brewhouseEfficiency}% SHA</span>
            </div>
            <h1 className="mt-3.5 bg-gradient-to-r from-white via-zinc-100 to-amber-200 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-4xl">
              Dein digitales Brauhaus
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
              Kalibriert auf deinen Grainfather G30 &amp; das weiche Wasser aus{' '}
              <span className="font-medium text-sky-300">Übach-Palenberg (Roetgen)</span> – mit{' '}
              {state.recipes.length} Rezepten, NEIPA-Kollektion, Brautag-Timer und Gärkurven komplett offline.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate('recipes')}
              className="btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Rezepte &amp; Import
            </button>
            <button
              onClick={() => onNavigate('brewday')}
              className="btn-glass inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
            >
              <Flame className="h-4 w-4 text-amber-400" />
              Brautag starten
            </button>
          </div>
        </div>
      </div>

      {/* Bento KPI Grid */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <button
          onClick={() => onNavigate('recipes')}
          className="glass-card glass-card-hover group rounded-2xl p-4 text-left sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Rezepte
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/20">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <div className="metric-num mt-3 text-3xl font-bold text-white">{state.recipes.length}</div>
          <div className="mt-1 flex items-center justify-between text-xs text-zinc-500">
            <span>
              Inkl. {state.recipes.filter((r) => r.styleId === '21C' || /neipa|hazy/i.test(r.name)).length} NEIPAs
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600 transition group-hover:text-amber-400" />
          </div>
        </button>

        <button
          onClick={() => onNavigate('fermentation')}
          className="glass-card glass-card-hover group rounded-2xl p-4 text-left sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Aktive Sude
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/20">
              <Thermometer className="h-4 w-4" />
            </div>
          </div>
          <div className="metric-num mt-3 text-3xl font-bold text-white">{activeBatches.length}</div>
          <div className="mt-1 flex items-center justify-between text-xs text-zinc-500">
            <span>{state.batches.length} Sude gesamt</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600 transition group-hover:text-emerald-400" />
          </div>
        </button>

        <button
          onClick={() => onNavigate('inventory')}
          className="glass-card glass-card-hover group rounded-2xl p-4 text-left sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Zutatenlager
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/20">
              <Package className="h-4 w-4" />
            </div>
          </div>
          <div className="metric-num mt-3 text-3xl font-bold text-white">{state.inventory.length}</div>
          <div className="mt-1 flex items-center justify-between text-xs text-zinc-500">
            <span>
              {lowStock.length > 0 ? (
                <span className="text-amber-400">{lowStock.length} nachbestellen</span>
              ) : (
                'Alles auf Lager'
              )}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600 transition group-hover:text-sky-400" />
          </div>
        </button>

        <button
          onClick={() => onNavigate('ai')}
          className="glass-card glass-card-hover group rounded-2xl p-4 text-left sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              KI-Braumeister
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400 ring-1 ring-violet-400/20">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold capitalize text-white">
            {state.aiSettings.apiKey || state.aiSettings.provider === 'ollama'
              ? state.aiSettings.provider
              : 'Optional'}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-zinc-500">
            <span>Gemini / Claude / Ollama</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600 transition group-hover:text-violet-400" />
          </div>
        </button>
      </div>

      {/* Active Batches + Quick Side Column */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="glass-card rounded-3xl p-5 sm:p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2.5 text-base font-bold text-white">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                <Beer className="h-4 w-4" />
              </span>
              Aktive Sude &amp; Gärung
            </h2>
            <button
              onClick={() => onNavigate('fermentation')}
              className="text-xs font-semibold text-amber-400 transition hover:text-amber-300"
            >
              Gärkurven öffnen →
            </button>
          </div>

          {activeBatches.length === 0 ? (
            <div className="glass-inset rounded-2xl border-dashed p-8 text-center text-sm text-zinc-400">
              Aktuell gärt kein Sud. Wähle ein Rezept und starte deinen nächsten Grainfather-G30-Brautag!
            </div>
          ) : (
            <div className="space-y-3.5">
              {activeBatches.map((batch) => {
                const metrics = calculateRecipeMetrics(batch.recipeSnapshot, state.equipment);
                const lastReading = batch.readings[batch.readings.length - 1];
                const og = batch.measuredOGPlato ?? metrics.ogPlato;
                const currentPlato = lastReading?.gravityPlato ?? og;
                const progress =
                  og > 0
                    ? Math.min(100, Math.max(0, ((og - currentPlato) / Math.max(0.1, og - metrics.fgPlato)) * 100))
                    : 0;

                return (
                  <div
                    key={batch.id}
                    className="glass-inset rounded-2xl p-4 transition hover:border-white/15"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-10 w-3.5 rounded-full shadow-inner ring-1 ring-white/20"
                          style={{ backgroundColor: ebcToHex(metrics.ebc) }}
                        />
                        <div>
                          <div className="font-bold text-white">{batch.name}</div>
                          <div className="text-xs text-zinc-400">
                            {batch.recipeSnapshot.styleName} · Gebraut am {batch.brewDate}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                        {batch.status}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2.5 text-xs">
                      <div className="rounded-xl bg-white/[0.03] px-3 py-2.5 ring-1 ring-white/[0.05]">
                        <span className="text-[11px] text-zinc-500">Stammwürze</span>
                        <div className="metric-num mt-0.5 text-sm font-bold text-zinc-100">{og.toFixed(1)} °P</div>
                      </div>
                      <div className="rounded-xl bg-white/[0.03] px-3 py-2.5 ring-1 ring-white/[0.05]">
                        <span className="text-[11px] text-zinc-500">Aktuell</span>
                        <div className="metric-num mt-0.5 text-sm font-bold text-amber-300">{currentPlato.toFixed(1)} °P</div>
                      </div>
                      <div className="rounded-xl bg-white/[0.03] px-3 py-2.5 ring-1 ring-white/[0.05]">
                        <span className="text-[11px] text-zinc-500">Temperatur</span>
                        <div className="metric-num mt-0.5 text-sm font-bold text-sky-300">
                          {lastReading
                            ? `${lastReading.tempC.toFixed(1)} °C`
                            : `${batch.recipeSnapshot.fermentationTempC} °C`}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="mb-1.5 flex justify-between text-[11px] text-zinc-400">
                        <span>Vergärungsfortschritt (Ziel {metrics.fgPlato.toFixed(1)} °P)</span>
                        <span className="metric-num font-semibold text-emerald-300">{Math.round(progress)}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-zinc-800/90">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.4)] transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side Bento */}
        <div className="space-y-4">
          <div className="glass-card rounded-3xl p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Lager-Status
            </h2>
            {lowStock.length === 0 ? (
              <div className="rounded-xl bg-emerald-500/10 px-3.5 py-3 text-xs text-emerald-300 ring-1 ring-emerald-500/20">
                Alle Zutaten liegen über dem Mindestbestand.
              </div>
            ) : (
              <ul className="space-y-2 text-xs">
                {lowStock.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/10 px-3.5 py-2.5"
                  >
                    <span className="font-medium text-zinc-100">{item.name}</span>
                    <span className="metric-num font-bold text-amber-300">
                      {item.amount} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="glass-card rounded-3xl p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
              <Droplets className="h-4 w-4 text-sky-400" />
              Schnell-Aktionen
            </h2>
            <div className="space-y-2">
              <button
                onClick={() => onNavigate('recipes')}
                className="btn-glass flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-xs font-medium"
              >
                <span className="flex items-center gap-2.5">
                  <Upload className="h-3.5 w-3.5 text-amber-400" />
                  Brewfather / MMuM / BeerXML importieren
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500" />
              </button>
              <button
                onClick={() => onNavigate('water')}
                className="btn-glass flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-xs font-medium"
              >
                <span className="flex items-center gap-2.5">
                  <Droplets className="h-3.5 w-3.5 text-sky-400" />
                  Brauwasser Übach-Palenberg anpassen
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Starter Recipes Bento Row */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Schnellstart: Deine G30-Rezepte</h2>
          <button
            onClick={() => onNavigate('recipes')}
            className="text-xs font-semibold text-amber-400 transition hover:text-amber-300"
          >
            Alle {state.recipes.length} Rezepte →
          </button>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {[...state.recipes]
            .sort((a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)))
            .slice(0, 6)
            .map((recipe) => {
            const m = calculateRecipeMetrics(recipe, state.equipment);
            const hex = ebcToHex(m.ebc);
            const safeImg = sanitizeImageUrl(recipe.imageUrl);
            return (
              <div
                key={recipe.id}
                className="glass-inset glass-card-hover relative flex flex-col justify-between overflow-hidden rounded-2xl p-4"
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-1 opacity-85"
                  style={{ background: `linear-gradient(90deg, ${hex}, transparent)` }}
                />
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      {safeImg ? (
                        <img
                          src={safeImg}
                          alt={recipe.name}
                          className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-white/15"
                        />
                      ) : (
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-inner ring-1 ring-white/15"
                          style={{ backgroundColor: hex }}
                        >
                          <span className="metric-num rounded bg-black/55 px-1 text-[10px] font-bold text-white">
                            {Math.round(m.ebc)}
                          </span>
                        </div>
                      )}
                      <div>
                        <button
                          onClick={() => onSelectRecipe(recipe.id)}
                          className="text-left text-sm font-bold text-white transition hover:text-amber-300"
                        >
                          {recipe.name}
                        </button>
                        <div className="text-[11px] text-zinc-400">{recipe.styleName}</div>
                      </div>
                    </div>
                    <span className="metric-num rounded-lg bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                      {recipe.batchSizeL} L
                    </span>
                  </div>
                  <div className="mt-3.5 grid grid-cols-4 gap-1.5 text-center text-[11px]">
                    <div className="rounded-lg bg-white/[0.03] py-1.5">
                      <div className="text-[10px] text-zinc-500">OG</div>
                      <div className="metric-num font-bold text-zinc-100">{m.ogPlato.toFixed(1)}°P</div>
                    </div>
                    <div className="rounded-lg bg-white/[0.03] py-1.5">
                      <div className="text-[10px] text-zinc-500">ABV</div>
                      <div className="metric-num font-bold text-amber-300">{m.abv.toFixed(1)}%</div>
                    </div>
                    <div className="rounded-lg bg-white/[0.03] py-1.5">
                      <div className="text-[10px] text-zinc-500">IBU</div>
                      <div className="metric-num font-bold text-emerald-300">{Math.round(m.ibu)}</div>
                    </div>
                    <div className="rounded-lg bg-white/[0.03] py-1.5">
                      <div className="text-[10px] text-zinc-500">EBC</div>
                      <div className="metric-num font-bold text-orange-300">{Math.round(m.ebc)}</div>
                    </div>
                  </div>
                </div>
                <div className="mt-3.5 flex gap-2">
                  <button
                    onClick={() => onSelectRecipe(recipe.id)}
                    className="btn-glass flex-1 rounded-xl py-2 text-xs font-semibold"
                  >
                    Bearbeiten
                  </button>
                  <button
                    onClick={() => onStartBatchFromRecipe(recipe.id)}
                    className="flex-1 rounded-xl bg-amber-500/15 py-2 text-xs font-bold text-amber-300 ring-1 ring-amber-400/25 transition hover:bg-amber-500/25"
                  >
                    Brauen →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
