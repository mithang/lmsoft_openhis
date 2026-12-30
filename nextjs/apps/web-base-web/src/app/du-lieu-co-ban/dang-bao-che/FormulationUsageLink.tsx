'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useMemo, useState } from 'react';
import { ErrorState, LoadingState } from '@his-next/ui-web';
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
 * Vòng 24 S2 (senior tự duyệt, docs/round24-s2-premium.md): premium
 * ocean họ liên hệ dạng bào chế – cách dùng — thẻ trắng vạch
 * gradient, eyebrow + tiêu đề phân cấp + huy hiệu phạm vi, panel
 * chọn dạng bào chế xanh rất nhạt kèm huy hiệu tổng số thật, số đếm
 * liên hệ huy hiệu vạch trái, chip cách dùng điểm nhấn xanh biển,
 * trạng thái rỗng viền đứt. Chỉ trình bày, không đổi logic/API/
 * route/data-testid.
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

export function FormulationUsageLink() {
  const [rows, setRows] = useState<CatalogRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [jxCode, setJxCode] = useState('');
  // dot-3397: thử tải lại tại chỗ khi lỗi.
  const [reloadSeq, setReloadSeq] = useState(0);

  useEffect(() => {
    let cancelled = false;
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
      <div data-testid="lien-he-error">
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
      <p data-testid="lien-he-empty" role="status" className="flex min-h-[44px] items-center justify-center rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-medium text-[var(--his-ocean-deep)]">
        Chưa có dữ liệu liên hệ dạng bào chế – cách dùng.
      </p>
    );
  }

  if (jxOptions.length === 0) {
    // Vòng 15 S2: có dòng trả về nhưng không mã dạng bào chế hợp lệ
    // nào — trạng thái rỗng trung thực, không ô chọn trống/đếm sai.
    return (
      <p data-testid="lien-he-empty" role="status" className="flex min-h-[44px] items-center justify-center rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-medium text-[var(--his-ocean-deep)]">
        Chưa có dữ liệu liên hệ dạng bào chế – cách dùng.
      </p>
    );
  }

  return (
    <section
      aria-labelledby="lien-he-heading"
      className="relative min-w-0 overflow-hidden rounded-[var(--his-radius-lg)] border border-[var(--his-ocean-border)] bg-white p-4 shadow-[0_4px_14px_rgb(7_59_92/0.08)] sm:p-5"
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Dữ liệu cơ bản · Dược</p>
          <h2 id="lien-he-heading" className="mt-1 break-words text-xl font-extrabold tracking-tight text-[var(--his-ocean-deep)]">
            Liên hệ dạng bào chế – cách dùng
          </h2>
        </div>
        <span className="inline-flex min-h-[44px] shrink-0 items-center rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-1 text-xs font-bold text-[var(--his-ocean-header)]">
          Chỉ đọc · Theo dạng bào chế
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
        Chọn một dạng bào chế để xem các cách dùng liên hệ của nó. Liên hệ cách dùng mới ghi ở mục quản trị dạng bào chế bên dưới.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-3 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3 sm:p-4">
        <label className="flex w-full min-w-0 max-w-sm flex-col gap-1 text-sm font-semibold text-[var(--his-ocean-deep)]">
          Dạng bào chế
          <select
            data-testid="lien-he-jxcode"
            value={jxCode}
            onChange={(e) => setJxCode(e.target.value)}
            className="min-h-[44px] w-full min-w-0 rounded-lg border border-[var(--his-control-border)] bg-white px-3 text-base text-[var(--his-ocean-text)] outline-none transition-shadow placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
          >
            {jxOptions.map((o) => (
              <option key={o.code} value={o.code}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <span className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--his-ocean-border)] bg-white px-3 py-1 text-sm font-semibold tabular-nums text-[var(--his-ocean-header)]">
          Tổng số {jxOptions.length.toLocaleString('vi-VN')} dạng bào chế
        </span>
      </div>
      <p role="status" aria-live="polite" className="mt-4 inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 rounded-full border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] px-3 py-1 text-sm font-semibold tabular-nums text-[var(--his-ocean-deep)]" data-testid="lien-he-count">
        Dạng bào chế {selectedLabel} liên hệ {linkedLabels.length} cách dùng.
        {statusNote ? <span className="font-medium text-[var(--his-ocean-header)]">({statusNote})</span> : null}
      </p>
      {linkedLabels.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2" data-testid="lien-he-codes" aria-label={`Danh sách cách dùng liên hệ với dạng bào chế ${selectedLabel}`}>
          {linkedLabels.map((label) => (
            <li key={label} className="inline-flex min-h-[44px] min-w-0 items-center gap-2 rounded-full border border-[var(--his-ocean-border)] bg-white px-3 py-1 text-sm font-medium text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)]">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
              <span className="min-w-0 break-words">{label}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="mt-3 flex min-h-[44px] items-center justify-center rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-medium text-[var(--his-ocean-deep)]" data-testid="lien-he-codes-empty">
          Dạng bào chế này chưa liên hệ cách dùng nào.
        </p>
      )}
      <p className="mt-4 border-t border-[var(--his-ocean-border)] pt-3 text-sm text-[var(--his-ocean-text-muted)]">
        Nguồn: dạng bào chế từ hệ thống gốc
        /api/drug-formulations.
      </p>
    </section>
  );
}
