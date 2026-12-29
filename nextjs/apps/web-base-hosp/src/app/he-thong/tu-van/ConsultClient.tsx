'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  consultWriteReflected,
  createExpertConsult,
  createNormalConsult,
  fetchDepts,
  fetchExpertSelection,
  fetchInitInfo,
  fetchRooms,
  validateZssl,
  type ConsultDept,
  type ConsultExpert,
  type ConsultFetch,
  type ConsultInitInfo,
  type ConsultRoom,
} from './consult';
import { auditCodeDisplay, auditDateTimeDisplay } from '@/lib/audit-display'; // dot-2678 X-23
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2741 X-36

/**
 * dot-2399 (A045/A046/A047/A048/A049/A050/A051/A052/A053): phòng khám
 * hệ thống — bản Next của Consult/Index + ExpertForm + NormalForm gốc:
 * lưới khoa (tìm Tên khoa/Mã khoa) bên trái, chọn khoa nạp lưới phòng
 * khám bên phải; thao tác theo dòng khoa mở form tạo phòng khám
 * chuyên gia (checkbox chuyên gia thuộc khoa) / phòng khám thường
 * (tổ chức + khoa disabled từ InitConsultInfo, nhập số phòng khám).
 * Tạo xong reload lưới phòng khám như gốc. Chưa nạp thành công / nạp
 * lỗi / danh sách chuyên gia rỗng / chưa chọn thì bấm tạo ra lỗi
 * inline fail-closed, không ghi mù (dot-2883).
 * dot-2923 (review163 X-21): nút mã khoa + checkbox chuyên gia
 * >=44px (r162 live: 18 control <44px, nút mã h20, checkbox 24).
 * dot-2950 (review166 slice2b X-21): checkbox chuyên gia thêm
 * p-2.5 — h-11 w-11 trần vẫn đo 24x24 live (bệnh radio to-hop
 * dot-2934 r164); mẫu h-11 w-11 shrink-0 p-2.5 mới đủ hộp
 * 44x44, glyph giữ 24px, nhãn/aria/handler không đổi.
 * dot-2959 (review167 slice1b): nút dòng khoa (chọn khoa/chuyên
 * gia/thường) + checkbox chuyên gia + ô zssl khóa khi saving,
 * handler selectDept/openExpert/openNormal guard savingRef —
 * mở panel khoa khác giữa submit trước đây bị completion đóng
 * panel mới + ghi đè selectedDept/rooms về khoa cũ.
 * dot-2964 (review168 slice5): id/data-testid nút dòng theo mã
 * khoa (không theo chỉ số dòng — tìm khoa khi panel mở làm id
 * cũ trỏ sang khoa khác, đóng panel trả focus sai khoa; mẫu
 * CatalogClient select-${code}/UsersClient row-${account}),
 * checkbox data-testid theo gh, panel submit/đóng/tải lại
 * data-testid duy nhất để web-checker locate strict-mode
 * visible-only không tag DOM (residual probe r167); đóng panel
 * opener đã bị lọc khỏi lưới thì fallback focus board khoa
 * thay vì rơi BODY; 3 nút Tải lại khoa/chuyên gia/thường khóa
 * khi saving như dot-2959. Bảng khoa chỉ render 1 bản.
 * dot-2968 (review169 slice3): tick sẵn chuyên gia checkstate=1
 * như wdtree gốc (chuyên gia duy nhất luôn tick sẵn ở
 * ExpertForm; trùng gh checkstate>=2 half/indeterminate chưa
 * tick) thay picked rỗng lệch gốc; legend ghi rõ tick sẵn +
 * bỏ tick người không tạo để tránh tạo hàng loạt ngoài ý muốn,
 * bỏ tick hết vẫn invalid-first 0 POST như dot-2883.
 * dot-2989 (review171 slice5b): submitExpert/submitNormal thêm
 * guard savingRef.current ở lệnh đầu tiên — nút Tạo khóa
 * khi saving chỉ chặn click sau khi render lại,
 * double-click/Enter xếp hàng trước render vẫn gửi 2 POST tạo
 * phòng trùng (normal không dedupe ở gốc). Guard trước cả
 * validate/focus để lần gọi thừa không ghi đè lỗi giữa submit;
 * finally tắt ref như cũ nên lỗi xong bấm lại được.
 */

const browserFetch: ConsultFetch = (input, init) => fetch(input, init);

type Panel =
  | { kind: 'none' }
  | { kind: 'expert'; dept: ConsultDept }
  | { kind: 'normal'; dept: ConsultDept };

function errText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : 'Không gọi được API gốc';
}

// dot-3306 premium: the/bang/form/trang thai dong bo his-hero/his-surface/his-state (chi trinh bay).
const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm transition focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:shadow-md';
const btnCls =
  'inline-flex min-h-[44px] items-center rounded-md bg-teal-700 bg-gradient-to-br from-teal-700 to-teal-900 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-teal-900/20 transition hover:shadow-lg disabled:opacity-50 disabled:shadow-none';
const btnGhostCls =
  'inline-flex min-h-[44px] items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900 disabled:opacity-50';
const thCls = 'px-3 py-3 text-left text-xs font-bold uppercase tracking-wide';
const tdCls = 'break-words px-3 py-3 text-sm leading-relaxed text-slate-900';

export function ConsultClient() {
  const [keyword, setKeyword] = useState('');
  const [depts, setDepts] = useState<ConsultDept[] | null>(null);
  const [deptLoading, setDeptLoading] = useState(true);
  const [deptError, setDeptError] = useState('');
  const [selectedDept, setSelectedDept] = useState<ConsultDept | null>(null);
  const [rooms, setRooms] = useState<ConsultRoom[] | null>(null);
  const [roomLoading, setRoomLoading] = useState(false);
  const [roomError, setRoomError] = useState('');
  const [panel, setPanel] = useState<Panel>({ kind: 'none' });
  const [experts, setExperts] = useState<ConsultExpert[] | null>(null);
  const [expertError, setExpertError] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  // dot-2968: gh trùng checkstate>=2 half/indeterminate ban đầu.
  const [halfPicked, setHalfPicked] = useState<string[]>([]);
  const [initInfo, setInitInfo] = useState<ConsultInitInfo | null>(null);
  const [initError, setInitError] = useState('');
  const [zssl, setZssl] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [saveError, setSaveError] = useState('');
  // dot-2628 (review110 X-21): lỗi zssl gắn ô sai
  // (aria-invalid/aria-describedby + lỗi inline + focus, mẫu
  // BaseCrudClient dot-2614); validateZssl/buildNormalPayload ở
  // consult.ts giữ nguyên làm lớp hai.
  const [fieldError, setFieldError] = useState<{ id: string; message: string } | null>(null);
  // dot-2883 (review157 X-21): nút Tạo chuyên gia trước đây
  // disabled khi chưa nạp/lỗi/rỗng/chưa chọn nên bàn phím/screen
  // reader không tới được lý do (họ dot-2805/2860). Nay chỉ
  // disabled khi saving; bấm thiếu prerequisite ra lỗi inline
  // gắn checkbox (aria-invalid/describedby) + focus checkbox đầu
  // hoặc panel, fail-closed 0 POST.
  const [expertPickError, setExpertPickError] = useState('');
  function failField(id: string, message: string) {
    setSaveError(message);
    setFieldError({ id, message });
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }
  const deptReqRef = useRef(0);
  const roomReqRef = useRef(0);
  const panelReqRef = useRef(0);
  // dot-2664 (review122 X-21): đóng panel trả focus về nút dòng
  // đã mở (APG disclosure, tiền lệ Orgs dot-2655) thay vì rơi
  // về BODY khi nút Đóng/Lưu unmount cùng panel. Chỉ ghi opener
  // khi mở từ dòng; nút Tải lại trong panel không ghi đè.
  const panelOpenerRef = useRef<string | null>(null);
  // dot-2959 (review167 slice1b): guard đồng bộ chống mở panel/
  // chọn khoa khác giữa submit (nút dòng cũng disabled={saving}
  // nhưng click đã xếp hàng/gọi thẳng handler vẫn phải chặn).
  // Bật/tắt cùng setSaving trong 2 submit, trước mọi await.
  const savingRef = useRef(false);
  function closePanel() {
    const openerId = panelOpenerRef.current;
    setPanel({ kind: 'none' });
    // dot-2964: opener có thể đã bị lọc khỏi lưới khoa khi tìm
    // kiếm lúc panel đang mở — fallback board khoa (tabIndex
    // -1, luôn mounted) thay vì focus rơi BODY.
    requestAnimationFrame(() => {
      const opener = openerId ? document.getElementById(openerId) : null;
      if (opener) opener.focus();
      else document.getElementById('consult-dept-panel')?.focus();
    });
  }
  // dot-2752 (review137 X-21): nút Tìm disabled={deptLoading}
  // và nút Tải lại unmount cùng nhánh lỗi làm focus rơi BODY,
  // tải xong không ai trả — ghi nút gốc + nút kề khi bấm,
  // effect dưới trả focus sau chu kỳ deptLoading thật (mẫu
  // phân trang dot-2746/board dot-2731).
  const deptFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const deptFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!deptFocusRef.current) return;
    if (deptLoading) {
      deptFocusArmedRef.current = true;
      return;
    }
    if (!deptFocusArmedRef.current) return;
    const target = deptFocusRef.current;
    deptFocusRef.current = null;
    deptFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const sibling = document.getElementById(target.fallbackId) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else if (sibling && !sibling.disabled) sibling.focus();
      else document.getElementById('consult-dept-panel')?.focus();
    }
  }, [deptLoading]);

  // dot-2758 (review138 X-21): residual dot-2752 — 3 nút
  // "Tải lại" còn lại (phòng khám/chuyên gia/thường) unmount
  // cùng nhánh lỗi khi bấm nên focus rơi BODY; nút Tạo
  // disabled={saving}, tạo lỗi focus cũng BODY. Mỗi chu kỳ
  // một pending riêng (openExpert kéo theo loadRooms, dùng
  // chung pending sẽ trả focus sớm), armed theo chu kỳ thật,
  // chỉ trả khi focus rơi BODY, gốc -> panel đích tabIndex -1.
  const expertLoading = panel.kind === 'expert' && experts === null && !expertError;
  const initLoading = panel.kind === 'normal' && initInfo === null && !initError;
  const roomFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const roomFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!roomFocusRef.current) return;
    if (roomLoading) {
      roomFocusArmedRef.current = true;
      return;
    }
    if (!roomFocusArmedRef.current) return;
    const target = roomFocusRef.current;
    roomFocusRef.current = null;
    roomFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else document.getElementById(target.fallbackId)?.focus();
    }
  }, [roomLoading]);
  const expertFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const expertFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!expertFocusRef.current) return;
    if (expertLoading) {
      expertFocusArmedRef.current = true;
      return;
    }
    if (!expertFocusArmedRef.current) return;
    const target = expertFocusRef.current;
    expertFocusRef.current = null;
    expertFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else document.getElementById(target.fallbackId)?.focus();
    }
  }, [expertLoading]);
  const normalFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const normalFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!normalFocusRef.current) return;
    if (initLoading) {
      normalFocusArmedRef.current = true;
      return;
    }
    if (!normalFocusArmedRef.current) return;
    const target = normalFocusRef.current;
    normalFocusRef.current = null;
    normalFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else document.getElementById(target.fallbackId)?.focus();
    }
  }, [initLoading]);
  const submitFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const submitFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!submitFocusRef.current) return;
    if (saving) {
      submitFocusArmedRef.current = true;
      return;
    }
    if (!submitFocusArmedRef.current) return;
    const target = submitFocusRef.current;
    submitFocusRef.current = null;
    submitFocusArmedRef.current = false;
    // Thành công closePanel đã trả focus về nút mở (không BODY)
    // nên không cướp; chỉ tạo lỗi mới về nút Tạo/panel.
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else document.getElementById(target.fallbackId)?.focus();
    }
  }, [saving]);

  const loadDepts = useCallback(async (keyValue: string) => {
    const req = ++deptReqRef.current;
    setDeptLoading(true);
    setDeptError('');
    try {
      const rows = await fetchDepts(browserFetch, keyValue);
      if (deptReqRef.current !== req) return;
      setDepts(rows);
    } catch (e) {
      if (deptReqRef.current !== req) return;
      setDepts(null);
      setDeptError(errText(e));
    } finally {
      if (deptReqRef.current === req) setDeptLoading(false);
    }
  }, []);

  const loadRooms = useCallback(async (dept: ConsultDept) => {
    const req = ++roomReqRef.current;
    setRoomLoading(true);
    setRoomError('');
    try {
      const rows = await fetchRooms(browserFetch, dept.code);
      if (roomReqRef.current !== req) return;
      setRooms(rows);
    } catch (e) {
      if (roomReqRef.current !== req) return;
      setRooms(null);
      setRoomError(errText(e));
    } finally {
      if (roomReqRef.current === req) setRoomLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDepts('');
  }, [loadDepts]);

  const selectDept = useCallback(
    (dept: ConsultDept) => {
      if (savingRef.current) return;
      setSelectedDept(dept);
      setRooms(null);
      void loadRooms(dept);
    },
    [loadRooms],
  );

  const openExpert = useCallback(
    async (dept: ConsultDept, openerId?: string) => {
      if (savingRef.current) return;
      if (openerId) panelOpenerRef.current = openerId;
      selectDept(dept);
      setPanel({ kind: 'expert', dept });
      setExperts(null);
      setExpertError('');
      setExpertPickError('');
      setPicked([]);
      setHalfPicked([]);
      setNotice('');
      setSaveError('');
      const req = ++panelReqRef.current;
      try {
        const selection = await fetchExpertSelection(browserFetch, dept.code);
        if (panelReqRef.current !== req) return;
        setExperts(selection.experts);
        setPicked(selection.initialPicked);
        setHalfPicked(selection.halfPicked);
      } catch (e) {
        if (panelReqRef.current !== req) return;
        setExpertError(errText(e));
      }
    },
    [selectDept],
  );

  const openNormal = useCallback(
    async (dept: ConsultDept, openerId?: string) => {
      if (savingRef.current) return;
      if (openerId) panelOpenerRef.current = openerId;
      selectDept(dept);
      setPanel({ kind: 'normal', dept });
      setInitInfo(null);
      setInitError('');
      setZssl('');
      setNotice('');
      setSaveError('');
      const req = ++panelReqRef.current;
      try {
        const info = await fetchInitInfo(browserFetch, dept.code);
        if (panelReqRef.current !== req) return;
        setInitInfo(info);
      } catch (e) {
        if (panelReqRef.current !== req) return;
        setInitError(errText(e));
      }
    },
    [selectDept],
  );

  async function submitExpert() {
    if (savingRef.current) return;
    if (panel.kind !== 'expert') return;
    if (!experts || experts.length === 0 || picked.length === 0) {
      const message = expertError
        ? 'Chưa tải được danh sách chuyên gia — hãy Tải lại trước khi tạo phòng khám chuyên gia.'
        : !experts
          ? 'Đang tải danh sách chuyên gia — hãy chờ tải xong trước khi tạo phòng khám chuyên gia.'
          : experts.length === 0
            ? 'Khoa này chưa có bác sĩ chuyên gia để tạo phòng khám chuyên gia.'
            : 'Hãy chọn ít nhất một chuyên gia trước khi tạo phòng khám chuyên gia.';
      setExpertPickError(message);
      requestAnimationFrame(() => {
        const first = document.querySelector<HTMLInputElement>(
          'input[data-consult-expert-check]',
        );
        if (first) first.focus();
        else document.getElementById('consult-expert-panel')?.focus();
      });
      return;
    }
    setExpertPickError('');
    submitFocusRef.current = { id: 'consult-expert-submit-btn', fallbackId: 'consult-expert-panel' };
    savingRef.current = true;
    setSaving(true);
    setNotice('');
    setSaveError('');
    try {
      // dot-2795: chụp phòng trước ghi + verify sau ghi mới báo
      // thành công; đóng panel cả khi verify fail để tránh tạo
      // trùng khi bấm lại (normal không dedupe ở gốc).
      const before = await fetchRooms(browserFetch, panel.dept.code);
      const message = await createExpertConsult(
        browserFetch,
        panel.dept.code,
        experts,
        picked,
      );
      const after = await fetchRooms(browserFetch, panel.dept.code);
      setSelectedDept(panel.dept);
      setRooms(after);
      closePanel();
      if (!consultWriteReflected(before, after, { kind: 'expert', picked: picked.length })) {
        setSaveError('Đã gửi tạo phòng khám chuyên gia nhưng phòng mới chưa xuất hiện sau khi tải lại (có thể chuyên gia đã có phòng khám), vui lòng kiểm tra lại danh sách.');
        return;
      }
      setNotice(message);
    } catch (e) {
      setSaveError(errText(e));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function submitNormal() {
    if (savingRef.current) return;
    if (panel.kind !== 'normal' || !initInfo) return;
    // dot-2628: tiền-validate zssl đúng validateZssl để gắn lỗi
    // vào ô; form noValidate để lỗi inline thay bong bóng native.
    const zsslCheck = validateZssl(zssl);
    if (!zsslCheck.ok) {
      failField('consult-zssl', zsslCheck.error);
      return;
    }
    setFieldError(null);
    submitFocusRef.current = { id: 'consult-normal-submit-btn', fallbackId: 'consult-normal-panel' };
    savingRef.current = true;
    setSaving(true);
    setNotice('');
    setSaveError('');
    try {
      const before = await fetchRooms(browserFetch, panel.dept.code);
      const message = await createNormalConsult(browserFetch, panel.dept.code, zssl);
      const after = await fetchRooms(browserFetch, panel.dept.code);
      setSelectedDept(panel.dept);
      setRooms(after);
      closePanel();
      if (!consultWriteReflected(before, after, { kind: 'normal', zssl: zsslCheck.value })) {
        setSaveError('Đã gửi tạo phòng khám thường nhưng số phòng mới chưa xuất hiện sau khi tải lại đúng số lượng đã nhập, vui lòng kiểm tra lại danh sách trước khi tạo thêm.');
        return;
      }
      setNotice(message);
    } catch (e) {
      setSaveError(errText(e));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mt-4">
      <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
        Chọn khoa để xem phòng khám của khoa; tạo phòng khám chuyên gia theo bác sĩ
        chuyên gia thuộc khoa hoặc tạo phòng khám thường theo số lượng.
      </p>

      {/* dot-3315 premium đợt 4: chỉ số thật từ dữ liệu đang hiển thị;
          chưa tải xong hoặc lỗi thì hiện dấu gạch, không bịa số. */}
      <section aria-label="Chỉ số hội chẩn và tư vấn đang hiển thị" className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: 'Khoa đang hiển thị', value: !deptLoading && !deptError && depts !== null ? depts.length : '—', note: 'Theo từ khóa tìm kiếm' },
          { label: 'Khoa đang chọn', value: selectedDept ? selectedDept.name || selectedDept.code : 'Chưa chọn', note: selectedDept ? `Mã khoa ${selectedDept.code}` : 'Chọn một khoa trong danh sách' },
          { label: 'Phòng khám của khoa', value: selectedDept && !roomLoading && !roomError && rooms !== null ? rooms.length : '—', note: selectedDept ? 'Phòng khám thuộc khoa đang chọn' : 'Chưa xác định khi chưa chọn khoa' },
          { label: 'Chuyên gia đã chọn', value: picked.length, note: 'Lựa chọn hiện tại trong biểu mẫu chuyên gia' },
        ].map((card) => (
          <article key={card.label} className="his-kpi min-w-0 border-t-4 border-t-teal-600 bg-gradient-to-b from-white to-teal-50/60">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-800">{card.label}</p>
            <p className="mt-1 break-words text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">{card.value}</p>
            <p className="mt-2 text-sm leading-snug text-slate-600">{card.note}</p>
          </article>
        ))}
      </section>
      {notice ? (
        <p role="status" className="his-state mt-3 text-sm font-medium text-teal-900 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span><span className="min-w-0 break-words">{notice}</span></p>
      ) : null}
      {saveError ? (
        <p role="alert" className="his-state his-state-error mt-3 text-sm font-medium text-red-800 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0 break-words">{saveError}</span></p>
      ) : null}
      {/* dot-2661 (X-21): announcer thường trực chọn khoa/mở
          panel — panel chuyên gia/thường hiện dưới lưới, focus
          vẫn ở nút dòng (WCAG 4.1.3). */}
      <p role="status" className="sr-only">
        {panel.kind === 'expert'
          ? `Đã mở biểu mẫu tạo phòng khám chuyên gia cho khoa ${panel.dept.name || panel.dept.code} bên dưới lưới khoa.`
          : panel.kind === 'normal'
            ? `Đã mở biểu mẫu tạo phòng khám thường cho khoa ${panel.dept.name || panel.dept.code} bên dưới lưới khoa.`
            : selectedDept
              ? `Đã chọn khoa ${selectedDept.name || selectedDept.code} — phòng khám của khoa hiện ở panel bên cạnh hoặc bên dưới.`
              : ''}
      </p>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="consult-dept-heading" className="his-surface border-t-4 border-t-teal-600">
          <h2 id="consult-dept-heading" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900">
            <span aria-hidden="true" className="h-5 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-teal-800" />
            Khoa
          </h2>
          <form
            role="search"
            aria-label="Tìm khoa tư vấn"
            className="mt-4 flex flex-wrap gap-2 rounded-2xl border border-teal-100 bg-gradient-to-b from-teal-50/70 to-white p-3 shadow-sm ring-1 ring-teal-50"
            onSubmit={(e) => {
              e.preventDefault();
              deptFocusRef.current = { id: 'consult-dept-search-btn', fallbackId: 'consult-dept-panel' };
              void loadDepts(keyword);
            }}
          >
            <label className="sr-only" htmlFor="consult-keyword">
              Tên khoa/Mã khoa
            </label>
            <input
              id="consult-keyword"
              className={inputCls}
              placeholder="Tên khoa/Mã khoa"
              disabled={saving}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <button
              type="submit"
              id="consult-dept-search-btn"
              aria-controls="consult-dept-panel"
              className={btnCls}
              disabled={deptLoading || saving}
            >
              Tìm
            </button>
          </form>
          {/* dot-2741 (X-36): nhãn đếm bền vững 3 trạng thái —
              loading/lỗi chưa xác định tổng (thắng depts cũ khi
              tìm lại), rỗng thật Tổng 0 cạnh câu rỗng nguyên
              văn. Không aria-live (status/alert đã announce). */}
          <p className="mt-3 inline-flex min-h-[44px] items-center rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900 ring-1 ring-teal-200" data-testid="consult-dept-count">
            {pagedCountStateLabel({
              loading: deptLoading,
              error: deptError,
              total: depts !== null ? depts.length : null,
              unit: 'khoa',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
          </p>
          {/* dot-2752 (review137 X-21): board luôn mounted để
              aria-controls của nút Tìm/Tải lại luôn có đích +
              fallback focus khi lưới unmount ở loading/lỗi/rỗng. */}
          <div
            id="consult-dept-panel"
            tabIndex={-1}
            role="region"
            aria-label="Danh sách khoa tư vấn"
            aria-busy={deptLoading}
          >
          {deptLoading ? (
            <p role="status" className="his-state his-state-empty mt-3 text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm motion-safe:animate-spin"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg></span><span className="min-w-0 break-words">Đang tải danh sách khoa…</span></p>
          ) : deptError ? (
            <div role="alert" className="his-state his-state-error mt-3">
              <p className="flex items-start gap-3 text-sm font-medium text-red-800"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0 break-words">{deptError}</span></p>
              <button
                type="button"
                id="consult-dept-retry-btn"
                data-testid="consult-dept-retry"
                aria-controls="consult-dept-panel"
                className={`${btnGhostCls} mt-2`}
                disabled={saving}
                onClick={() => {
                  deptFocusRef.current = { id: 'consult-dept-retry-btn', fallbackId: 'consult-dept-search-btn' };
                  void loadDepts(keyword);
                }}
              >
                Tải lại
              </button>
            </div>
          ) : depts && depts.length === 0 ? (
            <p className="his-state his-state-empty mt-3 text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-500 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg></span><span className="min-w-0 break-words">Không có khoa nào khớp từ khóa.</span></p>
          ) : (
            <div className="mt-3 max-h-[32rem] overflow-auto rounded-xl border border-slate-200 shadow-sm ring-1 ring-slate-100" tabIndex={0} role="region" aria-labelledby="consult-dept-heading">
              <table className="w-full min-w-[560px] border-collapse" aria-labelledby="consult-dept-heading">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th scope="col" className={thCls}>Mã khoa</th>
                    <th scope="col" className={thCls}>Tên khoa</th>
                    <th scope="col" className={thCls}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {(depts ?? []).map((dept) => (
                    <tr
                      key={dept.code}
                      className={`border-b border-slate-100 ${selectedDept?.code === dept.code ? 'bg-gradient-to-r from-teal-50 to-white shadow-[inset_4px_0_0_#0f766e]' : ''}`}
                    >
                      <td className={tdCls}>
                        <button
                          type="button"
                          data-testid={`consult-dept-select-${dept.code}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-full bg-teal-50 px-3 font-bold text-teal-800 ring-1 ring-teal-200 transition hover:bg-teal-100 hover:ring-teal-300 disabled:opacity-50"
                          disabled={saving}
                          onClick={() => selectDept(dept)}
                          aria-label={`Chọn khoa ${dept.name || dept.code} (${dept.code})`}
                          aria-pressed={selectedDept?.code === dept.code}
                          aria-controls="consult-room-panel"
                        >
                          {dept.code}
                        </button>
                      </td>
                      <td className={tdCls}>{dept.name || '—'}</td>
                      <td className={tdCls}>
                        <span className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            id={`consult-expert-btn-${dept.code}`}
                            data-testid={`consult-expert-open-${dept.code}`}
                            className={btnGhostCls}
                            disabled={saving}
                            aria-label={`Tạo phòng khám chuyên gia cho khoa ${dept.name || dept.code}`}
                            aria-expanded={panel.kind === 'expert' && panel.dept.code === dept.code}
                            aria-controls={panel.kind === 'expert' && panel.dept.code === dept.code ? 'consult-expert-panel' : undefined}
                            onClick={() => void openExpert(dept, `consult-expert-btn-${dept.code}`)}
                          >
                            Phòng khám chuyên gia
                          </button>
                          <button
                            type="button"
                            id={`consult-normal-btn-${dept.code}`}
                            data-testid={`consult-normal-open-${dept.code}`}
                            className={btnGhostCls}
                            disabled={saving}
                            aria-label={`Tạo phòng khám thường cho khoa ${dept.name || dept.code}`}
                            aria-expanded={panel.kind === 'normal' && panel.dept.code === dept.code}
                            aria-controls={panel.kind === 'normal' && panel.dept.code === dept.code ? 'consult-normal-panel' : undefined}
                            onClick={() => void openNormal(dept, `consult-normal-btn-${dept.code}`)}
                          >
                            Phòng khám thường
                          </button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          </div>
        </section>

        <section id="consult-room-panel" tabIndex={-1} aria-busy={roomLoading} aria-labelledby="consult-room-heading" className="his-surface border-t-4 border-t-teal-600">
          <h2 id="consult-room-heading" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900">
            <span aria-hidden="true" className="h-5 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-teal-800" />
            Phòng khám{selectedDept ? ` — ${selectedDept.name || selectedDept.code}` : ''}
          </h2>
          {/* dot-2741 (X-36): nhãn đếm bền vững — chưa chọn khoa
              ghi rõ chưa xác định (không rỗng giả), loading/lỗi
              thắng rooms của khoa trước, rỗng thật Tổng 0. */}
          <p className="mt-3 inline-flex min-h-[44px] items-center rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900 ring-1 ring-teal-200" data-testid="consult-room-count">
            {!selectedDept
              ? 'Chưa chọn khoa — chưa xác định tổng số phòng khám'
              : pagedCountStateLabel({
                  loading: roomLoading,
                  error: roomError,
                  total: rooms !== null ? rooms.length : null,
                  unit: 'phòng khám',
                  page: 1,
                  totalPages: null,
                  showPage: false,
                })}
          </p>
          {!selectedDept ? (
            <p className="his-state his-state-empty mt-3 text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-500 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg></span><span className="min-w-0 break-words">Chọn một khoa để xem phòng khám của khoa.</span></p>
          ) : roomLoading ? (
            <p role="status" className="his-state his-state-empty mt-3 text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm motion-safe:animate-spin"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg></span><span className="min-w-0 break-words">Đang tải phòng khám…</span></p>
          ) : roomError ? (
            <div role="alert" className="his-state his-state-error mt-3">
              <p className="flex items-start gap-3 text-sm font-medium text-red-800"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0 break-words">{roomError}</span></p>
              <button
                type="button"
                id="consult-room-retry-btn"
                data-testid="consult-room-retry"
                aria-controls="consult-room-panel"
                className={`${btnGhostCls} mt-2`}
                disabled={saving}
                onClick={() => {
                  roomFocusRef.current = { id: 'consult-room-retry-btn', fallbackId: 'consult-room-panel' };
                  void loadRooms(selectedDept);
                }}
              >
                Tải lại
              </button>
            </div>
          ) : rooms && rooms.length === 0 ? (
            <p className="his-state his-state-empty mt-3 text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-500 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg></span><span className="min-w-0 break-words">Khoa này chưa có phòng khám.</span></p>
          ) : (
            <div className="mt-3 max-h-[32rem] overflow-auto rounded-xl border border-slate-200 shadow-sm ring-1 ring-slate-100" tabIndex={0} role="region" aria-labelledby="consult-room-heading">
              <table className="w-full min-w-[560px] border-collapse" aria-labelledby="consult-room-heading">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th scope="col" className={thCls}>Mã phòng khám</th>
                    <th scope="col" className={thCls}>Tên phòng khám</th>
                    <th scope="col" className={thCls}>Thời gian tạo</th>
                    <th scope="col" className={thCls}>Người tạo</th>
                    <th scope="col" className={thCls}>Hiệu lực</th>
                  </tr>
                </thead>
                <tbody>
                  {(rooms ?? []).map((room) => (
                    <tr key={room.zsId} className="border-b border-slate-100">
                      <td className={tdCls}>{room.zsCode || '—'}</td>
                      <td className={tdCls}>{room.zsmc || '—'}</td>
                      <td className={tdCls}>{auditDateTimeDisplay(room.createTime)}</td>
                      <td className={tdCls}>{auditCodeDisplay(room.creatorCode)}</td>
                      <td className={tdCls}><span className={room.zt === '1' ? 'inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 ring-1 ring-teal-200' : 'inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200'}><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />{room.zt === '1' ? 'Hiệu lực' : 'Không hiệu lực'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {panel.kind === 'expert' ? (
        <section id="consult-expert-panel" tabIndex={-1} aria-busy={expertLoading} aria-labelledby="consult-expert-heading" className="his-surface mt-4 border-t-4 border-t-teal-600">
          <h2 id="consult-expert-heading" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900">
            <span aria-hidden="true" className="h-5 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-teal-800" />
            Tạo phòng khám chuyên gia — {panel.dept.name || panel.dept.code}
          </h2>
          {/* dot-2741 (X-36): nhãn đếm bền vững chuyên gia —
              experts null chưa lỗi là đang tải, lỗi chưa xác
              định, rỗng thật Tổng 0 cạnh câu rỗng nguyên văn;
              "Đã chọn N" giữ trong branch danh sách. */}
          <p className="mt-3 inline-flex min-h-[44px] items-center rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900 ring-1 ring-teal-200" data-testid="consult-expert-count">
            {pagedCountStateLabel({
              loading: experts === null && !expertError,
              error: expertError,
              total: experts !== null ? experts.length : null,
              unit: 'bác sĩ chuyên gia',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
          </p>
          {expertError ? (
            <div role="alert" className="his-state his-state-error mt-3">
              <p className="flex items-start gap-3 text-sm font-medium text-red-800"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0 break-words">{expertError}</span></p>
              <button
                type="button"
                id="consult-expert-retry-btn"
                data-testid="consult-expert-retry"
                aria-controls="consult-expert-panel"
                className={`${btnGhostCls} mt-2`}
                disabled={saving}
                onClick={() => {
                  expertFocusRef.current = { id: 'consult-expert-retry-btn', fallbackId: 'consult-expert-panel' };
                  void openExpert(panel.dept);
                }}
              >
                Tải lại
              </button>
            </div>
          ) : experts === null ? (
            <p role="status" className="his-state his-state-empty mt-3 text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm motion-safe:animate-spin"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg></span><span className="min-w-0 break-words">Đang tải danh sách chuyên gia…</span></p>
          ) : experts.length === 0 ? (
            <p className="his-state his-state-empty mt-3 text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-500 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg></span><span className="min-w-0 break-words">Khoa này chưa có bác sĩ chuyên gia (chức vụ bác sĩ chính/phó) để tạo phòng khám chuyên gia.</span></p>
          ) : (
            <fieldset className="mt-3" aria-describedby={expertPickError ? 'consult-expert-pick-error' : undefined}>
              <legend className="text-sm font-semibold text-slate-800">
                Chọn chuyên gia (mỗi chuyên gia một phòng khám chuyên gia; chuyên gia duy nhất được chọn sẵn như bản gốc — bỏ tick người không tạo; đã có phòng thì bỏ qua như bản gốc)
              </legend>
              {/* dot-2661 (X-21): đếm đã chọn nhìn thấy + live —
                  lý do nút tạo khóa khi chưa chọn phải thấy được. */}
              <p aria-live="polite" className="mt-2 inline-flex min-h-[44px] items-center rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900 ring-1 ring-teal-200">
                Đã chọn {picked.length} chuyên gia.
              </p>
              <div tabIndex={0} role="region" aria-label="Danh sách chuyên gia (cuộn dọc)" className="mt-2 max-h-96 overflow-y-auto rounded-2xl border border-teal-100 bg-gradient-to-b from-teal-50/70 to-white p-3 shadow-sm ring-1 ring-teal-50">
                <ul className="space-y-2">
                  {experts.map((expert) => (
                    <li key={expert.gh}>
                      <label className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-sm transition hover:border-teal-300 hover:bg-teal-50 focus-within:ring-2 focus-within:ring-teal-600 has-[:checked]:border-teal-500 has-[:checked]:bg-teal-50 has-[:checked]:shadow-md has-[:checked]:ring-1 has-[:checked]:ring-teal-300">
                        <input
                          type="checkbox"
                          ref={(el) => {
                            if (el) {
                              el.indeterminate =
                                halfPicked.includes(expert.gh) &&
                                !picked.includes(expert.gh);
                            }
                          }}
                          aria-label={`Chọn chuyên gia ${expert.name} (${expert.gh})`}
                          data-consult-expert-check=""
                          data-testid={`consult-expert-check-${expert.gh}`}
                          aria-invalid={expertPickError ? true : undefined}
                          aria-describedby={expertPickError ? 'consult-expert-pick-error' : undefined}
                          className="h-11 w-11 shrink-0 p-2.5 accent-teal-700"
                          disabled={saving}
                          checked={picked.includes(expert.gh)}
                          onChange={(e) => {
                            setExpertPickError('');
                            setHalfPicked((prev) => prev.filter((gh) => gh !== expert.gh));
                            setPicked((prev) =>
                              e.target.checked
                                ? [...prev, expert.gh]
                                : prev.filter((gh) => gh !== expert.gh),
                            );
                          }}
                        />
                        <span>
                          {expert.name} <span className="text-slate-500">({expert.gh})</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            </fieldset>
          )}
          {expertPickError ? (
            <p id="consult-expert-pick-error" role="alert" className="mt-3 flex items-start gap-3 rounded-2xl border border-red-200 border-l-4 border-l-red-700 bg-red-50 p-4 text-sm font-medium text-red-800 shadow-sm"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0 break-words">{expertPickError}</span></p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              id="consult-expert-submit-btn"
              data-testid="consult-expert-submit"
              className={btnCls}
              disabled={saving}
              aria-controls="consult-expert-panel"
              aria-describedby={expertPickError ? 'consult-expert-pick-error' : undefined}
              onClick={() => void submitExpert()}
            >
              Tạo phòng khám chuyên gia
            </button>
            <button type="button" data-testid="consult-expert-close" className={btnGhostCls} disabled={saving} onClick={closePanel}>
              Đóng
            </button>
          </div>
        </section>
      ) : null}

      {panel.kind === 'normal' ? (
        <section id="consult-normal-panel" tabIndex={-1} aria-busy={initLoading} aria-labelledby="consult-normal-heading" className="his-surface mt-4 border-t-4 border-t-teal-600">
          <h2 id="consult-normal-heading" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900">
            <span aria-hidden="true" className="h-5 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-teal-800" />
            Tạo phòng khám thường — {panel.dept.name || panel.dept.code}
          </h2>
          {initError ? (
            <div role="alert" className="his-state his-state-error mt-3">
              <p className="flex items-start gap-3 text-sm font-medium text-red-800"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg></span><span className="min-w-0 break-words">{initError}</span></p>
              <button
                type="button"
                id="consult-normal-retry-btn"
                data-testid="consult-normal-retry"
                aria-controls="consult-normal-panel"
                className={`${btnGhostCls} mt-2`}
                disabled={saving}
                onClick={() => {
                  normalFocusRef.current = { id: 'consult-normal-retry-btn', fallbackId: 'consult-normal-panel' };
                  void openNormal(panel.dept);
                }}
              >
                Tải lại
              </button>
            </div>
          ) : initInfo === null ? (
            <p role="status" className="his-state his-state-empty mt-3 text-sm text-slate-600 flex items-start gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm motion-safe:animate-spin"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.2-8.6" /></svg></span><span className="min-w-0 break-words">Đang tải thông tin khoa…</span></p>
          ) : (
            <form
              noValidate
              aria-label="Tạo phòng khám thường"
              className="mt-4 grid max-w-xl gap-4 rounded-2xl border border-teal-100 bg-gradient-to-b from-teal-50/70 to-white p-4 shadow-sm ring-1 ring-teal-50 sm:p-5"
              onSubmit={(e) => {
                e.preventDefault();
                void submitNormal();
              }}
            >
              <div>
                <label htmlFor="consult-org-name" className="text-sm font-medium text-slate-700">
                  Tổ chức (tự động theo khoa)
                </label>
                <input id="consult-org-name" className={`${inputCls} mt-1 bg-slate-100`} value={initInfo.orgName} readOnly aria-readonly="true" />
              </div>
              <div>
                <label htmlFor="consult-dept-name" className="text-sm font-medium text-slate-700">
                  Khoa (tự động theo khoa đã chọn)
                </label>
                <input id="consult-dept-name" className={`${inputCls} mt-1 bg-slate-100`} value={initInfo.ksmc} readOnly aria-readonly="true" />
              </div>
              <div>
                <label htmlFor="consult-zssl" className="text-sm font-medium text-slate-700">
                  Số phòng khám *
                </label>
                <input
                  id="consult-zssl"
                  className={`${inputCls} mt-1`}
                  type="number"
                  min={1}
                  max={200}
                  step={1}
                  disabled={saving}
                  required
                  aria-required="true"
                  aria-invalid={fieldError?.id === 'consult-zssl' ? true : undefined}
                  aria-describedby={fieldError?.id === 'consult-zssl' ? 'consult-zssl-hint consult-zssl-error' : 'consult-zssl-hint'}
                  value={zssl}
                  onChange={(e) => {
                    setZssl(e.target.value);
                    setFieldError((prev) => (prev?.id === 'consult-zssl' ? null : prev));
                  }}
                />
                {fieldError?.id === 'consult-zssl' ? (
                  <span id="consult-zssl-error" className="mt-1 flex items-start gap-2 text-sm font-medium text-red-800"><span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-red-700 text-white"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /></svg></span><span className="min-w-0 break-words">{fieldError.message}</span></span>
                ) : null}
                <p id="consult-zssl-hint" className="mt-1 text-sm text-slate-600">
                  Tạo thêm số phòng khám thường này cho khoa, đánh số tiếp theo phòng khám hiện có (tối đa 200 mỗi lần).
                </p>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
                <button type="submit" id="consult-normal-submit-btn" data-testid="consult-normal-submit" className={btnCls} disabled={saving}>
                  Tạo phòng khám thường
                </button>
                <button type="button" data-testid="consult-normal-close" className={btnGhostCls} disabled={saving} onClick={closePanel}>
                  Đóng
                </button>
              </div>
            </form>
          )}
        </section>
      ) : null}
    </div>
  );
}
