import { useEffect, useMemo, useState } from 'react';
import { ActiveTab, ReferenceItem, SheetSettings } from './types';
import {
  STORAGE_KEYS,
  loadReferences,
  loadSelectedRefId,
  loadSettings,
} from './data/defaultReferences';
import { LabelSheetView } from './components/LabelSheetView';
import { ReferenceManagerView } from './components/ReferenceManagerView';

export default function App() {
  const [references, setReferences] = useState<ReferenceItem[]>(() => loadReferences());
  const [settings, setSettings] = useState<SheetSettings>(() => loadSettings());
  const [selectedRefId, setSelectedRefId] = useState<string>(() =>
    loadSelectedRefId(loadReferences())
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('sheet');

  // Auto-persist references whenever quantities or list change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.REFERENCES, JSON.stringify(references));
    } catch {
      // Ignore quota errors
    }
  }, [references]);

  // Auto-persist settings (preserves saved logo, signature, sizes, lot, and date)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  // Auto-persist active selection
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SELECTED_REF_ID, selectedRefId);
    } catch {
      // Ignore quota errors
    }
  }, [selectedRefId]);

  const selectedRef = useMemo(() => {
    return references.find((r) => r.id === selectedRefId) ?? references[0];
  }, [references, selectedRefId]);

  const handleUpdateQuantity = (id: string, quantity: number | null) => {
    setReferences((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  };

  const handleUpdateReferenceName = (id: string, name: string, category: string) => {
    setReferences((prev) =>
      prev.map((item) => (item.id === id ? { ...item, name, category } : item))
    );
  };

  const handleAddReference = (name: string, quantity: number | null, category: string) => {
    const newItem: ReferenceItem = {
      id: `ref-${Date.now()}`,
      name,
      quantity,
      category,
    };
    setReferences((prev) => [newItem, ...prev]);
    setSelectedRefId(newItem.id);
  };

  const handleDeleteReference = (id: string) => {
    setReferences((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((item) => item.id !== id);
      if (selectedRefId === id && next[0]) {
        setSelectedRefId(next[0].id);
      }
      return next;
    });
  };

  const handleUpdateSettings = (patch: Partial<SheetSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleReplaceCatalog = (newRefs: ReferenceItem[]) => {
    if (newRefs.length === 0) return;
    setReferences(newRefs);
    setSelectedRefId((prevId) =>
      newRefs.some((r) => r.id === prevId) ? prevId : newRefs[0].id
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 print:bg-white">
      {/* Minimal Top Bar */}
      <header className="no-print sticky top-0 z-30 h-[57px] bg-white border-b border-slate-200 px-5 sm:px-6 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => setActiveTab('sheet')}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          EPP Natur Labeler
        </button>

        <nav className="flex items-center gap-6 text-sm font-medium">
          {(
            [
              { id: 'sheet', label: 'Label Sheet' },
              { id: 'references', label: 'Reference Quantities' },
            ] as { id: ActiveTab; label: string }[]
          ).map((nav) => {
            const isActive = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-blue-700 border-blue-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {nav.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Active Workspace View */}
      {activeTab === 'sheet' && selectedRef && (
        <LabelSheetView
          references={references}
          selectedRef={selectedRef}
          settings={settings}
          onSelectRef={setSelectedRefId}
          onUpdateQuantity={handleUpdateQuantity}
          onUpdateSettings={handleUpdateSettings}
          onUploadCatalog={handleReplaceCatalog}
        />
      )}

      {activeTab === 'references' && (
        <ReferenceManagerView
          references={references}
          unitLabel={settings.unitLabel}
          selectedRefId={selectedRefId}
          onUpdateQuantity={handleUpdateQuantity}
          onUpdateReferenceName={handleUpdateReferenceName}
          onAddReference={handleAddReference}
          onDeleteReference={handleDeleteReference}
          onUploadCatalog={handleReplaceCatalog}
          onSelectAndPreview={(id) => {
            setSelectedRefId(id);
            setActiveTab('sheet');
          }}
        />
      )}
    </div>
  );
}
