import React, { useRef } from 'react';
import {
  Briefcase,
  CalendarDays,
  Camera,
  Clapperboard,
  DatabaseBackup,
  Download,
  FileText,
  Trash2,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { NavSection, StudioProfile } from '../types';
import { compressImageFile } from '../utils/storage';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  profile: StudioProfile;
  onUpdateLogo: (logoDataUrl: string) => void;
  onQuickExport: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home & Portfolio', Icon: Clapperboard },
  { id: 'gear', label: 'Gear & Packing', Icon: Camera },
  { id: 'calendar', label: 'Calendar & Schedule', Icon: CalendarDays },
  { id: 'scripts', label: 'Scripts & Shot List', Icon: FileText },
  { id: 'finance', label: 'Finance & Income', Icon: Wallet },
  { id: 'clients', label: 'Client Directory', Icon: Users },
  { id: 'backup', label: 'Backup & Data', Icon: DatabaseBackup },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  profile,
  onUpdateLogo,
  onQuickExport,
  mobileOpen,
  onCloseMobile,
  onNotify,
}: SidebarProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 420, 0.88);
      onUpdateLogo(dataUrl);
      onNotify('Studio logo updated locally.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to upload logo.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const sidebarContent = (
    <aside className="flex flex-col h-full w-[264px] bg-[#0d0d10] border-r border-[#26262c] select-none">
      {/* Brand & Custom Logo Upload Slot */}
      <div className="px-5 pt-6 pb-5 border-b border-[#26262c]">
        <div className="flex items-center justify-between lg:hidden mb-3">
          <span className="text-xs font-medium text-zinc-500">Navigation</span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-[#1e1e23] cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <input
          ref={logoInputRef}
          type="file"
          accept="image/*"
          onChange={handleLogoUpload}
          className="hidden"
        />

        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="group relative h-14 w-14 rounded-xl bg-[#15151a] border border-[#2c2c34] hover:border-[#DC2626] flex items-center justify-center overflow-hidden transition-colors shrink-0 cursor-pointer"
            title={profile.logoImage ? 'Replace studio logo' : 'Upload custom logo'}
            aria-label={profile.logoImage ? 'Replace studio logo' : 'Upload custom logo'}
          >
            {profile.logoImage ? (
              <>
                <img
                  src={profile.logoImage}
                  alt={`${profile.brandName} logo`}
                  className="h-full w-full object-contain p-1.5"
                />
                <span className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Upload className="h-4 w-4 text-white" />
                </span>
              </>
            ) : (
              <span className="flex flex-col items-center justify-center gap-0.5 text-zinc-400 group-hover:text-white transition-colors">
                <Upload className="h-4 w-4 text-[#DC2626]" />
                <span className="text-[10px] font-medium leading-none">Logo</span>
              </span>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="font-display text-3xl font-bold tracking-tight text-white leading-none truncate">
              {profile.brandName || 'R7XF'}
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="text-xs text-zinc-400 hover:text-[#EF4444] transition-colors cursor-pointer whitespace-nowrap"
              >
                {profile.logoImage ? 'Change logo' : 'Upload logo'}
              </button>
              {profile.logoImage && (
                <>
                  <span className="text-zinc-700" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateLogo('');
                      onNotify('Custom logo removed.');
                    }}
                    className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
                    aria-label="Remove custom logo"
                    title="Remove custom logo"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectSection(id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#DC2626] text-white'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-[#17171b]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Quick Action */}
      <div className="p-4 border-t border-[#26262c]">
        <div className="flex items-center gap-2 text-xs text-zinc-500 mb-3 px-1">
          <Briefcase className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
          <span className="truncate">{profile.fullName}</span>
        </div>
        <button
          type="button"
          onClick={onQuickExport}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-zinc-200 bg-[#17171b] border border-[#26262c] hover:border-[#DC2626] hover:text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5 text-[#DC2626]" />
          <span>Save Backup File</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <div className="hidden lg:block fixed inset-y-0 left-0 z-30 w-[264px]">
        {sidebarContent}
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          {sidebarContent}
        </div>
      )}
    </>
  );
}
