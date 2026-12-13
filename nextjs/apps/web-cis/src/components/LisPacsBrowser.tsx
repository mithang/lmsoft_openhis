'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';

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
    sourceNote: 'Nguồn: WebAPI.Manage 8016 POST api/lis/HisDeptQuery — 18 khoa demo.',
    columns: [
      { key: 'KSDM', header: 'Mã khoa (KSDM)' },
      { key: 'KSMC', header: 'Tên khoa (KSMC)' },
      { key: 'KSDM_HIS', header: 'Mã HIS (KSDM_HIS)' },
      { key: 'KSLX', header: 'Loại khoa (KSLX)' },
    ],
    rowKey: (r, i) => `${String(r.KSDM ?? '')}-${i}`,
  },
  {
    key: 'his-doctor',
    label: 'Bác sĩ',
    endpoint: '/api/lis-pacs/his-doctor',
    sourceNote: 'Nguồn: WebAPI.Manage 8016 POST api/lis/HisDoctorQuery — 14 bác sĩ demo.',
    columns: [
      { key: 'RYDM', header: 'Mã nhân viên (RYDM)' },
      { key: 'RYXM', header: 'Tên (RYXM)' },
      { key: 'RYGW', header: 'Chức vụ (RYGW)' },
      { key: 'RYZC', header: 'Chức danh (RYZC)' },
      { key: 'RYKSJS', header: 'Vai trò khoa (RYKSJS)' },
    ],
    rowKey: (r, i) => `${String(r.RYDM ?? '')}-${String(r.RYGW ?? '')}-${i}`,
  },
  {
    key: 'his-diagnose',
    label: 'Chẩn đoán',
    endpoint: '/api/lis-pacs/his-diagnose',
    sourceNote:
      'Nguồn: WebAPI.Manage 8016 POST api/lis/HisDiagnoseQuery — 37.781 chẩn đoán demo; tên tiếng Trung giữ nguyên như API trả, lọc theo mã/tên/ICD-10.',
    columns: [
      { key: 'ZDDM', header: 'Mã chẩn đoán (ZDDM)' },
      { key: 'ZDMC', header: 'Tên chẩn đoán (ZDMC)' },
      { key: 'ZDDM_ICD10', header: 'Mã ICD-10 (ZDDM_ICD10)' },
    ],
    rowKey: (r, i) => `${String(r.ZDDM ?? '')}-${i}`,
  },
  {
    key: 'his-operation',
    label: 'Phẫu thuật',
    endpoint: '/api/lis-pacs/his-operation',
    sourceNote:
      'Nguồn: WebAPI.Manage 8016 POST api/lis/HisOperationQuery — 13.470 phẫu thuật demo; tên tiếng Trung giữ nguyên như API trả.',
    columns: [
      { key: 'SSDM', header: 'Mã phẫu thuật (SSDM)' },
      { key: 'SSMC', header: 'Tên phẫu thuật (SSMC)' },
      { key: 'SSJB', header: 'Cấp (SSJB)' },
      { key: 'SSDM_HIS', header: 'Mã HIS (SSDM_HIS)' },
    ],
    rowKey: (r, i) => `${String(r.SSDM ?? '')}-${i}`,
  },
  {
    key: 'his-patient-info',
    label: 'Bệnh nhân',
    endpoint: '/api/lis-pacs/his-patient-info',
    sourceNote: 'Nguồn: WebAPI.Manage 8016 POST api/lis/HisPatientInfoQuery — 5 bệnh nhân demo.',
    columns: [
      { key: 'BRBH', header: 'Mã bệnh nhân (BRBH)' },
      { key: 'BRXM', header: 'Tên (BRXM)' },
      { key: 'BRKH', header: 'Số thẻ (BRKH)' },
      { key: 'BRXB', header: 'Giới tính (BRXB)' },
      { key: 'BRCSRQ', header: 'Ngày sinh (BRCSRQ)' },
      { key: 'BRNL', header: 'Tuổi (BRNL)' },
      { key: 'ZDMC', header: 'Chẩn đoán (ZDMC)' },
    ],
    rowKey: (r, i) => `${String(r.BRBH ?? '')}-${i}`,
  },
  {
    key: 'his-user-dept',
    label: 'Khoa – Nhân viên',
    endpoint: '/api/lis-pacs/his-user-dept',
    sourceNote: 'Nguồn: WebAPI.Manage 8016 POST api/lis/HisUserDeptQuery — 6 dòng demo.',
    columns: [
      { key: 'RYDM', header: 'Mã nhân viên (RYDM)' },
      { key: 'KSDM', header: 'Mã khoa (KSDM)' },
    ],
    rowKey: (r, i) => `${String(r.RYDM ?? '')}-${String(r.KSDM ?? '')}-${i}`,
  },
];

const LIS_TU_DIEN_TABS: LisPacsTab[] = [
  {
    key: 'lis-dept',
    label: 'Khoa LIS',
    endpoint: '/api/lis-pacs/lis-dept',
    sourceNote: 'Nguồn: WebAPI.Manage 8016 POST api/lis/LisDeptQuery — 18 khoa LIS demo.',
    columns: [
      { key: 'code', header: 'Mã khoa (code)' },
      { key: 'name', header: 'Tên khoa (name)' },
      { key: 'source', header: 'Nguồn (source)' },
      { key: 'isUse', header: 'Đang dùng (isUse)' },
      { key: 'areaCode', header: 'Mã vùng (areaCode)' },
    ],
    rowKey: (r, i) => `${String(r.code ?? '')}-${i}`,
  },
  {
    key: 'lis-doctor',
    label: 'Bác sĩ LIS',
    endpoint: '/api/lis-pacs/lis-doctor',
    sourceNote: 'Nguồn: WebAPI.Manage 8016 POST api/lis/LisDoctorQuery — 2 bác sĩ LIS demo.',
    columns: [
      { key: 'code', header: 'Mã bác sĩ (code)' },
      { key: 'name', header: 'Tên (name)' },
      { key: 'dptCode', header: 'Mã khoa (dptCode)' },
      { key: 'source', header: 'Nguồn (source)' },
      { key: 'isUse', header: 'Đang dùng (isUse)' },
    ],
    rowKey: (r, i) => `${String(r.code ?? '')}-${i}`,
  },
  {
    key: 'lis-fee-item',
    label: 'Hạng mục thu phí',
    endpoint: '/api/lis-pacs/lis-fee-item',
    sourceNote:
      'Nguồn: WebAPI.Manage 8016 POST api/lis/LisFeeItemQuery — 20 hạng mục thu phí LIS demo; cột tiền (money) là số thật từ API.',
    columns: [
      { key: 'code', header: 'Mã hạng mục (code)' },
      { key: 'name', header: 'Tên hạng mục (name)' },
      {
        key: 'money',
        header: 'Tiền (money)',
        render: (r) => (typeof r.money === 'number' ? VI_MONEY.format(r.money) : '—'),
      },
      { key: 'source', header: 'Nguồn (source)' },
      { key: 'isUse', header: 'Đang dùng (isUse)' },
    ],
    rowKey: (r, i) => `${String(r.code ?? '')}-${i}`,
  },
];

const PACS_TABS: LisPacsTab[] = [
  {
    key: 'pacs-dept',
    label: 'Khoa PACS',
    endpoint: '/api/lis-pacs/pacs-dept',
    sourceNote: 'Nguồn: WebAPI.Manage 8016 POST api/pacs/PacsDeptQuery — 3 khoa PACS demo.',
    columns: [
      { key: 'ks', header: 'Mã khoa (ks)' },
      { key: 'ksmc', header: 'Tên khoa (ksmc)' },
      { key: 'yjbz', header: 'Có yêu cầu (yjbz)' },
      { key: 'mzzybz', header: 'Ngoại/Nội trú (mzzybz)' },
    ],
    rowKey: (r, i) => `${String(r.ks ?? '')}-${i}`,
  },
  {
    key: 'pacs-doc',
    label: 'Bác sĩ PACS',
    endpoint: '/api/lis-pacs/pacs-doc',
    sourceNote: 'Nguồn: WebAPI.Manage 8016 POST api/pacs/PacsDocQuery — 2 bác sĩ PACS demo.',
    columns: [
      { key: 'code', header: 'Mã bác sĩ (code)' },
      { key: 'name', header: 'Tên (name)' },
      { key: 'dutyName', header: 'Chức danh (dutyName)' },
      { key: 'dutyCode', header: 'Mã chức danh (dutyCode)' },
      { key: 'ksmc', header: 'Khoa (ksmc)' },
    ],
    rowKey: (r, i) => `${String(r.code ?? '')}-${i}`,
  },
];

export type LisPacsVariant = 'lis-his' | 'lis-tu-dien' | 'pacs';

const TABS_BY_VARIANT: Record<LisPacsVariant, LisPacsTab[]> = {
  'lis-his': LIS_HIS_TABS,
  'lis-tu-dien': LIS_TU_DIEN_TABS,
  pacs: PACS_TABS,
};

type PageData = { data: Record<string, unknown>[]; total: number; count: number };

const PAGE_SIZE = 15;

/** Hiển thị giá trị thô: null/undefined/rỗng → "—"; boolean → Có/Không. */
export function cellValue(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return String(v);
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
      const json = (await res.json()) as { ok: boolean; error?: string; data?: Record<string, unknown>[]; total?: number; count?: number };
      if (!isLatest()) return;
      if (!res.ok || !json.ok || !Array.isArray(json.data)) {
        setError(json.error ?? `Không tải được dữ liệu (HTTP ${res.status})`);
        setResult(null);
      } else {
        setResult({ data: json.data, total: json.total ?? 0, count: json.count ?? json.data.length });
      }
    } catch {
      if (!isLatest()) return;
      setError('Không kết nối được máy chủ BFF, vui lòng thử lại');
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
              ? `Tổng ${result.total} dòng${appliedQ ? ` — khớp từ khóa “${appliedQ}”` : ''} — trang ${page} / ${totalPages}`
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
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Trang trước
                </AppButton>
                <span data-testid={`${testIdPrefix}-pageinfo`}>
                  Trang {page} / {totalPages}
                </span>
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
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
