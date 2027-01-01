import { useCallback, useEffect, useState } from 'react';
import { Database, RefreshCw, Trash2 } from 'lucide-react';
import {
  apiCreateDemoScoreBatch,
  apiDeleteAllDemoScoreBatches,
  apiDeleteDemoScoreBatch,
  apiGetDemoScoreBatches,
} from '../utils/apiClient';
import type { DemoScoreBatch } from '../types/emulation';

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN');
}

export function DemoScoreDataSection() {
  const [batches, setBatches] = useState<DemoScoreBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const loadBatches = useCallback(async () => {
    setLoading(true);
    try {
      setBatches(await apiGetDemoScoreBatches());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể tải danh sách dữ liệu mẫu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBatches();
  }, [loadBatches]);

  const createBatch = async () => {
    if (
      !window.confirm(
        'Tạo dữ liệu chấm điểm mẫu từ tháng 11/2025 đến tháng 11/2026 cho quân nhân hiện có? Kết quả thật đã tồn tại sẽ được giữ nguyên và bỏ qua.'
      )
    )
      return;
    setBusy(true);
    setMessage('');
    try {
      const batch = await apiCreateDemoScoreBatch();
      setMessage(
        `Đã tạo ${batch.scoreCount.toLocaleString('vi-VN')} kết quả cho ${batch.subjectCount.toLocaleString('vi-VN')} quân nhân. Trang sẽ tải lại để cập nhật bảng điểm.`
      );
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể tạo dữ liệu mẫu.');
    } finally {
      setBusy(false);
    }
  };

  const deleteAllBatches = async () => {
    if (
      !window.confirm(
        'Xóa TOÀN BỘ dữ liệu chấm điểm mẫu? Tất cả kết quả và lịch sử thuộc các đợt mẫu sẽ bị xóa. Hồ sơ quân nhân, tài khoản, tiêu chí và dữ liệu thật được giữ nguyên.'
      )
    )
      return;
    setBusy(true);
    setMessage('');
    try {
      const deleted = await apiDeleteAllDemoScoreBatches();
      setMessage(
        `Đã xóa ${deleted.toLocaleString('vi-VN')} đợt dữ liệu mẫu. Trang sẽ tải lại để đồng bộ kết quả.`
      );
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể xóa toàn bộ dữ liệu mẫu.');
    } finally {
      setBusy(false);
    }
  };

  const deleteBatch = async (batch: DemoScoreBatch) => {
    const confirmed = window.confirm(
      `Xóa đợt dữ liệu mẫu này?\n\n${batch.scoreCount.toLocaleString('vi-VN')} kết quả chấm điểm và lịch sử thuộc đợt sẽ bị xóa. Hồ sơ quân nhân, tài khoản, tiêu chí và dữ liệu thật không bị ảnh hưởng.`
    );
    if (!confirmed) return;
    setBusy(true);
    setMessage('');
    try {
      await apiDeleteDemoScoreBatch(batch.id);
      setBatches((current) => current.filter((item) => item.id !== batch.id));
      setMessage('Đã xóa đợt dữ liệu mẫu. Trang sẽ tải lại để đồng bộ kết quả.');
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể xóa đợt dữ liệu mẫu.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-outline-variant flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0">
          <Database className="w-[18px] h-[18px]" />
        </div>
        <div className="min-w-0">
          <h2 className="font-title text-[16px] font-semibold text-on-surface">
            Dữ liệu chấm điểm mẫu
          </h2>
          <p className="mt-1 text-[12.5px] text-on-surface-variant">
            Tạo và xóa dữ liệu kiểm thử theo từng đợt, không tác động hồ sơ quân nhân.
          </p>
        </div>
      </div>
      <div className="p-5 sm:p-6 space-y-4">
        <div className="rounded-lg bg-surface-container-low p-4 space-y-2">
          <p className="text-[13px] text-on-surface font-medium">
            Khoảng thời gian: 11/2025 – 11/2026 (13 tháng)
          </p>
          <p className="text-[12.5px] text-on-surface-variant">
            Tạo điểm theo các tiêu chí đang hoạt động, kèm điểm cộng/điểm trừ minh họa. Kết quả thật
            đã có trong cùng kỳ sẽ không bị ghi đè; chỉ quân nhân đang có hồ sơ trong hệ thống được
            tạo điểm.
          </p>
          <button
            type="button"
            onClick={() => void createBatch()}
            disabled={busy || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-semibold text-on-primary hover:opacity-90 disabled:opacity-50"
          >
            {busy ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Database className="w-4 h-4" />
            )}
            Tạo dữ liệu mẫu
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-label text-[13.5px] font-semibold text-on-surface">
              Các đợt đã tạo
            </h3>
            <div className="flex items-center gap-3">
              {batches.length > 0 && (
                <button
                  type="button"
                  onClick={() => void deleteAllBatches()}
                  disabled={busy || loading}
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-error hover:underline disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Xóa tất cả
                </button>
              )}
              <button
                type="button"
                onClick={() => void loadBatches()}
                disabled={loading || busy}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-on-surface-variant hover:text-on-surface disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
              </button>
            </div>
          </div>
          {loading ? (
            <p className="text-[12.5px] text-on-surface-variant">Đang tải danh sách đợt dữ liệu…</p>
          ) : batches.length === 0 ? (
            <p className="rounded-lg border border-dashed border-outline-variant px-4 py-5 text-center text-[12.5px] text-on-surface-variant">
              Chưa có đợt dữ liệu mẫu nào.
            </p>
          ) : (
            <div className="space-y-2">
              {batches.map((batch) => (
                <div
                  key={batch.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-outline-variant p-3.5"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-[13px] font-semibold text-on-surface">
                      {batch.scoreCount.toLocaleString('vi-VN')} kết quả ·{' '}
                      {batch.subjectCount.toLocaleString('vi-VN')} quân nhân
                    </p>
                    <p className="text-[11.5px] text-on-surface-variant">
                      {batch.periodStart} đến {batch.periodEnd} · Tạo bởi {batch.createdBy}
                    </p>
                    <p className="text-[11.5px] text-on-surface-variant">
                      {formatDate(batch.createdAt)}
                    </p>
                    <p className="text-[10.5px] text-outline font-mono break-all">{batch.id}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteBatch(batch)}
                    disabled={busy}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-[12.5px] font-semibold text-error hover:bg-error/15 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" /> Xóa đợt này
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        {message && (
          <p role="status" className="text-[12.5px] text-on-surface-variant">
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
