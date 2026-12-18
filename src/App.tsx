import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Menu } from 'lucide-react';
import {
  ClientPayment,
  ClientRecord,
  FinanceEntry,
  GearCheckSession,
  GearItem,
  NavSection,
  PortfolioItem,
  ProjectEvent,
  ProjectStatus,
  R7XFDataStore,
  ScriptDocument,
  SkillItem,
  StudioProfile,
} from './types';
import { createSeedData } from './data/seed';
import {
  createId,
  downloadFinanceCsv,
  downloadJsonFile,
  getEmptyDataStore,
  getTodayISO,
  loadStudioData,
  saveStudioData,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { HomePortfolioView } from './components/views/HomePortfolioView';
import { GearView } from './components/views/GearView';
import { CalendarView } from './components/views/CalendarView';
import { ScriptsView } from './components/views/ScriptsView';
import { FinanceView } from './components/views/FinanceView';
import { ClientsView } from './components/views/ClientsView';
import { BackupView } from './components/views/BackupView';

const SECTION_LABELS: Record<NavSection, string> = {
  home: 'Home & Portfolio',
  gear: 'Gear & Packing',
  calendar: 'Calendar & Schedule',
  scripts: 'Scripts & Shot List',
  finance: 'Finance & Income',
  clients: 'Client Directory',
  backup: 'Backup & Data',
};

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

export default function App() {
  const [data, setData] = useState<R7XFDataStore>(() => loadStudioData());
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);
  const initialRender = useRef(true);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Auto-save to localStorage whenever data changes
  useEffect(() => {
    if (initialRender.current) {
      initialRender.current = false;
      saveStudioData(data);
      return;
    }
    const result = saveStudioData(data);
    if (!result.ok && result.error) {
      notify(result.error, 'error');
    }
  }, [data, notify]);

  const mutate = useCallback((updater: (prev: R7XFDataStore) => R7XFDataStore) => {
    setData((prev) => ({
      ...updater(prev),
      lastSavedAt: new Date().toISOString(),
    }));
  }, []);

  const homeStats = useMemo(() => {
    const today = getTodayISO();
    const income = data.finances
      .filter((f) => f.category === 'Income')
      .reduce((acc, f) => acc + f.amount, 0);
    const expenses = data.finances
      .filter((f) => f.category === 'Expenses')
      .reduce((acc, f) => acc + f.amount, 0);
    return {
      deliveredProjects: data.projects.filter((p) => p.status === 'Delivered').length,
      upcomingShoots: data.projects.filter(
        (p) => p.status !== 'Delivered' && p.shootDate >= today
      ).length,
      gearCount: data.gear.reduce((acc, g) => acc + g.quantity, 0),
      netCashflow: income - expenses,
    };
  }, [data.finances, data.gear, data.projects]);

  // Handlers
  const handleUpdateProfile = (profile: StudioProfile) =>
    mutate((prev) => ({ ...prev, profile }));

  const handleUpdateLogo = (logoImage: string) =>
    mutate((prev) => ({ ...prev, profile: { ...prev.profile, logoImage } }));

  const handleSaveSkill = (skill: SkillItem) =>
    mutate((prev) => {
      const exists = prev.skills.some((s) => s.id === skill.id);
      return {
        ...prev,
        skills: exists
          ? prev.skills.map((s) => (s.id === skill.id ? skill : s))
          : [...prev.skills, skill],
      };
    });

  const handleDeleteSkill = (id: string) =>
    mutate((prev) => ({ ...prev, skills: prev.skills.filter((s) => s.id !== id) }));

  const handleSavePortfolio = (item: PortfolioItem) =>
    mutate((prev) => {
      const exists = prev.portfolio.some((p) => p.id === item.id);
      return {
        ...prev,
        portfolio: exists
          ? prev.portfolio.map((p) => (p.id === item.id ? item : p))
          : [item, ...prev.portfolio],
      };
    });

  const handleDeletePortfolio = (id: string) =>
    mutate((prev) => ({
      ...prev,
      portfolio: prev.portfolio.filter((p) => p.id !== id),
    }));

  const handleSaveGear = (item: GearItem) =>
    mutate((prev) => {
      const exists = prev.gear.some((g) => g.id === item.id);
      return {
        ...prev,
        gear: exists
          ? prev.gear.map((g) => (g.id === item.id ? item : g))
          : [item, ...prev.gear],
      };
    });

  const handleDeleteGear = (id: string) =>
    mutate((prev) => ({ ...prev, gear: prev.gear.filter((g) => g.id !== id) }));

  const handleToggleGearField = (id: string, field: 'inKit' | 'packed' | 'returned') =>
    mutate((prev) => ({
      ...prev,
      gear: prev.gear.map((g) => {
        if (g.id !== id) return g;
        const nextVal = !g[field];
        if (field === 'packed' && !nextVal) {
          return { ...g, packed: false, returned: false };
        }
        return { ...g, [field]: nextVal };
      }),
    }));

  const handleBulkUpdateChecklist = (
    mode: 'pack-all' | 'reset-pack' | 'return-all' | 'reset-return' | 'complete-shoot'
  ) =>
    mutate((prev) => ({
      ...prev,
      gear: prev.gear.map((g) => {
        if (mode === 'pack-all') return g.inKit ? { ...g, packed: true, returned: false } : g;
        if (mode === 'reset-pack') return { ...g, packed: false, returned: false };
        if (mode === 'return-all') return g.packed ? { ...g, returned: true } : g;
        if (mode === 'reset-return') return { ...g, returned: false };
        if (mode === 'complete-shoot') return { ...g, packed: false, returned: false };
        return g;
      }),
    }));

  const handleUpdateGearSession = (gearSession: GearCheckSession) =>
    mutate((prev) => ({ ...prev, gearSession }));

  const handleSaveProject = (project: ProjectEvent) =>
    mutate((prev) => {
      const exists = prev.projects.some((p) => p.id === project.id);
      return {
        ...prev,
        projects: exists
          ? prev.projects.map((p) => (p.id === project.id ? project : p))
          : [project, ...prev.projects],
      };
    });

  const handleDeleteProject = (id: string) =>
    mutate((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));

  const handleUpdateProjectStatus = (id: string, status: ProjectStatus) =>
    mutate((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, status } : p)),
    }));

  const handleSaveScript = (script: ScriptDocument) =>
    mutate((prev) => {
      const exists = prev.scripts.some((s) => s.id === script.id);
      return {
        ...prev,
        scripts: exists
          ? prev.scripts.map((s) => (s.id === script.id ? script : s))
          : [script, ...prev.scripts],
      };
    });

  const handleDeleteScript = (id: string) =>
    mutate((prev) => ({ ...prev, scripts: prev.scripts.filter((s) => s.id !== id) }));

  const handleSaveFinance = (entry: FinanceEntry) =>
    mutate((prev) => {
      const exists = prev.finances.some((f) => f.id === entry.id);
      return {
        ...prev,
        finances: exists
          ? prev.finances.map((f) => (f.id === entry.id ? entry : f))
          : [entry, ...prev.finances],
      };
    });

  const handleDeleteFinance = (id: string) =>
    mutate((prev) => ({
      ...prev,
      finances: prev.finances.filter((f) => f.id !== id),
    }));

  const handleSavePayment = (payment: ClientPayment) =>
    mutate((prev) => {
      const exists = prev.clientPayments.some((p) => p.id === payment.id);
      return {
        ...prev,
        clientPayments: exists
          ? prev.clientPayments.map((p) => (p.id === payment.id ? payment : p))
          : [payment, ...prev.clientPayments],
      };
    });

  const handleDeletePayment = (id: string) =>
    mutate((prev) => ({
      ...prev,
      clientPayments: prev.clientPayments.filter((p) => p.id !== id),
    }));

  const handleRecordClientInstallment = (
    paymentId: string,
    amount: number,
    date: string,
    note: string,
    logToCashflow: boolean
  ) =>
    mutate((prev) => {
      const target = prev.clientPayments.find((p) => p.id === paymentId);
      if (!target) return prev;
      const updatedPayments = prev.clientPayments.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              advancePaid: p.advancePaid + amount,
              history: [
                ...p.history,
                { id: createId('pay'), date, amount, note },
              ],
            }
          : p
      );
      const updatedFinances = logToCashflow
        ? [
            {
              id: createId('fn'),
              date,
              category: 'Income' as const,
              title: `${target.clientName} — ${target.projectTitle}`,
              amount,
              account: 'Business Checking',
              notes: note,
            },
            ...prev.finances,
          ]
        : prev.finances;
      return {
        ...prev,
        clientPayments: updatedPayments,
        finances: updatedFinances,
      };
    });

  const handleSaveClient = (client: ClientRecord) =>
    mutate((prev) => {
      const exists = prev.clients.some((c) => c.id === client.id);
      return {
        ...prev,
        clients: exists
          ? prev.clients.map((c) => (c.id === client.id ? client : c))
          : [client, ...prev.clients],
      };
    });

  const handleDeleteClient = (id: string) =>
    mutate((prev) => ({ ...prev, clients: prev.clients.filter((c) => c.id !== id) }));

  const handleExportJson = () => {
    const filename = downloadJsonFile(data);
    notify(`Downloaded ${filename}`);
  };

  const handleExportCsv = () => {
    const filename = downloadFinanceCsv(data);
    notify(`Downloaded ${filename}`);
  };

  return (
    <div className="min-h-screen bg-[#080809] text-zinc-100 flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        profile={data.profile}
        onUpdateLogo={handleUpdateLogo}
        onQuickExport={handleExportJson}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNotify={notify}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-[264px]">
        {/* Mobile Top Bar (compact single row) */}
        <header className="lg:hidden sticky top-0 z-20 h-14 px-4 flex items-center justify-between gap-4 bg-[#0d0d10]/95 backdrop-blur-sm border-b border-[#26262c]">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 -ml-2 rounded-lg text-zinc-300 hover:text-white hover:bg-[#1e1e23] cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            {data.profile.brandName || 'R7XF'}
          </div>
          <span className="text-xs text-zinc-400 truncate max-w-[140px]">
            {SECTION_LABELS[activeSection]}
          </span>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-10">
          {activeSection === 'home' && (
            <HomePortfolioView
              profile={data.profile}
              skills={data.skills}
              portfolio={data.portfolio}
              stats={homeStats}
              onUpdateProfile={handleUpdateProfile}
              onSaveSkill={handleSaveSkill}
              onDeleteSkill={handleDeleteSkill}
              onSavePortfolio={handleSavePortfolio}
              onDeletePortfolio={handleDeletePortfolio}
              onNotify={notify}
            />
          )}

          {activeSection === 'gear' && (
            <GearView
              gear={data.gear}
              session={data.gearSession}
              projects={data.projects}
              onSaveGear={handleSaveGear}
              onDeleteGear={handleDeleteGear}
              onToggleGearField={handleToggleGearField}
              onBulkUpdateChecklist={handleBulkUpdateChecklist}
              onUpdateSession={handleUpdateGearSession}
              onNotify={notify}
            />
          )}

          {activeSection === 'calendar' && (
            <CalendarView
              projects={data.projects}
              clients={data.clients}
              onSaveProject={handleSaveProject}
              onDeleteProject={handleDeleteProject}
              onUpdateStatus={handleUpdateProjectStatus}
              onNotify={notify}
            />
          )}

          {activeSection === 'scripts' && (
            <ScriptsView
              scripts={data.scripts}
              onSaveScript={handleSaveScript}
              onDeleteScript={handleDeleteScript}
              onNotify={notify}
            />
          )}

          {activeSection === 'finance' && (
            <FinanceView
              currency={data.profile.currency}
              finances={data.finances}
              clientPayments={data.clientPayments}
              clients={data.clients}
              onSaveFinance={handleSaveFinance}
              onDeleteFinance={handleDeleteFinance}
              onSavePayment={handleSavePayment}
              onDeletePayment={handleDeletePayment}
              onRecordClientInstallment={handleRecordClientInstallment}
              onExportCsv={handleExportCsv}
              onNotify={notify}
            />
          )}

          {activeSection === 'clients' && (
            <ClientsView
              currency={data.profile.currency}
              clients={data.clients}
              projects={data.projects}
              clientPayments={data.clientPayments}
              onSaveClient={handleSaveClient}
              onDeleteClient={handleDeleteClient}
              onNotify={notify}
            />
          )}

          {activeSection === 'backup' && (
            <BackupView
              data={data}
              onExportJson={handleExportJson}
              onExportCsv={handleExportCsv}
              onRestoreBackup={(restored) => setData(restored)}
              onLoadSampleData={() => setData(createSeedData())}
              onClearAllData={() => setData(getEmptyDataStore())}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Transient Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium shadow-2xl shadow-black/60 ${
            toast.tone === 'error'
              ? 'bg-[#1a1012] border-[#DC2626] text-red-200'
              : 'bg-[#141418] border-[#2c2c34] text-zinc-100'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 text-[#EF4444] shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
