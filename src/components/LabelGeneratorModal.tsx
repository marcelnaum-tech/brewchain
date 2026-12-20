import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Check, CircleDot, Printer, Scissors, Tag, X } from 'lucide-react';
import { EquipmentProfile, Recipe } from '../types/brewing';
import { ebcToHex } from '../lib/brewingMath';
import {
  createDefaultLabelConfig,
  LabelConfig,
  LabelFormat,
  LabelTheme,
  printBottleLabelsSheet,
  saveBreweryName,
} from '../lib/printLabels';
import { sanitizeImageUrl } from '../lib/security';

interface LabelGeneratorModalProps {
  recipe: Recipe;
  equipment: EquipmentProfile;
  batchOverrides?: {
    bottledDate?: string;
    measuredAbv?: number;
    measuredOgPlato?: number;
    batchNumber?: number;
  };
  onClose: () => void;
}

const FORMAT_OPTIONS: {
  id: LabelFormat;
  title: string;
  sub: string;
  defaultVolume: string;
}[] = [
  {
    id: 'bottle-500',
    title: '0,5-L-Flasche',
    sub: '8 Stk / A4 · 95 × 67 mm',
    defaultVolume: '0,5 L',
  },
  {
    id: 'bottle-330',
    title: '0,33-L-Flasche',
    sub: '10 Stk / A4 · 90 × 54 mm',
    defaultVolume: '0,33 L',
  },
  {
    id: 'caps-26mm',
    title: 'Kronkorken rund',
    sub: '48 Stk / A4 · Ø 26 mm',
    defaultVolume: '0,5 L',
  },
];

const THEME_OPTIONS: { id: LabelTheme; label: string; swatchClass: string }[] = [
  {
    id: 'craft-dark',
    label: 'Craft Kupfer',
    swatchClass: 'bg-zinc-950 border-amber-500 text-amber-300',
  },
  {
    id: 'classic-cream',
    label: 'Brauhaus Creme',
    swatchClass: 'bg-[#faf5ea] border-amber-800 text-stone-900',
  },
  {
    id: 'modern-accent',
    label: 'Modern Weiß',
    swatchClass: 'bg-white border-zinc-800 text-zinc-900',
  },
  {
    id: 'minimal-bw',
    label: 'Tintenspar S/W',
    swatchClass: 'bg-white border-zinc-500 text-black',
  },
];

export const LabelGeneratorModal: React.FC<LabelGeneratorModalProps> = ({
  recipe,
  equipment,
  batchOverrides,
  onClose,
}) => {
  const [cfg, setCfg] = useState<LabelConfig>(() =>
    createDefaultLabelConfig(recipe, equipment, batchOverrides)
  );

  const beerHex = ebcToHex(cfg.ebcValue);
  const safeLogo = cfg.showLogo ? sanitizeImageUrl(cfg.imageUrl) : undefined;

  const update = (patch: Partial<LabelConfig>) => {
    setCfg((prev) => ({ ...prev, ...patch }));
  };

  const handlePrint = () => {
    saveBreweryName(cfg.breweryName);
    printBottleLabelsSheet(cfg);
  };

  // Preview palette matching printBottleLabelsSheet
  const previewStyles: Record<
    LabelTheme,
    {
      card: string;
      frame: string;
      title: string;
      accent: string;
      sub: string;
      muted: string;
      pill: string;
      band: string;
    }
  > = {
    'craft-dark': {
      card: 'bg-[#111114] text-white',
      frame: 'border-amber-500/35',
      title: 'text-white',
      accent: 'text-amber-400',
      sub: 'text-zinc-300',
      muted: 'text-zinc-400',
      pill: 'bg-white/10 border-amber-500/30 text-amber-200',
      band: beerHex,
    },
    'classic-cream': {
      card: 'bg-[#faf5ea] text-stone-900',
      frame: 'border-amber-900/30',
      title: 'text-stone-900',
      accent: 'text-amber-800',
      sub: 'text-stone-700',
      muted: 'text-stone-600',
      pill: 'bg-amber-900/10 border-amber-900/25 text-amber-950',
      band: beerHex,
    },
    'modern-accent': {
      card: 'bg-white text-zinc-950',
      frame: 'border-zinc-900/15',
      title: 'text-zinc-950',
      accent: 'text-amber-600',
      sub: 'text-zinc-700',
      muted: 'text-zinc-500',
      pill: 'bg-zinc-100 border-zinc-200 text-zinc-900',
      band: beerHex,
    },
    'minimal-bw': {
      card: 'bg-white text-black',
      frame: 'border-zinc-400',
      title: 'text-black',
      accent: 'text-zinc-900',
      sub: 'text-zinc-800',
      muted: 'text-zinc-600',
      pill: 'bg-zinc-100 border-zinc-800 text-black',
      band: '#18181b',
    },
  };

  const ps = previewStyles[cfg.theme];

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-3 pt-4 backdrop-blur-md sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="DIN-A4 Flaschenetiketten-Generator"
    >
      <div className="glass-card relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-amber-400/25 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-zinc-950 shadow-lg shadow-amber-500/25">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white sm:text-lg">
                DIN-A4 Flaschenetiketten- &amp; Kronkorken-Generator
              </h2>
              <p className="text-[11px] text-zinc-400">
                Gestalte dein Bieretikett live und drucke einen fertigen DIN-A4-Bogen (oder als PDF)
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
        <div className="grid flex-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12 sm:p-6">
          {/* Left: Format, Theme & Live Preview */}
          <div className="space-y-4 lg:col-span-6">
            {/* Format Picker */}
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                1. DIN-A4 Bogenformat
              </div>
              <div className="grid grid-cols-3 gap-2">
                {FORMAT_OPTIONS.map((opt) => {
                  const active = cfg.format === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        update({
                          format: opt.id,
                          volumeLabel:
                            opt.id === 'bottle-330'
                              ? '0,33 L'
                              : opt.id === 'bottle-500'
                                ? '0,5 L'
                                : cfg.volumeLabel,
                        })
                      }
                      className={`rounded-2xl border p-2.5 text-left transition ${
                        active
                          ? 'border-amber-400/60 bg-amber-500/15 text-amber-100'
                          : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-xs font-bold">
                        <span>{opt.title}</span>
                        {active && <Check className="h-3.5 w-3.5 text-amber-400" />}
                      </div>
                      <div className="mt-0.5 text-[10px] text-zinc-400">{opt.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme Picker */}
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                2. Etiketten-Design
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {THEME_OPTIONS.map((t) => {
                  const active = cfg.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => update({ theme: t.id })}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                        active
                          ? 'border-amber-400 bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/40'
                          : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <span
                        className={`h-4 w-4 shrink-0 rounded-full border-2 ${t.swatchClass}`}
                      />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Preview Stage */}
            <div className="glass-inset rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between text-[11px] text-zinc-400">
                <span className="font-semibold text-zinc-300">
                  Live-Vorschau ({FORMAT_OPTIONS.find((f) => f.id === cfg.format)?.sub})
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-amber-300">
                  <Award className="h-3 w-3" /> 1:1 Drucklayout
                </span>
              </div>

              {cfg.format === 'caps-26mm' ? (
                <div className="flex flex-wrap items-center justify-center gap-4 py-4">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className={`flex h-28 w-28 items-center justify-center rounded-full p-1.5 shadow-xl ${ps.card} ${
                        cfg.showCutMarks ? 'border border-dashed border-zinc-400' : 'border-2 border-amber-500/60'
                      }`}
                    >
                      <div
                        className={`flex h-full w-full flex-col items-center justify-center rounded-full border p-2 text-center ${ps.frame}`}
                      >
                        {safeLogo ? (
                          <img
                            src={safeLogo}
                            alt=""
                            className="mb-1 h-7 w-7 rounded-full object-cover"
                          />
                        ) : (
                          <span
                            className="mb-1 h-5 w-5 rounded-full border border-amber-500/60"
                            style={{ backgroundColor: beerHex }}
                          />
                        )}
                        <div className={`w-full truncate text-[9px] font-extrabold leading-tight ${ps.title}`}>
                          {cfg.beerName}
                        </div>
                        <div className={`text-[9px] font-bold ${ps.accent}`}>{cfg.abvText}</div>
                        <div className={`text-[8px] ${ps.muted}`}>{cfg.bottledDate}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mx-auto max-w-[380px]">
                  <div
                    className={`overflow-hidden rounded-xl shadow-2xl ${ps.card} ${
                      cfg.showCutMarks
                        ? 'border border-dashed border-zinc-400'
                        : 'border border-amber-500/60'
                    }`}
                  >
                    <div className="h-2.5 w-full" style={{ backgroundColor: ps.band }} />
                    <div className={`m-2.5 rounded-lg border p-3 ${ps.frame}`}>
                      <div
                        className={`flex items-center justify-between border-b pb-1.5 text-[10px] font-bold uppercase tracking-widest ${ps.frame}`}
                      >
                        <span className={ps.accent}>{cfg.breweryName || 'Hausbrauerei'}</span>
                        <span className={ps.sub}>{cfg.volumeLabel}</span>
                      </div>

                      <div className="my-2.5 flex items-center gap-3">
                        {cfg.showLogo &&
                          (safeLogo ? (
                            <img
                              src={safeLogo}
                              alt="Logo"
                              className={`h-14 w-14 shrink-0 rounded-xl border object-cover ${ps.frame}`}
                            />
                          ) : (
                            <div
                              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border ${ps.frame}`}
                              style={{ backgroundColor: beerHex }}
                            >
                              <span className="rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                {cfg.ebcValue}
                              </span>
                            </div>
                          ))}
                        <div className="min-w-0 flex-1">
                          <div className={`line-clamp-2 text-lg font-extrabold leading-tight ${ps.title}`}>
                            {cfg.beerName || 'Mein Craft Beer'}
                          </div>
                          <div className={`mt-0.5 truncate text-xs font-semibold ${ps.accent}`}>
                            {cfg.styleName}
                          </div>
                        </div>
                      </div>

                      {cfg.showMetrics && (
                        <div className="my-2 grid grid-cols-4 gap-1.5 text-center text-[10px]">
                          <div className={`rounded-md border px-1 py-1 font-bold ${ps.pill}`}>
                            {cfg.abvText}
                          </div>
                          <div className={`rounded-md border px-1 py-1 ${ps.pill}`}>
                            {cfg.ogPlatoText}
                          </div>
                          <div className={`rounded-md border px-1 py-1 ${ps.pill}`}>
                            {cfg.ibuText}
                          </div>
                          <div className={`rounded-md border px-1 py-1 ${ps.pill}`}>
                            {cfg.ebcValue} EBC
                          </div>
                        </div>
                      )}

                      <div className={`border-t pt-1.5 ${ps.frame}`}>
                        <div className={`line-clamp-2 text-[9px] leading-snug ${ps.sub}`}>
                          <strong>Zutaten:</strong> {cfg.ingredientsText}
                        </div>
                        <div className={`mt-1.5 flex items-center justify-between gap-2 text-[8.5px] ${ps.muted}`}>
                          <span className="truncate">{cfg.tagline}</span>
                          <span className="shrink-0 font-semibold">
                            Abgef.: {cfg.bottledDate}
                            {cfg.bestBeforeDate ? ` · MHD: ${cfg.bestBeforeDate}` : ''}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <p className="mt-3 text-[11px] leading-relaxed text-zinc-400">
                <strong className="text-zinc-200">Braumeister-Drucktipp:</strong> Im Druckdialog{' '}
                <em>„Skalierung: 100 % / Tatsächliche Größe“</em> und{' '}
                <em>„Hintergrundgrafiken drucken“</em> aktivieren. Normalpapier haftet mit etwas{' '}
                <strong>Vollmilch auf der Rückseite</strong> bombenfest an Bierflaschen und löst sich beim Spülen rückstandsfrei!
              </p>
              <p className="mt-1.5 text-[10px] leading-relaxed text-zinc-500">
                Hinweis: Etiketten sind ausschließlich für den privaten Hausgebrauch bestimmt (nicht zum Verkauf; geschützte Herkunftsbezeichnungen wie Kölsch, Münchner oder Dortmunder Bier gelten im Handel nur für berechtigte Brauereien).
              </p>
            </div>
          </div>

          {/* Right: Editable Label Fields */}
          <div className="space-y-3 text-xs lg:col-span-6">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              3. Beschriftung anpassen
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-zinc-400">Biername</label>
                <input
                  value={cfg.beerName}
                  onChange={(e) => update({ beerName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-zinc-100"
                />
              </div>

              <div>
                <label className="text-zinc-400">Bierstil / Untertitel</label>
                <input
                  value={cfg.styleName}
                  onChange={(e) => update({ styleName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-zinc-100"
                />
              </div>

              <div>
                <label className="text-zinc-400">Name deiner Hausbrauerei</label>
                <input
                  value={cfg.breweryName}
                  onChange={(e) => update({ breweryName: e.target.value })}
                  placeholder="z. B. Hausbrauerei Übach"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-zinc-100"
                />
              </div>

              <div>
                <label className="text-zinc-400">Abgefüllt / Gebraut am</label>
                <input
                  value={cfg.bottledDate}
                  onChange={(e) => update({ bottledDate: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-zinc-100"
                />
              </div>

              <div>
                <label className="text-zinc-400">MHD / Am besten bis (optional)</label>
                <input
                  value={cfg.bestBeforeDate}
                  onChange={(e) => update({ bestBeforeDate: e.target.value })}
                  placeholder="leer lassen zum Ausblenden"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-zinc-100"
                />
              </div>

              <div>
                <label className="text-zinc-400">Flaschengröße</label>
                <input
                  value={cfg.volumeLabel}
                  onChange={(e) => update({ volumeLabel: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-zinc-100"
                />
              </div>

              <div>
                <label className="text-zinc-400">Alkoholgehalt</label>
                <input
                  value={cfg.abvText}
                  onChange={(e) => update({ abvText: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-zinc-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-zinc-400">
                  Zutaten &amp; Allergene (automatisch aus dem Rezept erzeugt)
                </label>
                <textarea
                  rows={2}
                  value={cfg.ingredientsText}
                  onChange={(e) => update({ ingredientsText: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-zinc-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-zinc-400">Fußzeile / Lager- &amp; Trinktipp</label>
                <input
                  value={cfg.tagline}
                  onChange={(e) => update({ tagline: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-zinc-100"
                />
              </div>
            </div>

            {/* Switches */}
            <div className="glass-inset flex flex-wrap gap-x-5 gap-y-2 rounded-2xl p-3">
              <label className="flex cursor-pointer items-center gap-2 text-zinc-300">
                <input
                  type="checkbox"
                  checked={cfg.showLogo}
                  onChange={(e) => update({ showLogo: e.target.checked })}
                  className="rounded border-stone-600 bg-stone-900 text-amber-500"
                />
                <span>Bier-Logo / Farb-Emblem</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-zinc-300">
                <input
                  type="checkbox"
                  checked={cfg.showMetrics}
                  onChange={(e) => update({ showMetrics: e.target.checked })}
                  className="rounded border-stone-600 bg-stone-900 text-amber-500"
                />
                <span>ABV / °P / IBU / EBC</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-zinc-300">
                <input
                  type="checkbox"
                  checked={cfg.showCutMarks}
                  onChange={(e) => update({ showCutMarks: e.target.checked })}
                  className="rounded border-stone-600 bg-stone-900 text-amber-500"
                />
                <span className="inline-flex items-center gap-1">
                  <Scissors className="h-3.5 w-3.5 text-zinc-400" /> Schnittmarken
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-zinc-950/60 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 text-[11px] text-zinc-400">
            <CircleDot className="h-3.5 w-3.5 text-amber-400" />
            <span>
              Druckt{' '}
              <strong className="text-zinc-200">
                {cfg.format === 'caps-26mm'
                  ? '48 Kronkorken-Sticker'
                  : cfg.format === 'bottle-330'
                    ? '10 Flaschenetiketten (0,33 L)'
                    : '8 Flaschenetiketten (0,5 L)'}
              </strong>{' '}
              auf 1 × DIN A4
            </span>
          </div>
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
              onClick={handlePrint}
              className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
            >
              <Printer className="h-4 w-4" />
              DIN-A4-Bogen drucken / PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
