'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { displayText, errorText, identityText } from '@/lib/text-normalize';
import { lisPacsPageState, type LisPacsPage } from '@/lib/lis-pacs-page';

export interface LisPacsColumn {
  key: string;
  header: string;
  /** Render ô; mặc định hiển thị giá trị thô, null/rỗng → "—". */
  render?: (row: Record<string, unknown>) => ReactNode;
}

export interface LisPacsTab {
  key: string;
  label: string;
  /** Route BFF, vd "/api/lis-pacs/his-dept". */
  endpoint: string;
  /** Mô tả nguồn + số dòng demo đã probe (hiển thị nguyên văn). */
  sourceNote: string;
  columns: LisPacsColumn[];
  /** Khóa dòng ổn định; mặc định dùng index. */
  rowKey?: (row: Record<string, unknown>, i: number) => string;
}

const VI_MONEY = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Cấu hình tab — Ở FILE CLIENT (không truyền function từ server component
 * sang client component: Next.js cấm serialize function qua RSC boundary).
 * Tên chẩn đoán/phẫu thuật tiếng Trung giữ nguyên như API trả.
 */
const LIS_HIS_TABS: LisPacsTab[] = [
  {
    key: 'his-dept',
    label: 'Khoa',
    endpoint: '/api/lis-pacs/his-dept',
    sourceNote: 'Nguồn: danh mục khoa từ hệ thống khám chữa bệnh gốc — 18 khoa mẫu.',
    columns: [
      { key: 'KSDM', header: 'Mã khoa' },
      { key: 'KSMC', header: 'Tên khoa' },
      { key: 'KSDM_HIS', header: 'Mã HIS' },
      { key: 'KSLX', header: 'Loại khoa' },
    ],
    // dot-2064: khóa dòng qua identityText — mã mảng/object/bool/Infinity -> '' + index, không thành khóa giả.
    rowKey: (r, i) => `${identityText(r.KSDM)}-${i}`,
  },
  {
    key: 'his-doctor',
    label: 'Bác sĩ',
    endpoint: '/api/lis-pacs/his-doctor',
    sourceNote: 'Nguồn: danh mục bác sĩ từ hệ thống khám chữa bệnh gốc — 14 bác sĩ mẫu.',
    columns: [
      { key: 'RYDM', header: 'Mã nhân viên' },
      { key: 'RYXM', header: 'Tên' },
      { key: 'RYGW', header: 'Chức vụ' },
      { key: 'RYZC', header: 'Chức danh' },
      { key: 'RYKSJS', header: 'Vai trò khoa' },
    ],
    rowKey: (r, i) => `${identityText(r.RYDM)}-${identityText(r.RYGW)}-${i}`,
  },
  {
    key: 'his-diagnose',
    label: 'Chẩn đoán',
    endpoint: '/api/lis-pacs/his-diagnose',
    sourceNote:
      'Nguồn: danh mục chẩn đoán từ hệ thống khám chữa bệnh gốc — 37.781 chẩn đoán mẫu; tên tiếng Trung giữ nguyên như dữ liệu gốc, lọc theo mã/tên/ICD-10.',
    columns: [
      { key: 'ZDDM', header: 'Mã chẩn đoán' },
      { key: 'ZDMC', header: 'Tên chẩn đoán' },
      { key: 'ZDDM_ICD10', header: 'Mã ICD-10' },
    ],
    rowKey: (r, i) => `${identityText(r.ZDDM)}-${i}`,
  },
  {
    key: 'his-operation',
    label: 'Phẫu thuật',
    endpoint: '/api/lis-pacs/his-operation',
    sourceNote:
      'Nguồn: danh mục phẫu thuật từ hệ thống khám chữa bệnh gốc — 13.470 phẫu thuật mẫu; tên tiếng Trung giữ nguyên như dữ liệu gốc.',
    columns: [
      { key: 'SSDM', header: 'Mã phẫu thuật' },
      { key: 'SSMC', header: 'Tên phẫu thuật' },
      { key: 'SSJB', header: 'Cấp' },
      { key: 'SSDM_HIS', header: 'Mã HIS' },
    ],
    rowKey: (r, i) => `${identityText(r.SSDM)}-${i}`,
  },
  {
    key: 'his-patient-info',
    label: 'Bệnh nhân',
    endpoint: '/api/lis-pacs/his-patient-info',
    sourceNote: 'Nguồn: thông tin bệnh nhân từ hệ thống khám chữa bệnh gốc — 5 bệnh nhân mẫu.',
    columns: [
      { key: 'BRBH', header: 'Mã bệnh nhân' },
      { key: 'BRXM', header: 'Tên' },
      { key: 'BRKH', header: 'Số thẻ' },
      { key: 'BRXB', header: 'Giới tính' },
      { key: 'BRCSRQ', header: 'Ngày sinh' },
      { key: 'BRNL', header: 'Tuổi' },
      { key: 'ZDMC', header: 'Chẩn đoán' },
    ],
    rowKey: (r, i) => `${identityText(r.BRBH)}-${i}`,
  },
  {
    key: 'his-user-dept',
    label: 'Khoa – Nhân viên',
    endpoint: '/api/lis-pacs/his-user-dept',
    sourceNote: 'Nguồn: dữ liệu gốc — 6 dòng mẫu.',
    columns: [
      { key: 'RYDM', header: 'Mã nhân viên' },
      { key: 'KSDM', header: 'Mã khoa' },
    ],
    rowKey: (r, i) => `${identityText(r.RYDM)}-${identityText(r.KSDM)}-${i}`,
  },
];

const LIS_TU_DIEN_TABS: LisPacsTab[] = [
  {
    key: 'lis-dept',
    label: 'Khoa LIS',
    endpoint: '/api/lis-pacs/lis-dept',
    sourceNote: 'Nguồn: danh mục khoa từ hệ thống xét nghiệm (LIS) — 18 khoa LIS mẫu.',
    columns: [
      { key: 'code', header: 'Mã khoa' },
      { key: 'name', header: 'Tên khoa' },
      { key: 'source', header: 'Nguồn' },
      { key: 'isUse', header: 'Đang dùng' },
      { key: 'areaCode', header: 'Mã vùng' },
    ],
    rowKey: (r, i) => `${identityText(r.code)}-${i}`,
  },
  {
    key: 'lis-doctor',
    label: 'Bác sĩ LIS',
    endpoint: '/api/lis-pacs/lis-doctor',
    sourceNote: 'Nguồn: danh mục bác sĩ từ hệ thống xét nghiệm (LIS) — 2 bác sĩ LIS mẫu.',
    columns: [
      { key: 'code', header: 'Mã bác sĩ' },
      { key: 'name', header: 'Tên' },
      { key: 'dptCode', header: 'Mã khoa' },
      { key: 'source', header: 'Nguồn' },
      { key: 'isUse', header: 'Đang dùng' },
    ],
    rowKey: (r, i) => `${identityText(r.code)}-${i}`,
  },
  {
    key: 'lis-fee-item',
    label: 'Hạng mục thu phí',
    endpoint: '/api/lis-pacs/lis-fee-item',
    sourceNote:
      'Nguồn: hệ thống gốc — 20 hạng mục thu phí xét nghiệm mẫu; cột tiền là số thật từ hệ thống gốc.',
    columns: [
      { key: 'code', header: 'Mã hạng mục' },
      { key: 'name', header: 'Tên hạng mục' },
      {
        key: 'money',
        header: 'Tiền',
        render: (r) => (typeof r.money === 'number' && Number.isFinite(r.money) ? VI_MONEY.format(r.money) : '—'),
      },
      { key: 'source', header: 'Nguồn' },
      { key: 'isUse', header: 'Đang dùng' },
    ],
    rowKey: (r, i) => `${identityText(r.code)}-${i}`,
  },
];

const PACS_TABS: LisPacsTab[] = [
  {
    key: 'pacs-dept',
    label: 'Khoa PACS',
    endpoint: '/api/lis-pacs/pacs-dept',
    sourceNote: 'Nguồn: danh mục khoa từ hệ thống chẩn đoán hình ảnh (PACS) — 3 khoa PACS mẫu.',
    columns: [
      { key: 'ks', header: 'Mã khoa' },
      { key: 'ksmc', header: 'Tên khoa' },
      { key: 'yjbz', header: 'Có yêu cầu' },
      { key: 'mzzybz', header: 'Ngoại/Nội trú' },
    ],
    rowKey: (r, i) => `${identityText(r.ks)}-${i}`,
  },
  {
    key: 'pacs-doc',
    label: 'Bác sĩ PACS',
    endpoint: '/api/lis-pacs/pacs-doc',
    sourceNote: 'Nguồn: danh mục bác sĩ từ hệ thống chẩn đoán hình ảnh (PACS) — 2 bác sĩ PACS mẫu.',
    columns: [
      { key: 'code', header: 'Mã bác sĩ' },
      { key: 'name', header: 'Tên' },
      { key: 'dutyName', header: 'Chức danh' },
      { key: 'dutyCode', header: 'Mã chức danh' },
      { key: 'ksmc', header: 'Khoa' },
    ],
    rowKey: (r, i) => `${identityText(r.code)}-${i}`,
  },
];

export type LisPacsVariant = 'lis-his' | 'lis-tu-dien' | 'pacs';

const TABS_BY_VARIANT: Record<LisPacsVariant, LisPacsTab[]> = {
  'lis-his': LIS_HIS_TABS,
  'lis-tu-dien': LIS_TU_DIEN_TABS,
  pacs: PACS_TABS,
};

type PageData = LisPacsPage;

const PAGE_SIZE = 15;

/** Hiển thị giá trị thô: null/undefined/rỗng/trắng → "—"; boolean → Có/Không (dot-1578). */
export function cellValue(v: unknown): string {
  return displayText(v);
}

function defaultRender(key: string) {
  return (row: Record<string, unknown>) => cellValue(row[key]);
}

/**
 * Trình duyệt tra cứu LIS/PACS dùng chung cho 3 trang dot-72 #89.
 * Mỗi tab = 1 bảng thật qua BFF /api/lis-pacs/* (WebAPI.Manage 8016).
 * Tìm kiếm + phân trang server-side (page mặc định 15 dòng).
 * Đủ 4 trạng thái loading/empty/error/success; bảng cuộn ngang trong khung
 * (overflow-x-auto), không tràn trang. Tên tiếng Trung hiện nguyên văn.
 */
export function LisPacsBrowser({ variant, testIdPrefix }: { variant: LisPacsVariant; testIdPrefix: string }) {
  const tabs = TABS_BY_VARIANT[variant];
  const [tabKey, setTabKey] = useState(tabs[0]?.key ?? '');
  const tab = tabs.find((t) => t.key === tabKey) ?? tabs[0];
  const [keyword, setKeyword] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const load = useCallback(async (endpoint: string, q: string, p: number) => {
    const seq = ++seqRef.current;
    const isLatest = () => seq === seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(p), pageSize: String(PAGE_SIZE), ...(q ? { keyword: q } : {}) });
      const res = await fetch(`${endpoint}?${qs}`);
      const json = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null;
      if (!isLatest()) return;
      // dot-2187: payload lệch spec paginateRows (dòng rác,
      // total/count hỏng hoặc lệch slice) -> lỗi tường minh,
      // không lọc lặng objectRows/lùi total safeCount như trước.
      // Rỗng thật và trang vượt cuối (data=[]/count=0/total>0,
      // effect dưới kẹp về trang cuối) vẫn hợp lệ.
      const pageState = res.ok ? lisPacsPageState(json, p, PAGE_SIZE) : null;
      if (!pageState) {
        setError(errorText(`Không tải được dữ liệu (HTTP ${res.status})`, json?.error));
        setResult(null);
      } else {
        setResult(pageState);
      }
    } catch {
      if (!isLatest()) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setResult(null);
    } finally {
      if (isLatest()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = tabs.find((x) => x.key === tabKey) ?? tabs[0];
    if (t) void load(t.endpoint, appliedQ, page);
  }, [tabKey, appliedQ, page, load, tabs]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = keyword.trim();
    // dot-1951: như DictionaryLookup — nộp lại đúng từ khóa đã áp
    // ở trang 1 không đổi state, effect không chạy, không thử lại
    // được sau lỗi; tải thẳng tab hiện tại.
    if (q === appliedQ && page === 1 && tab) {
      void load(tab.endpoint, q, 1);
      return;
    }
    setAppliedQ(q);
    setPage(1);
  }

  function onTab(key: string) {
    if (key === tabKey) return;
    setTabKey(key);
    setKeyword('');
    setAppliedQ('');
    setPage(1);
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1;
  const safePage = Math.min(Math.max(1, page), totalPages);
  // dot-1619: kẹp page vượt cuối như DictionaryLookup.
  useEffect(() => {
    if (result && page > totalPages) setPage(totalPages);
  }, [result, page, totalPages]);
  const columns = (tab?.columns ?? []).map((c, idx) => ({
    key: c.key,
    header: c.header,
    render: (row: Record<string, unknown>) => {
      const content = (c.render ?? defaultRender(c.key))(row);
      // Cột đầu mang testid để E2E đếm dòng + so sánh dữ liệu giữa các trang.
      return idx === 0 ? <span data-testid={`${testIdPrefix}-row`}>{content}</span> : content;
    },
  }));

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Chọn bảng tra cứu" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <AppButton
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tabKey === t.key}
            aria-pressed={tabKey === t.key}
            variant={tabKey === t.key ? 'primary' : 'secondary'}
            data-testid={`${testIdPrefix}-tab-${t.key}`}
            onClick={() => onTab(t.key)}
          >
            {t.label}
          </AppButton>
        ))}
      </div>

      <form onSubmit={onSearch} className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">Từ khóa (mã / tên)</span>
          <input
            name="keyword"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: KS04, hoặc mã chẩn đoán"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Từ khóa tìm kiếm"
          />
        </label>
        <AppButton type="submit">Tìm</AppButton>
      </form>

      <section aria-label={tab?.label ?? 'Kết quả tra cứu'}>
        <h2 className="text-lg font-semibold text-slate-900">{tab?.label}</h2>
        <p className="mt-1 text-sm text-slate-600">{tab?.sourceNote}</p>
        <p className="mt-1 text-sm text-slate-600" data-testid={`${testIdPrefix}-total`}>
          {loading
            ? 'Đang tải dữ liệu…'
            : result
              ? `Tổng ${result.total} dòng${appliedQ ? ` — khớp từ khóa “${appliedQ}”` : ''} — trang ${safePage} / ${totalPages}`
              : 'Chưa tải được dữ liệu'}
        </p>

        <div data-testid={`${testIdPrefix}-board`} className="mt-3">
          {loading && <p data-testid={`${testIdPrefix}-loading`}>Đang tải dữ liệu…</p>}
          {!loading && error && (
            <p data-testid={`${testIdPrefix}-error`} role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          {!loading && !error && result && result.data.length === 0 && (
            <p data-testid={`${testIdPrefix}-empty`}>Không tìm thấy dòng nào khớp điều kiện tìm kiếm.</p>
          )}
          {!loading && !error && result && result.data.length > 0 && (
            <>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <AppTable
                  caption={tab?.label ?? 'Kết quả tra cứu'}
                  rows={result.data}
                  getRowKey={tab?.rowKey ?? ((_, i) => String(i))}
                  columns={columns}
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={safePage <= 1}
                  onClick={() => setPage(safePage - 1)}
                >
                  Trang trước
                </AppButton>
                <span data-testid={`${testIdPrefix}-pageinfo`}>
                  Trang {safePage} / {totalPages}
                </span>
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(safePage + 1)}
                >
                  Trang sau
                </AppButton>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
