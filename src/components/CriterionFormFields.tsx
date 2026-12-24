import type { RefObject } from 'react';
import type { CriterionCategory, CriterionItem } from '../types/emulation';

interface CriterionFormFieldsProps {
  editingCriterion?: CriterionItem;
  mainGroups: CriterionItem[];
  critCodeRef: RefObject<HTMLInputElement | null>;
  critParent: string;
  setCritParent: (value: string) => void;
  critNameRef: RefObject<HTMLInputElement | null>;
  critDescRef: RefObject<HTMLTextAreaElement | null>;
  critCat: CriterionCategory;
  setCritCat: (value: CriterionCategory) => void;
  critMaxRef: RefObject<HTMLInputElement | null>;
  critMax: string;
  setCritMax: (value: string) => void;
  critRangeMinRef: RefObject<HTMLInputElement | null>;
  critRangeMin: string;
  setCritRangeMin: (value: string) => void;
}

export function CriterionFormFields({
  editingCriterion,
  mainGroups,
  critCodeRef,
  critParent,
  setCritParent,
  critNameRef,
  critDescRef,
  critCat,
  setCritCat,
  critMaxRef,
  critMax,
  setCritMax,
  critRangeMinRef,
  critRangeMin,
  setCritRangeMin,
}: CriterionFormFieldsProps) {
  return (
    <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="crit-code"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Mã TT
              </label>
              <input
                type="text"
                id="crit-code"
                ref={critCodeRef} defaultValue={editingCriterion?.code ?? ''}
                
                placeholder="VD: 1.3"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="crit-cat"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Nhóm tiêu chí
              </label>
              <select
                id="crit-cat"
                value={critCat}
                onChange={(e) => setCritCat(e.target.value as CriterionCategory)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                <option value="Tiêu chí chính">Tiêu chí chính</option>
                <option value="Tiêu chí phụ">Tiêu chí phụ</option>
                <option value="Điểm cộng">Điểm cộng</option>
                <option value="Điểm trừ">Điểm trừ</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="crit-max"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Điểm tối đa
              </label>
              <input
                type="number"
                id="crit-max"
                step={1}
                ref={critMaxRef} value={critMax} onChange={(e) => setCritMax(e.target.value)}
                
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-mono text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          {critCat === 'Tiêu chí phụ' && (
            <div>
              <label
                htmlFor="crit-parent"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Thuộc nhóm tiêu chí chính
              </label>
              <select
                id="crit-parent"
                value={critParent}
                onChange={(e) => setCritParent(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              >
                <option value="">-- Không gắn nhóm cha --</option>
                {mainGroups.map((g) => (
                  <option key={g.id} value={g.code}>
                    {g.code}. {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {critCat === 'Điểm trừ' && (
            <div>
              <label
                htmlFor="crit-range-label"
                className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
              >
                Mức trừ tối thiểu (điểm/lần, tùy chọn)
              </label>
              <input
                type="number"
                id="crit-range-label"
                min={0}
                max={critMax === '' ? undefined : Number(critMax)}
                step="0.1"
                ref={critRangeMinRef} value={critRangeMin} onChange={(e) => setCritRangeMin(e.target.value)}
                
                placeholder="VD: 5"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
              <p className="mt-1.5 text-[11.5px] text-on-surface-variant">
                {critRangeMin.trim() && Number.isFinite(Number(critRangeMin))
                  ? `Sẽ hiển thị: Từ ${Number(critRangeMin)} đến ${Number(critMax) || 0} điểm/lần`
                  : 'Chỉ cần nhập mức tối thiểu; mức tối đa lấy từ ô Điểm tối đa.'}
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="crit-name"
              className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
            >
              Tên tiêu chí <span className="text-error">*</span>
            </label>
            <input
              type="text"
              id="crit-name"
              ref={critNameRef} defaultValue={editingCriterion?.name ?? ''}
              
              placeholder="Ví dụ: Thực hiện nhiệm vụ đột xuất"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] py-2.5 px-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="crit-desc"
              className="block font-label text-[12.5px] font-medium text-on-surface-variant mb-1.5"
            >
              Nội dung đánh giá chi tiết
            </label>
            <textarea
              id="crit-desc"
              rows={3}
              ref={critDescRef} defaultValue={editingCriterion?.desc ?? ''}
              
              placeholder="Mô tả chi tiết nội dung đánh giá..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low/60 font-body text-[13.5px] p-3.5 focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>

    </>
  );
}
