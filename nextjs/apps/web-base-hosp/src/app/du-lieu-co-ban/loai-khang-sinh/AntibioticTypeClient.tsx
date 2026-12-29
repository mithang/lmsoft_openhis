'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import { pagedCountStateLabel } from '@/lib/pagination';
import {
  antibioticFormFromData,
  antibioticRowsFromData,
  buildAntibioticSubmitPayload,
  QXJB_OPTIONS,
  type AntibioticLevel,
  type AntibioticTypeRow,
} from '@/lib/antibiotic-type';

/**
 * dot-2415 (review 17/100): master-detail Loại kháng sinh đúng gốc
 * AntibioticTypeQuerry.cshtml — trái nhóm lớn cấp 1
 * (SelectGridList?typelevel=1, Thêm mới/Sửa/Xóa), chọn dòng nạp phải
 * "Phân loại chi tiết kháng sinh" cấp 2
 * (SelectGridList?typelevel=2 {parentId}); thêm cấp 2 bắt buộc chọn
 * nhóm lớn trước, sửa/xóa cả 2 cấp, xóa cảnh báo thuốc đã gán phân
 * loại phải đặt lại, sửa/xóa cấp 1 xong làm trống panel cấp 2 như
 * gốc. Form AntibioticTypeSettingForm.cshtml: Cấp phân loại là label
 * theo panel (không select cấp/cha tay), *Tên phân loại, Cấp quyền
 * qxjb 0/1/2; sửa nạp AntibioticType_GetById và chặn lưu khi bản ghi
 * lệch cấp/cha. Trước đây 1 BaseCrudClient chỉ hiện cấp 1 nên cấp 2
 * tạo ra không xem/sửa/xóa được.
 */

async function bffJson(res: Response): Promise<unknown> {
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: string;
  } | null;
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`,
    );
  return json.data;
}

function ackMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object') {
    const message = (data as Record<string, unknown>).message;
    if (typeof message === 'string' && message.trim()) return message.trim();
  }
  return fallback;
}

interface FormState {
  /** '' = thêm mới, khác rỗng = Id đang sửa. */
  keyValue: string;
  level: AntibioticLevel;
  /** Nhóm lớn cha khi cấp 2 (ép theo dòng chọn, không sửa tay). */
  parent: AntibioticTypeRow | null;
  typeName: string;
  qxjb: string;
  loading: boolean;
  loadError: string;
}

// dot-3313 premium đợt 4 (chỉ trình bày): nút/bảng/badge cấp phân
// loại-cấp quyền/pill đếm/form/dialog/empty-error; id/testid/aria/
// chữ/nghiệp vụ giữ nguyên.
const btn =
  'inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-1 disabled:opacity-60';
const btnPrimary = `${btn} bg-gradient-to-b from-[#0A4D73] to-[#073B5C] text-white ring-1 ring-[#062F49]/30 hover:from-[#073B5C] hover:to-[#062F49]`;
const btnGhost = `${btn} border border-slate-300 bg-white text-slate-800 hover:border-[#9CC6DE] hover:bg-[#F4F9FC]`;
const inputCls =
  'mt-1.5 min-h-[44px] w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm transition focus:border-[#0A5C8C] focus:outline-none focus:ring-2 focus:ring-[#0A5C8C]/40';
const alertCls =
  'mt-3 flex items-start gap-2.5 rounded-2xl border border-red-200 border-l-4 border-l-red-500 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-900 shadow-sm';
const noticeCls =
  'mt-3 flex items-start gap-2.5 rounded-2xl border border-[#C7DFEE] border-l-4 border-l-[#0A5C8C] bg-[#F4F9FC] px-4 py-3 text-sm leading-relaxed text-[#04263B] shadow-sm';
const countPillWrapCls =
  'border-b border-[#E3F0F7] bg-gradient-to-r from-[#F4F9FC]/90 via-white/85 to-[#F4F9FC]/90 px-4 py-3 backdrop-blur';
const countPillCls =
  'inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-gradient-to-r from-[#073B5C] to-[#0A5C8C] px-4 py-2 text-sm font-bold text-[#F4F9FC] shadow-[0_14px_28px_-16px_rgba(6,47,73,0.85)] ring-1 ring-[#062F49]/30 before:h-2 before:w-2 before:shrink-0 before:rounded-full before:bg-[#9CC6DE] before:shadow-[0_0_0_4px_rgba(156,198,222,0.3)] before:content-[""]';

function StateIcon({ tone = 'amber' }: { tone?: 'amber' | 'ocean' }) {
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-[0_12px_24px_-12px_rgba(6,47,73,0.7)] ring-1 ${
        tone === 'ocean'
          ? 'bg-gradient-to-br from-[#1283C3] to-[#0A4D73] ring-[#073B5C]/30'
          : 'bg-gradient-to-br from-amber-600 to-amber-800 ring-amber-700/30'
      }`}
    >
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M12 3.5 2.8 20h18.4L12 3.5Z" />
      <path d="M12 10v4.5" />
      <path d="M12 17.4h.01" />
    </svg>
    </span>
  );
}

function LevelBadge({ level }: { level: string }) {
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 break-words rounded-full px-3 py-1.5 text-xs font-bold leading-snug shadow-sm ring-1 ring-inset before:h-1.5 before:w-1.5 before:shrink-0 before:rounded-full before:bg-current before:opacity-70 before:content-[""] ${
        level === '1'
          ? 'bg-[#F4F9FC] text-[#062F49] ring-[#C7DFEE]'
          : 'bg-[#F4F9FC] text-[#062F49] ring-[#C7DFEE]'
      }`}
    >
      {level === '1' ? 'Phân loại cấp 1' : 'Phân loại cấp 2'}
    </span>
  );
}

export function AntibioticTypeClient() {
  // dot-2657 X-36: null = chưa xác định (đầu/đang tải/lỗi), khác
  // rỗng thật [] — lỗi tải không hiện "Chưa có phân loại" giả.
  const [groups, setGroups] = useState<AntibioticTypeRow[] | null>(null);
  const [details, setDetails] = useState<AntibioticTypeRow[] | null>([]);
  const [selectedGroup, setSelectedGroup] = useState<AntibioticTypeRow | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<AntibioticTypeRow | null>(null);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState<FormState | null>(null);
  // dot-2594 review99: lỗi invalid-save gắn với ô Tên phân loại
  // (aria-describedby + focus) thay vì chỉ banner đầu trang.
  const [formError, setFormError] = useState('');
  // dot-2799 (review144 X-21): lỗi chưa chọn dòng gắn panel
  // cấp 1/cấp 2 (inline role="alert" + aria-describedby trên
  // panel/nút toolbar + focus panel đích) thay banner đầu
  // trang xa vị trí thao tác (residual dot-2685/2692/2731,
  // mẫu GOV.UK/ModuleButton failField dot-2685).
  const [selectionError, setSelectionError] = useState<{
    panel: AntibioticLevel;
    message: string;
  } | null>(null);
  function failSelection(panel: AntibioticLevel, message: string) {
    setError('');
    setSelectionError({ panel, message });
    requestAnimationFrame(() =>
      document.getElementById(panel === '1' ? 'antibiotic-group-panel' : 'antibiotic-detail-panel')?.focus(),
    );
  }
  const typeNameRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<AntibioticTypeRow | null>(null);
  const [deletingId, setDeletingId] = useState('');
  const detailSeq = useRef(0);
  // dot-2692 (review127 X-21): disclosure APG cho panel form/
  // xác nhận xóa thay lưới — ghi id nút mở, đóng/hủy/lưu/xóa
  // trả focus về nút mở (fallback Thêm mới cấp 1 khi dòng biến
  // mất sau reload), thay vì rơi về BODY (tiền lệ ModuleButton
  // dot-2664/BaseCrud dot-2667).
  const panelOpenerRef = useRef<string | null>(null);
  function returnFocusToOpener() {
    const openerId = panelOpenerRef.current;
    requestAnimationFrame(() => {
      const target =
        (openerId ? document.getElementById(openerId) : null) ??
        document.getElementById('antibiotic-create-1-btn');
      target?.focus();
    });
  }
  function closeForm() {
    setForm(null);
    returnFocusToOpener();
  }
  function closeDelete() {
    setConfirmDelete(null);
    returnFocusToOpener();
  }
  // dot-2840 (review151 X-21): nút kích hoạt disabled={saving}/
  // unmount cùng panel/nhánh lỗi làm focus rơi BODY suốt chu kỳ
  // bất đồng bộ, xong không ai trả — pending {gốc, kề, panel} +
  // armed gate theo chu kỳ thật, chỉ trả khi focus đã rơi BODY
  // (mẫu dot-2752/2811/2823/2828).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (saving || !!deletingId) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(target.fallbackId) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [saving, deletingId]);
  function openDelete(row: AntibioticTypeRow, openerId: string) {
    panelOpenerRef.current = openerId;
    setError('');
    setSelectionError(null);
    setNotice('');
    setConfirmDelete(row);
    // Focus panel (aria-label + describedby cảnh báo) để screen
    // reader đọc đúng ngữ cảnh xóa, không focus nút phá hủy.
    requestAnimationFrame(() =>
      document.getElementById('antibiotic-delete-panel')?.focus(),
    );
  }

  const loadDetails = useCallback(async (parent: AntibioticTypeRow) => {
    const seq = ++detailSeq.current;
    setLoadingDetails(true);
    try {
      const qs = new URLSearchParams({
        action: 'AntibioticType_SelectGridList',
        typelevel: '2',
        parentId: parent.Id,
      });
      const data = await bffJson(
        await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } }),
      );
      if (seq !== detailSeq.current) return;
      setDetails(antibioticRowsFromData(data, '2', parent.Id));
      setSelectedDetail(null);
    } catch (e) {
      if (seq !== detailSeq.current) return;
      setDetails(null); // dot-2657 X-36: lỗi tải không phải rỗng
      setSelectedDetail(null);
      setError(
        friendlyErrorMessage(e, 'Không tải được phân loại chi tiết kháng sinh. Vui lòng thử lại.'),
      );
    } finally {
      if (seq === detailSeq.current) setLoadingDetails(false);
    }
  }, []);

  const loadGroups = useCallback(
    async (keepSelectedId?: string) => {
      setLoadingGroups(true);
      try {
        const qs = new URLSearchParams({
          action: 'AntibioticType_SelectGridList',
          typelevel: '1',
        });
        const data = await bffJson(
          await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } }),
        );
        const rows = antibioticRowsFromData(data, '1');
        setGroups(rows);
        const keep = keepSelectedId ? rows.find((r) => r.Id === keepSelectedId) : undefined;
        if (keep) {
          setSelectedGroup(keep);
          void loadDetails(keep);
        } else {
          // Như gốc sau sửa/xóa cấp 1: DetailList bị clear, phải chọn lại.
          detailSeq.current += 1;
          setSelectedGroup(null);
          setDetails([]);
          setSelectedDetail(null);
        }
      } catch (e) {
        setGroups(null); // dot-2657 X-36: lỗi tải không phải rỗng
        setSelectedGroup(null);
        setDetails(null); // dot-2657 X-36: lỗi tải không phải rỗng
        setSelectedDetail(null);
        setError(friendlyErrorMessage(e, 'Không tải được loại kháng sinh. Vui lòng thử lại.'));
      } finally {
        setLoadingGroups(false);
      }
    },
    [loadDetails],
  );

  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);

  function selectGroup(row: AntibioticTypeRow) {
    setError('');
    setSelectionError(null);
    setSelectedGroup(row);
    void loadDetails(row);
  }

  function selectDetail(row: AntibioticTypeRow) {
    setSelectionError(null);
    setSelectedDetail(row);
  }

  function openCreate(level: AntibioticLevel, openerId: string) {
    setFormError('');
    setError('');
    setSelectionError(null);
    setNotice('');
    if (level === '2' && !selectedGroup) {
      failSelection('1', 'Vui lòng chọn nhóm lớn trước');
      return;
    }
    panelOpenerRef.current = openerId;
    setForm({
      keyValue: '',
      level,
      parent: level === '2' ? selectedGroup : null,
      typeName: '',
      qxjb: '0',
      loading: false,
      loadError: '',
    });
  }

  async function openEdit(row: AntibioticTypeRow, openerId?: string) {
    setFormError('');
    setError('');
    setSelectionError(null);
    setNotice('');
    const parent = row.typelevel === '2' ? selectedGroup : null;
    if (row.typelevel === '2' && (!parent || parent.Id !== row.parentId)) {
      failSelection('1', 'Vui lòng chọn nhóm lớn trước');
      return;
    }
    panelOpenerRef.current =
      openerId ?? `antibiotic-edit-${row.typelevel}-btn`;
    // Nút Sửa unmount cùng lưới; focus tiêu đề form (đang tải
    // bản ghi) thay vì rơi BODY — thêm mới đã autoFocus ô Tên.
    requestAnimationFrame(() =>
      document.getElementById('antibiotic-form-heading')?.focus(),
    );
    setForm({
      keyValue: row.Id,
      level: row.typelevel,
      parent,
      typeName: '',
      qxjb: '0',
      loading: true,
      loadError: '',
    });
    try {
      const qs = new URLSearchParams({ action: 'AntibioticType_GetById', Id: row.Id });
      const data = await bffJson(
        await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } }),
      );
      const parsed = antibioticFormFromData(data, row.typelevel, parent?.Id ?? '');
      if (parsed.Id !== row.Id) throw new Error('Dữ liệu loại kháng sinh không hợp lệ');
      setForm((prev) =>
        prev && prev.keyValue === row.Id
          ? { ...prev, loading: false, typeName: parsed.typeName, qxjb: parsed.qxjb }
          : prev,
      );
    } catch (e) {
      setForm((prev) =>
        prev && prev.keyValue === row.Id
          ? {
              ...prev,
              loading: false,
              loadError: friendlyErrorMessage(
                e,
                'Không tải được loại kháng sinh. Chưa lưu được để tránh ghi đè dữ liệu cũ.',
              ),
            }
          : prev,
      );
    }
  }

  async function submit() {
    if (!form || saving || form.loading || form.loadError) return;
    let payload;
    try {
      payload = buildAntibioticSubmitPayload({
        keyValue: form.keyValue || undefined,
        level: form.level,
        parentId: form.parent?.Id,
        typeName: form.typeName,
        qxjb: form.qxjb,
      });
    } catch (e) {
      setFormError(friendlyErrorMessage(e, 'Vui lòng nhập tên phân loại'));
      typeNameRef.current?.focus();
      return;
    }
    pendingFocusRef.current = { id: 'antibiotic-form-save-btn', fallbackId: panelOpenerRef.current ?? 'antibiotic-create-1-btn', panelId: 'antibiotic-panel' };
    setSaving(true);
    setFormError('');
    setError('');
    setSelectionError(null);
    setNotice('');
    try {
      const data = await bffJson(
        await fetch('/api/base', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ action: 'AntibioticType_SubmitForm_AntibioticType', ...payload }),
        }),
      );
      setNotice(ackMessage(data, 'Thao tác thành công.'));
      const level = form.level;
      const parent = form.parent;
      // dot-2692: chỉ trả focus khi focus đang trong panel sắp
      // unmount, không cướp focus thao tác khác (mẫu dot-2667).
      const focusInPanel =
        !!document.activeElement?.closest('#antibiotic-form-panel');
      setForm(null);
      if (focusInPanel) returnFocusToOpener();
      if (level === '2' && parent) await loadDetails(parent);
      else await loadGroups();
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Lưu loại kháng sinh thất bại. Vui lòng thử lại.'));
    } finally {
      setSaving(false);
    }
  }

  async function deleteRow(row: AntibioticTypeRow) {
    if (deletingId) return;
    pendingFocusRef.current = { id: 'antibiotic-delete-confirm-btn', fallbackId: panelOpenerRef.current ?? 'antibiotic-create-1-btn', panelId: 'antibiotic-panel' };
    setDeletingId(row.Id);
    setError('');
    setNotice('');
    try {
      const data = await bffJson(
        await fetch('/api/base', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({
            action: 'AntibioticType_DeleteData',
            Id: row.Id,
            keyValue: row.Id,
            entity: { Id: row.Id },
          }),
        }),
      );
      setNotice(ackMessage(data, 'Xóa thành công.'));
      const focusInPanel =
        !!document.activeElement?.closest('#antibiotic-delete-panel');
      setConfirmDelete(null);
      if (focusInPanel) returnFocusToOpener();
      if (row.typelevel === '2' && selectedGroup) await loadDetails(selectedGroup);
      else await loadGroups();
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Xóa loại kháng sinh thất bại. Vui lòng thử lại.'));
    } finally {
      setDeletingId('');
    }
  }

  function renderTable(
    rows: AntibioticTypeRow[] | null,
    selected: AntibioticTypeRow | null,
    onSelect: (row: AntibioticTypeRow) => void,
    emptyText: string,
    loading: boolean,
    caption: string,
    // dot-2661 (X-21): nút nhóm lớn controls panel chi tiết
    // cấp 2 (panel luôn hiện cùng lưới nên khai thẳng).
    controlsId?: string,
  ) {
    return (
      <div className="max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label={`Bảng ${caption} (cuộn ngang)`}>
        <table className="w-full min-w-[320px] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col" className="whitespace-nowrap bg-gradient-to-b from-[#073B5C] to-[#062F49] px-3.5 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-[#F4F9FC]">Tên phân loại</th>
              <th scope="col" className="whitespace-nowrap bg-gradient-to-b from-[#073B5C] to-[#062F49] px-3.5 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-[#F4F9FC]">Cấp phân loại</th>
              <th scope="col" className="whitespace-nowrap bg-gradient-to-b from-[#073B5C] to-[#062F49] px-3.5 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-[#F4F9FC]">Cấp quyền</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-slate-600">
                  <span role="status" className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-2xl bg-[#F4F9FC] px-4 py-3 font-medium text-[#04263B] ring-1 ring-[#E3F0F7]">
                    <StateIcon tone="ocean" />
                    Đang tải…
                  </span>
                </td>
              </tr>
            ) : rows === null ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-slate-600">
                  <span className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 font-medium text-amber-900">
                    <StateIcon />
                    Chưa xác định được danh sách có rỗng hay không.
                  </span>
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-slate-600">
                  <span className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-2xl bg-slate-50 px-4 py-3 font-medium text-slate-700 ring-1 ring-slate-200">
                    <StateIcon tone="ocean" />
                    {emptyText}
                  </span>
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.Id}
                  onClick={() => onSelect(row)}
                  onDoubleClick={() => void openEdit(row)}
                  className={`cursor-pointer border-b border-slate-100 transition-colors odd:bg-white even:bg-[#F4F9FC]/60 hover:bg-[#F4F9FC]/90 hover:shadow-[inset_4px_0_0_#0A5C8C] ${
                    selected?.Id === row.Id
                      ? 'bg-[#E3F0F7]/70 shadow-[inset_4px_0_0_#0A4D73]'
                      : ''
                  }`}
                >
                  <td className="px-3.5 py-2 align-top">
                    <button
                      type="button"
                      aria-pressed={selected?.Id === row.Id}
                      aria-controls={controlsId}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(row);
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center break-words rounded-lg px-1 text-left font-semibold text-[#073B5C] underline decoration-[#9CC6DE] underline-offset-4 transition hover:bg-[#F4F9FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C]"
                    >
                      {row.typeName}
                    </button>
                  </td>
                  <td className="px-3.5 py-3 align-top">
                    <LevelBadge level={row.typelevel} />
                  </td>
                  <td className="px-3.5 py-3 align-top">
                    {row.qxjbmc ? (
                      <span className="inline-flex max-w-full items-center break-words rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold leading-snug text-slate-800 ring-1 ring-inset ring-slate-300">
                        {row.qxjbmc}
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  }

  function renderSelectionError(panel: AntibioticLevel) {
    if (selectionError?.panel !== panel) return null;
    return (
      <p
        id={`antibiotic-selection-error-${panel}`}
        role="alert"
        className="flex items-start gap-2.5 border-b border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-900"
      >
        <StateIcon />
        <span className="min-w-0">{selectionError.message}</span>
      </p>
    );
  }

  return (
    <div id="antibiotic-panel" tabIndex={-1} aria-busy={saving || !!deletingId}>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu loại kháng sinh: chọn nhóm lớn cấp 1 để xem phân loại chi tiết cấp 2. Dữ liệu thật
        qua API gốc — đọc/ghi đúng thao tác gốc.
      </p>
      {error ? (
        <div role="alert" className={alertCls}>
          <StateIcon />
          <span className="min-w-0">{error}</span>
        </div>
      ) : null}
      {notice ? (
        <div role="status" className={noticeCls}>
          <StateIcon tone="ocean" />
          <span className="min-w-0">{notice}</span>
        </div>
      ) : null}

      {/* dot-2661 (X-21): announcer thường trực chọn nhóm lớn. */}
      <p role="status" className="sr-only">
        {selectedGroup
          ? `Đã chọn nhóm lớn ${selectedGroup.typeName} — phân loại chi tiết cấp 2 hiện ở panel bên cạnh hoặc bên dưới.`
          : ''}
      </p>

      {/* dot-2692 (X-21): announcer thường trực mở panel form/
          xác nhận xóa thay lưới (WCAG 4.1.3). */}
      <p role="status" className="sr-only">
        {form
          ? `Đã mở biểu mẫu ${form.keyValue ? 'sửa' : 'thêm mới'} phân loại kháng sinh ${form.level === '1' ? 'nhóm lớn cấp 1' : 'chi tiết cấp 2'}.`
          : confirmDelete
            ? `Đã mở xác nhận xóa phân loại kháng sinh ${confirmDelete.typeName}.`
            : ''}
      </p>

      {form ? (
        <section
          id="antibiotic-form-panel"
          aria-busy={saving}
          aria-labelledby="antibiotic-form-heading"
          className="mt-4 min-w-0 rounded-[20px] border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/40 p-4 shadow-[0_20px_44px_-32px_rgba(6,47,73,0.6)] ring-1 ring-slate-900/5 sm:p-6"
        >
          <h2
            id="antibiotic-form-heading"
            tabIndex={-1}
            className="text-xl font-extrabold tracking-tight text-slate-900"
          >
            Nhập phân loại kháng sinh
          </h2>
          {form.loading ? (
            <p role="status" className="mt-4 inline-flex flex-wrap items-center gap-2.5 rounded-2xl bg-[#F4F9FC] px-4 py-3 text-sm font-medium text-[#04263B] ring-1 ring-[#E3F0F7]"><StateIcon tone="ocean" />Đang tải loại kháng sinh…</p>
          ) : form.loadError ? (
            <div role="alert" className={alertCls}>
              <StateIcon />
              <span className="min-w-0">{form.loadError}</span>
            </div>
          ) : (
            <div className="mt-4 grid min-w-0 gap-4 rounded-2xl border border-[#E3F0F7] bg-white/80 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur sm:grid-cols-2 sm:p-5">
              <p className="text-sm text-slate-800">
                Cấp phân loại:{' '}
                <span className="font-medium">
                  {form.level === '1' ? 'Phân loại cấp 1' : 'Phân loại cấp 2'}
                </span>
                {form.level === '2' && form.parent ? (
                  <span className="text-slate-600"> — nhóm lớn: {form.parent.typeName}</span>
                ) : null}
              </p>
              <span />
              <label className="block text-sm font-medium text-slate-800">
                <span className="text-red-700">*</span> Tên phân loại
                <input
                  ref={typeNameRef}
                  value={form.typeName}
                  required
                  aria-required="true"
                  aria-invalid={formError ? true : undefined}
                  aria-describedby={formError ? 'antibiotic-type-name-error' : undefined}
                  maxLength={200}
                  autoFocus={!form.keyValue}
                  onChange={(e) => {
                    setForm({ ...form, typeName: e.target.value });
                    if (formError) setFormError('');
                  }}
                  className={inputCls}
                />
                {formError ? (
                  <span
                    id="antibiotic-type-name-error"
                    role="alert"
                    className="mt-1.5 block rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-900"
                  >
                    {formError}
                  </span>
                ) : null}
              </label>
              <label className="block text-sm font-medium text-slate-800">
                Cấp quyền
                <select
                  value={form.qxjb}
                  onChange={(e) => setForm({ ...form, qxjb: e.target.value })}
                  className={inputCls}
                >
                  {QXJB_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#E3F0F7] pt-4">
            <button
              type="button"
              id="antibiotic-form-save-btn"
              aria-controls="antibiotic-panel"
              disabled={saving || form.loading || !!form.loadError}
              onClick={() => void submit()}
              className={btnPrimary}
            >
              {saving ? 'Đang lưu…' : 'Lưu'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={closeForm}
              className={btnGhost}
            >
              Hủy
            </button>
          </div>
        </section>
      ) : confirmDelete ? (
        <section
          id="antibiotic-delete-panel"
          aria-busy={!!deletingId}
          tabIndex={-1}
          aria-label="Xóa phân loại kháng sinh"
          aria-describedby="antibiotic-delete-warning"
          className="mt-4 min-w-0 rounded-[20px] border border-red-200 border-l-4 border-l-red-500 bg-gradient-to-b from-red-50 to-white p-4 shadow-[0_24px_52px_-34px_rgba(127,29,29,0.65)] ring-1 ring-red-900/5 sm:p-6"
        >
          <p id="antibiotic-delete-warning" className="flex items-start gap-2.5 text-sm leading-relaxed text-red-900">
            <StateIcon />
            <span className="min-w-0">
              Sau khi xóa, thuốc kháng sinh đã đặt phân loại này cần đặt lại.
              <br />
              Có chắc muốn xóa phân loại kháng sinh “{confirmDelete.typeName}” không?
            </span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              id="antibiotic-delete-confirm-btn"
              aria-controls="antibiotic-panel"
              disabled={!!deletingId}
              onClick={() => void deleteRow(confirmDelete)}
              className={`${btn} bg-gradient-to-b from-red-700 to-red-800 text-white ring-1 ring-red-900/30 hover:from-red-800 hover:to-red-900`}
            >
              {deletingId ? 'Đang xóa…' : 'Xóa'}
            </button>
            <button
              type="button"
              disabled={!!deletingId}
              onClick={closeDelete}
              className={btnGhost}
            >
              Hủy
            </button>
          </div>
        </section>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_3fr]">
          <section
            id="antibiotic-group-panel"
            tabIndex={-1}
            aria-label="Nhóm lớn loại kháng sinh cấp 1"
            aria-describedby={selectionError?.panel === '1' ? 'antibiotic-selection-error-1' : undefined}
            className="min-w-0 overflow-hidden rounded-[20px] border border-[#E3F0F7] bg-white bg-gradient-to-b from-white to-[#F4F9FC]/40 shadow-[0_24px_52px_-34px_rgba(6,47,73,0.6)] shadow-[0_20px_44px_-32px_rgba(6,47,73,0.6)] ring-1 ring-slate-900/5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E3F0F7] bg-gradient-to-r from-[#F4F9FC]/90 via-white to-[#F4F9FC]/90 px-4 py-3">
              <h2 className="flex flex-wrap items-center gap-2 text-base font-extrabold tracking-tight text-slate-900">Nhóm lớn (cấp 1)</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  id="antibiotic-create-1-btn"
                  aria-label="Thêm mới nhóm lớn cấp 1"
                  aria-expanded={false}
                  aria-controls={undefined}
                  onClick={() => openCreate('1', 'antibiotic-create-1-btn')}
                  className={btnPrimary}
                >
                  Thêm mới
                </button>
                <button
                  type="button"
                  id="antibiotic-edit-1-btn"
                  aria-label="Sửa nhóm lớn cấp 1"
                  aria-expanded={false}
                  aria-controls={undefined}
                  aria-describedby={selectionError?.panel === '1' ? 'antibiotic-selection-error-1' : undefined}
                  onClick={() =>
                    selectedGroup
                      ? void openEdit(selectedGroup, 'antibiotic-edit-1-btn')
                      : failSelection('1', 'Vui lòng chọn nhóm lớn cần sửa')
                  }
                  className={btnGhost}
                >
                  Sửa
                </button>
                <button
                  type="button"
                  id="antibiotic-delete-1-btn"
                  aria-label="Xóa nhóm lớn cấp 1"
                  aria-expanded={false}
                  aria-controls={undefined}
                  aria-describedby={selectionError?.panel === '1' ? 'antibiotic-selection-error-1' : undefined}
                  onClick={() =>
                    selectedGroup
                      ? openDelete(selectedGroup, 'antibiotic-delete-1-btn')
                      : failSelection('1', 'Vui lòng chọn nhóm lớn cần xóa')
                  }
                  className={btnGhost}
                >
                  Xóa
                </button>
              </div>
            </div>
            {/* dot-2888 (review158 X-36): nhãn Tổng bền vững cấp 1
                (gap dot-2885: trước không nhãn Tổng, sweep r157
                không đối chiếu được scope 3) — null/đang tải/lỗi
                chưa xác định, rỗng thật Tổng 0. Không aria-live:
                banner lỗi role=alert + announcer chọn nhóm đã có. */}
            <p data-testid="antibiotic-group-count" className={countPillWrapCls}>
              <span className={countPillCls}>
              {pagedCountStateLabel({
                loading: loadingGroups,
                error: groups === null && !loadingGroups ? error || 'Lỗi tải dữ liệu' : '',
                total: groups === null ? null : groups.length,
                unit: 'phân loại cấp 1',
                page: 1,
                totalPages: null,
                showPage: false,
              })}
              </span>
            </p>
            {renderSelectionError('1')}
            {renderTable(
              groups,
              selectedGroup,
              selectGroup,
              'Chưa có phân loại cấp 1.',
              loadingGroups,
              'Nhóm lớn loại kháng sinh cấp 1',
              'antibiotic-detail-panel',
            )}
          </section>

          <section
            id="antibiotic-detail-panel"
            tabIndex={-1}
            aria-label="Phân loại chi tiết kháng sinh cấp 2"
            aria-describedby={selectionError?.panel === '2' ? 'antibiotic-selection-error-2' : undefined}
            className="min-w-0 overflow-hidden rounded-[20px] border border-[#E3F0F7] bg-white bg-gradient-to-b from-white to-[#F4F9FC]/40 shadow-[0_24px_52px_-34px_rgba(6,47,73,0.6)] shadow-[0_20px_44px_-32px_rgba(6,47,73,0.6)] ring-1 ring-slate-900/5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E3F0F7] bg-gradient-to-r from-[#F4F9FC]/90 via-white to-[#F4F9FC]/90 px-4 py-3">
              <h2 className="flex flex-wrap items-center gap-2 text-base font-extrabold tracking-tight text-slate-900">
                Phân loại chi tiết kháng sinh
                {selectedGroup ? (
                  <span className="font-normal text-slate-600"> — {selectedGroup.typeName}</span>
                ) : null}
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  id="antibiotic-create-2-btn"
                  aria-label="Thêm mới phân loại cấp 2"
                  aria-expanded={false}
                  aria-controls={undefined}
                  aria-describedby={selectionError?.panel === '1' ? 'antibiotic-selection-error-1' : undefined}
                  onClick={() => openCreate('2', 'antibiotic-create-2-btn')}
                  className={btnPrimary}
                >
                  Thêm mới
                </button>
                <button
                  type="button"
                  id="antibiotic-edit-2-btn"
                  aria-label="Sửa phân loại cấp 2"
                  aria-expanded={false}
                  aria-controls={undefined}
                  aria-describedby={selectionError?.panel === '2' ? 'antibiotic-selection-error-2' : undefined}
                  onClick={() =>
                    selectedDetail
                      ? void openEdit(selectedDetail, 'antibiotic-edit-2-btn')
                      : failSelection('2', 'Vui lòng chọn nhóm con cần sửa')
                  }
                  className={btnGhost}
                >
                  Sửa
                </button>
                <button
                  type="button"
                  id="antibiotic-delete-2-btn"
                  aria-label="Xóa phân loại cấp 2"
                  aria-expanded={false}
                  aria-controls={undefined}
                  aria-describedby={selectionError?.panel === '2' ? 'antibiotic-selection-error-2' : undefined}
                  onClick={() =>
                    selectedDetail
                      ? openDelete(selectedDetail, 'antibiotic-delete-2-btn')
                      : failSelection('2', 'Vui lòng chọn nhóm con cần xóa')
                  }
                  className={btnGhost}
                >
                  Xóa
                </button>
              </div>
            </div>
            {/* dot-2888 (review158 X-36): nhãn Tổng cấp 2 theo nhóm
                đã chọn — chưa chọn nhóm là chưa xác định (details=[]
                khởi tạo không phải Tổng 0), đang tải/lỗi chưa xác
                định, rỗng thật của nhóm đã chọn mới Tổng 0.
                dot-2906 review161: nhãn tự chứa tên nhóm đã chọn
                (mẫu ward-bed-area-count dot-2904) để đọc testid
                phân biệt scope nhóm, không phụ thuộc heading. */}
            <p data-testid="antibiotic-detail-count" className={countPillWrapCls}>
              <span className={countPillCls}>
              {selectedGroup
                ? `${pagedCountStateLabel({
                    loading: loadingDetails,
                    error: details === null && !loadingDetails ? error || 'Lỗi tải dữ liệu' : '',
                    total: details === null ? null : details.length,
                    unit: 'phân loại cấp 2',
                    page: 1,
                    totalPages: null,
                    showPage: false,
                  })} — ${selectedGroup.typeName}`
                : 'Chưa chọn nhóm lớn — chưa xác định tổng số phân loại cấp 2'}
              </span>
            </p>
            {renderSelectionError('2')}
            {renderTable(
              details,
              selectedDetail,
              selectDetail,
              selectedGroup
                ? 'Nhóm lớn này chưa có phân loại cấp 2.'
                : 'Vui lòng chọn nhóm lớn trước để xem phân loại chi tiết.',
              loadingDetails,
              'Phân loại chi tiết kháng sinh cấp 2',
            )}
          </section>
        </div>
      )}
    </div>
  );
}
