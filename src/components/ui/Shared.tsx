import React, { useEffect, useState } from 'react';
import { Film, X } from 'lucide-react';
import { SocialLinks } from '../../types';
import { normalizeUrl } from '../../utils/storage';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#141418] text-zinc-500 border border-[#26262c] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Film className="h-7 w-7 text-zinc-600 mb-2" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="text-xs text-zinc-500 text-center px-3 line-clamp-2">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-xl',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col bg-[#111114] border border-[#26262c] rounded-xl shadow-2xl shadow-black/60`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#26262c] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-100 leading-tight">
              {title}
            </h2>
            {subtitle && <p className="text-sm text-zinc-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-[#1e1e23] transition-colors shrink-0 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = true,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-zinc-300 leading-relaxed">{description}</p>
      <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-[#26262c]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-zinc-300 bg-[#17171b] border border-[#26262c] rounded-lg hover:bg-[#1e1e23] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            destructive
              ? 'bg-[#DC2626] hover:bg-[#EF4444]'
              : 'bg-zinc-700 hover:bg-zinc-600'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 border border-dashed border-[#26262c] rounded-xl bg-[#0e0e11]">
      <div className="h-12 w-12 rounded-xl bg-[#17171b] border border-[#26262c] flex items-center justify-center text-zinc-400 mb-4">
        {icon}
      </div>
      <h3 className="font-display text-xl font-semibold text-zinc-100">{title}</h3>
      <p className="text-sm text-zinc-400 max-w-md mt-1.5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#DC2626] hover:bg-[#EF4444] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function YouTubeIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

export function TikTokIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export function InstagramIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

export function FacebookIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

export const SOCIAL_PLATFORMS: {
  key: keyof SocialLinks;
  label: string;
  placeholder: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourchannel', Icon: YouTubeIcon },
  { key: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@yourhandle', Icon: TikTokIcon },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourpage', Icon: InstagramIcon },
  { key: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/yourpage', Icon: FacebookIcon },
];

export function SocialLinkRow({
  links,
  compact = false,
}: {
  links: SocialLinks;
  compact?: boolean;
}) {
  const active = SOCIAL_PLATFORMS.filter((p) => links[p.key]?.trim());
  if (active.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center ${compact ? 'gap-1.5' : 'gap-2'}`}>
      {active.map(({ key, label, Icon }) => (
        <a
          key={key}
          href={normalizeUrl(links[key])}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`inline-flex items-center gap-1.5 rounded-md border border-[#26262c] bg-[#17171b] text-zinc-300 hover:text-white hover:border-[#DC2626] hover:bg-[#DC2626]/10 transition-colors whitespace-nowrap shrink-0 ${
            compact ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-xs font-medium'
          }`}
          title={`Open on ${label}`}
          aria-label={`Open on ${label}`}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" />
          {!compact && <span>{label}</span>}
        </a>
      ))}
    </div>
  );
}

export const INPUT_CLASS =
  'w-full px-3.5 py-2.5 text-sm bg-[#0c0c0f] border border-[#26262c] rounded-lg text-zinc-100 placeholder:text-zinc-500 focus:border-[#DC2626] focus:outline-none transition-colors';

export const LABEL_CLASS = 'block text-xs font-medium text-zinc-400 mb-1.5';

export const PRIMARY_BTN_CLASS =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#DC2626] hover:bg-[#EF4444] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const SECONDARY_BTN_CLASS =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-zinc-200 bg-[#17171b] border border-[#26262c] hover:bg-[#1e1e23] hover:border-[#3a3a43] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
