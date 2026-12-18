import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ClientRecord, ProjectEvent, ProjectStatus } from '../../types';
import { createId, formatDisplayDate, formatShortDate, getTodayISO } from '../../utils/storage';
import {
  ConfirmDialog,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
  PRIMARY_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from '../ui/Shared';

interface CalendarViewProps {
  projects: ProjectEvent[];
  clients: ClientRecord[];
  onSaveProject: (project: ProjectEvent) => void;
  onDeleteProject: (id: string) => void;
  onUpdateStatus: (id: string, status: ProjectStatus) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const STATUSES: ProjectStatus[] = ['Pending', 'Shooting Done', 'Editing', 'Delivered'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function statusColorClass(status: ProjectStatus): string {
  switch (status) {
    case 'Delivered':
      return 'text-emerald-400';
    case 'Editing':
      return 'text-amber-400';
    case 'Shooting Done':
      return 'text-sky-400';
    default:
      return 'text-[#EF4444]';
  }
}

export function CalendarView({
  projects,
  clients,
  onSaveProject,
  onDeleteProject,
  onUpdateStatus,
  onNotify,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');
  const [search, setSearch] = useState('');

  const today = getTodayISO();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDay, setSelectedDay] = useState<string>(today);

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProjectEvent | null>(null);
  const [draft, setDraft] = useState<ProjectEvent>({
    id: '',
    title: '',
    client: '',
    shootDate: today,
    shootTime: '09:00',
    location: '',
    editingDeadline: today,
    status: 'Pending',
    notes: '',
  });

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...projects]
      .filter((p) => {
        if (statusFilter !== 'All' && p.status !== statusFilter) return false;
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.client.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.shootDate.localeCompare(b.shootDate));
  }, [projects, statusFilter, search]);

  const calendarCells = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const cells: { iso: string; day: number; inMonth: boolean }[] = [];

    const prevMonthDays = new Date(cursor.year, cursor.month, 0).getDate();
    for (let i = startWeekday - 1; i >= 0; i--) {
      const day = prevMonthDays - i;
      const d = new Date(cursor.year, cursor.month - 1, day);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      cells.push({ iso, day, inMonth: false });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(
        day
      ).padStart(2, '0')}`;
      cells.push({ iso, day, inMonth: true });
    }

    const trailing = (7 - (cells.length % 7)) % 7;
    for (let day = 1; day <= trailing; day++) {
      const d = new Date(cursor.year, cursor.month + 1, day);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      cells.push({ iso, day, inMonth: false });
    }
    return cells;
  }, [cursor]);

  const selectedDayEvents = useMemo(() => {
    return projects.filter(
      (p) => p.shootDate === selectedDay || p.editingDeadline === selectedDay
    );
  }, [projects, selectedDay]);

  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const openNew = (presetDate?: string) => {
    const baseDate = presetDate || selectedDay || today;
    setDraft({
      id: '',
      title: '',
      client: '',
      shootDate: baseDate,
      shootTime: '10:00',
      location: '',
      editingDeadline: baseDate,
      status: 'Pending',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (project: ProjectEvent) => {
    setDraft({ ...project });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      onNotify('Enter a project title.', 'error');
      return;
    }
    onSaveProject({
      ...draft,
      id: draft.id || createId('prj'),
      title: draft.title.trim(),
      client: draft.client.trim() || 'Independent',
      location: draft.location.trim(),
      notes: draft.notes.trim(),
    });
    setModalOpen(false);
    onNotify(draft.id ? 'Project updated.' : 'Shoot scheduled.');
  };

  const shiftMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const counts = useMemo(() => {
    return {
      Pending: projects.filter((p) => p.status === 'Pending').length,
      'Shooting Done': projects.filter((p) => p.status === 'Shooting Done').length,
      Editing: projects.filter((p) => p.status === 'Editing').length,
      Delivered: projects.filter((p) => p.status === 'Delivered').length,
    };
  }, [projects]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#26262c]">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white">
            Calendar & Project Schedule
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Coordinate shoot dates, locations, post-production deadlines, and delivery statuses.
          </p>
        </div>
        <button type="button" onClick={() => openNew()} className={PRIMARY_BTN_CLASS}>
          <Plus className="h-4 w-4" />
          <span>Schedule Shoot</span>
        </button>
      </div>

      {/* Status Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(statusFilter === st ? 'All' : st)}
            className={`text-left bg-[#111114] border rounded-xl p-4 transition-colors cursor-pointer ${
              statusFilter === st
                ? 'border-[#DC2626]'
                : 'border-[#26262c] hover:border-[#3a3a43]'
            }`}
          >
            <div className={`text-xs font-medium ${statusColorClass(st)}`}>{st}</div>
            <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
              {counts[st]}
            </div>
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-[#111114] border border-[#26262c] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'calendar' ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Month Calendar
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'list' ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Project List
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects, clients..."
              className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#111114] border border-[#26262c] rounded-lg text-zinc-100 placeholder:text-zinc-500 focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          {statusFilter !== 'All' && (
            <button
              type="button"
              onClick={() => setStatusFilter('All')}
              className="text-xs text-[#EF4444] hover:underline cursor-pointer"
            >
              Clear filter
            </button>
          )}
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
          {/* Calendar Grid */}
          <div className="bg-[#111114] border border-[#26262c] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#26262c]">
              <h2 className="font-display text-2xl font-bold text-white">{monthLabel}</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setCursor({ year: now.getFullYear(), month: now.getMonth() });
                    setSelectedDay(today);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-300 bg-[#17171b] border border-[#26262c] hover:text-white rounded-md cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="p-1.5 rounded-md bg-[#17171b] border border-[#26262c] text-zinc-300 hover:text-white cursor-pointer"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="p-1.5 rounded-md bg-[#17171b] border border-[#26262c] text-zinc-300 hover:text-white cursor-pointer"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 border-b border-[#26262c] bg-[#0e0e11]">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-2.5 text-center text-xs font-medium text-zinc-500"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-[#202026]">
              {calendarCells.map((cell) => {
                const shoots = filteredProjects.filter((p) => p.shootDate === cell.iso);
                const deadlines = filteredProjects.filter((p) => p.editingDeadline === cell.iso);
                const isSelected = cell.iso === selectedDay;
                const isToday = cell.iso === today;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDay(cell.iso)}
                    className={`min-h-[92px] sm:min-h-[104px] p-2 text-left flex flex-col justify-start transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#DC2626]/12 ring-1 ring-inset ring-[#DC2626]'
                        : cell.inMonth
                        ? 'bg-[#111114] hover:bg-[#17171b]'
                        : 'bg-[#0b0b0d] text-zinc-600 hover:bg-[#121216]'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-mono tabular-nums ${
                        isToday
                          ? 'bg-[#DC2626] text-white font-semibold'
                          : cell.inMonth
                          ? 'text-zinc-200'
                          : 'text-zinc-600'
                      }`}
                    >
                      {cell.day}
                    </span>

                    <div className="mt-1.5 space-y-1 w-full overflow-hidden">
                      {shoots.slice(0, 2).map((p) => (
                        <div
                          key={`s-${p.id}`}
                          className="text-[11px] leading-tight truncate text-zinc-100 bg-[#DC2626]/25 border border-[#DC2626]/40 rounded px-1.5 py-0.5"
                          title={`Shoot: ${p.title}`}
                        >
                          {p.title}
                        </div>
                      ))}
                      {deadlines.slice(0, 2).map((p) => (
                        <div
                          key={`d-${p.id}`}
                          className="text-[11px] leading-tight truncate text-amber-200 bg-amber-500/15 border border-amber-500/35 rounded px-1.5 py-0.5"
                          title={`Edit due: ${p.title}`}
                        >
                          Due: {p.title}
                        </div>
                      ))}
                      {shoots.length + deadlines.length > 4 && (
                        <div className="text-[10px] text-zinc-400 px-1">
                          +{shoots.length + deadlines.length - 4} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-5 px-5 py-3 border-t border-[#26262c] bg-[#0e0e11] text-xs text-zinc-400">
              <span>Red outline = Shoot Day</span>
              <span aria-hidden="true">·</span>
              <span>Amber outline = Editing Deadline</span>
            </div>
          </div>

          {/* Selected Day Panel */}
          <div className="bg-[#111114] border border-[#26262c] rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#26262c]">
              <div>
                <div className="text-xs text-zinc-500">Selected Date</div>
                <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                  {formatDisplayDate(selectedDay)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => openNew(selectedDay)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#DC2626] hover:bg-[#EF4444] rounded-md cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>

            {selectedDayEvents.length === 0 ? (
              <p className="text-sm text-zinc-400 py-6 text-center leading-relaxed">
                No shoots or editing deadlines scheduled for this date.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedDayEvents.map((p) => {
                  const isShoot = p.shootDate === selectedDay;
                  const isDue = p.editingDeadline === selectedDay;
                  return (
                    <div
                      key={p.id}
                      className="p-3.5 rounded-lg bg-[#0d0d10] border border-[#26262c] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={isShoot ? 'text-[#EF4444] font-medium' : 'text-amber-400 font-medium'}>
                          {isShoot && isDue
                            ? 'Shoot & Deadline'
                            : isShoot
                            ? 'Shoot Day'
                            : 'Editing Deadline'}
                        </span>
                        <span className={`font-medium ${statusColorClass(p.status)}`}>
                          {p.status}
                        </span>
                      </div>
                      <div className="font-medium text-zinc-100">{p.title}</div>
                      <div className="text-xs text-zinc-400 space-y-1">
                        <div>{p.client}</div>
                        {p.shootTime && isShoot && (
                          <div className="inline-flex items-center gap-1.5 mr-3 font-mono tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-zinc-500" />
                            {p.shootTime}
                          </div>
                        )}
                        {p.location && (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                            <span className="truncate">{p.location}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#202026]">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="text-xs text-zinc-300 hover:text-white px-2 py-1 rounded hover:bg-[#1e1e23] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="text-xs text-zinc-400 hover:text-[#EF4444] px-2 py-1 rounded hover:bg-[#1e1e23] cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-5 w-5" />}
          title="No scheduled projects match"
          description="Schedule your next shoot with date, time, location, and post-production deadline."
          actionLabel="Schedule Shoot"
          onAction={() => openNew()}
        />
      ) : (
        <div className="bg-[#111114] border border-[#26262c] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#26262c] bg-[#0e0e11] text-xs font-medium text-zinc-400">
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Shoot Date & Time</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Editing Deadline</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26262c] text-sm">
                {filteredProjects.map((p) => {
                  const isOverdue = p.status !== 'Delivered' && p.editingDeadline < today;
                  return (
                    <tr key={p.id} className="hover:bg-[#17171b] transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-zinc-100">{p.title}</div>
                        <div className="text-xs text-zinc-500 mt-0.5">{p.client}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-zinc-300 whitespace-nowrap">
                        {formatShortDate(p.shootDate)}
                        {p.shootTime ? ` · ${p.shootTime}` : ''}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-400 max-w-[200px] truncate">
                        {p.location || '—'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div
                          className={`font-mono text-xs tabular-nums ${
                            isOverdue ? 'text-[#EF4444] font-medium' : 'text-zinc-300'
                          }`}
                        >
                          {formatDisplayDate(p.editingDeadline)}
                        </div>
                        {isOverdue && (
                          <div className="text-[11px] text-[#EF4444]">Overdue</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={p.status}
                          onChange={(e) =>
                            onUpdateStatus(p.id, e.target.value as ProjectStatus)
                          }
                          className={`bg-[#0d0d10] border border-[#26262c] rounded-md px-2.5 py-1.5 text-xs font-medium focus:border-[#DC2626] focus:outline-none cursor-pointer ${statusColorClass(
                            p.status
                          )}`}
                          aria-label={`Status for ${p.title}`}
                        >
                          {STATUSES.map((st) => (
                            <option key={st} value={st} className="text-zinc-100">
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-[#232329] cursor-pointer"
                            aria-label={`Edit ${p.title}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="p-1.5 rounded-md text-zinc-400 hover:text-[#EF4444] hover:bg-[#232329] cursor-pointer"
                            aria-label={`Delete ${p.title}`}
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

      {/* Add / Edit Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? 'Edit Project Schedule' : 'Schedule New Shoot'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Project Title</label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Commercial Shoot Name"
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Client</label>
              <input
                type="text"
                list="calendar-clients-list"
                value={draft.client}
                onChange={(e) => setDraft((d) => ({ ...d, client: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Client or Brand"
              />
              <datalist id="calendar-clients-list">
                {clients.map((c) => (
                  <option key={c.id} value={c.company || c.name} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS}>Shoot Date</label>
              <input
                type="date"
                value={draft.shootDate}
                onChange={(e) => setDraft((d) => ({ ...d, shootDate: e.target.value }))}
                className={`${INPUT_CLASS} font-mono`}
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Call Time</label>
              <input
                type="time"
                value={draft.shootTime}
                onChange={(e) => setDraft((d) => ({ ...d, shootTime: e.target.value }))}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Editing Deadline</label>
              <input
                type="date"
                value={draft.editingDeadline}
                onChange={(e) => setDraft((d) => ({ ...d, editingDeadline: e.target.value }))}
                className={`${INPUT_CLASS} font-mono`}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Location</label>
              <input
                type="text"
                value={draft.location}
                onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Studio address or outdoor location"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Status</label>
              <select
                value={draft.status}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, status: e.target.value as ProjectStatus }))
                }
                className={INPUT_CLASS}
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Production Notes</label>
            <textarea
              rows={3}
              value={draft.notes}
              onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              className={`${INPUT_CLASS} resize-y`}
              placeholder="Permits, call sheet details, deliverables..."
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
              Save Schedule
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Scheduled Project?"
        description={`"${deleteTarget?.title}" will be permanently removed from your calendar.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteProject(deleteTarget.id);
            onNotify('Project removed from calendar.');
          }
        }}
      />
    </div>
  );
}
