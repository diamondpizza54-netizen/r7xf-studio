import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  ClientPayment,
  ClientRecord,
  FinanceCategory,
  FinanceEntry,
} from '../../types';
import {
  createId,
  formatCurrency,
  formatDisplayDate,
  getTodayISO,
} from '../../utils/storage';
import {
  ConfirmDialog,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
  PRIMARY_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from '../ui/Shared';

interface FinanceViewProps {
  currency: string;
  finances: FinanceEntry[];
  clientPayments: ClientPayment[];
  clients: ClientRecord[];
  onSaveFinance: (entry: FinanceEntry) => void;
  onDeleteFinance: (id: string) => void;
  onSavePayment: (payment: ClientPayment) => void;
  onDeletePayment: (id: string) => void;
  onRecordClientInstallment: (
    paymentId: string,
    amount: number,
    date: string,
    note: string,
    logToCashflow: boolean
  ) => void;
  onExportCsv: () => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const FINANCE_CATEGORIES: FinanceCategory[] = [
  'Income',
  'Expenses',
  'Savings',
  'Investments',
];

function categoryStyle(cat: FinanceCategory): { text: string; bar: string } {
  switch (cat) {
    case 'Income':
      return { text: 'text-emerald-400', bar: 'bg-emerald-500' };
    case 'Expenses':
      return { text: 'text-[#EF4444]', bar: 'bg-[#DC2626]' };
    case 'Savings':
      return { text: 'text-amber-400', bar: 'bg-amber-500' };
    case 'Investments':
      return { text: 'text-sky-400', bar: 'bg-sky-500' };
  }
}

export function FinanceView({
  currency,
  finances,
  clientPayments,
  clients,
  onSaveFinance,
  onDeleteFinance,
  onSavePayment,
  onDeletePayment,
  onRecordClientInstallment,
  onExportCsv,
  onNotify,
}: FinanceViewProps) {
  const [activeTab, setActiveTab] = useState<'cashflow' | 'payments'>('cashflow');
  const [categoryFilter, setCategoryFilter] = useState<'All' | FinanceCategory>('All');
  const [search, setSearch] = useState('');

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [entryDraft, setEntryDraft] = useState<FinanceEntry>({
    id: '',
    date: getTodayISO(),
    category: 'Income',
    title: '',
    amount: 0,
    account: 'Business Checking',
    notes: '',
  });

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentDraft, setPaymentDraft] = useState<ClientPayment>({
    id: '',
    clientName: '',
    projectTitle: '',
    totalFee: 0,
    advancePaid: 0,
    dueDate: getTodayISO(),
    notes: '',
    history: [],
  });

  const [installmentTarget, setInstallmentTarget] = useState<ClientPayment | null>(null);
  const [installmentAmount, setInstallmentAmount] = useState('');
  const [installmentDate, setInstallmentDate] = useState(getTodayISO());
  const [installmentNote, setInstallmentNote] = useState('');
  const [logToCashflow, setLogToCashflow] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'entry' | 'payment';
    id: string;
    label: string;
  } | null>(null);

  const totals = useMemo(() => {
    const sums: Record<FinanceCategory, number> = {
      Income: 0,
      Expenses: 0,
      Savings: 0,
      Investments: 0,
    };
    for (const f of finances) {
      sums[f.category] = (sums[f.category] ?? 0) + (Number(f.amount) || 0);
    }
    const net = sums.Income - sums.Expenses;
    const receivables = clientPayments.reduce(
      (acc, p) => acc + Math.max(0, p.totalFee - p.advancePaid),
      0
    );
    const totalAll = Math.max(
      1,
      sums.Income + sums.Expenses + sums.Savings + sums.Investments
    );
    return { sums, net, receivables, totalAll };
  }, [finances, clientPayments]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...finances]
      .filter((f) => {
        if (categoryFilter !== 'All' && f.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          f.title.toLowerCase().includes(q) ||
          f.account.toLowerCase().includes(q) ||
          f.notes.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [finances, categoryFilter, search]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clientPayments.filter((p) => {
      if (!q) return true;
      return (
        p.clientName.toLowerCase().includes(q) ||
        p.projectTitle.toLowerCase().includes(q)
      );
    });
  }, [clientPayments, search]);

  const openNewEntry = (presetCategory?: FinanceCategory) => {
    setEntryDraft({
      id: '',
      date: getTodayISO(),
      category: presetCategory ?? (categoryFilter === 'All' ? 'Income' : categoryFilter),
      title: '',
      amount: 0,
      account: 'Business Checking',
      notes: '',
    });
    setEntryModalOpen(true);
  };

  const handleEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(entryDraft.amount);
    if (!entryDraft.title.trim()) {
      onNotify('Enter a description.', 'error');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      onNotify('Enter an amount greater than 0.', 'error');
      return;
    }
    onSaveFinance({
      ...entryDraft,
      id: entryDraft.id || createId('fn'),
      title: entryDraft.title.trim(),
      amount,
      account: entryDraft.account.trim() || 'Main Account',
      notes: entryDraft.notes.trim(),
    });
    setEntryModalOpen(false);
    onNotify(entryDraft.id ? 'Entry updated.' : `${entryDraft.category} entry logged.`);
  };

  const openNewPayment = () => {
    setPaymentDraft({
      id: '',
      clientName: '',
      projectTitle: '',
      totalFee: 0,
      advancePaid: 0,
      dueDate: getTodayISO(),
      notes: '',
      history: [],
    });
    setPaymentModalOpen(true);
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentDraft.clientName.trim() || !paymentDraft.projectTitle.trim()) {
      onNotify('Enter both client name and project title.', 'error');
      return;
    }
    onSavePayment({
      ...paymentDraft,
      id: paymentDraft.id || createId('cp'),
      clientName: paymentDraft.clientName.trim(),
      projectTitle: paymentDraft.projectTitle.trim(),
      totalFee: Math.max(0, Number(paymentDraft.totalFee) || 0),
      advancePaid: Math.max(0, Number(paymentDraft.advancePaid) || 0),
      notes: paymentDraft.notes.trim(),
    });
    setPaymentModalOpen(false);
    onNotify(paymentDraft.id ? 'Client invoice updated.' : 'Client payment record added.');
  };

  const openInstallmentModal = (payment: ClientPayment) => {
    const remaining = Math.max(0, payment.totalFee - payment.advancePaid);
    setInstallmentTarget(payment);
    setInstallmentAmount(remaining > 0 ? String(remaining) : '');
    setInstallmentDate(getTodayISO());
    setInstallmentNote('Client payment received');
    setLogToCashflow(true);
  };

  const handleInstallmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!installmentTarget) return;
    const amt = Number(installmentAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      onNotify('Enter a valid payment amount.', 'error');
      return;
    }
    onRecordClientInstallment(
      installmentTarget.id,
      amt,
      installmentDate,
      installmentNote.trim() || 'Payment received',
      logToCashflow
    );
    setInstallmentTarget(null);
    onNotify('Payment recorded.');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#26262c]">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white">
            Finance & Income Tracker
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Log daily income, expenses, savings, and investments alongside client fee balances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={onExportCsv} className={SECONDARY_BTN_CLASS}>
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => (activeTab === 'cashflow' ? openNewEntry() : openNewPayment())}
            className={PRIMARY_BTN_CLASS}
          >
            <Plus className="h-4 w-4" />
            <span>{activeTab === 'cashflow' ? 'Log Transaction' : 'Add Client Fee'}</span>
          </button>
        </div>
      </div>

      {/* Four Daily Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {FINANCE_CATEGORIES.map((cat) => {
          const style = categoryStyle(cat);
          const value = totals.sums[cat];
          const share = Math.round((value / totals.totalAll) * 100);
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveTab('cashflow');
                setCategoryFilter(categoryFilter === cat ? 'All' : cat);
              }}
              className={`text-left bg-[#111114] border rounded-xl p-5 transition-colors cursor-pointer ${
                categoryFilter === cat && activeTab === 'cashflow'
                  ? 'border-[#DC2626]'
                  : 'border-[#26262c] hover:border-[#3a3a43]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className={`font-medium ${style.text}`}>{cat}</span>
                <span className="font-mono text-zinc-500 tabular-nums">{share}%</span>
              </div>
              <div className="font-mono text-3xl font-semibold text-white tabular-nums mt-1.5">
                {formatCurrency(value, currency)}
              </div>
              <div className="h-1.5 w-full bg-[#1e1e23] rounded-full overflow-hidden mt-3">
                <div className={`h-full ${style.bar}`} style={{ width: `${share}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Net Cashflow + Receivables Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 bg-[#111114] border border-[#26262c] rounded-xl overflow-hidden">
        <div className="p-5 border-b sm:border-b-0 sm:border-r border-[#26262c]">
          <div className="text-xs text-zinc-400">Net Operating Balance (Income − Expenses)</div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${
              totals.net >= 0 ? 'text-emerald-400' : 'text-[#EF4444]'
            }`}
          >
            {formatCurrency(totals.net, currency)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-zinc-400">Remaining Client Balance Due</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {formatCurrency(totals.receivables, currency)}
          </div>
        </div>
      </div>

      {/* Workspace Tabs & Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-[#111114] border border-[#26262c] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('cashflow')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'cashflow' ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Daily Cashflow ({finances.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'payments' ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Client Payment Tracker ({clientPayments.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={activeTab === 'cashflow' ? 'Search ledger...' : 'Search client fees...'}
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#111114] border border-[#26262c] rounded-lg text-zinc-100 placeholder:text-zinc-500 focus:border-[#DC2626] focus:outline-none"
          />
        </div>
      </div>

      {activeTab === 'cashflow' ? (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...FINANCE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-zinc-200 text-zinc-950'
                    : 'bg-[#111114] text-zinc-400 border border-[#26262c] hover:text-zinc-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredEntries.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="No cashflow records found"
              description="Track daily earnings, gear expenses, savings transfers, and investments."
              actionLabel="Log First Entry"
              onAction={() => openNewEntry()}
            />
          ) : (
            <div className="bg-[#111114] border border-[#26262c] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-[#26262c] bg-[#0e0e11] text-xs font-medium text-zinc-400">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4">Account</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#26262c] text-sm">
                    {filteredEntries.map((entry) => {
                      const style = categoryStyle(entry.category);
                      return (
                        <tr key={entry.id} className="hover:bg-[#17171b] transition-colors">
                          <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-zinc-400 whitespace-nowrap">
                            {formatDisplayDate(entry.date)}
                          </td>
                          <td className={`py-3.5 px-4 text-xs font-medium whitespace-nowrap ${style.text}`}>
                            {entry.category}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-zinc-100 font-medium">{entry.title}</div>
                            {entry.notes && (
                              <div className="text-xs text-zinc-500 mt-0.5">{entry.notes}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-zinc-400 whitespace-nowrap">
                            {entry.account}
                          </td>
                          <td className={`py-3.5 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${style.text}`}>
                            {entry.category === 'Expenses' ? '−' : ''}
                            {formatCurrency(entry.amount, currency)}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEntryDraft({ ...entry });
                                  setEntryModalOpen(true);
                                }}
                                className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-[#232329] cursor-pointer"
                                aria-label={`Edit ${entry.title}`}
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    type: 'entry',
                                    id: entry.id,
                                    label: entry.title,
                                  })
                                }
                                className="p-1.5 rounded-md text-zinc-400 hover:text-[#EF4444] hover:bg-[#232329] cursor-pointer"
                                aria-label={`Delete ${entry.title}`}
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
        </>
      ) : filteredPayments.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-5 w-5" />}
          title="No client fee records yet"
          description="Record each client's agreed fee, advance paid, and automatically track remaining balances."
          actionLabel="Add Client Fee"
          onAction={openNewPayment}
        />
      ) : (
        <div className="bg-[#111114] border border-[#26262c] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#26262c] bg-[#0e0e11] text-xs font-medium text-zinc-400">
                  <th className="py-3 px-4">Client & Project</th>
                  <th className="py-3 px-4 text-right">Agreed Fee</th>
                  <th className="py-3 px-4 text-right">Advance Paid</th>
                  <th className="py-3 px-4 text-right">Remaining</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26262c] text-sm">
                {filteredPayments.map((p) => {
                  const remaining = Math.max(0, p.totalFee - p.advancePaid);
                  const status =
                    remaining === 0 && p.totalFee > 0
                      ? 'Paid'
                      : p.advancePaid > 0
                      ? 'Partial'
                      : 'Unpaid';
                  return (
                    <tr key={p.id} className="hover:bg-[#17171b] transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-zinc-100">{p.clientName}</div>
                        <div className="text-xs text-zinc-500 mt-0.5">
                          {p.projectTitle} · Due {formatDisplayDate(p.dueDate)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-zinc-200 whitespace-nowrap">
                        {formatCurrency(p.totalFee, currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-400 whitespace-nowrap">
                        {formatCurrency(p.advancePaid, currency)}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          remaining > 0 ? 'text-[#EF4444]' : 'text-zinc-500'
                        }`}
                      >
                        {formatCurrency(remaining, currency)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium">
                        <span
                          className={
                            status === 'Paid'
                              ? 'text-emerald-400'
                              : status === 'Partial'
                              ? 'text-amber-400'
                              : 'text-[#EF4444]'
                          }
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {remaining > 0 && (
                            <button
                              type="button"
                              onClick={() => openInstallmentModal(p)}
                              className="px-2.5 py-1 text-xs font-medium text-white bg-[#DC2626] hover:bg-[#EF4444] rounded-md transition-colors cursor-pointer"
                            >
                              Record Payment
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentDraft({ ...p });
                              setPaymentModalOpen(true);
                            }}
                            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-[#232329] cursor-pointer"
                            aria-label={`Edit ${p.projectTitle}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: 'payment',
                                id: p.id,
                                label: `${p.clientName} — ${p.projectTitle}`,
                              })
                            }
                            className="p-1.5 rounded-md text-zinc-400 hover:text-[#EF4444] hover:bg-[#232329] cursor-pointer"
                            aria-label={`Delete ${p.projectTitle}`}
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

      {/* Daily Entry Modal */}
      <Modal
        open={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        title={entryDraft.id ? 'Edit Transaction' : 'Log Daily Transaction'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleEntrySubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Category</label>
              <select
                value={entryDraft.category}
                onChange={(e) =>
                  setEntryDraft((d) => ({ ...d, category: e.target.value as FinanceCategory }))
                }
                className={INPUT_CLASS}
              >
                {FINANCE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Date</label>
              <input
                type="date"
                value={entryDraft.date}
                onChange={(e) => setEntryDraft((d) => ({ ...d, date: e.target.value }))}
                className={`${INPUT_CLASS} font-mono`}
                required
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Description</label>
            <input
              type="text"
              value={entryDraft.title}
              onChange={(e) => setEntryDraft((d) => ({ ...d, title: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="e.g., Commercial shoot fee, lens rental, ETF deposit"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Amount ({currency.trim()})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={entryDraft.amount || ''}
                onChange={(e) =>
                  setEntryDraft((d) => ({ ...d, amount: Number(e.target.value) }))
                }
                className={`${INPUT_CLASS} font-mono tabular-nums`}
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Account / Where</label>
              <input
                type="text"
                value={entryDraft.account}
                onChange={(e) => setEntryDraft((d) => ({ ...d, account: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Checking, Cash, Brokerage..."
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Notes</label>
            <input
              type="text"
              value={entryDraft.notes}
              onChange={(e) => setEntryDraft((d) => ({ ...d, notes: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="Optional reference or details"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#26262c]">
            <button
              type="button"
              onClick={() => setEntryModalOpen(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>
              Save Entry
            </button>
          </div>
        </form>
      </Modal>

      {/* Client Payment Record Modal */}
      <Modal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title={paymentDraft.id ? 'Edit Client Fee' : 'Add Client Fee'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handlePaymentSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Client Name</label>
              <input
                type="text"
                list="finance-clients-list"
                value={paymentDraft.clientName}
                onChange={(e) =>
                  setPaymentDraft((d) => ({ ...d, clientName: e.target.value }))
                }
                className={INPUT_CLASS}
                required
              />
              <datalist id="finance-clients-list">
                {clients.map((c) => (
                  <option key={c.id} value={c.company || c.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className={LABEL_CLASS}>Project Title</label>
              <input
                type="text"
                value={paymentDraft.projectTitle}
                onChange={(e) =>
                  setPaymentDraft((d) => ({ ...d, projectTitle: e.target.value }))
                }
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS}>Agreed Total Fee</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={paymentDraft.totalFee || ''}
                onChange={(e) =>
                  setPaymentDraft((d) => ({ ...d, totalFee: Number(e.target.value) }))
                }
                className={`${INPUT_CLASS} font-mono tabular-nums`}
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Advance Paid</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={paymentDraft.advancePaid || ''}
                onChange={(e) =>
                  setPaymentDraft((d) => ({ ...d, advancePaid: Number(e.target.value) }))
                }
                className={`${INPUT_CLASS} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Due Date</label>
              <input
                type="date"
                value={paymentDraft.dueDate}
                onChange={(e) => setPaymentDraft((d) => ({ ...d, dueDate: e.target.value }))}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#0d0d10] border border-[#26262c] flex items-center justify-between text-sm">
            <span className="text-zinc-400">Remaining Balance</span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {formatCurrency(
                Math.max(0, (Number(paymentDraft.totalFee) || 0) - (Number(paymentDraft.advancePaid) || 0)),
                currency
              )}
            </span>
          </div>

          <div>
            <label className={LABEL_CLASS}>Notes</label>
            <input
              type="text"
              value={paymentDraft.notes}
              onChange={(e) => setPaymentDraft((d) => ({ ...d, notes: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="Payment terms, invoice reference..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#26262c]">
            <button
              type="button"
              onClick={() => setPaymentModalOpen(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>
              Save Fee Record
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Installment Modal */}
      <Modal
        open={Boolean(installmentTarget)}
        onClose={() => setInstallmentTarget(null)}
        title="Record Client Payment"
        subtitle={
          installmentTarget
            ? `${installmentTarget.clientName} · ${installmentTarget.projectTitle}`
            : undefined
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleInstallmentSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Amount Received</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={installmentAmount}
                onChange={(e) => setInstallmentAmount(e.target.value)}
                className={`${INPUT_CLASS} font-mono tabular-nums`}
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Date</label>
              <input
                type="date"
                value={installmentDate}
                onChange={(e) => setInstallmentDate(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
                required
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Note</label>
            <input
              type="text"
              value={installmentNote}
              onChange={(e) => setInstallmentNote(e.target.value)}
              className={INPUT_CLASS}
              placeholder="Bank transfer, cash, final balance..."
            />
          </div>
          <label className="inline-flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={logToCashflow}
              onChange={(e) => setLogToCashflow(e.target.checked)}
              className="h-4 w-4 accent-[#DC2626] rounded"
            />
            <span>Also log as Income in Daily Cashflow</span>
          </label>
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#26262c]">
            <button
              type="button"
              onClick={() => setInstallmentTarget(null)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>
              Confirm Payment
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type === 'entry' ? 'Transaction' : 'Client Fee'}?`}
        description={`"${deleteTarget?.label}" will be removed permanently.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'entry') {
            onDeleteFinance(deleteTarget.id);
            onNotify('Transaction deleted.');
          } else {
            onDeletePayment(deleteTarget.id);
            onNotify('Client fee record removed.');
          }
        }}
      />
    </div>
  );
}
