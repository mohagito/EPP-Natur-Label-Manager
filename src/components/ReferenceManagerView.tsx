import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  ArrowUpRight,
  Check,
  Pencil,
  X,
} from 'lucide-react';
import { ReferenceItem } from '../types';

interface ReferenceManagerViewProps {
  references: ReferenceItem[];
  unitLabel: string;
  selectedRefId: string;
  onUpdateQuantity: (id: string, quantity: number | null) => void;
  onUpdateReferenceName: (id: string, name: string, category: string) => void;
  onAddReference: (name: string, quantity: number | null, category: string) => void;
  onDeleteReference: (id: string) => void;
  onSelectAndPreview: (id: string) => void;
}

const FAMILY_OPTIONS = [
  'CLIO / CMFB',
  'CLIO / ANILLO',
  'BOULE / BOULET',
  'CODERAS',
  'CORPS / POMO',
  'GRIP / LEATHER',
  'COQUILLE',
  'SACO / SOUFF',
  'ZAFIRA / BUIK / EPSILON',
  'MERIVA / LOW ROOF',
  'OTHER',
];

export const ReferenceManagerView: React.FC<ReferenceManagerViewProps> = ({
  references,
  unitLabel,
  selectedRefId,
  onUpdateQuantity,
  onUpdateReferenceName,
  onAddReference,
  onDeleteReference,
  onSelectAndPreview,
}) => {
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newQty, setNewQty] = useState('');
  const [newCategory, setNewCategory] = useState('CORPS / POMO');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const qtyInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return references;
    return references.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.category ?? '').toLowerCase().includes(q)
    );
  }, [references, search]);

  const flashNotice = (msg: string) => {
    setSaveNotice(msg);
    window.setTimeout(() => setSaveNotice(null), 2000);
  };

  const handleQtyChange = (id: string, value: string) => {
    if (value.trim() === '') {
      onUpdateQuantity(id, null);
      return;
    }
    const num = parseInt(value, 10);
    if (!Number.isNaN(num) && num >= 0) {
      onUpdateQuantity(id, num);
      flashNotice('Quantity saved');
    }
  };

  const handleQtyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, rowIndex: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const nextItem = filtered[rowIndex + 1];
      if (nextItem) {
        qtyInputRefs.current[nextItem.id]?.focus();
        qtyInputRefs.current[nextItem.id]?.select();
      }
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const parsedQty = newQty.trim() === '' ? null : parseInt(newQty, 10);
    onAddReference(
      trimmed.toUpperCase(),
      parsedQty !== null && !Number.isNaN(parsedQty) && parsedQty > 0 ? parsedQty : null,
      newCategory
    );
    setNewName('');
    setNewQty('');
    setShowAddForm(false);
    flashNotice('Reference added');
  };

  const startEdit = (item: ReferenceItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditCategory(item.category ?? 'OTHER');
  };

  const commitEdit = (id: string) => {
    const trimmed = editName.trim();
    if (trimmed) {
      onUpdateReferenceName(id, trimmed, editCategory);
      flashNotice('Reference updated');
    }
    setEditingId(null);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-6 sm:py-8 space-y-5">
      {/* Clean Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Reference Quantities
          </h1>
          {saveNotice && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium">
              <Check className="w-3.5 h-3.5" />
              {saveNotice}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Reference</span>
          </button>
        </div>
      </div>

      {/* Add New Reference Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-[1fr_180px_140px_auto] gap-3 items-end"
        >
          <div>
            <label htmlFor="new-ref-name" className="block text-xs font-medium text-slate-700 mb-1">
              Reference Name / Code
            </label>
            <input
              id="new-ref-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. SF006108 BOULE ML 5C CUIR"
              className="w-full h-9 px-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
            />
          </div>
          <div>
            <label htmlFor="new-ref-cat" className="block text-xs font-medium text-slate-700 mb-1">
              Family
            </label>
            <select
              id="new-ref-cat"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:bg-white focus:border-blue-600"
            >
              {FAMILY_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="new-ref-qty" className="block text-xs font-medium text-slate-700 mb-1">
              Quantity ({unitLabel})
            </label>
            <input
              id="new-ref-qty"
              type="number"
              min={1}
              value={newQty}
              onChange={(e) => setNewQty(e.target.value)}
              placeholder="e.g. 25"
              className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="h-9 px-4 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-9 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search references..."
          className="w-full h-9 pl-9 pr-8 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* High-Density Spreadsheet Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-2.5 pl-4 pr-2 w-12 font-mono">#</th>
                <th className="py-2.5 px-3">Reference</th>
                <th className="py-2.5 px-3 w-40 hidden md:table-cell">Family</th>
                <th className="py-2.5 px-3 w-44">Quantity ({unitLabel})</th>
                <th className="py-2.5 pl-3 pr-4 w-44 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                    No references match this search.
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const isEditing = editingId === item.id;
                  const isCurrent = item.id === selectedRefId;
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isCurrent ? 'bg-blue-50/40' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-2 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400">
                        {String(idx + 1).padStart(2, '0')}
                      </td>

                      <td className="py-2 px-3">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitEdit(item.id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              autoFocus
                              className="flex-1 h-8 px-2 text-xs bg-white border border-blue-600 rounded text-slate-900 focus:outline-none"
                            />
                            <select
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value)}
                              className="h-8 px-2 text-xs bg-white border border-slate-300 rounded text-slate-800"
                            >
                              {FAMILY_OPTIONS.map((f) => (
                                <option key={f} value={f}>
                                  {f}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => commitEdit(item.id)}
                              className="h-8 px-2.5 text-xs font-medium bg-blue-700 text-white rounded hover:bg-blue-800 cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="h-8 px-2 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="text-xs font-medium text-slate-900 leading-snug">
                            {item.name}
                          </div>
                        )}
                      </td>

                      <td className="py-2 px-3 text-xs text-slate-500 hidden md:table-cell">
                        {item.category ?? 'OTHER'}
                      </td>

                      <td className="py-2 px-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            ref={(el) => {
                              qtyInputRefs.current[item.id] = el;
                            }}
                            type="number"
                            min={1}
                            step={1}
                            value={item.quantity ?? ''}
                            onChange={(e) => handleQtyChange(item.id, e.target.value)}
                            onKeyDown={(e) => handleQtyKeyDown(e, idx)}
                            placeholder="—"
                            aria-label={`Quantity for ${item.name}`}
                            className={`w-24 h-8 px-2.5 text-xs font-mono tabular-nums rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors ${
                              item.quantity !== null && item.quantity > 0
                                ? 'bg-white border-slate-300 text-slate-900 font-semibold focus:border-blue-600'
                                : 'bg-amber-50/60 border-amber-200 text-slate-900 placeholder:text-amber-500 focus:bg-white focus:border-blue-600'
                            }`}
                          />
                          <span className="text-[11px] font-mono text-slate-400">
                            {unitLabel}
                          </span>
                        </div>
                      </td>

                      <td className="py-2 pl-3 pr-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectAndPreview(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <span>Label</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label={`Edit ${item.name}`}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteReference(item.id)}
                            disabled={references.length <= 1}
                            aria-label={`Delete ${item.name}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-200 text-xs text-slate-500">
          Tip: Press <kbd className="font-mono text-slate-700">Enter</kbd> after typing a quantity to jump directly to the next reference row.
        </div>
      </div>
    </div>
  );
};
