'use client';
// Vòng 83 S3 (a11y): đích nhận tiêu điểm chương trình trong tệp
// này thêm vòng nhấn khi nhận tiêu điểm và đủ bốn lớp viền
// Highlight ở forced-colors — trước đây nhánh tiêu điểm thường
// tắt viền, chỉ còn viền bàn phím nên sau bấm chuột vô hình.
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Mau3ErrorState as ErrorState, Mau3LoadingState as LoadingState } from '@/components/Mau3States';
import { splitLinkedUsageCodes, type CatalogRow } from '@/lib/drug-dictionary';
import { identityText } from '@/lib/identity-text';

/**
 * dot-113 #125 — tab "Liên hệ cách dùng" (SysMedicineFormulation/CorrelationUsage, bản chỉ-đọc).
 * Cùng dữ liệu liên hệ với bảng dạng bào chế: response GetDrugFormulationUsageList
 * chỉ có jxCode/yfCode/zt — chọn một dạng bào chế để xem các cách dùng
 * liên hệ của nó (đúng trường yfCode trong response, tách chuỗi ngăn bởi dấu phẩy).
 * dot-1525: BFF gắn jxLabel/yfLabels ("Tên (mã)", tra selector gốc đã
 * allowlist) nên select/chip hiện tên thay mã thô; lookup lỗi/mã ngoài
 * danh sách zt='1' giữ nguyên mã (fail-soft). Ghi liên hệ ở mục quản
 * trị dạng bào chế bên dưới (panel checkbox GetDosageTree như gốc).
 */
/**
 * dot-2102: jxCode là MÃ chuỗi (SysMedicineFormulationEntity.jxCode
 * string) — Number() trần sắp '0x10' như 16, '1e2' như 100, '1.5'/'+5'
 * như số thật và đẩy lên nhóm số. Chỉ mã nguyên thập phân thuần mới
 * so số (BigInt, mã dài không mất chính xác) và đứng trước; còn lại
 * locale 'vi' như dot-1966.
 */
export function compareJxCode(a: string, b: string): number {
  const na = /^-?\d+$/.test(a) ? BigInt(a) : null;
  const nb = /^-?\d+$/.test(b) ? BigInt(b) : null;
  if (na !== null && nb !== null) return na < nb ? -1 : na > nb ? 1 : a.localeCompare(b, 'vi');
  if ((na !== null) !== (nb !== null)) return na !== null ? -1 : 1;
  return a.localeCompare(b, 'vi');
}

/**
 * Vòng 15 S2 (F4, chuẩn bị live L4): mã đang chọn sau khi tải lại dữ
 * liệu — giữ mã cũ nếu còn trong danh sách, mã cũ đã mất thì chọn mã
 * hợp lệ đầu tiên, không mã hợp lệ nào thì rỗng để hiện trạng thái
 * rỗng trung thực thay vì ô chọn lệch danh sách và đếm liên hệ sai.
 */
export function resolveSelectedJxCode(list: CatalogRow[], current: string): string {
  const codes = list.map((r) => identityText(r['jxCode'])).filter(Boolean);
  if (current && codes.includes(current)) return current;
  const first = list.find((r) => identityText(r['jxCode']));
  return first ? identityText(first['jxCode']) : '';
}

/**
 * Vòng 15 S2 (F4): nhãn cách dùng liên hệ — nhãn thật đã cắt khoảng
 * trắng/bỏ rỗng/khử trùng; nhãn rỗng, toàn trắng hoặc rác thì lùi về
 * mã tách từ `yfCode` (không bịa tên, không báo 0 liên hệ khi còn mã).
 */
export function linkedUsageLabels(selectedRow: CatalogRow | null): string[] {
  if (!selectedRow) return [];
  const labels = selectedRow['yfLabels'];
  if (Array.isArray(labels) && labels.every((l) => typeof l === 'string')) {
    const cleaned = [...new Set((labels as string[]).map((l) => l.trim()).filter(Boolean))];
    if (cleaned.length > 0) return cleaned;
  }
  return splitLinkedUsageCodes(typeof selectedRow['yfCode'] === 'string' ? selectedRow['yfCode'] : null);
}

/**
 * Vòng 17 S1 (F4): nhãn cách dùng liên hệ của một mã dạng bào chế —
 * hợp của MỌI dòng trùng mã trong dữ liệu gốc (bảng chính hiện đủ
 * dòng trùng; trước đây tab này chỉ lấy dòng đầu khớp mã nên dòng
 * trùng liên hệ khác bị thiếu trong số đếm/chip). Giữ thứ tự dòng,
 * khử trùng; từng dòng vẫn lùi về mã khi nhãn rỗng như vòng 15.
 */
export function linkedUsageLabelsForCode(rows: CatalogRow[], code: string): string[] {
  if (!code) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of rows) {
    if (identityText(r['jxCode']) !== code) continue;
    for (const label of linkedUsageLabels(r)) {
      if (seen.has(label)) continue;
      seen.add(label);
      out.push(label);
    }
  }
  return out;
}

/**
 * Vòng 17 S1 (F4): ghi chú trạng thái của mã đang chọn — mọi dòng
 * trùng mã đều zt='0' thì "đang ngừng dùng", lẫn '1'/'0' giữa các
 * dòng trùng thì nói rõ trạng thái lẫn, còn lại rỗng (không suy
 * trạng thái từ mã lạ/thiếu).
 */
export function formulationStatusNote(rows: CatalogRow[], code: string): string {
  if (!code) return '';
  const states = new Set(
    rows.filter((r) => identityText(r['jxCode']) === code).map((r) => identityText(r['zt'])),
  );
  if (states.has('0') && states.has('1')) return 'trạng thái lẫn giữa các dòng trùng mã';
  if (states.has('0') && states.size === 1) return 'đang ngừng dùng';
  return '';
}

// Vòng 84 S3 (a11y): tiền kiểm đích trả tiêu điểm sau thử tải
// lại — component này sống trong tabpanel ẩn display:none khi
// tab kia đang chọn (DrugFormulationTabs giữ cả hai mounted),
// nên đích còn trong DOM vẫn có thể không nhận được tiêu điểm:
// visibility hidden/collapse, display:none, rect rỗng (tổ tiên
// display:none — computed display của chính phần tử vẫn block)
// hoặc trong cây inert/aria-hidden. Đích không dùng được thì
// bỏ qua ý định cũ, không cướp tiêu điểm khỏi tab đang xem.
function isFocusableTarget(el: HTMLElement | null | undefined): el is HTMLElement {
  if (!el?.isConnected) return false;
  const style = getComputedStyle(el);
  if (style.visibility === 'hidden' || style.visibility === 'collapse' || style.display === 'none') return false;
  if (el.getClientRects().length === 0) return false;
  if (el.closest('[inert],[aria-hidden="true"]')) return false;
  return true;
}

export function FormulationUsageLink() {
  const [rows, setRows] = useState<CatalogRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [jxCode, setJxCode] = useState('');
  // dot-3397: thử tải lại tại chỗ khi lỗi.
  const [reloadSeq, setReloadSeq] = useState(0);
  // Vòng 24 S3: nút Thử lại tự gỡ khỏi DOM khi tải lại nên tiêu
  // điểm rơi về body; ghi ý định chờ để trả tiêu điểm khi có kết
  // quả (ô chọn/dòng rỗng/vùng lỗi). Tải đầu không đặt ý định.
  const retryFocusRef = useRef(false);
  const selectRef = useRef<HTMLSelectElement | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);
  const emptyRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (reloadSeq > 0) retryFocusRef.current = true;
    setLoadError(null);
    fetch('/api/drug-formulations', { credentials: 'same-origin' })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
        if (!r.ok || body?.ok !== true) {
          throw new Error(
            (typeof body?.error === 'string' && body.error.trim() ? body.error.trim() : null) ??
              (r.status === 401 ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.' : `Không tải được dữ liệu (HTTP ${r.status})`),
          );
        }
        if (!Array.isArray(body.data)) throw new Error('Máy chủ trả dữ liệu không phải danh sách.');
        if (!cancelled) {
          // dot-2054: dòng không phải object bỏ; jxCode object/
          // mảng/bool/Infinity không thành option/mã chọn.
          const list = (body.data as unknown[]).filter(
            (r): r is CatalogRow => !!r && typeof r === 'object' && !Array.isArray(r),
          );
          setRows(list);
          // dot-1966 + vòng 15 S2: dòng đầu mã rỗng/toàn trắng không
          // làm select lệch option; mã đang chọn đã mất sau tải lại
          // thì chọn lại mã hợp lệ đầu tiên (hoặc rỗng nếu không có).
          setJxCode((prev) => resolveSelectedJxCode(list, prev));
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      });
    return () => {
      cancelled = true;
    };
  }, [reloadSeq]);

  // Vòng 24 S3: áp ý định tiêu điểm chờ sau thử lại — lỗi lại về
  // vùng lỗi, có ô chọn về ô chọn, rỗng về dòng trạng thái.
  useEffect(() => {
    if (!retryFocusRef.current) return;
    if (loadError) {
      retryFocusRef.current = false;
      // Vòng 84 S3: panel đang ẩn (đổi tab lúc tải) thì bỏ qua,
      // giữ tiêu điểm ở tab người dùng đang xem.
      if (!isFocusableTarget(errorRef.current)) {
        /* đích ẩn/inert/aria-hidden: không cướp tiêu điểm */
      } else errorRef.current?.focus();
    } else if (rows !== null) {
      retryFocusRef.current = false;
      if (!isFocusableTarget(selectRef.current ?? emptyRef.current)) {
        /* đích ẩn/inert/aria-hidden: không cướp tiêu điểm */
      } else (selectRef.current ?? emptyRef.current)?.focus();
    }
  }, [rows, loadError]);

  // Nhãn từng cách dùng liên hệ ("Tên (mã)") gộp mọi dòng trùng mã
  // (vòng 17 S1); BFF cũ/lỗi lookup thiếu yfLabels hoặc nhãn rỗng
  // thì giữ mã tách từ yfCode, không bịa tên.
  const linkedLabels = useMemo(
    () => (rows ? linkedUsageLabelsForCode(rows, jxCode) : []),
    [rows, jxCode],
  );
  const statusNote = useMemo(
    () => (rows ? formulationStatusNote(rows, jxCode) : ''),
    [rows, jxCode],
  );

  // Dạng bào chế riêng biệt, sắp theo mã số — mã trùng trong dữ liệu gốc chỉ hiện một lựa chọn.
  const jxOptions = useMemo(() => {
    if (!rows) return [];
    const seen = new Set<string>();
    const out: { code: string; label: string }[] = [];
    for (const r of rows) {
      const code = identityText(r['jxCode']); // dot-1953: '34'/'34 ' là một mã, không hai option; dot-2054 rác -> '' bỏ
      if (!code || seen.has(code)) continue;
      seen.add(code);
      const label = typeof r['jxLabel'] === 'string' && r['jxLabel'].trim() ? r['jxLabel'].trim() : code;
      out.push({ code, label });
    }
    // dot-1966: mã phi-số không sinh NaN comparator (thứ tự
    // tùy tiện); số trước theo giá trị, còn lại locale.
    // dot-2102: so qua compareJxCode (chỉ nguyên thập phân thuần).
    return out.sort((a, b) => compareJxCode(a.code, b.code));
  }, [rows]);

  const selectedLabel = jxOptions.find((o) => o.code === jxCode)?.label ?? jxCode;

  if (loadError) {
    return (
      <div ref={errorRef} tabIndex={-1} role="group" aria-label="Lỗi tải liên hệ dạng bào chế – cách dùng" className="w-full max-w-none rounded-sm bg-white shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]" data-testid="lien-he-error">
        <ErrorState title="Không tải được liên hệ dạng bào chế – cách dùng" description={loadError} onRetry={() => setReloadSeq((n) => n + 1)} />
      </div>
    );
  }
  if (rows === null) {
    return (
      <div data-testid="lien-he-loading">
        <LoadingState label="Đang tải liên hệ…" />
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <p data-testid="lien-he-empty" role="status" ref={emptyRef} tabIndex={-1} className="w-full min-w-0 max-w-none break-words rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-3 text-left text-sm font-medium text-[#003087] shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">
        <span className="text-[#1f2a33]">Chưa có dữ liệu liên hệ dạng bào chế – cách dùng.</span>
      </p>
    );
  }

  if (jxOptions.length === 0) {
    // Vòng 15 S2: có dòng trả về nhưng không mã dạng bào chế hợp lệ
    // nào — trạng thái rỗng trung thực, không ô chọn trống/đếm sai.
    return (
      <p data-testid="lien-he-empty" role="status" ref={emptyRef} tabIndex={-1} className="w-full min-w-0 max-w-none break-words rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-3 text-left text-sm font-medium text-[#003087] shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">
        <span className="text-[#1f2a33]">Chưa có dữ liệu liên hệ dạng bào chế – cách dùng.</span>
      </p>
    );
  }

  return (
    <div className="w-full max-w-none bg-white text-[#1f2a33] shadow-none">
      <p className="text-sm leading-relaxed text-[#425466]">
        Chọn một dạng bào chế để xem các cách dùng liên hệ của nó. Liên hệ cách dùng mới ghi ở mục quản trị dạng bào chế bên dưới.
      </p>
      {/* Vòng 89 S3 a11y: ô chọn là đích trả tiêu điểm chương trình sau thử lại — bổ sung ring focus, viền focus-visible Highlight và bộ viền focus forced-colors như các ô chọn khác. */}
      <label htmlFor="lien-he-jxcode" className="mt-3 flex w-full min-w-0 max-w-none flex-col gap-1 text-sm font-semibold text-[#1f2a33]">
        Dạng bào chế
        <select
          ref={selectRef}
          id="lien-he-jxcode"
          aria-describedby="lien-he-count"
          data-testid="lien-he-jxcode"
          value={jxCode}
          onChange={(e) => setJxCode(e.target.value)}
          className="min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#1f2a33] shadow-none outline-none placeholder:text-[#425466] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
        >
          {jxOptions.map((o) => (
            <option key={o.code} value={o.code}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <p id="lien-he-count" role="status" aria-live="polite" className="mt-3 flex min-h-[44px] w-full max-w-none flex-wrap items-center text-sm font-medium text-[#1f2a33]" data-testid="lien-he-count">
        Dạng bào chế {selectedLabel} liên hệ {linkedLabels.length} cách dùng.
        {statusNote ? ` (${statusNote})` : ''}
      </p>
      {linkedLabels.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-2" data-testid="lien-he-codes" aria-label={`Danh sách cách dùng liên hệ với dạng bào chế ${selectedLabel}`}>
          {linkedLabels.map((label) => (
            <li key={label} className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-medium text-[#1f2a33] shadow-none">
              {label}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-[#425466]" data-testid="lien-he-codes-empty">
          Dạng bào chế này chưa liên hệ cách dùng nào.
        </p>
      )}
      <p className="mt-4 border-t border-[#e5e9ec] pt-3 text-sm text-[#425466]">
        Nguồn: dạng bào chế từ hệ thống gốc
        /api/drug-formulations.
      </p>
    </div>
  );
}
