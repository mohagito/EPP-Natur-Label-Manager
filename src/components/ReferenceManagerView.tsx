import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  ArrowUpRight,
  Check,
  Pencil,
  X,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-react';
import { ReferenceItem } from '../types';
import { DEFAULT_PROJECTS, getOrderedProjects } from '../data/defaultReferences';
import { importProjectCatalogExcel } from '../utils/excelImport';

interface ReferenceManagerViewProps {
  references: ReferenceItem[];
  unitLabel: string;
  selectedRefId: string;
  onUpdateQuantity: (id: string, quantity: number | null) => void;
  onUpdateReferenceName: (id: string, name: string, category: string) => void;
  onAddReference: (name: string, quantity: number | null, category: string) => void;
  onDeleteReference: (id: string) => void;
  onUploadCatalog: (references: ReferenceItem[]) => void;
  onSelectAndPreview: (id: string) => void;
}

export const ReferenceManagerView: React.FC<ReferenceManagerViewProps> = ({
  references,
  unitLabel,
  selectedRefId,
  onUpdateQuantity,
  onUpdateReferenceName,
  onAddReference,
  onDeleteReference,
  onUploadCatalog,
  onSelectAndPreview,
}) => {
  const [search, setSearch] = useState('');
  const [selectedProject, setSelectedProject] = useState<string>('ALL');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newQty, setNewQty] = useState('');
  const [newCategory, setNewCategory] = useState<string>('POMOS');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const qtyInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const catalogInputRef = useRef<HTMLInputElement | null>(null);

  const projects = useMemo(() => getOrderedProjects(references), [references]);

  const effectiveProject =
    selectedProject === 'ALL' || projects.includes(selectedProject)
      ? selectedProject
      : 'ALL';

  const projectOptions = useMemo(() => {
    const merged = new Set<string>([...DEFAULT_PROJECTS, ...projects, 'OTHER']);
    return Array.from(merged);
  }, [projects]);

  const projectCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of references) {
      const proj = (item.category ?? 'OTHER').trim() || 'OTHER';
      counts[proj] = (counts[proj] ?? 0) + 1;
    }
    return counts;
  }, [references]);

  const filtered = useMemo(() => {
    const byProject =
      effectiveProject === 'ALL'
        ? references
        : references.filter(
            (item) => ((item.category ?? 'OTHER').trim() || 'OTHER') === effectiveProject
          );

    const q = search.trim().toLowerCase();
    if (!q) return byProject;
    return byProject.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.category ?? '').toLowerCase().includes(q)
    );
  }, [references, effectiveProject, search]);

  const flashNotice = (msg: string) => {
    setSaveNotice(msg);
    window.setTimeout(() => setSaveNotice(null), 3500);
  };

  const handleCatalogFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      const result = await importProjectCatalogExcel(file);
      onUploadCatalog(result.references);
      setSelectedProject('ALL');
      setSearch('');
      flashNotice(
        `Loaded ${result.references.length} references across ${result.projects.length} ${
          result.projects.length === 1 ? 'project' : 'projects'
        }`
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not import projects from this Excel file.'
      );
    } finally {
      setIsUploading(false);
    }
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

  const handleToggleAddForm = () => {
    if (!showAddForm) {
      setNewCategory(effectiveProject !== 'ALL' ? effectiveProject : projects[0] ?? 'POMOS');
    }
    setShowAddForm((prev) => !prev);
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
      {/* Hidden Master Projects Excel Input */}
      <input
        ref={catalogInputRef}
        type="file"
        accept=".xlsx,.csv"
        onChange={handleCatalogFileChange}
        aria-label="Upload projects Excel file"
        className="hidden"
      />

      {/* Clean Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Reference Quantities
          </h1>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {references.length} refs · {projects.length} projects
          </span>
          {saveNotice && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium">
              <Check className="w-3.5 h-3.5" />
              {saveNotice}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => catalogInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>{isUploading ? 'Loading Excel...' : 'Upload Projects Excel (.xlsx)'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleAddForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Reference</span>
          </button>
        </div>
      </div>

      {/* Upload Error Banner */}
      {uploadError && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-red-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            aria-label="Dismiss error"
            className="text-red-600 hover:text-red-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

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
              Project
            </label>
            <select
              id="new-ref-cat"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:bg-white focus:border-blue-600"
            >
              {projectOptions.map((proj) => (
                <option key={proj} value={proj}>
                  {proj}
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

      {/* Project Filter Tabs + Search Row */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter references by project">
          <button
            type="button"
            role="tab"
            aria-selected={effectiveProject === 'ALL'}
            onClick={() => setSelectedProject('ALL')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              effectiveProject === 'ALL'
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            All Projects{' '}
            <span className="opacity-75 font-mono tabular-nums">{references.length}</span>
          </button>

          {projects.map((proj) => {
            const isActive = effectiveProject === proj;
            const count = projectCounts[proj] ?? 0;
            return (
              <button
                key={proj}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedProject(proj)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {proj} <span className="opacity-75 font-mono tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="relative max-w-md w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                effectiveProject === 'ALL'
                  ? 'Search references across all projects...'
                  : `Search within ${effectiveProject}...`
              }
              className="w-full h-9 pl-9 pr-8 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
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

          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Showing {filtered.length} of{' '}
            {effectiveProject === 'ALL' ? references.length : projectCounts[effectiveProject] ?? 0}
          </span>
        </div>
      </div>

      {/* High-Density Spreadsheet Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-2.5 pl-4 pr-2 w-12 font-mono">#</th>
                <th className="py-2.5 px-3">Reference</th>
                <th className="py-2.5 px-3 w-36 hidden md:table-cell">Project</th>
                <th className="py-2.5 px-3 w-44">Quantity ({unitLabel})</th>
                <th className="py-2.5 pl-3 pr-4 w-44 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                    No references match this filter.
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
                              {projectOptions.map((proj) => (
                                <option key={proj} value={proj}>
                                  {proj}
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

                      <td className="py-2 px-3 text-xs font-medium text-slate-600 hidden md:table-cell">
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
          Tip: Upload a single Excel workbook (.xlsx) with one sheet tab per project (or a PROJECT column) to update all projects and references at once.
        </div>
      </div>
    </div>
  );
};
