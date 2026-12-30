'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

/**
 * dot-113 #125 — 2 tab trong trang dạng bào chế (Base Web).
 * Tab "Bảng dạng bào chế": bảng dạng bào chế ↔ cách dùng.
 * Tab "Liên hệ cách dùng": cùng dữ liệu liên hệ đó, xem theo từng dạng bào chế
 * (gộp trang con cũ /lien-he-cach-dung vào đây — route cũ redirect sang ?tab=lien-he-cach-dung).
 * Cả 2 tab giữ mounted (ẩn bằng CSS) để không mất trạng thái tìm kiếm/phân trang khi đổi tab.
 * Vòng 15 S2 (F4): đồng bộ tab khi điều hướng đổi `defaultTab` (bấm mục
 * nav liên hệ khi đang ở trang), đủ ngữ nghĩa tab trợ năng
 * (id/aria-controls/tabpanel/aria-labelledby) và phím
 * ArrowLeft/ArrowRight/Home/End theo mẫu tab chuẩn.
 * Vòng 24 S3: điều hướng đổi defaultTab khi tiêu điểm đang trong
 * panel sắp ẩn thì trả tiêu điểm về tab đích, không rơi về body.
 */
const TABS = [
  { key: 'bang', label: 'Bảng dạng bào chế', testId: 'tab-bang' },
  { key: 'lien-he', label: 'Liên hệ cách dùng', testId: 'tab-lien-he' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export function DrugFormulationTabs({
  defaultTab,
  table,
  link,
}: {
  defaultTab: TabKey;
  table: ReactNode;
  link: ReactNode;
}) {
  const [tab, setTab] = useState<TabKey>(defaultTab);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panelRefs = useRef<Record<TabKey, HTMLDivElement | null>>({ bang: null, 'lien-he': null });

  // Điều hướng tới ?tab=lien-he-cach-dung (hoặc ngược lại) khi trang
  // đã mounted phải chuyển tab; chỉ chạy khi defaultTab thật sự đổi,
  // không ghi đè lựa chọn tay của người dùng khi prop giữ nguyên.
  useEffect(() => {
    setTab(defaultTab);
    // Vòng 24 S3: panel sắp ẩn (display:none) mà đang chứa tiêu
    // điểm thì trình duyệt thả tiêu điểm về body; chuyển trước về
    // tab đích. Tiêu điểm ngoài panel (kể cả tải đầu) không bị cướp.
    const active = document.activeElement;
    const hiddenPanel = panelRefs.current[defaultTab === 'bang' ? 'lien-he' : 'bang'];
    if (active instanceof HTMLElement && hiddenPanel?.contains(active)) {
      tabRefs.current[TABS.findIndex((t) => t.key === defaultTab)]?.focus();
    }
  }, [defaultTab]);

  const selectTab = (index: number, focus: boolean) => {
    const next = TABS[(index + TABS.length) % TABS.length];
    setTab(next.key);
    if (focus) tabRefs.current[(index + TABS.length) % TABS.length]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectTab(index + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectTab(index - 1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectTab(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectTab(TABS.length - 1, true);
    }
  };

  const btn =
    'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)]';
  return (
    <div>
      <div role="tablist" aria-label="Dạng bào chế" aria-orientation="horizontal" className="flex flex-wrap gap-2 rounded-2xl border border-[var(--his-ocean-border)] bg-[#F4F9FC] p-2 shadow-[var(--his-shadow-sm)]">
        {TABS.map((t, index) => (
          <button
            key={t.key}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`tab-dang-bao-che-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`panel-dang-bao-che-${t.key}`}
            tabIndex={tab === t.key ? 0 : -1}
            data-testid={t.testId}
            onClick={() => setTab(t.key)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`${btn} ${tab === t.key ? 'border-[#0A4D73] bg-[image:var(--his-gradient-primary)] text-white shadow-sm' : 'border-[var(--his-ocean-border)] bg-white text-[var(--his-ocean-primary)] hover:border-[#1283C3] hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)]'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div
        ref={(el) => {
          panelRefs.current.bang = el;
        }}
        role="tabpanel"
        id="panel-dang-bao-che-bang"
        aria-labelledby="tab-dang-bao-che-bang"
        className={tab === 'bang' ? 'mt-4' : 'hidden'}
      >
        {table}
      </div>
      <div
        ref={(el) => {
          panelRefs.current['lien-he'] = el;
        }}
        role="tabpanel"
        id="panel-dang-bao-che-lien-he"
        aria-labelledby="tab-dang-bao-che-lien-he"
        className={tab === 'lien-he' ? 'mt-4' : 'hidden'}
      >
        {link}
      </div>
    </div>
  );
}
