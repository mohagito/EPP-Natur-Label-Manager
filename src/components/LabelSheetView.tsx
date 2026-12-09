import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  Download,
  Upload,
  Printer,
  AlertCircle,
  FileSpreadsheet,
  Layers,
} from 'lucide-react';
import { ImportedLabelRecord, ReferenceItem, SheetSettings } from '../types';
import {
  exportBatchStyledExcelWorkbook,
  exportStyledExcelWorkbook,
} from '../utils/excelExport';
import {
  exportBatchA4Pdf,
  exportSingleReferenceA4Pdf,
} from '../utils/pdfExport';
import {
  downloadSample16RecordExcel,
  importExcelLabelFile,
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
}

interface RenderSlot {
  key: string;
  name: string;
  quantity: number | null;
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
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isImportingExcel, setIsImportingExcel] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importedRecords, setImportedRecords] = useState<ImportedLabelRecord[] | null>(null);
  const [importedFileName, setImportedFileName] = useState<string>('');
  const [viewMode, setViewMode] = useState<'single' | 'batch'>('single');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredReferences = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return references;
    return references.filter((item) => item.name.toLowerCase().includes(q));
  }, [references, searchQuery]);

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

  const handleDownloadSample = async () => {
    try {
      await downloadSample16RecordExcel(settings);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Could not generate sample Excel file.'
      );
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
      })),
    ];
  }, [isBatchActive, importedRecords, selectedRef]);

  return (
    <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-57px)] lg:overflow-hidden print:block print:h-auto print:overflow-visible">
      {/* Left Sidebar: Clean Reference Search & List */}
      <aside className="no-print w-full lg:w-[348px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col lg:h-full">
        <div className="p-3.5 border-b border-slate-200">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reference..."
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
                onClick={() => setSearchQuery('')}
                className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
              >
                Clear search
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

                <input
                  type="date"
                  value={settings.dateISO}
                  onChange={(e) => onUpdateSettings({ dateISO: e.target.value })}
                  aria-label="Label date"
                  className="h-9 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />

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

            {/* Compact Paper Spec & Sample / Batch Status Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3.5 py-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-medium text-slate-800">
                  A4 Portrait (210 × 297 mm) · 2 × 4 Stickers (8 / page)
                </span>
                <span className="text-slate-500">
                  Sticker cell: 105 × 74.25 mm · Print at 100% / Actual Size
                </span>
              </div>

              <div className="flex items-center gap-3">
                {importedRecords && importedRecords.length > 0 && (
                  <>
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
                  </>
                )}

                <button
                  type="button"
                  onClick={handleDownloadSample}
                  className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Sample 16-Record Excel</span>
                </button>
              </div>
            </div>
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
                              reference={{ name: slot.name, quantity: slot.quantity }}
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
