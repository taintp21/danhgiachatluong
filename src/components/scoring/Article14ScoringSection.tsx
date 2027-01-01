import { AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';

export const ARTICLE_14_ITEMS: string[] = [
  'Vi phạm Hiến pháp, pháp luật của Nhà nước, kỷ luật của Đảng và Quân đội.',
  'Làm lộ lọt bí mật Nhà nước, bí mật quân sự.',
  'Suy thoái tư tưởng chính trị, đạo đức, lối sống.',
  'Tham nhũng, lãng phí, tiêu cực, lợi ích nhóm.',
  'Lạm quyền, cửa quyền.',
  'Bạo lực, xúc phạm danh dự, nhân phẩm.',
  'Sử dụng rượu bia, chất kích thích trái quy định.',
  'Tàng trữ, mua bán, vận chuyển, sử dụng trái phép chất ma túy và các chất cấm khác.',
  'Cho vay nặng lãi, đánh bạc dưới mọi hình thức.',
  'Mê tín dị đoan.',
  'Viết đơn thư nặc danh, vượt cấp sai quy định.',
  'Vi phạm đạo đức gia đình, thuần phong mỹ tục và chuẩn mực văn hóa.',
];

interface Article14ScoringSectionProps {
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  selectedItems: number[];
  onSelectedItemsChange: (items: number[] | ((previous: number[]) => number[])) => void;
  onCheckedChange: (checked: boolean) => void;
}

export function Article14ScoringSection({
  expanded,
  onExpandedChange,
  selectedItems,
  onSelectedItemsChange,
  onCheckedChange,
}: Article14ScoringSectionProps) {
  const allChecked = selectedItems.length === ARTICLE_14_ITEMS.length;

  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-xs">
      <header
        className={`px-4 sm:px-5 py-3 bg-surface-container-low/60 flex items-center justify-between gap-3 ${expanded ? 'border-b border-outline-variant' : ''}`}
      >
        <button
          type="button"
          onClick={() => onExpandedChange(!expanded)}
          aria-expanded={expanded}
          className="flex items-center gap-3 text-left min-w-0 flex-1"
        >
          {expanded ? (
            <ChevronDown className="w-5 h-5 text-on-surface-variant shrink-0" />
          ) : (
            <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" />
          )}
          <AlertTriangle className="w-5 h-5 text-error shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 className="font-title text-[14px] sm:text-[15px] leading-5 font-semibold text-on-surface">
              Vi phạm nghiêm trọng một trong các nội dung thuộc Điều 14 Bộ Quy tắc
            </h2>
            <p className="font-body text-[12px] sm:text-[13px] leading-[18px] text-on-surface-variant truncate">
              Chỉ cần vi phạm một nội dung sẽ bị trừ cố định 50 điểm; xếp loại căn cứ theo tổng điểm
              sau khi trừ.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            if (allChecked) {
              onSelectedItemsChange([]);
              onCheckedChange(false);
            } else {
              onSelectedItemsChange(ARTICLE_14_ITEMS.map((_, index) => index + 1));
              onCheckedChange(true);
            }
          }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-error/10 text-error font-label text-[12px] font-medium hover:bg-error/15 transition-colors whitespace-nowrap shrink-0"
        >
          <input
            type="checkbox"
            readOnly
            checked={allChecked}
            tabIndex={-1}
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded border-outline-variant text-error pointer-events-none accent-error"
          />
          <span>{allChecked ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
        </button>
      </header>

      {expanded && (
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3 bg-surface-container-low/20">
          {ARTICLE_14_ITEMS.map((itemText, index) => {
            const number = index + 1;
            const isSelected = selectedItems.includes(number);
            return (
              <label
                key={number}
                className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${isSelected ? 'border-error/40 bg-error/5' : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low/50'}`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={(event) => {
                    if (event.target.checked) {
                      onSelectedItemsChange((previous) => [...previous, number]);
                      onCheckedChange(true);
                    } else {
                      onSelectedItemsChange((previous) => {
                        const next = previous.filter((value) => value !== number);
                        if (next.length === 0) onCheckedChange(false);
                        return next;
                      });
                    }
                  }}
                  className="mt-0.5 w-4 h-4 rounded border-outline-variant text-error focus:ring-error/20 cursor-pointer accent-error shrink-0"
                />
                <span className="font-body text-[13px] leading-relaxed text-on-surface">
                  <strong className="font-mono font-semibold text-on-surface mr-1">
                    {number}.
                  </strong>
                  {itemText}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </section>
  );
}
