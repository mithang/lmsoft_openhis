'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import type { BllxRecord, BlmbRecord } from '@/lib/manage-api';
import { buildBllxTree } from '@/lib/bllx-tree';
import { normalizeSearchText } from '@/lib/browse-filter';
import { objectRows, trimmedCode, uniqueRowKey } from '@/lib/code-match';

/**
 * Cây loại bệnh án → mẫu con (dot-83 #86a).
 * Tải 1 lần từ BFF `/api/qc/cay-loai-mau` (6 loại + 14 mẫu thật qua 8016),
 * ghép cây client-side bằng mã loại `Bllx` (lib/bllx-tree.ts). Chỉ đọc:
 * bấm loại → chi tiết loại; bấm mẫu → chi tiết mẫu (dữ liệu đã tải, không
 * gọi thêm endpoint). Tên loại/mẫu tiếng Việt không dấu giữ nguyên;
 * `Mblj` là đường dẫn template gốc (còn tiếng Trung) — hiện nguyên văn.
 * Đủ 4 trạng thái: loading / empty / error / success. Không nút ghi.
 * dot-1599: tìm kiếm gồm cả mẫu không ghép được vào loại nào (trước đây
 * mẫu unmatched không vào tìm kiếm nên rỗng kết luận sai), số mẫu ở đầu
 * loại khi đang tìm ghi rõ khớp/tổng, nút mở/thu tất cả khóa khi đang tìm
 * (kết quả tìm luôn mở, bấm không có tác dụng), rỗng phân biệt chưa có
 * dữ liệu trả về với không khớp từ khóa.
 */

interface TreeResponse {
  ok?: boolean;
  data?: { types: BllxRecord[]; templates: BlmbRecord[] };
  error?: string;
}

function fmt(v: unknown): string {
  // dot-1860: giá trị toàn khoảng trắng (cột char đệm) hiện '—', không hiện trắng.
  // dot-2047: object/array truoc day String(v) thanh '[object Object]' /
  // 'a,b' mo ho, bool thanh 'true'/'false' (mau String(reason)); nay nhu
  // formatCellValue cu: bool Co/Khong, object JSON (dot-2057 doi '—').
  if (v === null || v === undefined) return '—';
  // dot-2057: cột tên/mã/điểm/trạng thái mã hóa ở đây không có nhãn
  // bool/object — sai kiểu thành '—' như formatCellValue dùng chung,
  // không hiện JSON thô/Có-Không dưới nhãn không khớp.
  if (typeof v === 'boolean' || typeof v === 'object') return '—';
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  if (typeof v === 'string' && /^[+-]?(Infinity|NaN)$/.test(v.trim())) return '—';
  return String(v).trim() === '' ? '—' : String(v);
}

// MRQC r56 S2: tên/mã trong aria-label nút mở/thu loại, chi tiết
// loại/mẫu — rỗng/toàn khoảng trắng/sai kiểu hiện fallback tiếng
// Việt có dấu thay vì "—" trần ("Thu gọn loại —", "— (—) — xem
// chi tiết mẫu"), giá trị thật đệm khoảng trắng (cột char) trim
// trước khi ghép nhãn, như ChamDiem/HangMuc/PatientSearch r53–55.
// MRQC r57 S2: tên mẫu không lấy mã làm tên nữa — tên rỗng mà mã
// có trước đây thành nhãn trùng "MÃ (MÃ)", nay fallback tên kèm
// mã một lần như templateLabel; nút loại dùng thẳng typeLabel
// để tên rỗng hiện fallback kèm mã như nhãn nhìn thấy.
// MRQC r58 S2: dòng chi tiết mẫu/loại cũng qua nameLabel như
// nhãn nút — hết fmt() trần hiện "—"/lọt đệm khoảng trắng; Là
// gốc 0 hiện "Không phải gốc" như màn loại bệnh án, mã lạ giữ
// nguyên mã đã trim, rỗng hiện fallback.
function nameLabel(v: unknown, fallback: string): string {
  // MRQC r71 S2: trim trước rồi chặn cả gạch dài/gạch ngắn trần
  // (" — "/" - " cột char đệm) như ChamDiem/HangMuc/TinNhan vòng
  // 67 — trước đây so fmt() chưa trim nên gạch đệm lọt thành
  // gạch trần thay fallback tiếng Việt có dấu.
  const text = fmt(v).trim();
  return text === '—' || text === '-' ? fallback : text;
}

// MRQC r47 S2: nhãn nhìn thấy của nút loại/mẫu — tên rỗng/toàn
// khoảng trắng hiện fallback tiếng Việt có dấu kèm mã đã trim
// (mẫu nameLabel vòng 45), thay mã trần/"— (—)"/"mã (mã)" trùng;
// tên đệm khoảng trắng hiện đã trim.
function typeLabel(type: BllxRecord): string {
  const code = nameLabel(trimmedCode(type.Bllx), '');
  // MRQC r71 S2: tên gạch trần qua nameLabel như ô chi tiết —
  // trước đây kiểm fmt() === '—' nên tên "-"/" — " thành nhãn
  // gạch trần thay fallback kèm mã.
  const name = nameLabel(type.Bllxmc, '');
  if (!name)
    return code ? `(không rõ tên loại bệnh án) (${code})` : '(không rõ tên loại bệnh án)';
  return name;
}

function templateLabel(tpl: BlmbRecord): string {
  const code = nameLabel(trimmedCode(tpl.Mbbm), '');
  const name = nameLabel(tpl.Mbmc, '');
  if (!name)
    return code ? `(không rõ tên mẫu bệnh án) (${code})` : '(không rõ tên mẫu bệnh án)';
  return code ? `${name} (${code})` : name;
}

export function BllxTree() {
  const [types, setTypes] = useState<BllxRecord[] | null>(null);
  const [templates, setTemplates] = useState<BlmbRecord[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selectedType, setSelectedType] = useState<BllxRecord | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<BlmbRecord | null>(null);

  // dot-1629: thử lại tải lại tại chỗ (không reload cả trang mất từ khóa),
  // body rỗng/data sai shape là lỗi kèm HTTP, phản hồi muộn không ghi đè.
  const seqRef = useRef(0);
  // MRQC r9 S3: nút Xem chi tiết đã mở vùng chi tiết, để Đóng trả
  // focus về đó thay vì rơi về body.
  const detailTriggerRef = useRef<HTMLButtonElement | null>(null);
  // MRQC r61 S3: ô tìm mẫu — đích focus dự phòng khi Đóng chi
  // tiết mà nút mở đã tháo khỏi DOM (thu gọn loại chứa mẫu đó).
  const searchRef = useRef<HTMLInputElement | null>(null);
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/qc/cay-loai-mau');
      const json = (await res.json().catch(() => null)) as TreeResponse | null;
      const data = json?.data;
      const types = objectRows<BllxRecord>(data?.types); // dot-2145
      const templates = objectRows<BlmbRecord>(data?.templates);
      if (!res.ok || json?.ok !== true || types === null || templates === null)
        throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Tải dữ liệu thất bại (HTTP ${res.status})`);
      if (seq !== seqRef.current) return;
      setTypes(types);
      setTemplates(templates);
    } catch (e) {
      if (seq !== seqRef.current) return;
      setTypes(null);
      setTemplates(null);
      setError(friendlyErrorMessage(e, 'Không tải được cây loại mẫu bệnh án'));
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    return () => {
      seqRef.current += 1;
    };
  }, [load]);

  const tree = useMemo(
    () => (types && templates ? buildBllxTree(types, templates) : null),
    [types, templates],
  );

  // dot-1629: tìm không phân biệt dấu (dữ liệu gốc không dấu, người dùng
  // gõ có dấu vẫn khớp) — cùng chuẩn hóa với ManageBrowse.
  const q = normalizeSearchText(query).trim();
  const matches = (t: BlmbRecord) =>
    normalizeSearchText(t.Mbmc).includes(q) || normalizeSearchText(t.Mbbm).includes(q);
  const visibleNodes = useMemo(() => {
    if (!tree) return [];
    return tree.nodes
      .map((n, nodeIndex) => ({
        ...n,
        // dot-1940: giữ chỉ số gốc trước lọc tìm kiếm để khóa node/
        // expanded không nhảy sang node khác khi danh sách co lại.
        nodeIndex,
        totalTemplates: n.templates.length,
        templates: q === '' ? n.templates : n.templates.filter(matches),
      }))
      .filter((n) => q === '' || n.templates.length > 0);
  }, [tree, q]);
  // dot-1599: mẫu không ghép được vào loại vẫn là mẫu thật đã tải — phải
  // vào tìm kiếm và đếm khớp, nếu không rỗng/đếm sẽ kết luận thiếu mẫu.
  const visibleUnmatched = useMemo(() => {
    if (!tree) return [];
    return q === '' ? tree.unmatched : tree.unmatched.filter(matches);
  }, [tree, q]);
  const totalTemplates = tree?.counts.templates ?? 0;
  const shownTemplates =
    visibleNodes.reduce((s, n) => s + n.templates.length, 0) + visibleUnmatched.length;
  // dot-1940: Id loại là nullableStr nguyên văn — hai loại Id trắng
  // ('   ' truthy) hoặc trùng hẳn trước đây chung một khóa React và
  // chung trạng thái expanded (mở một loại mở luôn loại kia); khóa
  // nay là mã trim + chỉ số gốc, mọi node vẫn hiện (dot-1928).
  const nodeId = (type: BllxRecord, idx: number) => uniqueRowKey(type.Id, idx);
  const allExpanded =
    visibleNodes.length > 0 && visibleNodes.every((n) => expanded[nodeId(n.type, n.nodeIndex)] || q !== '');

  function toggleAll() {
    // MRQC r13 S3: nút giữ focus bằng aria-disabled khi đang tìm
    // (gợi ý aria-describedby tới được) nên chặn tại đây thay disabled.
    if (!tree || q !== '') return;
    const next: Record<string, boolean> = {};
    if (!allExpanded) {
      tree.nodes.forEach((n, i) => {
        next[nodeId(n.type, i)] = true;
      });
    }
    setExpanded(next);
  }

  // MRQC r61 S3: một cây render duy nhất như HangMucTypes vòng
  // 50 (cùng endpoint) — vùng status (dòng đếm) + alert LUÔN
  // mounted trống sr-only, chữ điền vào vùng đã hiện diện nên
  // được thông báo tin cậy; trước đây trả sớm 3 cây
  // LoadingState/ErrorState/nội dung, vùng sống chèn kèm chữ và
  // bấm Thử lại tháo nút đang focus khỏi DOM, focus rơi về body
  // suốt lúc chờ lẫn sau khi tải xong. Bấm Thử lại chuyển focus
  // ngay sang vùng status trước khi nút tháo, tải xong focus về
  // status (thành công) hoặc alert (lỗi); tải lần đầu không
  // cướp focus.
  const statusRef = useRef<HTMLParagraphElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const focusAfterLoadRef = useRef(false);
  useEffect(() => {
    if (loading || !focusAfterLoadRef.current) return;
    focusAfterLoadRef.current = false;
    if (error || !tree) alertRef.current?.focus();
    else statusRef.current?.focus();
  }, [loading, error, tree]);
  const retry = () => {
    focusAfterLoadRef.current = true;
    statusRef.current?.focus();
    void load();
  };
  const showError = !loading && (error !== null || !tree);
  const readyTree = !loading && !error ? tree : null;

  const selected = selectedTemplate
    ? { title: 'Chi tiết mẫu bệnh án', rows: [
        ['Tên mẫu', nameLabel(selectedTemplate.Mbmc, '(không rõ tên mẫu bệnh án)')],
        ['Mã mẫu', nameLabel(selectedTemplate.Mbbm, '(không rõ mã mẫu)')],
        ['Loại bệnh án', nameLabel(selectedTemplate.Bllxmc, '(không rõ tên loại bệnh án)')],
        ['Mã loại', nameLabel(selectedTemplate.Bllx, '(không rõ mã loại)')],
        ['Đường dẫn mẫu', nameLabel(selectedTemplate.Mblj, '(không rõ đường dẫn mẫu)')],
      ] as [string, string][] }
    : selectedType
      ? { title: 'Chi tiết loại bệnh án', rows: [
          ['Tên loại', nameLabel(selectedType.Bllxmc, '(không rõ tên loại bệnh án)')],
          ['Mã loại', nameLabel(selectedType.Bllx, '(không rõ mã loại)')],
          // dot-1919: IsRoot chuỗi đệm '1   ' trim trước khi so nhãn.
          ['Là gốc', trimmedCode(selectedType.IsRoot) === '1' ? 'Gốc' : trimmedCode(selectedType.IsRoot) === '0' ? 'Không phải gốc' : nameLabel(selectedType.IsRoot, '(không rõ vị trí trong cây)')],
        ] as [string, string][] }
      : null;

  return (
    // MRQC r44 S2: khung gốc/thẻ tìm kiếm/danh sách cây co được
    // như mọi component anh em — tên loại/mẫu chuỗi liền dài
    // không ép tràn ngang mobile.
    <div className="mt-4 min-w-0 max-w-full" data-testid="bllx-tree" aria-busy={loading || undefined}>
      {readyTree ? (
      <div className="flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4">
        <label className="flex min-w-0 max-w-full flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm mẫu bệnh án (tên hoặc mã mẫu)
          <input
            ref={searchRef}
            type="search"
            name="bllx-query"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              // dot-1629: chi tiết đã chọn có thể không còn khớp từ khóa
              // mới — đóng lại như ManageBrowse (dot-1608).
              setSelectedType(null);
              setSelectedTemplate(null);
            }}
            placeholder="vd. 00338 hoặc Nhập viện…"
            aria-label="Tìm mẫu bệnh án (tên hoặc mã mẫu)"
            className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
          />
        </label>
        <div className="min-w-0 max-w-full">
          <AppButton variant="secondary" onClick={toggleAll} aria-disabled={q !== '' || undefined} aria-expanded={allExpanded} aria-describedby={q !== '' ? 'mrqc-bllx-toggle-hint' : undefined} className={q !== '' ? 'cursor-not-allowed opacity-50' : ''}>
            {allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}
          </AppButton>
          {q !== '' ? (
            <p id="mrqc-bllx-toggle-hint" className="mt-1 text-sm text-slate-500">
              Đang tìm kiếm nên các loại khớp luôn mở; xóa từ khóa để mở/thu gọn thủ công.
            </p>
          ) : null}
        </div>
      </div>
      ) : null}

      {/* MRQC r38 S2: dòng đếm chèn nguyên từ khóa người dùng gõ —
          mã/đường dẫn dài không khoảng trắng phải bẻ dòng như mọi
          dòng đếm anh em, không ép tràn ngang mobile.
          MRQC r61 S3: dòng đếm là vùng status luôn mounted (đang
          tải hiện chữ chờ, lỗi trống sr-only) nhận focus được để
          thử lại không rơi focus về body. */}
      <p
        ref={statusRef}
        tabIndex={-1}
        className={
          loading
            ? 'flex min-h-[160px] min-w-0 max-w-full flex-col items-center justify-center gap-2 py-8 text-center text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'
            : readyTree
              ? 'mb-2 mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'
              : 'sr-only'
        }
        role="status" data-testid="bllx-tree-count"
      >
        {loading ? (
          <>
            <span aria-hidden="true" className="text-2xl">⏳</span>
            {'Đang tải cây loại mẫu bệnh án thật từ hệ thống gốc…'}
          </>
        ) : readyTree ? (
          <>
            {`Tìm thấy ${readyTree.counts.types} loại bệnh án, ${totalTemplates} mẫu bệnh án thật.`}
            {q !== ''
              ? ` Khớp tìm kiếm “${query.trim()}”: ${shownTemplates} mẫu trong ${visibleNodes.length} loại${
                  visibleUnmatched.length > 0 ? ` và ${visibleUnmatched.length} mẫu chưa ghép được vào loại` : ''
                }.`
              : ''}
          </>
        ) : (
          ''
        )}
      </p>
      {/* MRQC r61 S3: vùng alert luôn mounted trống sr-only khi
          không lỗi; nút Thử lại tên ngữ cảnh, chữ hiện "Thử lại"
          nằm đầu tên (Label-in-Name). */}
      <div
        ref={alertRef}
        tabIndex={-1}
        role="alert"
        className={
          showError
            ? 'flex min-h-[160px] min-w-0 max-w-full flex-col items-center justify-center gap-2 py-8 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'
            : 'sr-only'
        }
      >
        {showError ? (
          <>
            <span aria-hidden="true" className="text-2xl">⚠️</span>
            <p className="min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-red-800">
              Không tải được cây loại mẫu bệnh án
            </p>
            <p className="max-w-md min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600">
              {typeof error === 'string' && error.trim() ? error.trim() : 'Không tải được dữ liệu'}
            </p>
            <button
              type="button"
              onClick={retry}
              aria-label="Thử lại tải cây loại mẫu bệnh án"
              className="min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            >
              Thử lại
            </button>
          </>
        ) : null}
      </div>
      {readyTree ? (
      <>

      {/* MRQC r47 S3: khung rỗng luôn mounted, trống sr-only khi
          còn kết quả — trước đây chỉ mount kèm chữ khi gõ từ
          khóa làm kết quả về 0 nên lý do rỗng không được thông
          báo tin cậy (dòng đếm ở trên chỉ đọc số).
          MRQC r40 S2: khung rỗng chèn nguyên từ khóa tìm kiếm —
          bẻ chuỗi liền như dòng đếm vòng 38, không tràn mobile. */}
      <p className={visibleNodes.length === 0 && visibleUnmatched.length === 0 ? 'min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700' : 'sr-only'} role="status">
        {visibleNodes.length === 0 && visibleUnmatched.length === 0
          ? q !== ''
            ? `Không có mẫu bệnh án nào khớp từ khóa “${query.trim()}” trong dữ liệu đã tải (kể cả mẫu chưa ghép được vào loại).`
            : readyTree.counts.types === 0 && totalTemplates === 0
              ? 'Hệ thống gốc không trả loại bệnh án hay mẫu bệnh án nào trong lần tải này.'
              : 'Hệ thống gốc không trả loại bệnh án nào trong lần tải này.'
          : ''}
      </p>
      {visibleNodes.length === 0 ? null : (
        <ul className="flex min-w-0 max-w-full flex-col gap-2">
          {visibleNodes.map((node) => {
            const id = nodeId(node.type, node.nodeIndex);
            const isOpen = q !== '' || Boolean(expanded[id]);
            return (
              <li
                key={id}
                className="rounded-md border border-slate-200 bg-white"
                data-testid="bllx-tree-node"
              >
                <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 p-3">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? `mrqc-bllx-templates-${node.nodeIndex}` : undefined}
                    aria-disabled={q !== '' || undefined}
                    aria-describedby={q !== '' ? 'mrqc-bllx-toggle-hint' : undefined}
                    aria-label={`${isOpen ? 'Thu gọn' : 'Mở rộng'} loại ${typeLabel(node.type)}`}
                    onClick={() => { if (q !== '') return; setExpanded((prev) => ({ ...prev, [id]: !prev[id] })); }}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-slate-300 text-base font-bold text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] max-w-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                  >
                    <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`${typeLabel(node.type)} — xem chi tiết loại`}
                    aria-pressed={selectedType === node.type}
                    aria-controls={selectedType === node.type ? 'mrqc-bllx-detail' : undefined}
                    onClick={(e) => {
                      detailTriggerRef.current = e.currentTarget;
                      // MRQC r11 S3: bấm lại dòng đang chọn thì đóng,
                      // aria-pressed nói đúng trạng thái theo dòng.
                      setSelectedType(selectedType === node.type ? null : node.type);
                      setSelectedTemplate(null);
                    }}
                    // MRQC r38 S2: đích chạm ngang tối thiểu 44px —
                    // loại không tên/mã hiện "—", tên/mã một ký tự
                    // ngắn thì nút chỉ rộng bằng chữ. min-w-[44px]
                    // thêm cuối className: CSS Tailwind xếp nó sau
                    // .min-w-0 nên sàn 44px thắng, tên dài vẫn co
                    // bẻ dòng nhờ break-anywhere + max-w-full.
                    className="min-h-[44px] min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-left text-base font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px]"
                  >
                    {/* MRQC r47 S2: tên loại rỗng hiện fallback kèm mã. */}
                    {typeLabel(node.type)}
                  </button>
                  <span className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600">
                    Mã loại {nameLabel(trimmedCode(node.type.Bllx), '(không rõ mã loại)')} ·{' '}
                    {q !== ''
                      ? `${node.templates.length}/${node.totalTemplates} mẫu khớp tìm kiếm`
                      : `${node.templates.length} mẫu`}
                  </span>
                </div>
                {isOpen ? (
                  <ul id={`mrqc-bllx-templates-${node.nodeIndex}`} className="border-t border-slate-100 pb-2 pl-6 pr-3 pt-2">
                    {node.templates.length === 0 ? (
                      <li className="py-1 text-sm text-slate-600">Loại này chưa có mẫu bệnh án nào.</li>
                    ) : (
                      node.templates.map((tpl, tplIdx) => (
                        <li key={uniqueRowKey(trimmedCode(tpl.Id) || trimmedCode(tpl.Mbbm), tplIdx)} className="min-w-0 max-w-full py-1">
                          <button
                            type="button"
                    aria-label={`${nameLabel(tpl.Mbmc, '(không rõ tên mẫu bệnh án)')} (${nameLabel(tpl.Mbbm, 'không rõ mã mẫu')}) — xem chi tiết mẫu`}
                    aria-pressed={selectedTemplate === tpl}
                    aria-controls={selectedTemplate === tpl ? 'mrqc-bllx-detail' : undefined}
                            onClick={(e) => {
                              detailTriggerRef.current = e.currentTarget;
                              setSelectedTemplate(selectedTemplate === tpl ? null : tpl);
                              setSelectedType(null);
                            }}
                            className="min-h-[44px] max-w-full break-words [overflow-wrap:anywhere] text-left text-sm text-slate-800 underline decoration-slate-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px]"
                          >
                            <span aria-hidden="true">↳ </span>{templateLabel(tpl)}
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {readyTree.unmatched.length > 0 ? (
        <section
          aria-label="Mẫu chưa ghép được vào loại"
          className="mt-3 min-w-0 max-w-full rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
        >
          <p className="min-w-0 max-w-full break-words [overflow-wrap:anywhere]">
            {q !== ''
              ? `Có ${readyTree.unmatched.length} mẫu không ghép được vào loại nào (mã loại lạ trong dữ liệu gốc), trong đó ${visibleUnmatched.length} mẫu khớp từ khóa đang tìm.`
              : `Có ${readyTree.unmatched.length} mẫu không ghép được vào loại nào (mã loại lạ trong dữ liệu gốc).`}
          </p>
          {visibleUnmatched.length > 0 ? (
            <ul className="mt-1 min-w-0 max-w-full">
              {visibleUnmatched.map((tpl, tplIdx) => (
                <li key={uniqueRowKey(trimmedCode(tpl.Id) || trimmedCode(tpl.Mbbm), tplIdx)} className="min-w-0 max-w-full py-1">
                  <button
                    type="button"
                    aria-label={`${nameLabel(tpl.Mbmc, '(không rõ tên mẫu bệnh án)')} (${nameLabel(tpl.Mbbm, 'không rõ mã mẫu')}) — xem chi tiết mẫu`}
                    aria-pressed={selectedTemplate === tpl}
                    aria-controls={selectedTemplate === tpl ? 'mrqc-bllx-detail' : undefined}
                    onClick={(e) => {
                      detailTriggerRef.current = e.currentTarget;
                      setSelectedTemplate(selectedTemplate === tpl ? null : tpl);
                      setSelectedType(null);
                    }}
                    className="min-h-[44px] max-w-full break-words [overflow-wrap:anywhere] text-left text-sm text-amber-900 underline decoration-amber-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px]"
                  >
                    <span aria-hidden="true">↳ </span>{templateLabel(tpl)}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {selected ? (
        <section
          id="mrqc-bllx-detail"
          aria-labelledby="mrqc-bllx-detail-heading"
          data-testid="bllx-tree-detail"
          className="mt-4 min-w-0 max-w-full rounded-md border border-slate-200 bg-white p-4"
        >
          <div className="flex min-w-0 max-w-full items-center justify-between gap-2">
            <h2 id="mrqc-bllx-detail-heading" className="min-w-0 break-words [overflow-wrap:anywhere] text-lg font-semibold text-slate-900">{selected.title}</h2>
            <AppButton
              variant="secondary"
              className="shrink-0"
              aria-label={`Đóng ${selected.title.toLowerCase()}`}
              onClick={() => {
                setSelectedType(null);
                setSelectedTemplate(null);
                // MRQC r61 S3: thu gọn loại chứa mẫu đã tháo nút
                // mở khỏi DOM trong khi chi tiết vẫn mở — focus()
                // lên nút đã tháo là no-op, focus rơi về body;
                // nút còn mounted trả focus như r9, đã tháo thì
                // về ô tìm mẫu.
                if (detailTriggerRef.current?.isConnected) detailTriggerRef.current?.focus();
                else searchRef.current?.focus();
              }}
            >
              Đóng
            </AppButton>
          </div>
          <dl className="mt-3 grid gap-2 md:grid-cols-2">
            {selected.rows.map(([label, value]) => (
              <div key={label} className="flex min-w-0 flex-col gap-0.5 border-b border-slate-100 pb-2">
                <dt className="text-sm font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
                <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-800">
                  {value === '—' ? (
                      <>
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">Không có dữ liệu</span>
                      </>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
      </>
      ) : null}
    </div>
  );
}
