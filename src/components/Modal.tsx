import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  maxHeightClass?: string;
  heightClass?: string;
  dismissible?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  maxHeightClass = 'max-h-[90vh]',
  heightClass = '',
  dismissible = true,
  footer,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (dismissible && e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose, dismissible]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} rounded-xl bg-surface-container-lowest border border-outline-variant shadow-xl overflow-hidden flex flex-col ${heightClass} ${maxHeightClass}`}
      >
        <header className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 border-b border-outline-variant shrink-0">
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="font-title text-[16px] leading-6 font-semibold text-on-surface"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="font-body text-[13px] leading-[18px] text-on-surface-variant mt-1">
                {subtitle}
              </p>
            )}
          </div>
          {dismissible && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </header>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2.5 px-5 sm:px-6 py-4 bg-surface-container-low/60 border-t border-outline-variant shrink-0">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
