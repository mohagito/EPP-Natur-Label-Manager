import React, { useMemo, useState } from 'react';
import { Search, X, Download, AlertCircle } from 'lucide-react';
import { ReferenceItem, SheetSettings } from '../types';
import { exportStyledExcelWorkbook } from '../utils/excelExport';
import { LabelCard } from './LabelCard';

interface LabelSheetViewProps {
  references: ReferenceItem[];
  selectedRef: ReferenceItem;
  settings: SheetSettings;
  onSelectRef: (id: string) => void;
  onUpdateQuantity: (id: string, quantity: number | null) => void;
  onUpdateSettings: (patch: Partial<SheetSettings>) => void;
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

  const handleExportExcel = async () => {
    if (isExportingExcel) return;
    setIsExportingExcel(true);
    try {
      await exportStyledExcelWorkbook(selectedRef, settings);
    } finally {
      setIsExportingExcel(false);
    }
  };

  const labelSlots = useMemo(
    () => Array.from({ length: settings.labelsPerSheet }, (_, i) => i),
    [settings.labelsPerSheet]
  );

  return (
    <div className="flex flex-col lg:flex-row lg:h-[calc(100vh-57px)] lg:overflow-hidden print:block print:h-auto print:overflow-visible">
      {/* Left Sidebar: Clean Reference Search & List Only */}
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
              const isSelected = item.id === selectedRef.id;
              const hasQty = item.quantity !== null && item.quantity > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => onSelectRef(item.id)}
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

      {/* Main Viewport: Clean Header + Label Sheet Preview */}
      <main className="flex-1 lg:h-full bg-slate-100/90 p-5 sm:p-8 overflow-y-auto print:bg-white print:p-0 print:overflow-visible">
        <div className="max-w-[1040px] mx-auto space-y-5 print:max-w-none print:space-y-0">
          {/* Clean Action Bar: Active Reference + Lot/Date + Export Excel */}
          <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-3">
            <h1 className="text-base font-semibold text-slate-900 truncate min-w-0">
              {selectedRef.name}
            </h1>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 h-9 text-xs text-slate-500">
                <span>Lote</span>
                <input
                  type="text"
                  value={settings.lotNumber}
                  onChange={(e) => onUpdateSettings({ lotNumber: e.target.value })}
                  aria-label="Lote number"
                  className="w-16 font-mono tabular-nums text-slate-900 focus:outline-none"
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
                disabled={isExportingExcel}
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isExportingExcel ? 'Exporting Excel...' : 'Export Excel (.xlsx)'}</span>
              </button>
            </div>
          </div>

          {/* Prompt Banner only if Selected Reference Has No Saved Quantity Yet */}
          {(selectedRef.quantity === null || selectedRef.quantity <= 0) && (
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

          {/* Crisp 8-Label Sheet Preview (2x4) */}
          <div className="print-sheet-wrapper bg-white border border-slate-200/90 shadow-xs p-5 sm:p-7">
            <div
              className={`print-grid grid gap-x-6 gap-y-5 ${
                settings.labelsPerSheet === 1
                  ? 'grid-cols-1 max-w-[480px] mx-auto print:max-w-[140mm]'
                  : 'grid-cols-1 md:grid-cols-2 print:grid-cols-2'
              }`}
            >
              {labelSlots.map((slotIndex) => (
                <LabelCard
                  key={slotIndex}
                  reference={selectedRef}
                  settings={settings}
                />
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
