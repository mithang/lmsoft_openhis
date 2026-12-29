'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteDetail,
  deleteMain,
  fetchDetailInfo,
  fetchHospitalOptions,
  fetchParentInfo,
  fetchTree,
  setDetailStatus,
  submitDetail,
  submitMain,
  type HospitalOption,
  type ReportDetailInfo,
  type ReportFetch,
  type ReportParentInfo,
  type ReportRow,
} from './report';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2741 X-36

/**
 * dot-2401 (A187-A196): quản lý báo cáo — bản Next của
 * ReportManagement/Index + Form + MianForm gốc: lọc Tên báo cáo +
 * loại (mặc định Báo cáo chương trình), cây gốc/chính/chi tiết với
 * thao tác theo loại dòng (thêm chính ở nút gốc; thêm chi tiết + xóa
 * chính ở dòng chính; Bật/Vô hiệu + Sửa + Xóa chi tiết ở dòng chi
 * tiết, [Dừng] khi isty="0"). Form nạp GetReportMXTree/
 * GetReportMXData + select Tổ chức trước khi cho ghi; nạp lỗi/rỗng
 * thì khóa nút lưu, không ghi mù. Chạy/thiết kế báo cáo (iframe
 * ReportUrl gốc) chưa mở — note ở page, không nút giả.
 */

const browserFetch: ReportFetch = (input, init) => fetch(input, init);

type Panel =
  | { kind: 'none' }
  | { kind: 'main'; row: ReportRow }
  | { kind: 'detail-add'; row: ReportRow }
  | { kind: 'detail-update'; row: ReportRow };

function errText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : 'Không gọi được API gốc';
}

// dot-3306 premium: the/bang/form/trang thai dong bo his-hero/his-surface/his-state (chi trinh bay).
const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:shadow-md';
const btnCls =
  'inline-flex min-h-[44px] items-center rounded-md bg-teal-700 bg-gradient-to-br from-teal-700 to-teal-900 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-teal-900/20 transition hover:shadow-lg disabled:opacity-50 disabled:shadow-none motion-safe:active:translate-y-px';
const btnGhostCls =
  'inline-flex min-h-[44px] items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900 disabled:opacity-50';
const btnDangerCls =
  'inline-flex min-h-[44px] items-center rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 shadow-sm transition hover:border-red-400 hover:bg-red-50 disabled:opacity-50';
const labelCls = 'block text-sm font-semibold text-slate-800';

export function ReportClient() {
  const [keyword, setKeyword] = useState('');
  const [reportType, setReportType] = useState('1');
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [panel, setPanel] = useState<Panel>({ kind: 'none' });
  const [parent, setParent] = useState<ReportParentInfo | null>(null);
  const [detail, setDetail] = useState<ReportDetailInfo | null>(null);
  const [hospitals, setHospitals] = useState<HospitalOption[] | null>(null);
  const [panelError, setPanelError] = useState('');
  const [hospitalCode, setHospitalCode] = useState('');
  const [formReportType, setFormReportType] = useState('1');
  const [reportName, setReportName] = useState('');
  const [px, setPx] = useState('');
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  // dot-2628 (review110 X-21): lỗi validate gắn ô sai
  // (aria-invalid/aria-describedby + lỗi inline + focus ô sai đầu
  // tiên, mẫu BaseCrudClient dot-2614) thay vì chỉ banner;
  // validate ở report.ts giữ nguyên làm lớp hai.
  const [fieldError, setFieldError] = useState<{ id: string; message: string } | null>(null);
  function failField(id: string, message: string) {
    setActionError(message);
    setFieldError({ id, message });
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }
  function clearFieldError(id: string) {
    setFieldError((prev) => (prev?.id === id ? null : prev));
  }
  const treeReqRef = useRef(0);
  const panelReqRef = useRef(0);
  // dot-2664 (review122 X-21): đóng panel trả focus về nút dòng
  // đã mở (APG disclosure, tiền lệ Orgs dot-2655) thay vì rơi
  // về BODY khi nút Đóng/Lưu unmount cùng panel.
  const panelOpenerRef = useRef<string | null>(null);
  function returnFocusToOpener() {
    const openerId = panelOpenerRef.current;
    if (openerId) {
      requestAnimationFrame(() => document.getElementById(openerId)?.focus());
    }
  }
  // dot-2752 (review137 X-21): nút Tìm disabled={loading} làm
  // focus rơi BODY suốt chu kỳ tải, tải xong không ai trả — ghi
  // nút gốc + panel khi submit, effect dưới trả focus sau chu
  // kỳ loading thật (mẫu phân trang dot-2746/board dot-2731).
  // dot-2758 (review138 X-21): residual cùng họ — nút dòng
  // Bật/Vô hiệu/Xóa + nút Lưu disabled={saving} cũng rơi BODY,
  // thành công reload làm cây/nút mở unmount trước rAF của
  // dot-2664; dùng lại pending này, armed theo loading||saving
  // (ghi lỗi không reload vẫn trả nút gốc, thành công chờ hết
  // reload), đích gốc -> kề -> panel, chỉ khi focus rơi BODY.
  const searchFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const searchFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!searchFocusRef.current) return;
    if (loading || saving) {
      searchFocusArmedRef.current = true;
      return;
    }
    if (!searchFocusArmedRef.current) return;
    const target = searchFocusRef.current;
    searchFocusRef.current = null;
    searchFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const sibling = document.getElementById(target.fallbackId) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else if (sibling && !sibling.disabled) sibling.focus();
      else document.getElementById('report-tree-panel')?.focus();
    }
  }, [loading, saving]);

  const loadTree = useCallback(async (kw: string, type: string) => {
    const req = ++treeReqRef.current;
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchTree(browserFetch, kw, type);
      if (treeReqRef.current !== req) return;
      setRows(data);
    } catch (e) {
      if (treeReqRef.current !== req) return;
      setRows(null);
      setLoadError(errText(e));
    } finally {
      if (treeReqRef.current === req) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTree('', '1');
  }, [loadTree]);

  const reload = useCallback(() => {
    void loadTree(keyword, reportType);
  }, [keyword, loadTree, reportType]);

  const openPanel = useCallback(async (next: Panel, openerId?: string) => {
    if (openerId) panelOpenerRef.current = openerId;
    const req = ++panelReqRef.current;
    setPanel(next);
    setParent(null);
    setDetail(null);
    setHospitals(null);
    setPanelError('');
    setActionError('');
    setFieldError(null);
    setHospitalCode('');
    setFormReportType('1');
    setReportName('');
    setPx('');
    setName('');
    if (next.kind === 'none') return;
    try {
      const options = await fetchHospitalOptions(browserFetch);
      if (panelReqRef.current !== req) return;
      setHospitals(options);
      if (next.kind === 'detail-update') {
        const info = await fetchDetailInfo(browserFetch, next.row.ismx);
        if (panelReqRef.current !== req) return;
        setDetail(info);
        setName(info.name);
        setHospitalCode(info.hospitalCode);
      } else {
        const info = await fetchParentInfo(browserFetch, next.row.id);
        if (panelReqRef.current !== req) return;
        setParent(info);
      }
    } catch (e) {
      if (panelReqRef.current !== req) return;
      setPanelError(errText(e));
    }
  }, []);

  function closePanel() {
    void openPanel({ kind: 'none' });
    returnFocusToOpener();
  }

  const panelReady =
    hospitals !== null &&
    hospitals.length > 0 &&
    !panelError &&
    (panel.kind === 'detail-update' ? detail !== null : parent !== null);
  // dot-2666 (review123 X-36): hospitals=[] rỗng thật (đã nạp xong
  // cả tổ chức lẫn thông tin panel) trước đây kẹt nhãn "Đang nạp"
  // vĩnh viễn vì panelReady đòi length > 0; tách nhãn rỗng thật,
  // panelReady giữ fail-closed (không tổ chức thì không lưu).
  const panelHospitalsEmpty =
    hospitals !== null &&
    hospitals.length === 0 &&
    !panelError &&
    (panel.kind === 'detail-update' ? detail !== null : parent !== null);

  const runAction = useCallback(
    async (fn: () => Promise<string>, doneNotice?: string) => {
      setSaving(true);
      setActionError('');
      setNotice('');
      try {
        const message = await fn();
        setNotice(doneNotice ?? message);
        // dot-2664: lưu từ trong panel thì nút Lưu unmount —
        // trả focus về nút mở; thao tác dòng khác (Bật/Xóa…)
        // không cướp focus.
        const focusInPanel = document
          .getElementById('report-panel')
          ?.contains(document.activeElement);
        setPanel({ kind: 'none' });
        if (focusInPanel) returnFocusToOpener();
        reload();
      } catch (e) {
        setActionError(errText(e));
      } finally {
        setSaving(false);
      }
    },
    [reload],
  );

  const save = useCallback(() => {
    // dot-2628: tiền-validate đúng thứ tự/message của
    // buildMainPayload/buildDetailPayload (report.ts) để gắn lỗi
    // vào ô sai đầu tiên; không đổi payload hay luật ghi.
    if (panel.kind !== 'none') {
      if (!hospitalCode.trim()) return failField('report-hospital', 'Vui lòng chọn bệnh viện');
      if (panel.kind === 'main') {
        if (!reportName.trim()) return failField('report-name', 'Vui lòng nhập tên báo cáo.');
        const pxText = px.trim();
        if (!/^\d+$/.test(pxText) || !Number.isSafeInteger(Number(pxText))) {
          return failField('report-px', 'Thứ tự phải là số nguyên không âm.');
        }
      } else if (!name.trim()) {
        return failField('report-detail-name', 'Vui lòng nhập tên');
      }
    }
    setFieldError(null);
    // dot-2758: lỗi ghi -> về nút Lưu, thành công panel unmount
    // -> về nút mở sau reload (fallback), hết đích -> panel cây.
    if (
      (panel.kind === 'main' && parent) ||
      (panel.kind === 'detail-add' && parent) ||
      (panel.kind === 'detail-update' && detail)
    ) {
      searchFocusRef.current = {
        id: 'report-save-btn',
        fallbackId: panelOpenerRef.current ?? 'report-tree-panel',
      };
    }
    if (panel.kind === 'main' && parent) {
      void runAction(
        () =>
          submitMain(browserFetch, panel.row.id, parent, {
            hospitalCode,
            reportType: formReportType,
            reportName,
            px,
          }),
        'Tạo báo cáo thành công',
      );
    } else if (panel.kind === 'detail-add' && parent) {
      void runAction(
        () =>
          submitDetail(browserFetch, {
            mode: 'add',
            reportId: panel.row.id,
            parent,
            hospitalCode,
            name,
          }),
        'Tạo báo cáo thành công',
      );
    } else if (panel.kind === 'detail-update' && detail) {
      void runAction(
        () =>
          submitDetail(browserFetch, {
            mode: 'update',
            detail,
            hospitalCode,
            name,
          }),
        'Sửa báo cáo thành công',
      );
    }
  }, [detail, formReportType, hospitalCode, name, panel, parent, px, reportName, runAction]);

  const confirmDelete = useCallback(
    (row: ReportRow) => {
      if (!window.confirm('Bạn có chắc muốn xóa báo cáo hiện tại?')) return;
      // dot-2758: id theo row.id — xóa thành công nút gốc biến
      // mất thật nên về panel cây, không nhảy nút Xóa dòng kế;
      // xóa lỗi nút còn đó thì trả về đúng nút.
      searchFocusRef.current = { id: `report-delete-btn-${row.id}`, fallbackId: 'report-tree-panel' };
      if (row.kind === 'detail') {
        void runAction(() => deleteDetail(browserFetch, row.ismx), 'Xóa báo cáo thành công');
      } else if (row.kind === 'main') {
        void runAction(() => deleteMain(browserFetch, row.id), 'Xóa báo cáo thành công');
      }
    },
    [runAction],
  );

  return (
    <div className="mt-4 space-y-4">
      <form
        role="search"
        aria-label="Tìm báo cáo"
        className="his-surface flex flex-wrap items-end gap-3 border-t-4 border-t-teal-600"
        onSubmit={(e) => {
          e.preventDefault();
          searchFocusRef.current = { id: 'report-search-btn', fallbackId: 'report-tree-panel' };
          reload();
        }}
      >
        <div className="w-full min-w-0">
          <h2 className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900">
            <span aria-hidden="true" className="h-5 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-teal-800" />
            Lọc cây báo cáo
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">Lọc theo tên và loại báo cáo; thao tác thêm, sửa, xóa và bật hoặc vô hiệu nằm ngay trên từng dòng của cây.</p>
        </div>
        <div className="min-w-[200px] flex-1">
          <label className={labelCls} htmlFor="report-keyword">
            Tên báo cáo
          </label>
          <input
            id="report-keyword"
            className={inputCls}
            value={keyword}
            placeholder="Tên báo cáo"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="report-type">
            Loại báo cáo
          </label>
          <select
            id="report-type"
            className={inputCls}
            value={reportType}
            onChange={(e) => {
              setReportType(e.target.value);
              void loadTree(keyword, e.target.value);
            }}
          >
            <option value="">==Tất cả==</option>
            <option value="1">Báo cáo chương trình</option>
            <option value="2">Báo cáo truy vấn</option>
          </select>
        </div>
        <button
          type="submit"
          id="report-search-btn"
          aria-controls="report-tree-panel"
          className={btnCls}
          disabled={loading}
        >
          Tìm
        </button>
      </form>

      {/* dot-3315 premium đợt 4: chỉ số thật tính từ cây báo cáo đang
          hiển thị; đang tải hoặc lỗi thì hiện dấu gạch, không bịa số. */}
      <section aria-label="Chỉ số cây báo cáo đang hiển thị" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'Dòng cây báo cáo', value: !loading && !loadError && rows !== null ? rows.length : '—', note: 'Theo điều kiện lọc hiện tại' },
          { label: 'Báo cáo chính', value: !loading && !loadError && rows !== null ? rows.filter((row) => row.kind === 'main').length : '—', note: 'Dòng cấp chính trong cây' },
          { label: 'Chi tiết báo cáo', value: !loading && !loadError && rows !== null ? rows.filter((row) => row.kind === 'detail').length : '—', note: 'Dòng chi tiết trong cây' },
          { label: 'Đang dừng', value: !loading && !loadError && rows !== null ? rows.filter((row) => row.stopped).length : '—', note: 'Chi tiết đang vô hiệu' },
        ].map((card) => (
          <article key={card.label} className="his-kpi min-w-0 border-t-4 border-t-teal-600 bg-gradient-to-b from-white to-teal-50/60">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-800">{card.label}</p>
            <p className="mt-1 text-3xl font-extrabold leading-none tracking-tight text-slate-900">{card.value}</p>
            <p className="mt-2 text-sm leading-snug text-slate-600">{card.note}</p>
          </article>
        ))}
      </section>

      {notice ? (
        <p role="status" className="his-state text-sm font-medium text-teal-900 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span><span className="min-w-0 break-words">{notice}</span></p>
      ) : null}
      {actionError ? (
        <p role="alert" className="his-state his-state-error text-sm font-medium text-red-800 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0 break-words">{actionError}</span></p>
      ) : null}
      {loadError ? (
        <p role="alert" className="his-state his-state-error text-sm font-medium text-red-800 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0 break-words">{loadError}</span></p>
      ) : null}

      {/* dot-2661 (X-21): announcer thường trực mở panel form
          dưới cây — focus vẫn ở nút dòng (WCAG 4.1.3). */}
      <p role="status" className="sr-only">
        {panel.kind !== 'none'
          ? `Đã mở biểu mẫu ${
              panel.kind === 'main'
                ? 'thêm báo cáo chính'
                : panel.kind === 'detail-add'
                  ? 'thêm chi tiết báo cáo'
                  : 'sửa báo cáo'
            } cho ${panel.row.reportName || panel.row.reportCode || panel.row.id} bên dưới danh sách báo cáo.`
          : ''}
      </p>

      {/* dot-2741 (X-36): nhãn đếm bền vững 3 trạng thái phía
          trên branch loading/rỗng/cây — loading/lỗi chưa xác
          định tổng (thắng rows cũ khi tải lại lọc mới), rỗng
          thật Tổng 0 cạnh câu rỗng nguyên văn. Không aria-live:
          loading role=status + lỗi role=alert đã announce. */}
      <p className="mb-3 inline-flex min-h-[44px] items-center rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900 ring-1 ring-teal-200" data-testid="report-count">
        {pagedCountStateLabel({
          loading,
          error: loadError,
          total: rows !== null ? rows.length : null,
          unit: 'dòng cây báo cáo',
          page: 1,
          totalPages: null,
          showPage: false,
        })}
      </p>

      {/* dot-2752 (review137 X-21): board luôn mounted để
          aria-controls của nút Tìm luôn có đích + fallback
          focus khi cây unmount ở nhánh loading/rỗng/lỗi. */}
      <div
        id="report-tree-panel"
        tabIndex={-1}
        role="region"
        aria-label="Danh sách báo cáo"
        aria-busy={loading}
      >
      {loading ? (
        <p role="status" className="his-state his-state-empty text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm motion-safe:animate-spin"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg></span><span className="min-w-0 break-words">Đang tải cây báo cáo…</span></p>
      ) : rows !== null && rows.length === 0 ? (
        <p className="his-state his-state-empty text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-500 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg></span><span className="min-w-0 break-words">Không có báo cáo nào khớp điều kiện lọc.</span></p>
      ) : rows !== null ? (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {rows.map((row, rowIdx) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center gap-2 px-3 py-2.5 transition odd:bg-white even:bg-slate-50/70 hover:bg-teal-50/80 focus-within:bg-teal-50"
              style={{ paddingLeft: `min(${12 + row.depth * 24}px, 16vw)` }}
            >
              <span
                className={
                  row.kind === 'detail'
                    ? 'min-w-0 flex-1 break-words text-sm leading-relaxed text-slate-700'
                    : 'min-w-0 flex-1 break-words text-sm font-bold leading-relaxed text-slate-900'
                }
              >
                <span className="sr-only">Cấp {row.depth + 1}: </span>
                <span aria-hidden="true" className={row.kind === 'detail' ? 'mr-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200' : 'mr-2 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 ring-1 ring-teal-200'}><span className="h-1.5 w-1.5 rounded-full bg-current" />{row.kind === 'root' ? 'Gốc' : row.kind === 'main' ? 'Báo cáo chính' : 'Chi tiết'}</span>
                {row.stopped ? <span className="mr-2 inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700 ring-1 ring-red-200">[Dừng]</span> : null}
                {row.reportName || row.reportCode || row.id}
              </span>
              {row.kind === 'root' ? (
                <button
                  type="button"
                  id={`report-main-btn-${rowIdx}`}
                  className={btnGhostCls}
                  disabled={saving}
                  aria-label={`Thêm báo cáo chính dưới ${row.reportName || row.reportCode || row.id}`}
                  aria-expanded={panel.kind === 'main' && panel.row.id === row.id}
                  aria-controls={panel.kind !== 'none' && panel.row.id === row.id ? 'report-panel' : undefined}
                  onClick={() => void openPanel({ kind: 'main', row }, `report-main-btn-${rowIdx}`)}
                >
                  Thêm báo cáo chính
                </button>
              ) : null}
              {row.kind === 'main' ? (
                <>
                  <button
                    type="button"
                    id={`report-detail-add-btn-${rowIdx}`}
                    className={btnGhostCls}
                    disabled={saving}
                    aria-label={`Thêm chi tiết cho báo cáo ${row.reportName || row.reportCode || row.id}`}
                    aria-expanded={panel.kind === 'detail-add' && panel.row.id === row.id}
                    aria-controls={panel.kind !== 'none' && panel.row.id === row.id ? 'report-panel' : undefined}
                    onClick={() => void openPanel({ kind: 'detail-add', row }, `report-detail-add-btn-${rowIdx}`)}
                  >
                    Thêm chi tiết
                  </button>
                  <button
                    type="button"
                    id={`report-delete-btn-${row.id}`}
                    className={btnDangerCls}
                    disabled={saving}
                    aria-controls="report-tree-panel"
                    aria-label={`Xóa báo cáo chính ${row.reportName || row.reportCode || row.id}`}
                    onClick={() => confirmDelete(row)}
                  >
                    Xóa báo cáo chính
                  </button>
                </>
              ) : null}
              {row.kind === 'detail' ? (
                <>
                  {row.stopped ? (
                    <button
                      type="button"
                      id={`report-status-btn-${row.id}`}
                      className={btnGhostCls}
                      disabled={saving}
                      aria-controls="report-tree-panel"
                      aria-label={`Bật báo cáo ${row.reportName || row.reportCode || row.id}`}
                      onClick={() => {
                        searchFocusRef.current = { id: `report-status-btn-${row.id}`, fallbackId: 'report-tree-panel' };
                        void runAction(
                          () => setDetailStatus(browserFetch, row.ismx, '1'),
                          'Bật báo cáo thành công',
                        );
                      }}
                    >
                      Bật
                    </button>
                  ) : (
                    <button
                      type="button"
                      id={`report-status-btn-${row.id}`}
                      className={btnGhostCls}
                      disabled={saving}
                      aria-controls="report-tree-panel"
                      aria-label={`Vô hiệu báo cáo ${row.reportName || row.reportCode || row.id}`}
                      onClick={() => {
                        searchFocusRef.current = { id: `report-status-btn-${row.id}`, fallbackId: 'report-tree-panel' };
                        void runAction(
                          () => setDetailStatus(browserFetch, row.ismx, '0'),
                          'Dừng báo cáo thành công',
                        );
                      }}
                    >
                      Vô hiệu
                    </button>
                  )}
                  <button
                    type="button"
                    id={`report-detail-update-btn-${rowIdx}`}
                    className={btnGhostCls}
                    disabled={saving}
                    aria-label={`Sửa báo cáo ${row.reportName || row.reportCode || row.id}`}
                    aria-expanded={panel.kind === 'detail-update' && panel.row.id === row.id}
                    aria-controls={panel.kind !== 'none' && panel.row.id === row.id ? 'report-panel' : undefined}
                    onClick={() => void openPanel({ kind: 'detail-update', row }, `report-detail-update-btn-${rowIdx}`)}
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    id={`report-delete-btn-${row.id}`}
                    className={btnDangerCls}
                    disabled={saving}
                    aria-controls="report-tree-panel"
                    aria-label={`Xóa chi tiết ${row.reportName || row.reportCode || row.id}`}
                    onClick={() => confirmDelete(row)}
                  >
                    Xóa chi tiết
                  </button>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      </div>

      {panel.kind !== 'none' ? (
        <section id="report-panel" aria-labelledby="report-panel-heading" className="his-surface border-t-4 border-t-teal-600">
          <h2 id="report-panel-heading" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900">
            <span aria-hidden="true" className="h-5 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-teal-800" />
            {panel.kind === 'main'
              ? 'Thêm báo cáo mới'
              : panel.kind === 'detail-add'
                ? 'Thêm báo cáo mới'
                : 'Sửa báo cáo'}
          </h2>
          {panelError ? (
            <p role="alert" className="his-state his-state-error mt-3 text-sm font-medium text-red-800 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0 break-words">{panelError}</span></p>
          ) : panelHospitalsEmpty ? (
            <p className="his-state his-state-empty mt-3 text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-500 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg></span><span className="min-w-0 break-words">Chưa có tổ chức nào để gán báo cáo.</span></p>
          ) : !panelReady ? (
            <p role="status" className="his-state his-state-empty mt-3 text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm motion-safe:animate-spin"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg></span><span className="min-w-0 break-words">Đang nạp thông tin biểu mẫu…</span></p>
          ) : (
            <div className="mt-4 grid gap-4 rounded-2xl border border-teal-100 bg-gradient-to-b from-teal-50/70 to-white p-4 shadow-sm ring-1 ring-teal-50 sm:grid-cols-2 sm:p-5">
              <div>
                <label className={labelCls} htmlFor="report-hospital">
                  * Tổ chức
                </label>
                <select
                  id="report-hospital"
                  className={inputCls}
                  value={hospitalCode}
                  required
                  aria-required="true"
                  aria-invalid={fieldError?.id === 'report-hospital' ? true : undefined}
                  aria-describedby={fieldError?.id === 'report-hospital' ? 'report-hospital-error' : undefined}
                  onChange={(e) => { setHospitalCode(e.target.value); clearFieldError('report-hospital'); }}
                >
                  <option value="">==Vui lòng chọn==</option>
                  {hospitals?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                  {hospitalCode &&
                  hospitals &&
                  !hospitals.some((o) => o.value === hospitalCode) ? (
                    <option value={hospitalCode}>{hospitalCode}</option>
                  ) : null}
                </select>
                {fieldError?.id === 'report-hospital' ? (
                  <span id="report-hospital-error" className="mt-1 flex items-start gap-2 text-sm font-medium text-red-800"><span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-red-700 text-white"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /></svg></span><span className="min-w-0 break-words">{fieldError.message}</span></span>
                ) : null}
              </div>
              {panel.kind === 'main' && parent ? (
                <>
                  <div>
                    <label className={labelCls} htmlFor="report-system-name">
                      Tên hệ thống
                    </label>
                    <input
                      id="report-system-name"
                      className={inputCls}
                      value={parent.systemName}
                      disabled
                    />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="report-form-type">
                      * Loại báo cáo
                    </label>
                    <select
                      id="report-form-type"
                      className={inputCls}
                      required
                      aria-required="true"
                      value={formReportType}
                      onChange={(e) => setFormReportType(e.target.value)}
                    >
                      <option value="1">Báo cáo chương trình</option>
                      <option value="2">Báo cáo truy vấn</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="report-name">
                      * Tên báo cáo
                    </label>
                    <input
                      id="report-name"
                      className={inputCls}
                      value={reportName}
                      required
                      aria-required="true"
                      aria-invalid={fieldError?.id === 'report-name' ? true : undefined}
                      aria-describedby={fieldError?.id === 'report-name' ? 'report-name-error' : undefined}
                      onChange={(e) => { setReportName(e.target.value); clearFieldError('report-name'); }}
                    />
                    {fieldError?.id === 'report-name' ? (
                      <span id="report-name-error" className="mt-1 flex items-start gap-2 text-sm font-medium text-red-800"><span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-red-700 text-white"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /></svg></span><span className="min-w-0 break-words">{fieldError.message}</span></span>
                    ) : null}
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="report-px">
                      * Thứ tự
                    </label>
                    <input
                      id="report-px"
                      className={inputCls}
                      inputMode="numeric"
                      value={px}
                      required
                      aria-required="true"
                      aria-invalid={fieldError?.id === 'report-px' ? true : undefined}
                      aria-describedby={fieldError?.id === 'report-px' ? 'report-px-error' : undefined}
                      onChange={(e) => { setPx(e.target.value); clearFieldError('report-px'); }}
                    />
                    {fieldError?.id === 'report-px' ? (
                      <span id="report-px-error" className="mt-1 flex items-start gap-2 text-sm font-medium text-red-800"><span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-red-700 text-white"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /></svg></span><span className="min-w-0 break-words">{fieldError.message}</span></span>
                    ) : null}
                  </div>
                </>
              ) : null}
              {panel.kind === 'detail-add' && parent ? (
                <>
                  <div>
                    <label className={labelCls} htmlFor="report-parent-name">
                      Báo cáo
                    </label>
                    <input
                      id="report-parent-name"
                      className={inputCls}
                      value={parent.reportName}
                      disabled
                    />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="report-detail-name">
                      * Tên
                    </label>
                    <input
                      id="report-detail-name"
                      className={inputCls}
                      value={name}
                      placeholder="Vui lòng nhập tên"
                      required
                      aria-required="true"
                      aria-invalid={fieldError?.id === 'report-detail-name' ? true : undefined}
                      aria-describedby={fieldError?.id === 'report-detail-name' ? 'report-detail-name-error' : undefined}
                      onChange={(e) => { setName(e.target.value); clearFieldError('report-detail-name'); }}
                    />
                    {fieldError?.id === 'report-detail-name' ? (
                      <span id="report-detail-name-error" className="mt-1 flex items-start gap-2 text-sm font-medium text-red-800"><span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-red-700 text-white"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /></svg></span><span className="min-w-0 break-words">{fieldError.message}</span></span>
                    ) : null}
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="report-code">
                      Mã
                    </label>
                    <input
                      id="report-code"
                      className={inputCls}
                      value={parent.reportCode}
                      disabled
                    />
                  </div>
                </>
              ) : null}
              {panel.kind === 'detail-update' && detail ? (
                <>
                  <div>
                    <label className={labelCls} htmlFor="report-parent-name">
                      Báo cáo
                    </label>
                    <input
                      id="report-parent-name"
                      className={inputCls}
                      value={detail.parentName}
                      disabled
                    />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="report-detail-name">
                      * Tên
                    </label>
                    <input
                      id="report-detail-name"
                      className={inputCls}
                      value={name}
                      placeholder="Vui lòng nhập tên"
                      required
                      aria-required="true"
                      aria-invalid={fieldError?.id === 'report-detail-name' ? true : undefined}
                      aria-describedby={fieldError?.id === 'report-detail-name' ? 'report-detail-name-error' : undefined}
                      onChange={(e) => { setName(e.target.value); clearFieldError('report-detail-name'); }}
                    />
                    {fieldError?.id === 'report-detail-name' ? (
                      <span id="report-detail-name-error" className="mt-1 flex items-start gap-2 text-sm font-medium text-red-800"><span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-red-700 text-white"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /></svg></span><span className="min-w-0 break-words">{fieldError.message}</span></span>
                    ) : null}
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="report-code">
                      Mã
                    </label>
                    <input
                      id="report-code"
                      className={inputCls}
                      value={detail.reportCode}
                      disabled
                    />
                  </div>
                </>
              ) : null}
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              id="report-save-btn"
              className={btnCls}
              disabled={saving || !panelReady}
              onClick={save}
            >
              Lưu
            </button>
            <button
              type="button"
              className={btnGhostCls}
              disabled={saving}
              onClick={closePanel}
            >
              Đóng
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
