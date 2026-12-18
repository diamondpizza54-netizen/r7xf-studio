import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckSquare,
  Edit3,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { GearCategory, GearCheckSession, GearItem, ProjectEvent } from '../../types';
import { createId } from '../../utils/storage';
import {
  ConfirmDialog,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
  PRIMARY_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from '../ui/Shared';

interface GearViewProps {
  gear: GearItem[];
  session: GearCheckSession;
  projects: ProjectEvent[];
  onSaveGear: (item: GearItem) => void;
  onDeleteGear: (id: string) => void;
  onToggleGearField: (id: string, field: 'inKit' | 'packed' | 'returned') => void;
  onBulkUpdateChecklist: (mode: 'pack-all' | 'reset-pack' | 'return-all' | 'reset-return' | 'complete-shoot') => void;
  onUpdateSession: (session: GearCheckSession) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const GEAR_CATEGORIES: GearCategory[] = [
  'Camera',
  'Lens',
  'Gimbal',
  'Microphone',
  'Lighting',
  'Tripod & Support',
  'Batteries',
  'Memory Cards',
  'Accessories',
];

type GearTab = 'inventory' | 'pack' | 'return';

export function GearView({
  gear,
  session,
  projects,
  onSaveGear,
  onDeleteGear,
  onToggleGearField,
  onBulkUpdateChecklist,
  onUpdateSession,
  onNotify,
}: GearViewProps) {
  const [activeTab, setActiveTab] = useState<GearTab>('inventory');
  const [categoryFilter, setCategoryFilter] = useState<'All' | GearCategory>('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GearItem | null>(null);
  const [draft, setDraft] = useState<GearItem>({
    id: '',
    name: '',
    category: 'Camera',
    quantity: 1,
    spec: '',
    condition: 'Ready',
    inKit: true,
    packed: false,
    returned: false,
  });

  const kitItems = useMemo(() => gear.filter((g) => g.inKit), [gear]);
  const packedItems = useMemo(() => gear.filter((g) => g.packed), [gear]);
  const returnedFromPacked = useMemo(
    () => packedItems.filter((g) => g.returned),
    [packedItems]
  );
  const missingItems = useMemo(
    () => packedItems.filter((g) => !g.returned),
    [packedItems]
  );

  const filteredGear = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gear.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (activeTab === 'pack' && !item.inKit) return false;
      if (activeTab === 'return' && !item.packed) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.spec.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [gear, categoryFilter, activeTab, search]);

  const openNew = () => {
    setDraft({
      id: '',
      name: '',
      category: categoryFilter === 'All' ? 'Camera' : categoryFilter,
      quantity: 1,
      spec: '',
      condition: 'Ready',
      inKit: true,
      packed: false,
      returned: false,
    });
    setModalOpen(true);
  };

  const openEdit = (item: GearItem) => {
    setDraft({ ...item });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      onNotify('Enter an equipment name.', 'error');
      return;
    }
    onSaveGear({
      ...draft,
      id: draft.id || createId('gr'),
      name: draft.name.trim(),
      spec: draft.spec.trim(),
      quantity: Math.max(1, Number(draft.quantity) || 1),
    });
    setModalOpen(false);
    onNotify(draft.id ? 'Equipment updated.' : 'Equipment added to inventory.');
  };

  const packPct = kitItems.length > 0 ? Math.round((kitItems.filter((i) => i.packed).length / kitItems.length) * 100) : 0;
  const returnPct = packedItems.length > 0 ? Math.round((returnedFromPacked.length / packedItems.length) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Header & Shoot Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#26262c]">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white">
            Gear & Packing Checklist
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Track your full production kit, verify items before departure, and confirm every piece returns from set.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[200px]">
            <label className="sr-only" htmlFor="active-shoot-input">
              Active Shoot Kit
            </label>
            <input
              id="active-shoot-input"
              list="shoot-projects-list"
              value={session.activeProjectName}
              onChange={(e) =>
                onUpdateSession({
                  activeProjectName: e.target.value,
                  lastUpdated: new Date().toISOString(),
                })
              }
              className="w-full px-3.5 py-2 text-sm bg-[#111114] border border-[#26262c] rounded-lg text-zinc-100 placeholder:text-zinc-500 focus:border-[#DC2626] focus:outline-none"
              placeholder="Shoot name..."
            />
            <datalist id="shoot-projects-list">
              {projects.map((p) => (
                <option key={p.id} value={p.title} />
              ))}
            </datalist>
          </div>
          <button type="button" onClick={openNew} className={PRIMARY_BTN_CLASS}>
            <Plus className="h-4 w-4" />
            <span>Add Gear</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#111114] border border-[#26262c] rounded-xl p-5">
          <div className="text-xs text-zinc-400">Total Inventory</div>
          <div className="font-mono text-3xl font-semibold text-white tabular-nums mt-1">
            {gear.length}
          </div>
          <div className="text-xs text-zinc-500 mt-1 tabular-nums">
            {gear.reduce((acc, g) => acc + g.quantity, 0)} total units · {kitItems.length} in shoot kit
          </div>
        </div>

        <div className="bg-[#111114] border border-[#26262c] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Pre-Shoot Packed</span>
            <span className="font-mono tabular-nums text-zinc-200">{packPct}%</span>
          </div>
          <div className="font-mono text-3xl font-semibold text-white tabular-nums mt-1">
            {kitItems.filter((i) => i.packed).length}
            <span className="text-lg text-zinc-500"> / {kitItems.length}</span>
          </div>
          <div className="h-1.5 w-full bg-[#1e1e23] rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-[#DC2626] transition-all duration-200"
              style={{ width: `${packPct}%` }}
            />
          </div>
        </div>

        <div className="bg-[#111114] border border-[#26262c] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Post-Shoot Returned</span>
            <span
              className={`font-mono tabular-nums ${
                packedItems.length > 0 && missingItems.length > 0
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              {returnPct}%
            </span>
          </div>
          <div className="font-mono text-3xl font-semibold text-white tabular-nums mt-1">
            {returnedFromPacked.length}
            <span className="text-lg text-zinc-500"> / {packedItems.length}</span>
          </div>
          <div className="text-xs mt-2">
            {packedItems.length === 0 ? (
              <span className="text-zinc-500">Pack items to begin return check</span>
            ) : missingItems.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5" />
                {missingItems.length} item{missingItems.length > 1 ? 's' : ''} still out on location
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <PackageCheck className="h-3.5 w-3.5" />
                All packed gear verified back in studio
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Mode Switcher & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-[#111114] border border-[#26262c] rounded-lg self-start">
          {(
            [
              { id: 'inventory', label: 'All Equipment' },
              { id: 'pack', label: '1. Pre-Shoot Pack' },
              { id: 'return', label: '2. Return Check' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#DC2626] text-white'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-none sm:w-60">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cameras, lenses..."
              className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#111114] border border-[#26262c] rounded-lg text-zinc-100 placeholder:text-zinc-500 focus:border-[#DC2626] focus:outline-none"
            />
          </div>

          {activeTab === 'pack' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onBulkUpdateChecklist('pack-all');
                  onNotify('All shoot kit items marked packed.');
                }}
                className={SECONDARY_BTN_CLASS}
              >
                <CheckSquare className="h-4 w-4 text-[#DC2626]" />
                <span>Pack All</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onBulkUpdateChecklist('reset-pack');
                  onNotify('Pre-shoot checklist reset.');
                }}
                className={SECONDARY_BTN_CLASS}
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>
            </>
          )}

          {activeTab === 'return' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onBulkUpdateChecklist('return-all');
                  onNotify('All packed items verified returned.');
                }}
                className={SECONDARY_BTN_CLASS}
              >
                <PackageCheck className="h-4 w-4 text-emerald-400" />
                <span>Check All Back</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onBulkUpdateChecklist('complete-shoot');
                  onNotify('Shoot wrap completed and checklists cleared.');
                }}
                className={PRIMARY_BTN_CLASS}
              >
                <Check className="h-4 w-4" />
                <span>Complete Wrap</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['All', ...GEAR_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === cat
                ? 'bg-zinc-200 text-zinc-950'
                : 'bg-[#111114] text-zinc-400 border border-[#26262c] hover:text-zinc-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Equipment List / Checklist Table */}
      {filteredGear.length === 0 ? (
        <EmptyState
          icon={<Camera className="h-5 w-5" />}
          title={
            activeTab === 'return'
              ? 'No packed items to verify yet'
              : activeTab === 'pack'
              ? 'No gear assigned to this shoot kit'
              : 'No matching equipment found'
          }
          description={
            activeTab === 'return'
              ? 'Tick off items in the Pre-Shoot Pack checklist first so you can verify them on return.'
              : 'Add your cameras, lenses, batteries, cards, lights, and cables to build your checklist.'
          }
          actionLabel={activeTab === 'inventory' ? 'Add Gear Item' : undefined}
          onAction={activeTab === 'inventory' ? openNew : undefined}
        />
      ) : (
        <div className="bg-[#111114] border border-[#26262c] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#26262c] bg-[#0e0e11] text-xs font-medium text-zinc-400">
                  <th className="py-3 px-4 w-12 text-center">
                    {activeTab === 'inventory'
                      ? 'Kit'
                      : activeTab === 'pack'
                      ? 'Packed'
                      : 'Back'}
                  </th>
                  <th className="py-3 px-4">Equipment</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26262c] text-sm">
                {filteredGear.map((item) => {
                  const checked =
                    activeTab === 'inventory'
                      ? item.inKit
                      : activeTab === 'pack'
                      ? item.packed
                      : item.returned;
                  const targetField =
                    activeTab === 'inventory'
                      ? 'inKit'
                      : activeTab === 'pack'
                      ? 'packed'
                      : 'returned';

                  return (
                    <tr
                      key={item.id}
                      onClick={() => onToggleGearField(item.id, targetField)}
                      className={`transition-colors cursor-pointer ${
                        checked && activeTab !== 'inventory'
                          ? 'bg-emerald-950/15 hover:bg-emerald-950/25'
                          : 'hover:bg-[#17171b]'
                      }`}
                    >
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleGearField(item.id, targetField);
                          }}
                          className={`inline-flex items-center justify-center rounded transition-colors cursor-pointer ${
                            checked
                              ? activeTab === 'return'
                                ? 'text-emerald-400'
                                : 'text-[#EF4444]'
                              : 'text-zinc-500 hover:text-zinc-200'
                          }`}
                          aria-label={`Toggle ${targetField} for ${item.name}`}
                        >
                          {checked ? (
                            <CheckSquare className="h-5 w-5" />
                          ) : (
                            <Square className="h-5 w-5" />
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <div
                          className={`font-medium ${
                            checked && activeTab === 'return'
                              ? 'text-zinc-300'
                              : 'text-zinc-100'
                          }`}
                        >
                          {item.name}
                        </div>
                        {item.spec && (
                          <div className="text-xs text-zinc-500 mt-0.5">{item.spec}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-400 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-zinc-200">
                        {item.quantity}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-300 whitespace-nowrap">
                        {item.condition}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium">
                        {item.packed && !item.returned ? (
                          <span className="text-amber-400">Out / Packed</span>
                        ) : item.packed && item.returned ? (
                          <span className="text-emerald-400">Returned</span>
                        ) : item.inKit ? (
                          <span className="text-zinc-300">Ready for Kit</span>
                        ) : (
                          <span className="text-zinc-500">In Storage</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div
                          className="inline-flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-[#232329] cursor-pointer"
                            aria-label={`Edit ${item.name}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="p-1.5 rounded-md text-zinc-400 hover:text-[#EF4444] hover:bg-[#232329] cursor-pointer"
                            aria-label={`Delete ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Gear Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? 'Edit Equipment' : 'Add Equipment'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Item Name</label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="e.g., Sony FX6 Cinema Body, V-Mount Battery"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Category</label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, category: e.target.value as GearCategory }))
                }
                className={INPUT_CLASS}
              >
                {GEAR_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Quantity</label>
              <input
                type="number"
                min={1}
                value={draft.quantity}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, quantity: Math.max(1, Number(e.target.value) || 1) }))
                }
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Condition</label>
              <select
                value={draft.condition}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    condition: e.target.value as GearItem['condition'],
                  }))
                }
                className={INPUT_CLASS}
              >
                <option value="Ready">Ready</option>
                <option value="Reserve">Reserve</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.inKit}
                  onChange={(e) => setDraft((d) => ({ ...d, inKit: e.target.checked }))}
                  className="h-4 w-4 accent-[#DC2626] rounded"
                />
                <span>Include in shoot kit</span>
              </label>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Specs / Serial Note</label>
            <input
              type="text"
              value={draft.spec}
              onChange={(e) => setDraft((d) => ({ ...d, spec: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="Mount type, filter size, battery capacity..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#26262c]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>
              Save Item
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove Equipment?"
        description={`"${deleteTarget?.name}" will be deleted from your inventory and checklists.`}
        confirmLabel="Remove"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteGear(deleteTarget.id);
            onNotify('Equipment removed.');
          }
        }}
      />
    </div>
  );
}
