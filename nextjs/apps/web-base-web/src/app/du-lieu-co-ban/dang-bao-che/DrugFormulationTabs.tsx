'use client';

import { useState, type ReactNode } from 'react';

/**
 * dot-113 #125 — 2 tab trong trang dạng bào chế (Base Web).
 * Tab "Bảng dạng bào chế": bảng 36 dòng (jxCode ↔ yfCode).
 * Tab "Liên hệ cách dùng": cùng dữ liệu liên hệ đó, xem theo từng dạng bào chế
 * (gộp trang con cũ /lien-he-cach-dung vào đây — route cũ redirect sang ?tab=lien-he-cach-dung).
 * Cả 2 tab giữ mounted (ẩn bằng CSS) để không mất trạng thái tìm kiếm/phân trang khi đổi tab.
 */
export function DrugFormulationTabs({
  defaultTab,
  table,
  link,
}: {
  defaultTab: 'bang' | 'lien-he';
  table: ReactNode;
  link: ReactNode;
}) {
  const [tab, setTab] = useState<'bang' | 'lien-he'>(defaultTab);
  const btn =
    'inline-flex min-h-[44px] items-center justify-center rounded-md border px-3 text-sm font-medium';
  return (
    <div>
      <div role="tablist" aria-label="Dạng bào chế" className="flex flex-wrap gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bang'}
          data-testid="tab-bang"
          onClick={() => setTab('bang')}
          className={`${btn} ${tab === 'bang' ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 text-slate-800 hover:bg-slate-100'}`}
        >
          Bảng dạng bào chế
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'lien-he'}
          data-testid="tab-lien-he"
          onClick={() => setTab('lien-he')}
          className={`${btn} ${tab === 'lien-he' ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 text-slate-800 hover:bg-slate-100'}`}
        >
          Liên hệ cách dùng
        </button>
      </div>
      <div className={tab === 'bang' ? 'mt-4' : 'hidden'}>{table}</div>
      <div className={tab === 'lien-he' ? 'mt-4' : 'hidden'}>{link}</div>
    </div>
  );
}
