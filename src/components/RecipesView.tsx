import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  CloudDownload,
  Copy,
  Download,
  Droplets,
  ExternalLink,
  FileCode2,
  Flame,
  Globe,
  Image as ImageIcon,
  Plus,
  Printer,
  Search,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { EquipmentProfile, HopUse, Recipe, WaterProfile } from '../types/brewing';
import { BJCP_STYLES, TARGET_WATER_PROFILES } from '../data/defaults';
import {
  calculateGrainfatherG30Volumes,
  calculateRecipeMetrics,
  ebcToHex,
  scaleRecipeToVolume,
  sgToPlato,
} from '../lib/brewingMath';
import { exportRecipeToBeerXml, parseImportedRecipes } from '../lib/recipeImporters';
import { downloadTextFile } from '../lib/storage';
import { BEER_LOGO_PRESETS, compressImageFileToDataUrl } from '../lib/imageUtils';
import { printRecipeSheet } from '../lib/printRecipe';
import { MAX_IMPORT_BYTES, sanitizeFilename, sanitizeImageUrl } from '../lib/security';
import { LabelGeneratorModal } from './LabelGeneratorModal';
import { BeerXmlImportModal } from './BeerXmlImportModal';

interface RecipesViewProps {
  recipes: Recipe[];
  equipment: EquipmentProfile;
  sourceWater: WaterProfile;
  selectedRecipeId: string | null;
  onSelectRecipe: (id: string | null) => void;
  onSaveRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (id: string) => void;
  onImportRecipes: (recipes: Recipe[]) => void;
  onStartBatch: (recipeId: string) => void;
  onOpenWaterForRecipe: (recipeId: string) => void;
}

type StyleFilterId =
  | 'all'
  | 'favorites'
  | 'neipa'
  | 'smoothie'
  | 'ipa'
  | 'lager'
  | 'wheat'
  | 'dark'
  | 'belgian';

const STYLE_FILTERS: { id: StyleFilterId; label: string; highlight?: boolean }[] = [
  { id: 'all', label: 'Alle Biere' },
  { id: 'favorites', label: '★ Favoriten', highlight: true },
  { id: 'neipa', label: 'NEIPA / Hazy', highlight: true },
  { id: 'smoothie', label: 'Smoothie / Sour', highlight: true },
  { id: 'ipa', label: 'IPA & Pale Ale' },
  { id: 'lager', label: 'Pils, Helles & Lager' },
  { id: 'wheat', label: 'Weißbier / Weizen' },
  { id: 'dark', label: 'Stout & Dunkel' },
  { id: 'belgian', label: 'Belgisch & Spezial' },
];

const NON_SOUR_STYLE_IDS = [
  '20C', '15A', '15B', '4A', '5B', '5C', '5D', '3B', '6A', '6C', '7A', '7B',
  '8A', '8B', '9A', '9C', '10A', '10B', '10C', '11C', '18B', '21A', '21C',
  '22A', '24A', '25B', '26D', '32A',
];

function isNeipa(r: Recipe): boolean {
  if (r.styleId === '21C') return true;
  const text = `${r.name} ${r.styleName}`;
  return /\b(neipa|new\s+england\s+ipa|hazy\s+ipa)\b/i.test(text);
}

function isSmoothieSour(r: Recipe): boolean {
  if (r.styleId === '27S') return true;
  if (r.styleId === '23A' || NON_SOUR_STYLE_IDS.includes(r.styleId)) {
    return false;
  }
  const text = `${r.name} ${r.styleName}`;
  return /\b(smoothie\s*sour|pastry\s*sour|lassi\s*gose)\b/i.test(text);
}

function isClassicSour(r: Recipe): boolean {
  if (isSmoothieSour(r)) return false;
  if (r.styleId === '23A') return true;
  if (NON_SOUR_STYLE_IDS.includes(r.styleId)) {
    return false;
  }
  const text = `${r.name} ${r.styleName}`;
  return /\b(berliner\s*weisse|kettle\s*sour|gose|lambic|gueuze)\b/i.test(text);
}

function matchesFilter(r: Recipe, filter: StyleFilterId): boolean {
  if (filter === 'all') return true;
  if (filter === 'favorites') return Boolean(r.favorite);
  const text = `${r.name} ${r.styleName}`;
  if (filter === 'neipa') return isNeipa(r);
  if (filter === 'smoothie') return isSmoothieSour(r) || isClassicSour(r);
  if (filter === 'ipa') {
    return (
      ['21A', '18B', '21C', '22A'].includes(r.styleId) ||
      /\b(ipa|dipa|pale\s+ale)\b/i.test(text)
    );
  }
  if (filter === 'lager') {
    return (
      ['4A', '5C', '5D', '3B', '6A', '6C', '5B', '7A', '8A', '8B', '9A', '9C', '32A'].includes(r.styleId) ||
      /\b(pils|pilsner|helles|export|lager|märzen|maibock|kölsch|kellerbier|schwarzbier|doppelbock|rauchbier)\b/i.test(text)
    );
  }
  if (filter === 'wheat') {
    return (
      ['10A', '10B', '10C', '23A'].includes(r.styleId) ||
      /\b(weizen|weizenbock|weißbier|witbier|berliner\s+weisse|dunkelweizen)\b/i.test(text)
    );
  }
  if (filter === 'dark') {
    return (
      ['15B', '20C', '7B', '8A', '8B', '9A', '9C', '10B', '10C', '26D', '32A'].includes(r.styleId) ||
      /\b(stout|porter|altbier|doppelbock|weizenbock|quadrupel|schwarzbier|dunkelweizen|dunkles|dunkel)\b/i.test(text)
    );
  }
  if (filter === 'belgian') {
    return (
      ['24A', '25B', '26D', '11C', '15A', '32A'].includes(r.styleId) ||
      /\b(belgisch|trappist|tripel|dubbel|quadrupel|saison|witbier|esb|irish\s+red|strong\s+bitter|rauchbier)\b/i.test(text)
    );
  }
  return true;
}

const PUBLIC_DATABASES = [
  {
    name: 'MaischeMalzundMehr.de (MMuM)',
    url: 'https://www.maischemalzundmehr.de/',
    desc: 'Größte deutschsprachige Hobbybrauer-Datenbank (inkl. vieler erprobter NEIPAs). Auf jeder Rezeptseite „Export JSON“ nutzen.',
    format: 'MMuM.json direkt unterstützt',
  },
  {
    name: 'Grainfather Community',
    url: 'https://community.grainfather.com/recipes',
    desc: 'Tausende Original-Rezepte direkt für den Grainfather G30. Exportiere Rezepte dort als BeerXML (.xml).',
    format: 'BeerXML (.xml)',
  },
  {
    name: "Brewer's Friend Datenbank",
    url: 'https://www.brewersfriend.com/homebrew-recipes/',
    desc: 'Über 300.000 internationale Rezepte mit riesiger Hazy-/NEIPA-Sektion und BeerXML-Download.',
    format: 'BeerXML (.xml)',
  },
  {
    name: 'BrewDog DIY Dog (400+ Rezepte)',
    url: 'https://brewdogrecipes.com/',
    desc: 'Alle offenen BrewDog Craft-Beer-Rezepte als BeerXML oder direkt unten über die Online-Suche laden.',
    format: 'BeerXML & PunkAPI JSON',
  },
  {
    name: 'BeerSmith Cloud Recipes',
    url: 'https://beersmithrecipes.com/',
    desc: 'Internationale BJCP- & preisgekrönte Homebrew-Rezepte mit direktem BeerXML-Export.',
    format: 'BeerXML (.xml)',
  },
  {
    name: 'Müggelland Brauerei',
    url: 'https://brauerei.mueggelland.de/rezepte.html',
    desc: 'Beliebte deutsche Hobbybrauer-Rezeptsammlung mit klassischer Braurechner-Ausgabe.',
    format: 'BeerXML (.xml)',
  },
  {
    name: 'Brewfather Export',
    url: 'https://web.brewfather.app/',
    desc: 'Exportiere deine bisherigen Brewfather-Rezepte als JSON oder BeerXML und ziehe sie direkt hier hinein.',
    format: 'Brewfather JSON & BeerXML',
  },
  {
    name: 'GitHub Open BeerJSON',
    url: 'https://github.com/LinusU/beer-recipes',
    desc: 'Open-Source-Rezeptsammlungen im modernen offenen BeerJSON- & PunkAPI-Format auf GitHub.',
    format: 'JSON / BeerXML',
  },
];

interface OnlinePunkBeer {
  id: number;
  name: string;
  tagline: string;
  abv: number;
  ibu: number;
  ebc: number;
  description: string;
  raw: unknown;
}

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;

export const RecipesView: React.FC<RecipesViewProps> = ({
  recipes,
  equipment,
  sourceWater,
  selectedRecipeId,
  onSelectRecipe,
  onSaveRecipe,
  onDeleteRecipe,
  onImportRecipes,
  onStartBatch,
  onOpenWaterForRecipe,
}) => {
  const [search, setSearch] = useState('');
  const [styleFilter, setStyleFilter] = useState<StyleFilterId>('all');
  const [showPublicSources, setShowPublicSources] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [beerXmlModal, setBeerXmlModal] = useState(false);
  const [pasteModal, setPasteModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live online DIY Dog / PunkAPI catalog search state
  const [onlineBeers, setOnlineBeers] = useState<OnlinePunkBeer[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineQuery, setOnlineQuery] = useState('IPA');
  const [importedOnlineIds, setImportedOnlineIds] = useState<Record<number, boolean>>({});

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) ?? null,
    [recipes, selectedRecipeId]
  );

  const filterCounts = useMemo(() => {
    const counts: Record<StyleFilterId, number> = {
      all: recipes.length,
      favorites: 0,
      neipa: 0,
      smoothie: 0,
      ipa: 0,
      lager: 0,
      wheat: 0,
      dark: 0,
      belgian: 0,
    };
    for (const r of recipes) {
      for (const f of STYLE_FILTERS) {
        if (f.id !== 'all' && matchesFilter(r, f.id)) counts[f.id]++;
      }
    }
    return counts;
  }, [recipes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      if (!matchesFilter(r, styleFilter)) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.styleName.toLowerCase().includes(q) ||
        (r.tags || []).some((t) => t.toLowerCase().includes(q)) ||
        r.fermentables.some((f) => f.name.toLowerCase().includes(q)) ||
        r.hops.some((h) => h.name.toLowerCase().includes(q))
      );
    });
  }, [recipes, search, styleFilter]);

  const loadOnlineDiyDogCatalog = async () => {
    setOnlineLoading(true);
    setOnlineError(null);
    const urls = [
      'https://cdn.jsdelivr.net/npm/punkapi-db@2.6.0/data/beers.json',
      'https://unpkg.com/punkapi-db@2.6.0/data/beers.json',
    ];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setOnlineBeers(
            data.map((b: any) => ({
              id: Number(b.id),
              name: String(b.name || 'DIY Dog Beer'),
              tagline: String(b.tagline || ''),
              abv: Number(b.abv || 5.5),
              ibu: Number(b.ibu || 35),
              ebc: Number(b.ebc || 12),
              description: String(b.description || ''),
              raw: b,
            }))
          );
          setOnlineLoading(false);
          return;
        }
      } catch {
        // try next CDN mirror
      }
    }
    setOnlineLoading(false);
    setOnlineError('Online-Katalog konnte gerade nicht geladen werden (Offline oder CDN blockiert). Du kannst jederzeit BeerXML/JSON-Dateien lokal importieren.');
  };

  const filteredOnlineBeers = useMemo(() => {
    const q = onlineQuery.trim().toLowerCase();
    const list = q
      ? onlineBeers.filter(
          (b) =>
            b.name.toLowerCase().includes(q) ||
            b.tagline.toLowerCase().includes(q) ||
            b.description.toLowerCase().includes(q)
        )
      : onlineBeers;
    return list.slice(0, 24);
  }, [onlineBeers, onlineQuery]);

  const handleImportOnlineBeer = (beer: OnlinePunkBeer) => {
    try {
      const parsed = parseImportedRecipes(JSON.stringify(beer.raw), `${beer.name}.json`);
      if (parsed.length > 0) {
        onImportRecipes(parsed);
        setImportedOnlineIds((prev) => ({ ...prev, [beer.id]: true }));
        setImportSuccess(`„${beer.name}“ aus der DIY-Dog-Datenbank übernommen!`);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Import fehlgeschlagen.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportSuccess(null);
    if (file.size > MAX_IMPORT_BYTES) {
      setImportError('Datei ist zu groß (max. 5 MB erlaubt).');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseImportedRecipes(String(reader.result || ''), file.name);
        onImportRecipes(parsed);
        setImportSuccess(`${parsed.length} Rezept(e) erfolgreich aus "${file.name}" importiert!`);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Import fehlgeschlagen.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePasteImport = () => {
    setImportError(null);
    setImportSuccess(null);
    try {
      const parsed = parseImportedRecipes(pasteText, 'Zwischenablage');
      onImportRecipes(parsed);
      setImportSuccess(`${parsed.length} Rezept(e) erfolgreich importiert!`);
      setPasteText('');
      setPasteModal(false);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Import fehlgeschlagen.');
    }
  };

  const handleCreateNew = () => {
    const now = new Date().toISOString();
    const isNeipaActive = styleFilter === 'neipa';
    const fresh: Recipe = {
      id: uid('rec'),
      name: isNeipaActive ? 'Mein Neues G30 NEIPA' : 'Neues G30 Rezept',
      styleId: isNeipaActive ? '21C' : '18B',
      styleName: isNeipaActive ? 'Hazy / New England IPA' : 'American Pale Ale',
      author: 'Mein Brauhaus',
      imageUrl: isNeipaActive ? BEER_LOGO_PRESETS[0].dataUrl : undefined,
      tags: isNeipaActive ? ['NEIPA', 'Hazy'] : [],
      batchSizeL: equipment.batchVolumeL,
      boilTimeMin: 60,
      efficiencyPercent: equipment.brewhouseEfficiency,
      fermentationTempC: 19,
      carbonationGL: 5.0,
      description: '',
      notes: '',
      fermentables: isNeipaActive
        ? [
            { id: uid('f'), name: 'Pale Ale Malz', amountKg: 4.5, ebc: 6, yieldPercent: 81, type: 'Basismalz' },
            { id: uid('f'), name: 'Haferflocken', amountKg: 0.9, ebc: 3, yieldPercent: 75, type: 'Flocken' },
            { id: uid('f'), name: 'Weizenmalz hell', amountKg: 0.6, ebc: 4, yieldPercent: 82, type: 'Basismalz' },
          ]
        : [{ id: uid('f'), name: 'Pale Ale Malz', amountKg: 4.8, ebc: 6, yieldPercent: 81, type: 'Basismalz' }],
      hops: isNeipaActive
        ? [
            { id: uid('h'), name: 'Citra', amountGrams: 50, alphaAcid: 12.5, timeMinutes: 25, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
            { id: uid('h'), name: 'Mosaic', amountGrams: 75, alphaAcid: 11.8, timeMinutes: 4, use: 'Stopfen', form: 'Pellet' },
          ]
        : [
            { id: uid('h'), name: 'Cascade', amountGrams: 30, alphaAcid: 6.5, timeMinutes: 60, use: 'Kochen', form: 'Pellet' },
            { id: uid('h'), name: 'Cascade', amountGrams: 40, alphaAcid: 6.5, timeMinutes: 10, use: 'Kochen', form: 'Pellet' },
          ],
      yeasts: [
        {
          id: uid('y'),
          name: isNeipaActive ? 'Lallemand Verdant IPA' : 'SafAle US-05',
          lab: isNeipaActive ? 'Lallemand' : 'Fermentis',
          attenuation: isNeipaActive ? 78 : 81,
          amount: '1–2 Päckchen',
          tempMinC: 18,
          tempMaxC: 22,
          type: 'Obergärig',
        },
      ],
      mashSteps: [
        { id: uid('m'), name: 'Kombirast', tempC: isNeipaActive ? 67 : 66, durationMin: 60 },
        { id: uid('m'), name: 'Abmaischen', tempC: 76, durationMin: 10 },
      ],
      miscs: [],
      createdAt: now,
      updatedAt: now,
    };
    onSaveRecipe(fresh);
    onSelectRecipe(fresh.id);
  };

  if (selectedRecipe) {
    return (
      <RecipeEditor
        recipe={selectedRecipe}
        equipment={equipment}
        sourceWater={sourceWater}
        onBack={() => onSelectRecipe(null)}
        onChange={onSaveRecipe}
        onDelete={() => {
          onDeleteRecipe(selectedRecipe.id);
          onSelectRecipe(null);
        }}
        onDuplicate={() => {
          const copy: Recipe = {
            ...JSON.parse(JSON.stringify(selectedRecipe)),
            id: uid('rec'),
            name: `${selectedRecipe.name} (Kopie)`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          onSaveRecipe(copy);
          onSelectRecipe(copy.id);
        }}
        onStartBatch={() => onStartBatch(selectedRecipe.id)}
        onOpenWater={() => onOpenWaterForRecipe(selectedRecipe.id)}
      />
    );
  }

  return (
    <div className="space-y-5">
      {beerXmlModal && (
        <BeerXmlImportModal
          equipment={equipment}
          onImport={(incoming, openFirst) => {
            onImportRecipes(incoming);
            setImportError(null);
            setImportSuccess(
              `${incoming.length} BeerXML-Rezept${incoming.length > 1 ? 'e' : ''} erfolgreich importiert!`
            );
            if (openFirst && incoming[0]) {
              onSelectRecipe(incoming[0].id);
            }
          }}
          onClose={() => setBeerXmlModal(false)}
        />
      )}

      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="bg-gradient-to-r from-white to-zinc-300 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
            Rezepte &amp; Datenbank{' '}
            <span className="metric-num text-amber-400">({recipes.length})</span>
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">
            Inkl. {filterCounts.neipa} NEIPA-Rezepten, BeerXML 1.0 Import/Export, eigenen Bier-Logos &amp; 8 öffentlichen Datenbanken
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBeerXmlModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
            title="BeerXML 1.0 Datei (.xml / .beerxml) per Drag & Drop oder Code mit Live-Vorschau & Skalierung importieren"
          >
            <FileCode2 className="h-3.5 w-3.5 text-amber-400" />
            BeerXML Import
          </button>
          <label className="btn-glass relative inline-flex cursor-pointer items-center gap-1.5 overflow-hidden rounded-xl px-3.5 py-2 text-xs font-semibold">
            <Upload className="h-3.5 w-3.5 text-amber-400" />
            JSON / MMuM
            <input
              id="recipe-generic-file-input"
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
          <button
            onClick={() => setPasteModal(true)}
            className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            Text einfügen
          </button>
          <button
            onClick={() => setShowPublicSources((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              showPublicSources
                ? 'border-sky-400/60 bg-sky-500/20 text-sky-200 shadow-[0_0_20px_-6px_rgba(56,189,248,0.5)]'
                : 'border-sky-400/25 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Datenbanken ({PUBLIC_DATABASES.length})
          </button>
          <button
            onClick={handleCreateNew}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Neues Rezept
          </button>
        </div>
      </div>

      {importError && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {importError}
        </div>
      )}
      {importSuccess && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {importSuccess}
        </div>
      )}

      {/* Public Recipe Databases Panel + Live Online DIY Dog Browser */}
      {showPublicSources && (
        <div className="glass-card space-y-4 rounded-3xl border-sky-400/25 p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-sky-200">
                Öffentliche Bierrezept-Datenbanken ({PUBLIC_DATABASES.length} Quellen)
              </h3>
              <p className="text-[11px] text-zinc-400">
                Exportiere dort einfach als BeerXML, MMuM.json oder Brewfather JSON und lade die Datei hier hoch – oder lade direkt unten aus dem offenen BrewDog-Katalog.
              </p>
            </div>
            <button
              onClick={() => setShowPublicSources(false)}
              className="btn-glass rounded-xl px-3 py-1.5 text-xs"
            >
              Schließen
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {PUBLIC_DATABASES.map((db) => (
              <a
                key={db.name}
                href={db.url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-inset glass-card-hover flex flex-col justify-between rounded-2xl p-3.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-1 font-bold text-amber-300">
                    <span>{db.name}</span>
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">{db.desc}</p>
                </div>
                <span className="mt-2.5 inline-block text-[10px] font-semibold text-emerald-400">
                  {db.format}
                </span>
              </a>
            ))}
          </div>

          {/* Live Online PunkAPI / BrewDog DIY Dog Search */}
          <div className="glass-inset rounded-2xl border-amber-500/20 p-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                  <CloudDownload className="h-4 w-4" />
                  Live-Datenbank: BrewDog DIY Dog Open-Source-Katalog (325+ Rezepte)
                </div>
                <p className="text-[11px] text-zinc-400">
                  Direkt online nach NEIPA, Hazy, IPA, Stout oder Lager durchsuchen und per 1-Klick in Brewchain übernehmen. Erst beim Klick auf „Katalog jetzt laden“ wird eine Verbindung zu jsDelivr/unpkg aufgebaut.
                </p>
              </div>
              <button
                onClick={loadOnlineDiyDogCatalog}
                disabled={onlineLoading}
                className="btn-primary inline-flex items-center gap-1.5 self-start rounded-xl px-4 py-2 text-xs disabled:opacity-50"
              >
                <CloudDownload className="h-3.5 w-3.5" />
                {onlineLoading
                  ? 'Lade Katalog...'
                  : onlineBeers.length > 0
                    ? `Aktualisieren (${onlineBeers.length} geladen)`
                    : 'Katalog jetzt laden'}
              </button>
            </div>

            {onlineError && (
              <div className="mt-2 rounded-xl bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
                {onlineError}
              </div>
            )}

            {onlineBeers.length > 0 && (
              <div className="mt-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={onlineQuery}
                    onChange={(e) => setOnlineQuery(e.target.value)}
                    placeholder="Im DIY-Dog-Katalog suchen (z. B. Hazy, NEIPA, IPA, Stout, Pils)..."
                    className="min-w-[200px] flex-1 rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-xs text-zinc-100"
                  />
                  {['Hazy', 'NEIPA', 'IPA', 'Pale Ale', 'Stout', 'Lager'].map((kw) => (
                    <button
                      key={kw}
                      onClick={() => setOnlineQuery(kw)}
                      className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${
                        onlineQuery.toLowerCase() === kw.toLowerCase()
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-white/[0.06] text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {kw}
                    </button>
                  ))}
                </div>
                <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                  {filteredOnlineBeers.map((beer) => {
                    const already = !!importedOnlineIds[beer.id];
                    return (
                      <div
                        key={beer.id}
                        className="flex flex-col justify-between rounded-xl border border-white/[0.07] bg-zinc-900/80 p-3"
                      >
                        <div>
                          <div className="font-bold text-zinc-100">{beer.name}</div>
                          <div className="text-[10px] text-amber-400">{beer.tagline}</div>
                          <div className="metric-num mt-1 text-[10px] text-zinc-400">
                            {beer.abv}% ABV · {Math.round(beer.ibu)} IBU · {Math.round(beer.ebc)} EBC
                          </div>
                        </div>
                        <button
                          onClick={() => handleImportOnlineBeer(beer)}
                          disabled={already}
                          className={`mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition ${
                            already
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25 hover:bg-amber-500/25'
                          }`}
                        >
                          {already ? (
                            <>
                              <Check className="h-3 w-3" /> Importiert
                            </>
                          ) : (
                            <>
                              <Plus className="h-3 w-3" /> Übernehmen
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Paste Modal */}
      {pasteModal && (
        <div className="glass-card rounded-3xl border-amber-400/30 p-5">
          <div className="mb-2 text-sm font-bold text-white">
            Rezept-JSON oder BeerXML einfügen
          </div>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={6}
            placeholder="Füge hier den Inhalt einer Brewfather-.json, MMuM-.json, PunkAPI-.json oder BeerXML-.xml ein..."
            className="w-full rounded-2xl border border-white/10 bg-zinc-950/80 p-3.5 font-mono text-xs text-zinc-200"
          />
          <div className="mt-3 flex justify-end gap-2">
            <button
              onClick={() => setPasteModal(false)}
              className="btn-glass rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Abbrechen
            </button>
            <button
              onClick={handlePasteImport}
              className="btn-primary rounded-xl px-4 py-2 text-xs"
            >
              Importieren
            </button>
          </div>
        </div>
      )}

      {/* Search + Style Filter Pills (including prominent NEIPA Filter!) */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nach Rezeptname, Bierstil (z. B. NEIPA), Malz oder Hopfen (z. B. Citra, Galaxy) suchen..."
            className="glass-card w-full rounded-2xl py-3 pl-11 pr-4 text-sm text-white placeholder-zinc-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {STYLE_FILTERS.map((f) => {
            const active = styleFilter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setStyleFilter(f.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? f.highlight
                      ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-zinc-950 shadow-lg shadow-amber-500/30'
                      : 'bg-white text-zinc-950 shadow-md'
                    : f.highlight
                      ? 'border border-amber-400/35 bg-amber-500/12 text-amber-300 hover:bg-amber-500/20'
                      : 'border border-white/[0.08] bg-white/[0.04] text-zinc-300 hover:border-white/20 hover:text-white'
                }`}
              >
                {f.highlight && <Sparkles className="h-3 w-3" />}
                <span>{f.label}</span>
                <span
                  className={`metric-num rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-black/15 text-zinc-950' : 'bg-white/[0.07] text-zinc-400'
                  }`}
                >
                  {filterCounts[f.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recipe Grid */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-3xl border-dashed p-10 text-center text-sm text-zinc-400">
          Keine Rezepte für diesen Filter gefunden.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((recipe) => {
            const m = calculateRecipeMetrics(recipe, equipment);
            const vol = calculateGrainfatherG30Volumes(recipe, equipment);
            const neipaBadge = isNeipa(recipe);
            const smoothieBadge = isSmoothieSour(recipe);
            const classicSourBadge = isClassicSour(recipe);
            const hex = ebcToHex(m.ebc);
            const safeImg = sanitizeImageUrl(recipe.imageUrl);
            return (
              <div
                key={recipe.id}
                className="glass-card glass-card-hover relative flex flex-col justify-between overflow-hidden rounded-3xl p-5"
              >
                {/* Dynamic beer-color luminous top accent */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-1.5 opacity-90"
                  style={{ background: `linear-gradient(90deg, ${hex}, transparent 85%)` }}
                />
                <div
                  className="pointer-events-none absolute -left-8 -top-10 h-28 w-28 rounded-full opacity-15 blur-2xl"
                  style={{ backgroundColor: hex }}
                />

                <div className="relative">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3.5">
                      {safeImg ? (
                        <img
                          src={safeImg}
                          alt={recipe.name}
                          className="h-13 w-13 shrink-0 rounded-2xl object-cover shadow-lg ring-1 ring-white/20"
                        />
                      ) : (
                        <div
                          className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl shadow-inner ring-1 ring-white/20"
                          style={{ backgroundColor: hex }}
                        >
                          <span className="metric-num rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {Math.round(m.ebc)}
                          </span>
                        </div>
                      )}
                      <div>
                        <button
                          onClick={() => onSelectRecipe(recipe.id)}
                          className="text-left text-base font-bold leading-snug text-white transition hover:text-amber-300"
                        >
                          {recipe.name}
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                          <span>{recipe.styleName}</span>
                          <span className="metric-num text-zinc-500">· {recipe.batchSizeL} L</span>
                          {neipaBadge && (
                            <span className="rounded-full bg-gradient-to-r from-amber-500/25 to-orange-500/25 px-2 py-0.5 text-[10px] font-bold text-amber-300 ring-1 ring-amber-400/30">
                              NEIPA
                            </span>
                          )}
                          {smoothieBadge && (
                            <span className="rounded-full bg-gradient-to-r from-rose-500/25 to-pink-500/25 px-2 py-0.5 text-[10px] font-bold text-rose-300 ring-1 ring-rose-400/30">
                              SMOOTHIE SOUR
                            </span>
                          )}
                          {classicSourBadge && (
                            <span className="rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-bold text-fuchsia-300 ring-1 ring-fuchsia-400/30">
                              SOUR
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSaveRecipe({ ...recipe, favorite: !recipe.favorite })}
                        title={recipe.favorite ? 'Aus Favoriten entfernen' : 'Als Favorit merken'}
                        className={`rounded-lg p-1.5 transition ${
                          recipe.favorite
                            ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/35'
                            : 'text-zinc-500 hover:bg-white/[0.06] hover:text-amber-200'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${recipe.favorite ? 'fill-current' : ''}`} />
                      </button>
                      {vol.warnings.length > 0 && (
                        <span title={vol.warnings[0]} className="rounded-lg bg-amber-500/15 p-1.5 text-amber-400">
                          <AlertTriangle className="h-4 w-4" />
                        </span>
                      )}
                    </div>
                  </div>

                  {recipe.description && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {recipe.description}
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="glass-inset rounded-xl py-2">
                      <div className="text-[10px] text-zinc-500">OG</div>
                      <div className="metric-num mt-0.5 font-bold text-zinc-100">{m.ogPlato.toFixed(1)}°P</div>
                    </div>
                    <div className="glass-inset rounded-xl py-2">
                      <div className="text-[10px] text-zinc-500">ABV</div>
                      <div className="metric-num mt-0.5 font-bold text-amber-300">{m.abv.toFixed(1)}%</div>
                    </div>
                    <div className="glass-inset rounded-xl py-2">
                      <div className="text-[10px] text-zinc-500">IBU</div>
                      <div className="metric-num mt-0.5 font-bold text-emerald-300">{Math.round(m.ibu)}</div>
                    </div>
                    <div className="glass-inset rounded-xl py-2">
                      <div className="text-[10px] text-zinc-500">Hopfen</div>
                      <div className="metric-num mt-0.5 font-bold text-sky-300">{Math.round(m.totalHopsGrams)}g</div>
                    </div>
                  </div>
                </div>

                <div className="relative mt-4 flex items-center gap-2">
                  <button
                    onClick={() => onSelectRecipe(recipe.id)}
                    className="btn-glass flex-1 rounded-xl py-2.5 text-xs font-semibold"
                  >
                    Rezept öffnen
                  </button>
                  <button
                    onClick={() => onStartBatch(recipe.id)}
                    className="btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    Sud starten
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// Live Brewfather-Style Recipe Editor with Custom Logo/Image Picker & BJCP Bars
// ============================================================================

interface RecipeEditorProps {
  recipe: Recipe;
  equipment: EquipmentProfile;
  sourceWater: WaterProfile;
  onBack: () => void;
  onChange: (recipe: Recipe) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onStartBatch: () => void;
  onOpenWater: () => void;
}

const StyleBar: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  decimals?: number;
}> = ({ label, value, min, max, unit, decimals = 1 }) => {
  const inRange = value >= min && value <= max;
  const span = Math.max(0.001, max - min);
  const lowBound = min - span * 0.4;
  const highBound = max + span * 0.4;
  const pct = Math.min(100, Math.max(0, ((value - lowBound) / (highBound - lowBound)) * 100));
  const minPct = ((min - lowBound) / (highBound - lowBound)) * 100;
  const maxPct = ((max - lowBound) / (highBound - lowBound)) * 100;

  return (
    <div className="rounded-xl bg-[#14110f] p-3">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium text-stone-400">{label}</span>
        <span className={`text-sm font-bold ${inRange ? 'text-emerald-400' : 'text-amber-400'}`}>
          {value.toFixed(decimals)} {unit}
        </span>
      </div>
      <div className="relative mt-2 h-2 rounded-full bg-stone-800">
        <div
          className="absolute top-0 h-full rounded-full bg-emerald-500/30"
          style={{ left: `${minPct}%`, width: `${maxPct - minPct}%` }}
        />
        <div
          className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#14110f] ${
            inRange ? 'bg-emerald-400' : 'bg-amber-400'
          }`}
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-stone-500">
        <span>Ziel: {min.toFixed(decimals)}</span>
        <span>
          {max.toFixed(decimals)} {unit}
        </span>
      </div>
    </div>
  );
};

const RecipeEditor: React.FC<RecipeEditorProps> = ({
  recipe,
  equipment,
  sourceWater,
  onBack,
  onChange,
  onDelete,
  onDuplicate,
  onStartBatch,
  onOpenWater,
}) => {
  const [showLogoPicker, setShowLogoPicker] = useState(false);
  const [showLabelGenerator, setShowLabelGenerator] = useState(false);
  const [customScaleL, setCustomScaleL] = useState(String(recipe.batchSizeL));
  const [logoUrlInput, setLogoUrlInput] = useState(
    recipe.imageUrl && !recipe.imageUrl.startsWith('data:') ? recipe.imageUrl : ''
  );
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);

  const metrics = calculateRecipeMetrics(recipe, equipment);
  const g30 = calculateGrainfatherG30Volumes(recipe, equipment);
  const bjcp = BJCP_STYLES.find((s) => s.id === recipe.styleId) ?? BJCP_STYLES[0];

  const update = (patch: Partial<Recipe>) => {
    onChange({ ...recipe, ...patch, updatedAt: new Date().toISOString() });
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      update({ imageUrl: compressed });
      setShowLogoPicker(false);
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Bild konnte nicht geladen werden.');
    }
    e.target.value = '';
  };

  const scaleToVolume = (newVolumeL: number, matchEquipmentEff = false) => {
    if (newVolumeL < 2 || recipe.batchSizeL <= 0) return;
    const scaled = scaleRecipeToVolume(
      recipe,
      newVolumeL,
      matchEquipmentEff ? equipment.brewhouseEfficiency : undefined
    );
    onChange(scaled);
    setCustomScaleL(String(scaled.batchSizeL));
  };

  const totalGrain = recipe.fermentables.reduce((s, f) => s + f.amountKg, 0);

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      {showLabelGenerator && (
        <LabelGeneratorModal
          recipe={recipe}
          equipment={equipment}
          onClose={() => setShowLabelGenerator(false)}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-800 bg-[#1c1815] px-3 py-2 text-xs font-medium text-stone-300 hover:text-stone-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Zurück
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => update({ favorite: !recipe.favorite })}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              recipe.favorite
                ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                : 'border-stone-700 bg-stone-800 text-stone-300 hover:bg-stone-700'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${recipe.favorite ? 'fill-current' : ''}`} />
            {recipe.favorite ? 'Favorit' : 'Merken'}
          </button>
          <button
            onClick={() => printRecipeSheet(recipe, equipment, sourceWater)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
            title="Zutaten, Brausalze & kompletten Brauprozess als DIN A4 Brauprotokoll drucken oder als PDF speichern"
          >
            <Printer className="h-3.5 w-3.5" /> Drucken
          </button>
          <button
            type="button"
            onClick={() => setShowLabelGenerator(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
            title="DIN-A4 Flaschenetiketten (0,5 L / 0,33 L) oder 26-mm-Kronkorken-Sticker gestalten & drucken"
          >
            <Tag className="h-3.5 w-3.5" /> Etiketten
          </button>
          <button
            onClick={() => setShowLogoPicker((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
          >
            <ImageIcon className="h-3.5 w-3.5" /> Logo / Bild
          </button>
          <button
            onClick={() =>
              downloadTextFile(
                `${sanitizeFilename(recipe.name)}.xml`,
                exportRecipeToBeerXml(recipe),
                'application/xml'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs text-stone-200 hover:bg-stone-700"
          >
            <Download className="h-3.5 w-3.5" /> BeerXML
          </button>
          <button
            onClick={onDuplicate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs text-stone-200 hover:bg-stone-700"
          >
            <Copy className="h-3.5 w-3.5" /> Duplizieren
          </button>
          <button
            onClick={() => {
              if (confirm(`Rezept "${recipe.name}" wirklich löschen?`)) onDelete();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300 hover:bg-red-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onStartBatch}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-400"
          >
            <Flame className="h-4 w-4" /> Sud im G30 starten
          </button>
        </div>
      </div>

      {/* Beer Logo / Image Uploader Drawer */}
      {showLogoPicker && (
        <div className="rounded-2xl border border-amber-500/30 bg-[#1c1815] p-4 text-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-300">
              <Camera className="h-4 w-4" />
              Bier-Logo / Etikett festlegen
            </h3>
            <button onClick={() => setShowLogoPicker(false)} className="text-stone-400 hover:text-stone-200">
              <X className="h-4 w-4" />
            </button>
          </div>

          {logoError && (
            <div className="rounded-lg bg-red-500/10 px-3 py-2 text-red-300">{logoError}</div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            {/* Upload from device */}
            <div className="rounded-xl border border-stone-800 bg-[#14110f] p-3 space-y-2">
              <div className="font-medium text-stone-200">Eigenes Bild / Logo hochladen</div>
              <p className="text-[11px] text-stone-400">
                PNG, JPG, WebP oder SVG vom Handy/PC – wird automatisch optimiert und offline gespeichert.
              </p>
              <input
                ref={logoFileRef}
                type="file"
                accept="image/*"
                onChange={handleLogoFileChange}
                className="hidden"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => logoFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-stone-950 hover:bg-amber-400"
                >
                  <Upload className="h-3.5 w-3.5" /> Bild auswählen
                </button>
                {recipe.imageUrl && (
                  <button
                    onClick={() => update({ imageUrl: undefined })}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-red-300 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Logo entfernen
                  </button>
                )}
              </div>
            </div>

            {/* Paste Image URL */}
            <div className="rounded-xl border border-stone-800 bg-[#14110f] p-3 space-y-2">
              <div className="font-medium text-stone-200">Oder Bild-URL einfügen</div>
              <div className="flex gap-2">
                <input
                  value={logoUrlInput}
                  onChange={(e) => setLogoUrlInput(e.target.value)}
                  placeholder="https://.../mein-bier-logo.png"
                  className="flex-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-stone-100"
                />
                <button
                  onClick={() => {
                    const candidate = sanitizeImageUrl(logoUrlInput);
                    if (!candidate) {
                      setLogoError('Bitte gib eine sichere HTTPS-Bild-URL ein (https://...).');
                      return;
                    }
                    setLogoError(null);
                    update({ imageUrl: candidate });
                    setShowLogoPicker(false);
                  }}
                  className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 font-semibold text-amber-300 hover:bg-amber-500/25"
                >
                  Speichern
                </button>
              </div>
            </div>
          </div>

          {/* Preset Craft Labels */}
          <div>
            <div className="mb-2 font-medium text-stone-300">Oder Craft-Logo-Vorlage wählen:</div>
            <div className="flex flex-wrap gap-2">
              {BEER_LOGO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => {
                    update({ imageUrl: preset.dataUrl });
                    setShowLogoPicker(false);
                  }}
                  className="flex items-center gap-2 rounded-xl border border-stone-800 bg-[#14110f] p-1.5 pr-3 hover:border-amber-500/50"
                >
                  <img src={preset.dataUrl} alt={preset.label} className="h-9 w-9 rounded-lg object-cover" />
                  <span className="text-[11px] font-medium text-stone-200">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Header & Live BJCP Metrics */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowLogoPicker((v) => !v)}
                title="Klicken um Bier-Logo oder Bild zu ändern"
                className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/15 shadow-inner transition hover:border-amber-400"
                style={{ backgroundColor: sanitizeImageUrl(recipe.imageUrl) ? '#14110f' : ebcToHex(metrics.ebc) }}
              >
                {sanitizeImageUrl(recipe.imageUrl) && (
                  <img src={sanitizeImageUrl(recipe.imageUrl)} alt={recipe.name} className="h-full w-full object-cover" />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition group-hover:opacity-100">
                  <Camera className="h-5 w-5 text-amber-300" />
                </div>
              </button>
              <div className="min-w-0 flex-1">
                <input
                  value={recipe.name}
                  onChange={(e) => update({ name: e.target.value })}
                  className="w-full bg-transparent text-xl font-bold text-stone-100 focus:outline-none sm:text-2xl"
                />
                <div className="text-[11px] text-stone-400">
                  Klicke auf das Logo links, um ein eigenes Bier-Etikett / Bild hochzuladen
                </div>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div>
                <label className="text-[11px] text-stone-400">BJCP Bierstil</label>
                <select
                  value={recipe.styleId}
                  onChange={(e) => {
                    const st = BJCP_STYLES.find((s) => s.id === e.target.value);
                    update({ styleId: e.target.value, styleName: st?.name ?? recipe.styleName });
                  }}
                  className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-1.5 text-xs text-stone-100"
                >
                  {BJCP_STYLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} – {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-stone-400">Ausschlagwürze (L)</label>
                <div className="mt-1 flex gap-1">
                  <input
                    type="number"
                    step="0.5"
                    value={recipe.batchSizeL}
                    onChange={(e) => update({ batchSizeL: Number(e.target.value) })}
                    className="w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-1.5 text-xs text-stone-100"
                  />
                  <button
                    onClick={() => scaleToVolume(equipment.batchVolumeL)}
                    title={`Zutaten proportional auf ${equipment.batchVolumeL} L skalieren`}
                    className="shrink-0 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 text-[10px] font-medium text-amber-300 hover:bg-amber-500/20"
                  >
                    → {equipment.batchVolumeL}L
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="text-[11px] text-stone-400">SHA (%)</label>
                  <input
                    type="number"
                    value={recipe.efficiencyPercent}
                    onChange={(e) => update({ efficiencyPercent: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2 py-1.5 text-xs text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-stone-400">Kochzeit</label>
                  <input
                    type="number"
                    value={recipe.boilTimeMin}
                    onChange={(e) => update({ boilTimeMin: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2 py-1.5 text-xs text-stone-100"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Active Kettle Water & Anti-Boilover Summary Box */}
          <div className="glass-inset rounded-2xl border-amber-500/20 p-3.5 text-xs space-y-2.5">
            <div className="flex items-center justify-between font-semibold text-amber-300">
              <span className="truncate">{equipment.name}</span>
              <span className="metric-num shrink-0">{g30.totalWaterL.toFixed(1)} L ges.</span>
            </div>

            <div className="grid grid-cols-2 gap-y-1 text-zinc-300">
              <span className="text-zinc-400">Hauptguss:</span>
              <span className="metric-num text-right font-semibold">{g30.mashWaterL.toFixed(1)} L</span>
              <span className="text-zinc-400">Nachguss:</span>
              <span className="metric-num text-right font-semibold">{g30.spargeWaterL.toFixed(1)} L</span>
              <span className="text-zinc-400">Einmaischen:</span>
              <span className="metric-num text-right font-semibold text-amber-300">{g30.strikeTempC.toFixed(1)} °C</span>
              <span className="text-zinc-400">Pfannevoll:</span>
              <span className={`metric-num text-right font-bold ${g30.isOverBoilLimit ? 'text-rose-400' : 'text-emerald-400'}`}>
                {g30.preBoilVolumeL.toFixed(1)} / {g30.maxSafePreBoilL.toFixed(1)} L
              </span>
              <span className="text-zinc-400">Überkoch-Platz:</span>
              <span className={`metric-num text-right font-semibold ${g30.isOverBoilLimit ? 'text-rose-400' : 'text-sky-300'}`}>
                {g30.boilHeadroomRemainingL >= 0
                  ? `+${g30.boilHeadroomRemainingL.toFixed(1)} L Freibord`
                  : `${g30.boilHeadroomRemainingL.toFixed(1)} L ÜBERLAUF!`}
              </span>
            </div>

            {/* Recipe Water Profile Selection + Direct Jump to Water Tab */}
            <div className="border-t border-white/[0.08] pt-2.5 space-y-1.5">
              <label className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                <Droplets className="h-3 w-3" /> Ziel-Wasserprofil
              </label>
              <div className="flex gap-1.5">
                <select
                  value={recipe.waterTargetProfileId || 'helles'}
                  onChange={(e) => update({ waterTargetProfileId: e.target.value })}
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-100"
                >
                  {TARGET_WATER_PROFILES.map((wp) => (
                    <option key={wp.id} value={wp.id}>
                      {wp.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onOpenWater}
                  className="shrink-0 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-[10px] font-bold text-sky-300 hover:bg-sky-500/25"
                  title="Brausalze & Milchsäure im Wasser-Tab berechnen"
                >
                  Salze →
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Dedicated Anti-Boilover & Kettle Scaler Bar */}
        <div
          className={`mt-4 rounded-2xl border p-4 text-xs ${
            g30.warnings.length > 0
              ? 'border-rose-500/40 bg-rose-500/10'
              : 'border-emerald-500/25 bg-emerald-500/[0.06]'
          }`}
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-white">
                {g30.warnings.length > 0 ? (
                  <>
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                    <span className="text-rose-200">
                      Überkoch- / Kessel-Skalierer ({equipment.name})
                    </span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span className="text-emerald-200">
                      Kessel-Check OK – kein Überkochen im {equipment.name}
                    </span>
                  </>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
                {[
                  {
                    label: 'Pfannevoll (Überkochschutz)',
                    val: g30.preBoilVolumeL,
                    max: g30.maxSafePreBoilL,
                    unit: 'L',
                    over: g30.isOverBoilLimit,
                  },
                  {
                    label: 'Maischevolumen',
                    val: g30.mashVolumeWithGrainL,
                    max: g30.maxSafeMashL,
                    unit: 'L',
                    over: g30.isOverMashLimit,
                  },
                  {
                    label: 'Malzrohr-Limit',
                    val: g30.grainKg,
                    max: equipment.maxGrainBillKg,
                    unit: 'kg',
                    over: g30.isOverGrainLimit,
                  },
                ].map((bar) => {
                  const pct = Math.min(100, Math.max(0, (bar.val / Math.max(0.1, bar.max)) * 100));
                  return (
                    <div key={bar.label} className="rounded-xl bg-zinc-950/65 px-2.5 py-2">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-zinc-400">{bar.label}</span>
                        <span className={`metric-num font-bold ${bar.over ? 'text-rose-400' : 'text-emerald-300'}`}>
                          {bar.val.toFixed(1)} / {bar.max.toFixed(1)} {bar.unit}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            bar.over
                              ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                              : pct > 85
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 1-Click Safe Scaler + Quick Target Liters */}
            <div className="flex flex-col gap-2 lg:items-end">
              {g30.warnings.length > 0 && (
                <button
                  type="button"
                  onClick={() => scaleToVolume(g30.recommendedSafeBatchL, true)}
                  className="btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                >
                  <Flame className="h-3.5 w-3.5" />
                  Sicher skalieren → {g30.recommendedSafeBatchL.toFixed(1)} L (Kein Überkochen!)
                </button>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-zinc-400">Skalieren auf:</span>
                {[8, 10, 15, 20, 23].map((vol) => (
                  <button
                    key={vol}
                    type="button"
                    onClick={() => scaleToVolume(vol)}
                    className={`metric-num rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                      Math.abs(recipe.batchSizeL - vol) < 0.25
                        ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                        : 'border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-amber-400/50'
                    }`}
                  >
                    {vol} L
                  </button>
                ))}
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.5"
                    min="2"
                    max="60"
                    value={customScaleL}
                    onChange={(e) => setCustomScaleL(e.target.value)}
                    className="metric-num w-14 rounded-lg border border-white/15 bg-zinc-950/80 px-1.5 py-1 text-right text-[11px] text-white"
                  />
                  <button
                    type="button"
                    onClick={() => scaleToVolume(Number(customScaleL))}
                    className="rounded-lg bg-white/10 px-2 py-1 text-[10px] font-semibold text-white hover:bg-white/20"
                  >
                    L anwenden
                  </button>
                </div>
              </div>
            </div>
          </div>

          {g30.warnings.length > 0 && (
            <div className="mt-2.5 space-y-1 border-t border-rose-500/20 pt-2 text-[11px] text-rose-200">
              {g30.warnings.map((w, idx) => (
                <div key={idx}>• {w}</div>
              ))}
            </div>
          )}
        </div>

        {/* BJCP Range Gauges */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
          <StyleBar label="Stammwürze (OG)" value={metrics.ogPlato} min={sgToPlato(bjcp.ogMin)} max={sgToPlato(bjcp.ogMax)} unit="°P" />
          <StyleBar label="Restextrakt (FG)" value={metrics.fgPlato} min={sgToPlato(bjcp.fgMin)} max={sgToPlato(bjcp.fgMax)} unit="°P" />
          <StyleBar label="Alkohol (ABV)" value={metrics.abv} min={bjcp.abvMin} max={bjcp.abvMax} unit="%" />
          <StyleBar label="Bittere (IBU)" value={metrics.ibu} min={bjcp.ibuMin} max={bjcp.ibuMax} unit="IBU" decimals={0} />
          <StyleBar label="Farbe (EBC)" value={metrics.ebc} min={bjcp.ebcMin} max={bjcp.ebcMax} unit="EBC" decimals={0} />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-4 text-[11px] text-stone-400">
          <span>OG: <strong className="text-stone-200">{metrics.ogSg.toFixed(3)} SG</strong></span>
          <span>FG: <strong className="text-stone-200">{metrics.fgSg.toFixed(3)} SG</strong></span>
          <span>BU:GU: <strong className="text-stone-200">{metrics.buGuRatio.toFixed(2)}</strong></span>
          <span>sEVG: <strong className="text-stone-200">{Math.round(metrics.apparentAttenuation)}%</strong></span>
          <span>Energie: <strong className="text-stone-200">~{metrics.caloriesPer500ml} kcal / 0,5L</strong></span>
        </div>
      </div>

      {/* Fermentables & Hops */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Fermentables */}
        <div className="glass-card rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-100">
              Schüttung / Malze ({totalGrain.toFixed(2)} kg)
            </h3>
            <button
              onClick={() =>
                update({
                  fermentables: [
                    ...recipe.fermentables,
                    { id: uid('f'), name: 'Pilsner Malz', amountKg: 0.5, ebc: 4, yieldPercent: 80, type: 'Basismalz' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/25"
            >
              <Plus className="h-3.5 w-3.5" /> Malz
            </button>
          </div>
          <div className="space-y-2">
            {recipe.fermentables.map((f) => {
              const pct = totalGrain > 0 ? (f.amountKg / totalGrain) * 100 : 0;
              return (
                <div key={f.id} className="grid grid-cols-12 items-center gap-1.5 rounded-xl bg-[#14110f] p-2 text-xs">
                  <input
                    value={f.name}
                    onChange={(e) =>
                      update({
                        fermentables: recipe.fermentables.map((x) =>
                          x.id === f.id ? { ...x, name: e.target.value } : x
                        ),
                      })
                    }
                    className="col-span-5 rounded border border-stone-800 bg-stone-900 px-2 py-1 text-stone-100"
                  />
                  <div className="col-span-2 flex items-center gap-1">
                    <input
                      type="number"
                      step="0.05"
                      value={f.amountKg}
                      onChange={(e) =>
                        update({
                          fermentables: recipe.fermentables.map((x) =>
                            x.id === f.id ? { ...x, amountKg: Number(e.target.value) } : x
                          ),
                        })
                      }
                      className="w-full rounded border border-stone-800 bg-stone-900 px-1.5 py-1 text-right text-stone-100"
                    />
                    <span className="text-[10px] text-stone-500">kg</span>
                  </div>
                  <div className="col-span-2 flex items-center gap-1">
                    <input
                      type="number"
                      value={f.ebc}
                      onChange={(e) =>
                        update({
                          fermentables: recipe.fermentables.map((x) =>
                            x.id === f.id ? { ...x, ebc: Number(e.target.value) } : x
                          ),
                        })
                      }
                      className="w-full rounded border border-stone-800 bg-stone-900 px-1.5 py-1 text-right text-stone-100"
                    />
                    <span className="text-[10px] text-stone-500">EBC</span>
                  </div>
                  <div className="col-span-2 text-right font-medium text-amber-300">{pct.toFixed(1)}%</div>
                  <button
                    onClick={() => update({ fermentables: recipe.fermentables.filter((x) => x.id !== f.id) })}
                    className="col-span-1 flex justify-end text-stone-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hops */}
        <div className="glass-card rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-100">
              Hopfengaben ({Math.round(metrics.totalHopsGrams)} g)
            </h3>
            <button
              onClick={() =>
                update({
                  hops: [
                    ...recipe.hops,
                    { id: uid('h'), name: 'Citra', amountGrams: 30, alphaAcid: 12.5, timeMinutes: 20, use: 'Whirlpool', form: 'Pellet', whirlpoolTempC: 76 },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
            >
              <Plus className="h-3.5 w-3.5" /> Hopfen
            </button>
          </div>
          <div className="space-y-2">
            {recipe.hops.map((h) => (
              <div key={h.id} className="space-y-1.5 rounded-xl bg-[#14110f] p-2 text-xs">
                <div className="grid grid-cols-12 items-center gap-1.5">
                  <input
                    value={h.name}
                    onChange={(e) =>
                      update({ hops: recipe.hops.map((x) => (x.id === h.id ? { ...x, name: e.target.value } : x)) })
                    }
                    className="col-span-4 rounded border border-stone-800 bg-stone-900 px-2 py-1 text-stone-100"
                  />
                  <div className="col-span-2 flex items-center gap-0.5">
                    <input
                      type="number"
                      value={h.amountGrams}
                      onChange={(e) =>
                        update({
                          hops: recipe.hops.map((x) =>
                            x.id === h.id ? { ...x, amountGrams: Number(e.target.value) } : x
                          ),
                        })
                      }
                      className="w-full rounded border border-stone-800 bg-stone-900 px-1 py-1 text-right text-stone-100"
                    />
                    <span className="text-[10px] text-stone-500">g</span>
                  </div>
                  <div className="col-span-2 flex items-center gap-0.5">
                    <input
                      type="number"
                      step="0.1"
                      value={h.alphaAcid}
                      onChange={(e) =>
                        update({
                          hops: recipe.hops.map((x) =>
                            x.id === h.id ? { ...x, alphaAcid: Number(e.target.value) } : x
                          ),
                        })
                      }
                      className="w-full rounded border border-stone-800 bg-stone-900 px-1 py-1 text-right text-stone-100"
                    />
                    <span className="text-[10px] text-stone-500">%</span>
                  </div>
                  <select
                    value={h.use}
                    onChange={(e) => {
                      const nextUse = e.target.value as HopUse;
                      update({
                        hops: recipe.hops.map((x) =>
                          x.id === h.id
                            ? {
                                ...x,
                                use: nextUse,
                                whirlpoolTempC: nextUse === 'Whirlpool' ? (x.whirlpoolTempC ?? 78) : undefined,
                              }
                            : x
                        ),
                      });
                    }}
                    className="col-span-2 rounded border border-stone-800 bg-stone-900 px-1 py-1 text-[11px] text-stone-200"
                  >
                    <option value="Vorderwürze">VWH</option>
                    <option value="Kochen">Kochen</option>
                    <option value="Whirlpool">Whirlp.</option>
                    <option value="Stopfen">Stopfen</option>
                  </select>
                  <div className="col-span-1">
                    <input
                      type="number"
                      value={h.timeMinutes}
                      title={h.use === 'Stopfen' ? 'Tage' : 'Minuten'}
                      onChange={(e) =>
                        update({
                          hops: recipe.hops.map((x) =>
                            x.id === h.id ? { ...x, timeMinutes: Number(e.target.value) } : x
                          ),
                        })
                      }
                      className="w-full rounded border border-stone-800 bg-stone-900 px-1 py-1 text-right text-stone-100"
                    />
                  </div>
                  <button
                    onClick={() => update({ hops: recipe.hops.filter((x) => x.id !== h.id) })}
                    className="col-span-1 flex justify-end text-stone-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {h.use === 'Whirlpool' && (
                  <div className="flex items-center justify-end gap-1.5 pr-6 text-[11px] text-amber-300/90">
                    <span className="text-stone-400">Whirlpool-Temperatur:</span>
                    <input
                      type="number"
                      min={20}
                      max={100}
                      step="1"
                      value={h.whirlpoolTempC ?? 80}
                      onChange={(e) =>
                        update({
                          hops: recipe.hops.map((x) =>
                            x.id === h.id ? { ...x, whirlpoolTempC: Number(e.target.value) } : x
                          ),
                        })
                      }
                      className="w-16 rounded border border-amber-500/35 bg-stone-900 px-1.5 py-0.5 text-right font-mono text-amber-200"
                    />
                    <span className="text-stone-400">°C</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mash Steps & Yeast */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Mash Steps */}
        <div className="glass-card rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-100">Maischplan (Grainfather G30 Rasten)</h3>
            <button
              onClick={() =>
                update({
                  mashSteps: [...recipe.mashSteps, { id: uid('m'), name: 'Rast', tempC: 67, durationMin: 30 }],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300"
            >
              <Plus className="h-3.5 w-3.5" /> Rast
            </button>
          </div>
          <div className="space-y-2">
            {recipe.mashSteps.map((s) => (
              <div key={s.id} className="grid grid-cols-12 items-center gap-1.5 rounded-xl bg-[#14110f] p-2 text-xs">
                <input
                  value={s.name}
                  onChange={(e) =>
                    update({ mashSteps: recipe.mashSteps.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)) })
                  }
                  className="col-span-6 rounded border border-stone-800 bg-stone-900 px-2 py-1 text-stone-100"
                />
                <div className="col-span-2 flex items-center gap-1">
                  <input
                    type="number"
                    value={s.tempC}
                    onChange={(e) =>
                      update({ mashSteps: recipe.mashSteps.map((x) => (x.id === s.id ? { ...x, tempC: Number(e.target.value) } : x)) })
                    }
                    className="w-full rounded border border-stone-800 bg-stone-900 px-1.5 py-1 text-right text-stone-100"
                  />
                  <span className="text-[10px] text-stone-500">°C</span>
                </div>
                <div className="col-span-3 flex items-center gap-1">
                  <input
                    type="number"
                    value={s.durationMin}
                    onChange={(e) =>
                      update({ mashSteps: recipe.mashSteps.map((x) => (x.id === s.id ? { ...x, durationMin: Number(e.target.value) } : x)) })
                    }
                    className="w-full rounded border border-stone-800 bg-stone-900 px-1.5 py-1 text-right text-stone-100"
                  />
                  <span className="text-[10px] text-stone-500">min</span>
                </div>
                <button
                  onClick={() => update({ mashSteps: recipe.mashSteps.filter((x) => x.id !== s.id) })}
                  className="col-span-1 flex justify-end text-stone-500 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Yeast & Notes */}
        <div className="glass-card space-y-4 rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-100">Hefe & Gärung</h3>
            <button
              onClick={() =>
                update({
                  yeasts: [
                    ...recipe.yeasts,
                    { id: uid('y'), name: 'Lallemand Verdant IPA', lab: 'Lallemand', attenuation: 78, amount: '1 Päckchen', tempMinC: 18, tempMaxC: 23, type: 'Obergärig' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-300"
            >
              <Plus className="h-3.5 w-3.5" /> Hefe
            </button>
          </div>
          <div className="space-y-2">
            {recipe.yeasts.map((y) => (
              <div key={y.id} className="grid grid-cols-12 items-center gap-1.5 rounded-xl bg-[#14110f] p-2 text-xs">
                <input
                  value={y.name}
                  onChange={(e) =>
                    update({ yeasts: recipe.yeasts.map((x) => (x.id === y.id ? { ...x, name: e.target.value } : x)) })
                  }
                  className="col-span-5 rounded border border-stone-800 bg-stone-900 px-2 py-1 text-stone-100"
                />
                <input
                  value={y.amount}
                  onChange={(e) =>
                    update({ yeasts: recipe.yeasts.map((x) => (x.id === y.id ? { ...x, amount: e.target.value } : x)) })
                  }
                  className="col-span-3 rounded border border-stone-800 bg-stone-900 px-2 py-1 text-stone-100"
                />
                <div className="col-span-3 flex items-center gap-1">
                  <input
                    type="number"
                    value={y.attenuation}
                    onChange={(e) =>
                      update({ yeasts: recipe.yeasts.map((x) => (x.id === y.id ? { ...x, attenuation: Number(e.target.value) } : x)) })
                    }
                    className="w-full rounded border border-stone-800 bg-stone-900 px-1.5 py-1 text-right text-stone-100"
                  />
                  <span className="text-[10px] text-stone-500">%EVG</span>
                </div>
                <button
                  onClick={() => update({ yeasts: recipe.yeasts.filter((x) => x.id !== y.id) })}
                  className="col-span-1 flex justify-end text-stone-500 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-stone-400">Gärtemperatur (°C)</label>
              <input
                type="number"
                value={recipe.fermentationTempC}
                onChange={(e) => update({ fermentationTempC: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-1.5 text-stone-100"
              />
            </div>
            <div>
              <label className="text-stone-400">Ziel-Karbonisierung (g/L CO₂)</label>
              <input
                type="number"
                step="0.1"
                value={recipe.carbonationGL}
                onChange={(e) => update({ carbonationGL: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-[#14110f] px-2.5 py-1.5 text-stone-100"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-stone-400">Braunotizen & G30-Tipps</label>
            <textarea
              rows={3}
              value={recipe.notes}
              onChange={(e) => update({ notes: e.target.value })}
              placeholder="Notizen zum Maischen, Läutern, Whirlpool oder Stopfen..."
              className="mt-1 w-full rounded-xl border border-stone-800 bg-[#14110f] p-2.5 text-xs text-stone-200 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Miscs: Fruit Purees, Spices, Salts, Rice Hulls */}
      <div className="glass-card rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-100">
            Zusätze, Fruchtpürees &amp; Gewürze ({recipe.miscs.length})
          </h3>
          <button
            onClick={() =>
              update({
                miscs: [
                  ...recipe.miscs,
                  { id: uid('mi'), name: 'Fruchtpüree / Gewürz', amount: '1,0 kg', use: 'Gärung', time: 'Nach Hauptgärung' },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/25"
          >
            <Plus className="h-3.5 w-3.5" /> Zusatz / Frucht
          </button>
        </div>
        {recipe.miscs.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Keine Zusätze hinterlegt (z. B. Fruchtpüree, Meersalz, Vanille, Koriander, Reisspelzen oder Irish Moss).
          </p>
        ) : (
          <div className="space-y-2">
            {recipe.miscs.map((mi) => (
              <div key={mi.id} className="grid grid-cols-12 items-center gap-1.5 rounded-xl bg-zinc-950/75 p-2 text-xs">
                <input
                  value={mi.name}
                  onChange={(e) =>
                    update({
                      miscs: recipe.miscs.map((x) => (x.id === mi.id ? { ...x, name: e.target.value } : x)),
                    })
                  }
                  className="col-span-4 rounded border border-white/10 bg-zinc-900 px-2 py-1 text-zinc-100"
                />
                <input
                  value={mi.amount}
                  onChange={(e) =>
                    update({
                      miscs: recipe.miscs.map((x) => (x.id === mi.id ? { ...x, amount: e.target.value } : x)),
                    })
                  }
                  className="col-span-2 rounded border border-white/10 bg-zinc-900 px-2 py-1 text-zinc-100"
                />
                <select
                  value={mi.use}
                  onChange={(e) =>
                    update({
                      miscs: recipe.miscs.map((x) =>
                        x.id === mi.id ? { ...x, use: e.target.value as 'Maische' | 'Kochen' | 'Gärung' | 'Abfüllung' } : x
                      ),
                    })
                  }
                  className="col-span-2 rounded border border-white/10 bg-zinc-900 px-1.5 py-1 text-zinc-200"
                >
                  <option value="Maische">Maische</option>
                  <option value="Kochen">Kochen</option>
                  <option value="Gärung">Gärung</option>
                  <option value="Abfüllung">Abfüllung</option>
                </select>
                <input
                  value={mi.time}
                  onChange={(e) =>
                    update({
                      miscs: recipe.miscs.map((x) => (x.id === mi.id ? { ...x, time: e.target.value } : x)),
                    })
                  }
                  className="col-span-3 rounded border border-white/10 bg-zinc-900 px-2 py-1 text-zinc-300"
                />
                <button
                  onClick={() => update({ miscs: recipe.miscs.filter((x) => x.id !== mi.id) })}
                  className="col-span-1 flex justify-end text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
