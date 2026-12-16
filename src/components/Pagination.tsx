import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'mục',
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, currentPage), safeTotalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);

  const [inputValue, setInputValue] = useState(String(safePage));

  useEffect(() => {
    setInputValue(String(safePage));
  }, [safePage, safeTotalPages]);

  const commitPageInput = () => {
    const parsed = parseInt(inputValue.trim(), 10);
    if (Number.isFinite(parsed)) {
      const target = Math.min(safeTotalPages, Math.max(1, parsed));
      setInputValue(String(target));
      if (target !== safePage) {
        onPageChange(target);
      }
    } else {
      setInputValue(String(safePage));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    commitPageInput();
  };

  return (
    <div className="px-4 sm:px-5 py-3 bg-surface-container-low/50 border-t border-outline-variant flex flex-wrap items-center justify-between gap-3 no-print">
      <span className="font-body text-[13px] text-on-surface-variant tabular-nums">
        {totalItems === 0
          ? `0 ${itemLabel}`
          : `Hiển thị ${startItem}–${endItem} / ${totalItems} ${itemLabel}`}
      </span>

      <nav aria-label="Phân trang" className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(1)}
          title="Trang đầu"
          aria-label="Trang đầu"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low disabled:bg-surface-container-low disabled:text-on-surface-variant disabled:opacity-45 transition-colors"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          title="Trang trước"
          aria-label="Trang trước"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low disabled:bg-surface-container-low disabled:text-on-surface-variant disabled:opacity-45 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <form onSubmit={handleSubmit} className="inline-flex items-center gap-1.5 px-1.5">
          <span className="font-label text-[12px] text-on-surface-variant select-none">
            Trang
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value.replace(/\D/g, ''))}
            onFocus={(e) => e.target.select()}
            onBlur={commitPageInput}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setInputValue(String(safePage));
                e.currentTarget.blur();
              }
            }}
            aria-label={`Số trang hiện tại, tổng ${safeTotalPages} trang`}
            title={`Nhập số trang (1–${safeTotalPages}) rồi nhấn Enter`}
            className="w-11 h-8 px-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest font-mono text-[12px] font-medium text-center text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none tabular-nums"
          />
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums select-none">
            / {safeTotalPages}
          </span>
        </form>

        <button
          type="button"
          disabled={safePage >= safeTotalPages}
          onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          title="Trang sau"
          aria-label="Trang sau"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low disabled:bg-surface-container-low disabled:text-on-surface-variant disabled:opacity-45 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          disabled={safePage >= safeTotalPages}
          onClick={() => onPageChange(safeTotalPages)}
          title="Trang cuối"
          aria-label="Trang cuối"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low disabled:bg-surface-container-low disabled:text-on-surface-variant disabled:opacity-45 transition-colors"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>
      </nav>
    </div>
  );
}
