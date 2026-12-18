import React, { useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  Edit3,
  FileText,
  Plus,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { ScriptDocument, ScriptFormat, ShotItem } from '../../types';
import { createId, formatDisplayDate, getTodayISO } from '../../utils/storage';
import {
  ConfirmDialog,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
  PRIMARY_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from '../ui/Shared';

interface ScriptsViewProps {
  scripts: ScriptDocument[];
  onSaveScript: (script: ScriptDocument) => void;
  onDeleteScript: (id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const SCRIPT_FORMATS: ScriptFormat[] = [
  'Commercial',
  'Short Film',
  'Music Video',
  'Documentary',
  'YouTube',
  'Social Reel',
];

export function ScriptsView({
  scripts,
  onSaveScript,
  onDeleteScript,
  onNotify,
}: ScriptsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(scripts[0]?.id ?? '');
  const [editorTab, setEditorTab] = useState<'script' | 'shots'>('script');
  const [search, setSearch] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [newScriptModal, setNewScriptModal] = useState(false);
  const [newMeta, setNewMeta] = useState({
    title: '',
    client: '',
    format: 'Commercial' as ScriptFormat,
    duration: '01:00',
  });

  const [shotModalOpen, setShotModalOpen] = useState(false);
  const [shotDraft, setShotDraft] = useState<ShotItem>({
    id: '',
    scene: '01',
    shotNumber: '1A',
    angle: 'Medium Close-Up',
    lens: '35mm Anamorphic',
    lighting: 'Soft key + red rim light',
    movement: 'Slow gimbal push-in',
    description: '',
    completed: false,
  });

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'script' | 'shot';
    id: string;
    label: string;
  } | null>(null);

  const filteredScripts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scripts.filter((s) => {
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.client.toLowerCase().includes(q) ||
        s.format.toLowerCase().includes(q)
      );
    });
  }, [scripts, search]);

  const activeScript = useMemo(() => {
    return scripts.find((s) => s.id === selectedId) ?? filteredScripts[0] ?? null;
  }, [scripts, selectedId, filteredScripts]);

  const wordCount = useMemo(() => {
    if (!activeScript?.content.trim()) return 0;
    return activeScript.content.trim().split(/\s+/).length;
  }, [activeScript?.content]);

  const createScript = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMeta.title.trim()) {
      onNotify('Enter a script title.', 'error');
      return;
    }
    const created: ScriptDocument = {
      id: createId('scr'),
      title: newMeta.title.trim(),
      client: newMeta.client.trim() || 'Internal',
      format: newMeta.format,
      duration: newMeta.duration.trim() || '01:00',
      updatedAt: getTodayISO(),
      content: `INT. LOCATION - DAY\n\nDescribe the opening frame, lighting mood, and camera energy.\n`,
      shots: [],
    };
    onSaveScript(created);
    setSelectedId(created.id);
    setNewScriptModal(false);
    setNewMeta({ title: '', client: '', format: 'Commercial', duration: '01:00' });
    onNotify('New script created.');
  };

  const updateActive = (patch: Partial<ScriptDocument>) => {
    if (!activeScript) return;
    onSaveScript({
      ...activeScript,
      ...patch,
      updatedAt: getTodayISO(),
    });
  };

  const insertBlock = (snippet: string) => {
    if (!activeScript) return;
    const el = textareaRef.current;
    if (!el) {
      updateActive({ content: `${activeScript.content}\n\n${snippet}` });
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const before = activeScript.content.slice(0, start);
    const after = activeScript.content.slice(end);
    const prefix = before.length > 0 && !before.endsWith('\n\n') ? '\n\n' : '';
    const nextContent = `${before}${prefix}${snippet}${after}`;
    updateActive({ content: nextContent });
    setTimeout(() => {
      el.focus();
      const pos = before.length + prefix.length + snippet.length;
      el.setSelectionRange(pos, pos);
    }, 0);
  };

  const openNewShot = () => {
    const nextNum = (activeScript?.shots.length ?? 0) + 1;
    setShotDraft({
      id: '',
      scene: String(Math.ceil(nextNum / 2)).padStart(2, '0'),
      shotNumber: `${nextNum}A`,
      angle: 'Medium Shot',
      lens: '35mm',
      lighting: '',
      movement: 'Static',
      description: '',
      completed: false,
    });
    setShotModalOpen(true);
  };

  const openEditShot = (shot: ShotItem) => {
    setShotDraft({ ...shot });
    setShotModalOpen(true);
  };

  const handleSaveShot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScript) return;
    if (!shotDraft.angle.trim() && !shotDraft.description.trim()) {
      onNotify('Add a camera angle or shot description.', 'error');
      return;
    }
    const normalized: ShotItem = {
      ...shotDraft,
      id: shotDraft.id || createId('sh'),
      scene: shotDraft.scene.trim() || '01',
      shotNumber: shotDraft.shotNumber.trim() || '1A',
      angle: shotDraft.angle.trim(),
      lens: shotDraft.lens.trim(),
      lighting: shotDraft.lighting.trim(),
      movement: shotDraft.movement.trim(),
      description: shotDraft.description.trim(),
    };
    const exists = activeScript.shots.some((s) => s.id === normalized.id);
    const nextShots = exists
      ? activeScript.shots.map((s) => (s.id === normalized.id ? normalized : s))
      : [...activeScript.shots, normalized];
    updateActive({ shots: nextShots });
    setShotModalOpen(false);
    onNotify(exists ? 'Shot updated.' : 'Shot added to list.');
  };

  const toggleShotComplete = (shotId: string) => {
    if (!activeScript) return;
    const nextShots = activeScript.shots.map((s) =>
      s.id === shotId ? { ...s, completed: !s.completed } : s
    );
    updateActive({ shots: nextShots });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#26262c]">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white">
            Scripts & Shot List
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Write production scripts and attach detailed camera angles, lenses, and lighting setups per scene.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewScriptModal(true)}
          className={PRIMARY_BTN_CLASS}
        >
          <Plus className="h-4 w-4" />
          <span>New Script</span>
        </button>
      </div>

      {/* Master-Detail Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[300px_1fr] gap-6 items-start">
        {/* Script Library List */}
        <aside className="bg-[#111114] border border-[#26262c] rounded-xl overflow-hidden">
          <div className="p-3.5 border-b border-[#26262c]">
            <div className="relative">
              <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter scripts..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#0c0c0f] border border-[#26262c] rounded-lg text-zinc-100 placeholder:text-zinc-500 focus:border-[#DC2626] focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-[#202026] max-h-[520px] overflow-y-auto">
            {filteredScripts.length === 0 ? (
              <div className="p-6 text-center text-sm text-zinc-500">
                No scripts found. Create one to start writing.
              </div>
            ) : (
              filteredScripts.map((s) => {
                const active = activeScript?.id === s.id;
                const doneShots = s.shots.filter((sh) => sh.completed).length;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedId(s.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#DC2626]/12'
                        : 'hover:bg-[#17171b]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                      <span className={active ? 'text-[#EF4444] font-medium' : ''}>{s.format}</span>
                      <span className="font-mono tabular-nums">{s.duration}</span>
                    </div>
                    <div className={`font-medium mt-1 truncate ${active ? 'text-white' : 'text-zinc-200'}`}>
                      {s.title}
                    </div>
                    <div className="text-xs text-zinc-500 mt-1 flex items-center justify-between gap-2">
                      <span className="truncate">{s.client}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {doneShots}/{s.shots.length} shots
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Script / Shot List Editor */}
        {!activeScript ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="Select or create a script"
            description="Draft commercials, short films, or reels with linked scene-by-scene shot lists."
            actionLabel="Create First Script"
            onAction={() => setNewScriptModal(true)}
          />
        ) : (
          <div className="bg-[#111114] border border-[#26262c] rounded-xl overflow-hidden">
            {/* Script Metadata Header */}
            <div className="p-5 sm:p-6 border-b border-[#26262c] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1 min-w-0 space-y-3">
                  <input
                    type="text"
                    value={activeScript.title}
                    onChange={(e) => updateActive({ title: e.target.value })}
                    className="w-full bg-transparent font-display text-3xl font-bold text-white border-b border-transparent focus:border-[#DC2626] focus:outline-none pb-0.5"
                    aria-label="Script title"
                  />
                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                    <input
                      type="text"
                      value={activeScript.client}
                      onChange={(e) => updateActive({ client: e.target.value })}
                      className="bg-[#0c0c0f] border border-[#26262c] rounded-md px-2.5 py-1 text-xs text-zinc-200 focus:border-[#DC2626] focus:outline-none w-40"
                      placeholder="Client"
                      aria-label="Client name"
                    />
                    <select
                      value={activeScript.format}
                      onChange={(e) =>
                        updateActive({ format: e.target.value as ScriptFormat })
                      }
                      className="bg-[#0c0c0f] border border-[#26262c] rounded-md px-2.5 py-1 text-xs text-zinc-200 focus:border-[#DC2626] focus:outline-none"
                      aria-label="Script format"
                    >
                      {SCRIPT_FORMATS.map((fmt) => (
                        <option key={fmt} value={fmt}>
                          {fmt}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={activeScript.duration}
                      onChange={(e) => updateActive({ duration: e.target.value })}
                      className="bg-[#0c0c0f] border border-[#26262c] rounded-md px-2.5 py-1 text-xs font-mono tabular-nums text-zinc-200 focus:border-[#DC2626] focus:outline-none w-24"
                      placeholder="01:00"
                      aria-label="Estimated duration"
                    />
                    <span className="text-zinc-500">
                      Updated {formatDisplayDate(activeScript.updatedAt)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({
                      type: 'script',
                      id: activeScript.id,
                      label: activeScript.title,
                    })
                  }
                  className="p-2 rounded-lg text-zinc-400 hover:text-[#EF4444] hover:bg-[#1e1e23] transition-colors shrink-0 cursor-pointer"
                  aria-label="Delete script"
                  title="Delete script"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="inline-flex p-1 bg-[#0b0b0e] border border-[#26262c] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setEditorTab('script')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      editorTab === 'script'
                        ? 'bg-[#DC2626] text-white'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    Script Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('shots')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      editorTab === 'shots'
                        ? 'bg-[#DC2626] text-white'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    Shot List ({activeScript.shots.length})
                  </button>
                </div>

                {editorTab === 'script' ? (
                  <div className="text-xs font-mono tabular-nums text-zinc-500">
                    {wordCount} words · ~{Math.max(1, Math.round(wordCount / 140))} min read
                  </div>
                ) : (
                  <button type="button" onClick={openNewShot} className={PRIMARY_BTN_CLASS}>
                    <Plus className="h-4 w-4" />
                    <span>Add Shot</span>
                  </button>
                )}
              </div>
            </div>

            {editorTab === 'script' ? (
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-zinc-500 mr-1">Insert block:</span>
                  {[
                    { label: 'Scene Heading', text: 'INT. LOCATION - NIGHT\n' },
                    { label: 'Action', text: 'Describe the visual movement and camera focus.' },
                    { label: 'Voiceover', text: 'VOICEOVER\n"Line goes here."' },
                    { label: 'Super / Title', text: 'SUPER: TITLE TEXT ON SCREEN' },
                    { label: 'Cut To', text: 'CUT TO:' },
                  ].map((b) => (
                    <button
                      key={b.label}
                      type="button"
                      onClick={() => insertBlock(b.text)}
                      className="px-2.5 py-1 text-xs text-zinc-300 bg-[#17171b] border border-[#26262c] hover:border-[#DC2626] hover:text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {b.label}
                    </button>
                  ))}
                </div>

                <textarea
                  ref={textareaRef}
                  value={activeScript.content}
                  onChange={(e) => updateActive({ content: e.target.value })}
                  rows={18}
                  className="w-full p-5 bg-[#0a0a0c] border border-[#26262c] rounded-xl text-zinc-200 font-mono text-sm leading-relaxed focus:border-[#DC2626] focus:outline-none resize-y"
                  placeholder="Write your script scenes, dialogue, voiceover, and cues here..."
                />
              </div>
            ) : (
              <div className="p-5 sm:p-6">
                {activeScript.shots.length === 0 ? (
                  <EmptyState
                    icon={<FileText className="h-5 w-5" />}
                    title="No shots added yet"
                    description="Break your script into scenes specifying camera angle, lens, lighting setup, and movement."
                    actionLabel="Add First Shot"
                    onAction={openNewShot}
                  />
                ) : (
                  <div className="space-y-3">
                    {activeScript.shots.map((shot) => (
                      <div
                        key={shot.id}
                        className={`p-4 rounded-xl border transition-colors ${
                          shot.completed
                            ? 'bg-emerald-950/12 border-emerald-900/40'
                            : 'bg-[#0d0d10] border-[#26262c] hover:border-[#3a3a43]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => toggleShotComplete(shot.id)}
                            className={`mt-0.5 shrink-0 cursor-pointer ${
                              shot.completed ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-200'
                            }`}
                            aria-label={`Toggle shot ${shot.shotNumber}`}
                          >
                            {shot.completed ? (
                              <CheckSquare className="h-5 w-5" />
                            ) : (
                              <Square className="h-5 w-5" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 text-sm">
                                <span className="font-mono text-xs font-semibold text-[#EF4444]">
                                  SC {shot.scene} / {shot.shotNumber}
                                </span>
                                <span className="font-medium text-white">{shot.angle}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditShot(shot)}
                                  className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-[#1e1e23] cursor-pointer"
                                  aria-label={`Edit shot ${shot.shotNumber}`}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      type: 'shot',
                                      id: shot.id,
                                      label: `Scene ${shot.scene} / Shot ${shot.shotNumber}`,
                                    })
                                  }
                                  className="p-1.5 rounded text-zinc-400 hover:text-[#EF4444] hover:bg-[#1e1e23] cursor-pointer"
                                  aria-label={`Delete shot ${shot.shotNumber}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {shot.description && (
                              <p className="text-sm text-zinc-300 mt-1.5 leading-relaxed">
                                {shot.description}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 mt-2.5">
                              {shot.lens && (
                                <span>
                                  <span className="text-zinc-500">Lens:</span>{' '}
                                  <span className="font-mono text-zinc-200">{shot.lens}</span>
                                </span>
                              )}
                              {shot.lighting && (
                                <span>
                                  <span className="text-zinc-500">Lighting:</span>{' '}
                                  <span className="text-zinc-200">{shot.lighting}</span>
                                </span>
                              )}
                              {shot.movement && (
                                <span>
                                  <span className="text-zinc-500">Movement:</span>{' '}
                                  <span className="text-zinc-200">{shot.movement}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* New Script Modal */}
      <Modal
        open={newScriptModal}
        onClose={() => setNewScriptModal(false)}
        title="Create New Script"
        maxWidth="max-w-md"
      >
        <form onSubmit={createScript} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Script Title</label>
            <input
              type="text"
              value={newMeta.title}
              onChange={(e) => setNewMeta((m) => ({ ...m, title: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="e.g., Launch Campaign — 30s Spot"
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Client / Project</label>
            <input
              type="text"
              value={newMeta.client}
              onChange={(e) => setNewMeta((m) => ({ ...m, client: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="Client name"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Format</label>
              <select
                value={newMeta.format}
                onChange={(e) =>
                  setNewMeta((m) => ({ ...m, format: e.target.value as ScriptFormat }))
                }
                className={INPUT_CLASS}
              >
                {SCRIPT_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Est. Duration</label>
              <input
                type="text"
                value={newMeta.duration}
                onChange={(e) => setNewMeta((m) => ({ ...m, duration: e.target.value }))}
                className={`${INPUT_CLASS} font-mono`}
                placeholder="01:00"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#26262c]">
            <button
              type="button"
              onClick={() => setNewScriptModal(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>
              Create Script
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Shot Modal */}
      <Modal
        open={shotModalOpen}
        onClose={() => setShotModalOpen(false)}
        title={shotDraft.id ? 'Edit Shot' : 'Add Shot to Scene'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveShot} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <label className={LABEL_CLASS}>Scene #</label>
              <input
                type="text"
                value={shotDraft.scene}
                onChange={(e) => setShotDraft((s) => ({ ...s, scene: e.target.value }))}
                className={`${INPUT_CLASS} font-mono`}
                placeholder="01"
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Shot #</label>
              <input
                type="text"
                value={shotDraft.shotNumber}
                onChange={(e) => setShotDraft((s) => ({ ...s, shotNumber: e.target.value }))}
                className={`${INPUT_CLASS} font-mono`}
                placeholder="1A"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className={LABEL_CLASS}>Lens</label>
              <input
                type="text"
                value={shotDraft.lens}
                onChange={(e) => setShotDraft((s) => ({ ...s, lens: e.target.value }))}
                className={`${INPUT_CLASS} font-mono`}
                placeholder="35mm T2.9"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Camera Angle / Shot Type</label>
              <input
                type="text"
                value={shotDraft.angle}
                onChange={(e) => setShotDraft((s) => ({ ...s, angle: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Wide, Close-Up, Low Angle..."
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Camera Movement</label>
              <input
                type="text"
                value={shotDraft.movement}
                onChange={(e) => setShotDraft((s) => ({ ...s, movement: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Static, Gimbal push, Pan..."
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Lighting Setup</label>
            <input
              type="text"
              value={shotDraft.lighting}
              onChange={(e) => setShotDraft((s) => ({ ...s, lighting: e.target.value }))}
              className={INPUT_CLASS}
              placeholder="e.g., Aputure 600d key + crimson tube rim"
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Shot Notes / Action</label>
            <textarea
              rows={3}
              value={shotDraft.description}
              onChange={(e) => setShotDraft((s) => ({ ...s, description: e.target.value }))}
              className={`${INPUT_CLASS} resize-y`}
              placeholder="Framing notes, cue points, props needed..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#26262c]">
            <button
              type="button"
              onClick={() => setShotModalOpen(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>
              Save Shot
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type === 'script' ? 'Script' : 'Shot'}?`}
        description={`"${deleteTarget?.label}" will be permanently removed.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'script') {
            onDeleteScript(deleteTarget.id);
            onNotify('Script deleted.');
          } else if (activeScript) {
            updateActive({
              shots: activeScript.shots.filter((s) => s.id !== deleteTarget.id),
            });
            onNotify('Shot removed.');
          }
        }}
      />
    </div>
  );
}
