'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { formatDateTimeVi } from '@/lib/money';
import { maskLookupCode, type RecentLookup } from '@/lib/recent-lookups';

/**
 * Dropdown "Tra cứu gần đây" — tính năng #27, Sett dot-20.
 * Liệt kê tối đa 10 BN vừa tra cứu (tên + mã đã che + giờ tra cứu); bấm
 * một dòng thì gọi lại tra cứu MỚI qua onSelect (trang cha điền mã + submit
 * form thật — KHÔNG hiện snapshot cũ, vì lịch sử không lưu kết quả).
 * onSelect nhận CẢ entry (không chỉ mã): LisReportSearch cần entry.field /
 * entry.ywlx để gọi lại đúng trường đã dùng khi tra cứu (mzh/kh/zyh +
 * ywlx '1'/'2'); các trang khác chỉ dùng entry.code.
 * Nút "Xóa lịch sử" gọi onClear (trang cha xóa localStorage + state).
 * Ghi chú riêng tư bắt buộc: chỉ lưu trên máy này, không lên server, không
 * đồng bộ giữa các máy; máy dùng chung nhiều ca có thể lộ tên BN ca trước
 * cho ca sau — lịch sử tự xóa khi đăng xuất; mã chỉ hiện 4 ký tự cuối.
 */
export function RecentLookups({
  lookups,
  onSelect,
  onClear,
}: {
  lookups: RecentLookup[];
  onSelect: (entry: RecentLookup) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div data-testid="recent-lookups" className="rounded-md border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <AppButton
          type="button"
          variant="secondary"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="recent-lookups-list"
        >
          {open ? 'Ẩn tra cứu gần đây' : `Tra cứu gần đây${lookups.length > 0 ? ` (${lookups.length})` : ''}`}
        </AppButton>
        {lookups.length > 0 ? (
          <AppButton type="button" variant="secondary" onClick={onClear} data-testid="recent-lookups-clear">
            Xóa lịch sử
          </AppButton>
        ) : null}
      </div>

      {open ? (
        lookups.length === 0 ? (
          <p id="recent-lookups-list" role="status" className="mt-3 text-sm text-slate-600">
            Chưa có tra cứu nào gần đây trên máy này.
          </p>
        ) : (
          <ul id="recent-lookups-list" className="mt-3 flex flex-col divide-y divide-slate-200 border-t border-slate-200">
            {lookups.map((e, i) => (
              <li key={`${e.code}-${e.at}-${i}`}> {/* dot-1857: trung code+at khong trung React key (onSelect/data-code giu) */}
                <button
                  type="button"
                  data-testid="recent-lookup-item"
                  data-code={e.code}
                  onClick={() => onSelect(e)}
                  className="flex w-full min-h-[44px] flex-col items-start gap-0.5 px-1 py-2 text-left text-sm hover:bg-teal-50 focus:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-600 sm:flex-row sm:items-center sm:gap-3"
                  title={`Tra cứu lại mã ${maskLookupCode(e.code)} — gọi lại dữ liệu mới, không dùng kết quả cũ`}
                >
                  <span className="font-medium text-slate-900">{typeof e.name === 'string' && e.name.trim() !== '' ? e.name : 'Không rõ tên'}</span>
                  <span className="text-slate-600">Mã: {maskLookupCode(e.code)}</span>
                  <span className="text-slate-500">{formatDateTimeVi(e.at)}</span>
                </button>
              </li>
            ))}
          </ul>
        )
      ) : null}

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Chỉ lưu trên máy này, không lưu lên máy chủ, không đồng bộ giữa các máy. Máy dùng chung nhiều ca: lịch sử
        của ca trước có thể lộ tên bệnh nhân cho ca sau — lịch sử tự xóa khi đăng xuất. Mã chỉ hiện 4 ký tự cuối.
        Bấm một dòng sẽ tra cứu lại dữ liệu mới, không hiển thị kết quả cũ.
      </p>
    </div>
  );
}
