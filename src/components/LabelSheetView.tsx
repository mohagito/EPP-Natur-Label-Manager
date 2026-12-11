import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  Download,
  Upload,
  Printer,
  AlertCircle,
  FileSpreadsheet,
  Layers,
  Check,
  Calendar,
} from 'lucide-react';
import { ImportedLabelRecord, ReferenceItem, SheetSettings } from '../types';
import { formatLabelDate, getOrderedProjects } from '../data/defaultReferences';
import {
  exportBatchStyledExcelWorkbook,
  exportStyledExcelWorkbook,
} from '../utils/excelExport';
import {
  exportBatchA4Pdf,
  exportSingleReferenceA4Pdf,
} from '../utils/pdfExport';
import {
  importExcelLabelFile,
  importProjectCatalogExcel,
  LABELS_PER_A4_PAGE,
  paginateLabels,
} from '../utils/excelImport';
import { LabelCard } from './LabelCard';

interface LabelSheetViewProps {
  references: ReferenceItem[];
  selectedRef: ReferenceItem;
  settings: SheetSettings;
  onSelectRef: (id: string) => void;
  onUpdateQuantity: (id: string, quantity: number | null) => void;
  onUpdateSettings: (patch: Partial<SheetSettings>) => void;
  onUploadCatalog: (references: ReferenceItem[]) => void;
}

interface RenderSlot {
  key: string;
  name: string;
  quantity: number | null;
  category?: string;
  lotNumberOverride?: string;
  dateDisplayOverride?: string;
  plantNameOverride?: string;
}

export const LabelSheetView: React.FC<LabelSheetViewProps> = ({
  references,
  selectedRef,
  settings,
  onSelectRef,
  onUpdateQuantity,
  onUpdateSettings,
  onUploadCatalog,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState<string>('ALL');
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isImportingExcel, setIsImportingExcel] = useState(false);
  const [isUploadingCatalog, setIsUploadingCatalog] = useState(false);
  const [catalogNotice, setCatalogNotice] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importedRecords, setImportedRecords] = useState<ImportedLabelRecord[] | null>(null);
  const [importedFileName, setImportedFileName] = useState<string>('');
  const [viewMode, setViewMode] = useState<'single' | 'batch'>('single');
  const [dateInputText, setDateInputText] = useState<string>(() =>
    formatLabelDate(settings.dateISO, 'DD/MM/YYYY')
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const catalogInputRef = useRef<HTMLInputElement | null>(null);
  const nativeDateInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDateInputText(formatLabelDate(settings.dateISO, 'DD/MM/YYYY'));
  }, [settings.dateISO]);

  const handleDateTextChange = (raw: string) => {
    setDateInputText(raw);
    const match = raw.trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (!match) return;
    const dayNum = parseInt(match[1], 10);
    const monthNum = parseInt(match[2], 10);
    const yearNum = parseInt(match[3], 10);
    if (monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31 || yearNum < 1900 || yearNum > 2100) {
      return;
    }
    const testDate = new Date(Date.UTC(yearNum, monthNum - 1, dayNum));
    if (
      testDate.getUTCFullYear() === yearNum &&
      testDate.getUTCMonth() === monthNum - 1 &&
      testDate.getUTCDate() === dayNum
    ) {
      const iso = `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      onUpdateSettings({ dateISO: iso, dateFormat: 'DD/MM/YYYY' });
    }
  };

  const handleDateTextBlur = () => {
    setDateInputText(formatLabelDate(settings.dateISO, 'DD/MM/YYYY'));
  };

  const handleOpenCalendarPicker = () => {
    const input = nativeDateInputRef.current;
    if (input && typeof input.showPicker === 'function') {
      try {
        input.showPicker();
      } catch {
        // Native browser date input click handles opening the picker
      }
    }
  };

  const projects = useMemo(() => getOrderedProjects(references), [references]);

  const effectiveProject =
    selectedProject === 'ALL' || projects.includes(selectedProject)
      ? selectedProject
      : 'ALL';

  const projectCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of references) {
      const proj = (item.category ?? 'OTHER').trim() || 'OTHER';
      counts[proj] = (counts[proj] ?? 0) + 1;
    }
    return counts;
  }, [references]);

  const filteredReferences = useMemo(() => {
    const byProject =
      effectiveProject === 'ALL'
        ? references
        : references.filter((item) => ((item.category ?? 'OTHER').trim() || 'OTHER') === effectiveProject);

    const q = searchQuery.trim().toLowerCase();
    if (!q) return byProject;
    return byProject.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.category ?? '').toLowerCase().includes(q)
    );
  }, [references, effectiveProject, searchQuery]);

  const handleSelectProject = (project: string) => {
    setSelectedProject(project);
    if (project !== 'ALL') {
      const currentProj = (selectedRef.category ?? 'OTHER').trim() || 'OTHER';
      if (currentProj !== project) {
        const firstInProject = references.find(
          (item) => ((item.category ?? 'OTHER').trim() || 'OTHER') === project
        );
        if (firstInProject) {
          onSelectRef(firstInProject.id);
          setViewMode('single');
        }
      }
    }
  };

  const handleCatalogFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError(null);
    setCatalogNotice(null);
    setIsUploadingCatalog(true);
    try {
      const result = await importProjectCatalogExcel(file);
      onUploadCatalog(result.references);
      setSelectedProject('ALL');
      setSearchQuery('');
      setViewMode('single');
      setCatalogNotice(
        `Loaded ${result.references.length} refs across ${result.projects.length} ${
          result.projects.length === 1 ? 'project' : 'projects'
        }`
      );
      window.setTimeout(() => setCatalogNotice(null), 5000);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Could not load project references from this Excel file.'
      );
    } finally {
      setIsUploadingCatalog(false);
    }
  };

  const handleQtyChange = (raw: string) => {
    if (raw.trim() === '') {
      onUpdateQuantity(selectedRef.id, null);
      return;
    }
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onUpdateQuantity(selectedRef.id, parsed);
    }
  };

  const handleSelectSidebarRef = (id: string) => {
    onSelectRef(id);
    setViewMode('single');
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError(null);
    setIsImportingExcel(true);
    try {
      const result = await importExcelLabelFile(file, references, settings);
      setImportedRecords(result.records);
      setImportedFileName(result.fileName);
      setViewMode('batch');
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Could not import this Excel file.'
      );
    } finally {
      setIsImportingExcel(false);
    }
  };

  const handleClearImport = () => {
    setImportedRecords(null);
    setImportedFileName('');
    setImportError(null);
    setViewMode('single');
  };

  const handleExportExcel = async () => {
    if (isExportingExcel) return;
    setIsExportingExcel(true);
    try {
      if (viewMode === 'batch' && importedRecords && importedRecords.length > 0) {
        await exportBatchStyledExcelWorkbook(importedRecords, settings, importedFileName);
      } else {
        await exportStyledExcelWorkbook(selectedRef, settings);
      }
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setImportError(null);
    setIsExportingPdf(true);
    try {
      if (viewMode === 'batch' && importedRecords && importedRecords.length > 0) {
        await exportBatchA4Pdf(importedRecords, settings, importedFileName);
      } else {
        await exportSingleReferenceA4Pdf(selectedRef, settings);
      }
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Could not generate A4 PDF.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const isBatchActive = viewMode === 'batch' && importedRecords !== null && importedRecords.length > 0;

  const pages: RenderSlot[][] = useMemo(() => {
    if (isBatchActive && importedRecords) {
      return paginateLabels(importedRecords, LABELS_PER_A4_PAGE).map((pageRecords) =>
        pageRecords.map((rec) => ({
          key: rec.id,
          name: rec.name,
          quantity: rec.quantity,
          category: rec.category,
          lotNumberOverride: rec.lotNumber,
          dateDisplayOverride: rec.dateDisplay,
          plantNameOverride: rec.plantName,
        }))
      );
    }

    // Single-reference mode: exact 8 identical labels (2 columns × 4 rows) on 1 A4 portrait sheet
    return [
      Array.from({ length: LABELS_PER_A4_PAGE }, (_, slotIndex) => ({
        key: `single-${selectedRef.id}-${slotIndex}`,
        name: selectedRef.name,
        quantity: selectedRef.quantity,
        category: selectedRef.category,
      })),
    ];
  }, [isBatchActive, importedRecords, selectedRef]);

  return (
    <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-57px)] lg:overflow-hidden print:block print:h-auto print:overflow-visible">
      {/* Left Sidebar: Project Filter, Reference Search & List */}
      <aside className="no-print w-full lg:w-[348px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:h-full">
        {/* Hidden Master Projects Excel Input */}
        <input
          ref={catalogInputRef}
          type="file"
          accept=".xlsx,.csv"
          onChange={handleCatalogFileChange}
          aria-label="Upload projects Excel catalog"
          className="hidden"
        />

        {/* Search + Project Filter Tabs */}
        <div className="p-3.5 border-b border-slate-200 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                effectiveProject === 'ALL'
                  ? 'Search all references...'
                  : `Search in ${effectiveProject}...`
              }
              aria-label="Search references"
              className="w-full h-9 pl-9 pr-8 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Project Filter Buttons */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold uppercase tracking-wide text-slate-600">
                Projects ({projects.length})
              </span>
              <span className="font-mono tabular-nums">
                {filteredReferences.length}{' '}
                {filteredReferences.length === 1 ? 'ref' : 'refs'}
              </span>
            </div>

            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter by project">
              <button
                type="button"
                role="tab"
                aria-selected={effectiveProject === 'ALL'}
                onClick={() => handleSelectProject('ALL')}
                className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                  effectiveProject === 'ALL'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                All <span className="opacity-75 font-mono tabular-nums">{references.length}</span>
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
                    onClick={() => handleSelectProject(proj)}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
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
          </div>
        </div>

        {/* Full-Height Scrollable Reference List */}
        <div
          className="flex-1 overflow-y-auto divide-y divide-slate-100 min-h-[220px] max-h-[340px] lg:max-h-none"
          role="listbox"
          aria-label="References"
        >
          {filteredReferences.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">No matching references</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedProject('ALL');
                }}
                className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
              >
                Show all projects
              </button>
            </div>
          ) : (
            filteredReferences.map((item) => {
              const isSelected = !isBatchActive && item.id === selectedRef.id;
              const hasQty = item.quantity !== null && item.quantity > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectSidebarRef(item.id)}
                  className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 text-blue-950'
                      : 'bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs leading-snug truncate ${
                        isSelected ? 'font-semibold text-blue-950' : 'font-medium text-slate-800'
                      }`}
                      title={item.name}
                    >
                      {item.name}
                    </div>
                    {effectiveProject === 'ALL' && item.category && (
                      <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wide mt-0.5">
                        {item.category}
                      </div>
                    )}
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums text-xs">
                    {hasQty ? (
                      <span
                        className={
                          isSelected ? 'font-semibold text-blue-700' : 'font-medium text-slate-700'
                        }
                      >
                        {item.quantity} {settings.unitLabel}
                      </span>
                    ) : (
                      <span className="text-amber-700 font-normal">Set qty</span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Sidebar Footer: Upload Master Multi-Project Excel Catalog */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/70 space-y-1.5">
          {catalogNotice && (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{catalogNotice}</span>
            </div>
          )}
          <button
            type="button"
            disabled={isUploadingCatalog}
            onClick={() => catalogInputRef.current?.click()}
            className="w-full inline-flex items-center justify-center gap-1.5 h-8.5 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>
              {isUploadingCatalog ? 'Loading Projects Excel...' : 'Upload Projects Excel (.xlsx)'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Viewport: Clean Action Bar + Exact A4 Portrait (210mm × 297mm) Print Preview */}
      <main className="flex-1 lg:h-full bg-slate-100/90 p-4 sm:p-6 overflow-y-auto print:bg-white print:p-0 print:overflow-visible">
        <div className="max-w-[900px] mx-auto space-y-4 print:max-w-none print:space-y-0">
          {/* Hidden Excel File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv"
            onChange={handleImportFileChange}
            aria-label="Import Excel file"
            className="hidden"
          />

          {/* Top Action Bar */}
          <div className="no-print flex flex-col gap-3">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <h1 className="text-base font-semibold text-slate-900 truncate min-w-0">
                {isBatchActive
                  ? `${importedFileName} (${importedRecords?.length ?? 0} labels · ${pages.length} A4 ${
                      pages.length === 1 ? 'page' : 'pages'
                    })`
                  : selectedRef.name}
              </h1>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <label className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 h-9 text-xs text-slate-500">
                  <span>Lote</span>
                  <input
                    type="text"
                    value={settings.lotNumber}
                    onChange={(e) => onUpdateSettings({ lotNumber: e.target.value })}
                    aria-label="Lote number"
                    className="w-14 font-mono tabular-nums text-slate-900 focus:outline-none"
                  />
                </label>

                <div className="relative inline-flex items-center h-9 bg-white border border-slate-200 rounded-lg focus-within:border-blue-600 transition-colors">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={dateInputText}
                    onChange={(e) => handleDateTextChange(e.target.value)}
                    onBlur={handleDateTextBlur}
                    placeholder="DD/MM/YYYY"
                    aria-label="Label date (day/month/year)"
                    className="w-[104px] h-full pl-2.5 pr-1 text-xs font-mono tabular-nums bg-transparent text-slate-900 focus:outline-none"
                  />
                  <div className="relative h-full w-8 inline-flex items-center justify-center text-slate-500 hover:text-slate-900">
                    <Calendar className="w-3.5 h-3.5 pointer-events-none" />
                    <input
                      ref={nativeDateInputRef}
                      type="date"
                      aria-label="Choose date from calendar"
                      value={settings.dateISO}
                      onClick={handleOpenCalendarPicker}
                      onChange={(e) => {
                        if (e.target.value) {
                          onUpdateSettings({
                            dateISO: e.target.value,
                            dateFormat: 'DD/MM/YYYY',
                          });
                        }
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isImportingExcel}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isImportingExcel ? 'Importing...' : 'Import Excel'}</span>
                </button>

                <button
                  type="button"
                  disabled={isExportingPdf}
                  onClick={handleExportPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isExportingPdf ? 'Generating PDF...' : 'Print / PDF (A4)'}</span>
                </button>

                <button
                  type="button"
                  disabled={isExportingExcel}
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExportingExcel ? 'Exporting...' : 'Export Excel (.xlsx)'}</span>
                </button>
              </div>
            </div>

            {/* Compact Batch Controls (only visible when a batch Excel file is imported) */}
            {importedRecords && importedRecords.length > 0 && (
              <div className="flex flex-wrap items-center justify-end gap-3 text-xs bg-white border border-slate-200 rounded-lg px-3.5 py-2">
                <button
                  type="button"
                  onClick={() =>
                    setViewMode((prev) => (prev === 'batch' ? 'single' : 'batch'))
                  }
                  className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>
                    {isBatchActive
                      ? 'Switch to Single Reference'
                      : `View Imported Batch (${importedRecords.length})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleClearImport}
                  className="text-slate-500 hover:text-red-600 font-medium cursor-pointer"
                >
                  Clear Import
                </button>
              </div>
            )}
          </div>

          {/* Import Error Banner */}
          {importError && (
            <div className="no-print bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-red-900">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{importError}</span>
              </div>
              <button
                type="button"
                onClick={() => setImportError(null)}
                aria-label="Dismiss error"
                className="text-red-600 hover:text-red-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Prompt Banner only in Single Mode if Selected Reference Has No Saved Quantity Yet */}
          {!isBatchActive && (selectedRef.quantity === null || selectedRef.quantity <= 0) && (
            <div className="no-print bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-amber-950">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Enter piece quantity once for this reference:</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="number"
                  min={1}
                  placeholder="Qty"
                  aria-label="Quick quantity input"
                  value={selectedRef.quantity ?? ''}
                  onChange={(e) => handleQtyChange(e.target.value)}
                  className="w-24 h-8 px-2.5 text-xs font-mono tabular-nums bg-white border border-amber-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                />
                <span className="text-xs font-mono text-amber-900">{settings.unitLabel}</span>
              </div>
            </div>
          )}

          {/* True Physical A4 Portrait (210mm × 297mm) Sheet Stack — 2 Columns × 4 Rows per Page */}
          <div className="print-pages-stack space-y-6 overflow-x-auto pb-4 print:overflow-visible print:space-y-0 print:pb-0">
            {pages.map((pageSlots, pageIdx) => {
              const startNum = pageIdx * LABELS_PER_A4_PAGE + 1;
              const endNum = startNum + pageSlots.length - 1;
              return (
                <div key={`a4-page-${pageIdx}`} className="a4-sheet-frame space-y-2 print:space-y-0">
                  {/* On-Screen Page Label (Hidden When Printing) */}
                  <div className="no-print flex items-center justify-between px-1 text-xs text-slate-500 max-w-[210mm] mx-auto">
                    <span className="font-medium text-slate-700">
                      Page {pageIdx + 1} of {pages.length}
                    </span>
                    <span className="font-mono tabular-nums">
                      Labels {startNum}–{endNum} · 2 × 4 A4 Portrait
                    </span>
                  </div>

                  {/* Exact 210mm × 297mm A4 Portrait Sheet */}
                  <div
                    className="a4-sheet-page border border-slate-300 shadow-sm print:border-none print:shadow-none"
                    data-a4-page={pageIdx + 1}
                  >
                    {Array.from({ length: LABELS_PER_A4_PAGE }, (_, slotIdx) => {
                      const slot = pageSlots[slotIdx];
                      return (
                        <div
                          key={`page-${pageIdx}-slot-${slotIdx}`}
                          className="a4-sticker-cell a4-sticker-cell-guides"
                          data-slot={slotIdx + 1}
                        >
                          {slot && (
                            <LabelCard
                              reference={{
                                name: slot.name,
                                quantity: slot.quantity,
                                category: slot.category,
                              }}
                              settings={settings}
                              lotNumberOverride={slot.lotNumberOverride}
                              dateDisplayOverride={slot.dateDisplayOverride}
                              plantNameOverride={slot.plantNameOverride}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};
