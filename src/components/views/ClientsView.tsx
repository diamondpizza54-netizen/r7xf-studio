import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {
  ClientHistoryEntry,
  ClientPayment,
  ClientRecord,
  ProjectEvent,
} from '../../types';
import { createId, formatCurrency, formatDisplayDate } from '../../utils/storage';
import {
  ConfirmDialog,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
  PRIMARY_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from '../ui/Shared';

interface ClientsViewProps {
  currency: string;
  clients: ClientRecord[];
  projects: ProjectEvent[];
  clientPayments: ClientPayment[];
  onSaveClient: (client: ClientRecord) => void;
  onDeleteClient: (id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function ClientsView({
  currency,
  clients,
  projects,
  clientPayments,
  onSaveClient,
  onDeleteClient,
  onNotify,
}: ClientsViewProps) {
  const [search, setSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id ?? '');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClientRecord | null>(null);
  const [draft, setDraft] = useState<ClientRecord>({
    id: '',
    name: '',
    company: '',
    phone: '',
    email: '',
    location: '',
    notes: '',
    pastProjects: [],
  });
  const [newHistory, setNewHistory] = useState({ title: '', date: '', role: 'DP & Editor' });

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      );
    });
  }, [clients, search]);

  const activeClient = useMemo(() => {
    return clients.find((c) => c.id === selectedClientId) ?? filteredClients[0] ?? null;
  }, [clients, selectedClientId, filteredClients]);

  const clientInsights = useMemo(() => {
    if (!activeClient) {
      return { linkedProjects: [], linkedPayments: [], totalBilled: 0, totalPaid: 0 };
    }
    const keys = [activeClient.name, activeClient.company]
      .filter(Boolean)
      .map((s) => s.toLowerCase());
    const matches = (val: string) => keys.some((k) => val.toLowerCase().includes(k) || k.includes(val.toLowerCase()));

    const linkedProjects = projects.filter((p) => p.client && matches(p.client));
    const linkedPayments = clientPayments.filter((p) => p.clientName && matches(p.clientName));
    const totalBilled = linkedPayments.reduce((acc, p) => acc + p.totalFee, 0);
    const totalPaid = linkedPayments.reduce((acc, p) => acc + p.advancePaid, 0);
    return { linkedProjects, linkedPayments, totalBilled, totalPaid };
  }, [activeClient, projects, clientPayments]);

  const openNew = () => {
    setDraft({
      id: '',
      name: '',
      company: '',
      phone: '',
      email: '',
      location: '',
      notes: '',
      pastProjects: [],
    });
    setModalOpen(true);
  };

  const openEdit = (client: ClientRecord) => {
    setDraft({
      ...client,
      pastProjects: [...client.pastProjects],
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      onNotify('Enter a client name.', 'error');
      return;
    }
    const saved: ClientRecord = {
      ...draft,
      id: draft.id || createId('cl'),
      name: draft.name.trim(),
      company: draft.company.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
      location: draft.location.trim(),
      notes: draft.notes.trim(),
    };
    onSaveClient(saved);
    setSelectedClientId(saved.id);
    setModalOpen(false);
    onNotify(draft.id ? 'Client updated.' : 'Client added to directory.');
  };

  const addPastProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient || !newHistory.title.trim()) return;
    const item: ClientHistoryEntry = {
      id: createId('ph'),
      title: newHistory.title.trim(),
      date: newHistory.date.trim() || String(new Date().getFullYear()),
      role: newHistory.role.trim() || 'Videographer',
    };
    onSaveClient({
      ...activeClient,
      pastProjects: [item, ...activeClient.pastProjects],
    });
    setNewHistory({ title: '', date: '', role: 'DP & Editor' });
    onNotify('History entry added.');
  };

  const removePastProject = (historyId: string) => {
    if (!activeClient) return;
    onSaveClient({
      ...activeClient,
      pastProjects: activeClient.pastProjects.filter((p) => p.id !== historyId),
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#26262c]">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white">
            Client Directory
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Store contacts, locations, notes, and complete project histories in one organized directory.
          </p>
        </div>
        <button type="button" onClick={openNew} className={PRIMARY_BTN_CLASS}>
          <Plus className="h-4 w-4" />
          <span>Add Client</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[340px_1fr] gap-6 items-start">
        {/* Client List */}
        <aside className="bg-[#111114] border border-[#26262c] rounded-xl overflow-hidden">
          <div className="p-3.5 border-b border-[#26262c]">
            <div className="relative">
              <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search clients..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#0c0c0f] border border-[#26262c] rounded-lg text-zinc-100 placeholder:text-zinc-500 focus:border-[#DC2626] focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-[#202026] max-h-[560px] overflow-y-auto">
            {filteredClients.length === 0 ? (
              <div className="p-6 text-center text-sm text-zinc-500">
                No matching clients found.
              </div>
            ) : (
              filteredClients.map((client) => {
                const selected = activeClient?.id === client.id;
                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => setSelectedClientId(client.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      selected ? 'bg-[#DC2626]/12' : 'hover:bg-[#17171b]'
                    }`}
                  >
                    <div className={`font-medium truncate ${selected ? 'text-white' : 'text-zinc-200'}`}>
                      {client.name}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5 truncate">
                      {client.company || client.email || 'Independent Client'}
                    </div>
                    {client.location && (
                      <div className="text-xs text-zinc-500 mt-1 truncate">{client.location}</div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Detail View */}
        {!activeClient ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="Select or add a client"
            description="Keep all phone numbers, emails, brand notes, and past collaborations organized."
            actionLabel="Add First Client"
            onAction={openNew}
          />
        ) : (
          <div className="bg-[#111114] border border-[#26262c] rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#26262c]">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#EF4444]">
                  {activeClient.company || 'Client Contact'}
                </div>
                <h2 className="font-display text-3xl font-bold text-white mt-0.5">
                  {activeClient.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-sm text-zinc-300">
                  {activeClient.phone && (
                    <a
                      href={`tel:${activeClient.phone}`}
                      className="inline-flex items-center gap-2 hover:text-white transition-colors font-mono text-xs"
                    >
                      <Phone className="h-3.5 w-3.5 text-zinc-500" />
                      {activeClient.phone}
                    </a>
                  )}
                  {activeClient.email && (
                    <a
                      href={`mailto:${activeClient.email}`}
                      className="inline-flex items-center gap-2 hover:text-white transition-colors text-xs"
                    >
                      <Mail className="h-3.5 w-3.5 text-zinc-500" />
                      {activeClient.email}
                    </a>
                  )}
                  {activeClient.location && (
                    <span className="inline-flex items-center gap-2 text-xs text-zinc-400">
                      <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                      {activeClient.location}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(activeClient)}
                  className={SECONDARY_BTN_CLASS}
                >
                  <Edit3 className="h-4 w-4" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(activeClient)}
                  className="p-2.5 rounded-lg text-zinc-400 hover:text-[#EF4444] bg-[#17171b] border border-[#26262c] hover:border-[#DC2626] transition-colors cursor-pointer"
                  aria-label="Delete client"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Client Financial Snapshot */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-[#0d0d10] border border-[#26262c]">
                <div className="text-xs text-zinc-500">Total Billed</div>
                <div className="font-mono text-xl font-semibold text-white tabular-nums mt-1">
                  {formatCurrency(clientInsights.totalBilled, currency)}
                </div>
              </div>
              <div className="p-4 rounded-lg bg-[#0d0d10] border border-[#26262c]">
                <div className="text-xs text-zinc-500">Total Paid</div>
                <div className="font-mono text-xl font-semibold text-emerald-400 tabular-nums mt-1">
                  {formatCurrency(clientInsights.totalPaid, currency)}
                </div>
              </div>
              <div className="p-4 rounded-lg bg-[#0d0d10] border border-[#26262c]">
                <div className="text-xs text-zinc-500">Remaining</div>
                <div className="font-mono text-xl font-semibold text-[#EF4444] tabular-nums mt-1">
                  {formatCurrency(
                    Math.max(0, clientInsights.totalBilled - clientInsights.totalPaid),
                    currency
                  )}
                </div>
              </div>
            </div>

            {activeClient.notes && (
              <div>
                <h3 className="text-xs font-medium text-zinc-400 mb-1.5">Notes</h3>
                <p className="text-sm text-zinc-300 leading-relaxed bg-[#0d0d10] border border-[#26262c] rounded-lg p-4">
                  {activeClient.notes}
                </p>
              </div>
            )}

            {/* Scheduled & Active Projects Linked */}
            {clientInsights.linkedProjects.length > 0 && (
              <div>
                <h3 className="text-xs font-medium text-zinc-400 mb-3">
                  Scheduled & Recent Shoots
                </h3>
                <div className="space-y-2">
                  {clientInsights.linkedProjects.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#0d0d10] border border-[#26262c] text-sm"
                    >
                      <div>
                        <span className="font-medium text-zinc-100">{p.title}</span>
                        <span className="text-xs text-zinc-500 ml-2 font-mono tabular-nums">
                          {formatDisplayDate(p.shootDate)}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-zinc-300">{p.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Past Project History */}
            <div className="pt-4 border-t border-[#26262c] space-y-4">
              <h3 className="text-xs font-medium text-zinc-400">Past Project History</h3>

              <form onSubmit={addPastProject} className="grid grid-cols-1 sm:grid-cols-[1fr_110px_140px_auto] gap-2.5">
                <input
                  type="text"
                  value={newHistory.title}
                  onChange={(e) => setNewHistory((h) => ({ ...h, title: e.target.value }))}
                  placeholder="Project title..."
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  value={newHistory.date}
                  onChange={(e) => setNewHistory((h) => ({ ...h, date: e.target.value }))}
                  placeholder="2025-11"
                  className={`${INPUT_CLASS} font-mono`}
                />
                <input
                  type="text"
                  value={newHistory.role}
                  onChange={(e) => setNewHistory((h) => ({ ...h, role: e.target.value }))}
                  placeholder="Your role"
                  className={INPUT_CLASS}
                />
                <button type="submit" className={SECONDARY_BTN_CLASS}>
                  <Plus className="h-4 w-4" />
                  <span>Add</span>
                </button>
              </form>

              {activeClient.pastProjects.length === 0 ? (
                <p className="text-sm text-zinc-500">No archived project entries recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#202026] border border-[#26262c] rounded-lg overflow-hidden">
                  {activeClient.pastProjects.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 bg-[#0d0d10]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-zinc-100 truncate">
                          {item.title}
                        </div>
                        <div className="text-xs text-zinc-500 mt-0.5">
                          <span className="font-mono tabular-nums">{item.date}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.role}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removePastProject(item.id)}
                        className="p-1.5 rounded text-zinc-500 hover:text-[#EF4444] hover:bg-[#1e1e23] cursor-pointer"
                        aria-label={`Remove ${item.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Client Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? 'Edit Client' : 'Add Client'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Contact Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Company / Brand</label>
              <input
                type="text"
                value={draft.company}
                onChange={(e) => setDraft((d) => ({ ...d, company: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Phone Number</label>
              <input
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
                className={`${INPUT_CLASS} font-mono`}
                placeholder="+1 (555) 000-0000"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Email</label>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="name@company.com"
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Location / City</label>
            <input
              type="text"
              value={draft.location}
              onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="City, Country"
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Notes & Preferences</label>
            <textarea
              rows={3}
              value={draft.notes}
              onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              className={`${INPUT_CLASS} resize-y`}
              placeholder="Delivery style, billing terms, preferred communication..."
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
              Save Client
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Client?"
        description={`"${deleteTarget?.name}" will be removed from your directory.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteClient(deleteTarget.id);
            onNotify('Client deleted.');
          }
        }}
      />
    </div>
  );
}
