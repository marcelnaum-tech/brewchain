import React, { useState } from 'react';
import { AlertTriangle, Minus, Package, Plus, Trash2 } from 'lucide-react';
import { InventoryCategory, InventoryItem } from '../types/brewing';

interface InventoryViewProps {
  items: InventoryItem[];
  onUpdateItems: (items: InventoryItem[]) => void;
}

const CATEGORIES: ('Alle' | InventoryCategory)[] = ['Alle', 'Malz', 'Hopfen', 'Hefe', 'Sonstiges'];

export const InventoryView: React.FC<InventoryViewProps> = ({ items, onUpdateItems }) => {
  const [cat, setCat] = useState<'Alle' | InventoryCategory>('Alle');
  const [name, setName] = useState('');
  const [newCat, setNewCat] = useState<InventoryCategory>('Malz');
  const [amount, setAmount] = useState('5');
  const [unit, setUnit] = useState<InventoryItem['unit']>('kg');
  const [minThreshold, setMinThreshold] = useState('1');

  const filtered = cat === 'Alle' ? items : items.filter((i) => i.category === cat);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: InventoryItem = {
      id: `inv-${Date.now()}`,
      name: name.trim(),
      category: newCat,
      amount: Number(amount) || 0,
      unit,
      minThreshold: Number(minThreshold) || 0,
    };
    onUpdateItems([item, ...items]);
    setName('');
  };

  const adjustAmount = (id: string, delta: number) => {
    onUpdateItems(
      items.map((item) => {
        if (item.id !== id) return item;
        const step = item.unit === 'kg' ? 0.5 : item.unit === 'g' || item.unit === 'ml' ? 25 : 1;
        return { ...item, amount: Math.max(0, Math.round((item.amount + delta * step) * 100) / 100) };
      })
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-stone-100 sm:text-2xl">Zutatenlager</h1>
        <p className="text-xs text-stone-400">
          Behalte Malz, Hopfen, Hefe & Brausalze im Blick – mit automatischer Abbuchung am Brautag
        </p>
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleAdd}
        className="glass-card grid gap-2.5 rounded-3xl p-4 sm:grid-cols-12"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Neue Zutat (z. B. Citra Pellets, Pilsner Malz...)"
          className="rounded-xl border border-stone-700 bg-[#14110f] px-3 py-2 text-xs text-stone-100 sm:col-span-4"
        />
        <select
          value={newCat}
          onChange={(e) => {
            const c = e.target.value as InventoryCategory;
            setNewCat(c);
            setUnit(c === 'Malz' ? 'kg' : c === 'Hopfen' ? 'g' : c === 'Hefe' ? 'Päckchen' : 'g');
          }}
          className="rounded-xl border border-stone-700 bg-[#14110f] px-2.5 py-2 text-xs text-stone-100 sm:col-span-2"
        >
          <option value="Malz">Malz</option>
          <option value="Hopfen">Hopfen</option>
          <option value="Hefe">Hefe</option>
          <option value="Sonstiges">Sonstiges</option>
        </select>
        <input
          type="number"
          step="0.1"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Menge"
          className="rounded-xl border border-stone-700 bg-[#14110f] px-2.5 py-2 text-xs text-stone-100 sm:col-span-2"
        />
        <select
          value={unit}
          onChange={(e) => setUnit(e.target.value as InventoryItem['unit'])}
          className="rounded-xl border border-stone-700 bg-[#14110f] px-2.5 py-2 text-xs text-stone-100 sm:col-span-2"
        >
          <option value="kg">kg</option>
          <option value="g">g</option>
          <option value="Päckchen">Päckchen</option>
          <option value="ml">ml</option>
          <option value="Stk">Stk</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-400 sm:col-span-2"
        >
          <Plus className="h-4 w-4" /> Hinzufügen
        </button>
      </form>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
              cat === c
                ? 'bg-amber-500 text-stone-950'
                : 'border border-stone-800 bg-[#1c1815] text-stone-400 hover:text-stone-100'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Inventory Grid */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => {
          const isLow = item.amount <= item.minThreshold;
          return (
            <div
              key={item.id}
              className={`glass-card glass-card-hover rounded-2xl p-4 ${
                isLow ? 'border-amber-400/40 bg-amber-500/10' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-amber-400" />
                    <span className="font-semibold text-stone-100">{item.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-400">
                    {item.category}
                    {item.alphaAcid ? ` · ${item.alphaAcid}% Alpha` : ''}
                    {item.ebc ? ` · ${item.ebc} EBC` : ''}
                    {item.harvestYear ? ` · Ernte ${item.harvestYear}` : ''}
                  </div>
                </div>
                <button
                  onClick={() => onUpdateItems(items.filter((x) => x.id !== item.id))}
                  className="text-stone-600 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <div>
                  <span className="text-xl font-bold text-stone-100">{item.amount}</span>
                  <span className="ml-1 text-xs text-stone-400">{item.unit}</span>
                  {isLow && (
                    <div className="mt-0.5 flex items-center gap-1 text-[10px] text-amber-400">
                      <AlertTriangle className="h-3 w-3" /> Nachbestellen (Min. {item.minThreshold} {item.unit})
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => adjustAmount(item.id, -1)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-700 bg-stone-800 text-stone-200 hover:bg-stone-700"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => adjustAmount(item.id, 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-700 bg-stone-800 text-stone-200 hover:bg-stone-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
