'use client';

import { useEffect, useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { formatCellValue } from '@his-next/i18n';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText, errorText, foundFlagConsistent, identityText, normalizeNumericCode } from '@/lib/text-normalize';

/** 1 bệnh nhân nội trú đã strip sfzh + cardno (xem lib/cis-api.ts publicInpatientBaseInfo). */
export interface InpatientRow {
  Id?: string | null;
  zyh?: string | null;
  blh?: string | null;
  xm?: string | null;
  py?: string | null;
  wb?: string | null;
  sex?: string | null;
  birth?: string | null;
  zybz?: string | null;
  sfqj?: string | null;
  DeptCode?: string | null;
  WardCode?: string | null;
  BedCode?: string | null;
  ryrq?: string | null;
  brxzmc?: string | null;
  zdmc?: string | null;
  [key: string]: unknown;
}

function cell(v: unknown): string {
  // dot-1578: ô chỉ-khoảng-trắng hiện '—', đệm trim (displayText).
  return displayText(v);
}

/**
 * Giới tính theo mã `sex` của `zy_brxxk` — đúng mapping SQL gốc của vendor
 * (EntryRegistrationDmnService.cs:206): 1 → Nam, 2 → Nữ, khác → Không rõ.
 */
export function sexLabel(sex: string | number | null | undefined): string {
  // dot-1535: mã cột char có thể đệm khoảng trắng; chỉ khoảng trắng = trống.
  // dot-1640: sex số (kiểu thật E5 zybz/sex int) không vỡ .trim().
  // dot-1652: boolean/object/NaN từ payload lệch kiểu hiện '—' như
  // thiếu, không hiện 'Không rõ' cho '[object Object]'/'NaN'.
  if (
    sex !== null &&
    sex !== undefined &&
    typeof sex !== 'string' &&
    typeof sex !== 'number'
  ) {
    return '—';
  }
  if (typeof sex === 'number' && !Number.isFinite(sex)) return '—';
  // dot-1743: sex '01'/'+1'/'1.0' là Nam như mã Sex DRG đã chuẩn hoá.
  // dot-2064: chuỗi 'Infinity'/'NaN' dạng chữ cũng là rác như số
  // không hữu hạn (identityText) — trước đây hiện 'Không rõ' như mã lạ.
  const code = normalizeNumericCode(identityText(sex));
  if (code === '1') return 'Nam';
  if (code === '2') return 'Nữ';
  if (code === '') return '—';
  return 'Không rõ';
}

/** Trạng thái nội trú: mã 3 = đã xuất viện (bằng chứng Sett/mobile); mã khác giữ mã, không đoán. */
export function zybzLabel(v: string | number | null | undefined): string {
  // dot-1652: như sexLabel — object/boolean/NaN không thành
  // 'Đang nằm (mã [object Object])'/'(mã NaN)'.
  if (
    v !== null &&
    v !== undefined &&
    typeof v !== 'string' &&
    typeof v !== 'number'
  ) {
    return '—';
  }
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  // dot-2064: identityText thay String(...) — chuỗi 'Infinity'/'NaN'
  // không còn hiện 'Đang nằm (mã Infinity)'; mã thật trim như cũ.
  const code = identityText(v);
  if (code === '') return '—';
  if (normalizeNumericCode(code) === '3') return 'Đã xuất viện (mã 3)';
  return `Đang nằm (mã ${code})`;
}

function field(label: string, value: unknown, testId?: string) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-slate-900" data-testid={testId}>
        {cell(value)}
      </dd>
    </div>
  );
}

/**
 * Tra cứu thông tin cơ bản nội trú theo zyh + xm (dot-76 E5).
 * Cả 2 field đều bắt buộc (đúng điều kiện WHERE của endpoint:
 * zyh=@zyh AND xm=@xm) → BFF /api/cis/inpatient-info → CIS.API
 * PatInfo/InpatientBaseInfo. Chỉ đọc; đủ 4 trạng thái loading / không tìm
 * thấy / lỗi / có dữ liệu. Số CCCD sfzh đã strip ở BFF, không hiển thị.
 * `initialZyh`/`initialXm` (dot-108): link-out từ trang Hồ sơ bệnh nhân
 * 360° — đủ cả 2 thì tự tra cứu ngay khi mở trang; không có thì giữ hành vi cũ.
 */
export function InpatientInfoSearch({ initialZyh, initialXm }: { initialZyh?: string; initialXm?: string }) {
  const [zyh, setZyh] = useState((initialZyh ?? '').trim());
  const [xm, setXm] = useState((initialXm ?? '').trim());
  const [foundRow, setRow] = useState<InpatientRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const seqRef = useRef(0);
  const didAutoSearch = useRef(false);

  async function searchWith(z: string, x: string) {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ zyh: z, xm: x });
      const res = await fetch(`/api/cis/inpatient-info?${qs}`);
      const json = (await res.json().catch(() => null)) as
        | { ok: boolean; error?: string; found?: boolean; data?: InpatientRow | null }
        | null;
      if (seq !== seqRef.current) return;
      // dot-1640: data mảng/vô hướng từng setRow rồi render field vỡ/
      // hiện hồ sơ rỗng như tìm thấy; chỉ object hoặc null mới hợp lệ.
      if (
        !res.ok ||
        json?.ok !== true ||
        // dot-1662: found:false kèm data object từng hiện hồ sơ
        // như tìm thấy; found:true thiếu data cũng là sai shape.
        // dot-1811: found:'false'/1/thiếu hẳn từng lọt cả 2 nhánh
        // === trên; cờ phải boolean thật và khớp data.
        !foundFlagConsistent(json.found, json.data != null) ||
        (json.data !== null &&
          json.data !== undefined &&
          (typeof json.data !== 'object' || Array.isArray(json.data)))
      ) {
        setError(errorText(`Không tải được thông tin nội trú (HTTP ${res.status})`, json?.error));
        setRow(null);
      } else {
        setRow(json.data ?? null);
      }
      setSearched(true);
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRow(null);
      setSearched(true);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (initialZyh?.trim() && initialXm?.trim() && !didAutoSearch.current) {
      didAutoSearch.current = true;
      void searchWith(initialZyh.trim(), initialXm.trim());
    }
    // Chỉ chạy 1 lần lúc mở trang (deep-link) — không chạy lại khi gõ.
  }, []);

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const z = zyh.trim();
    const x = xm.trim();
    if (!z || !x) return;
    await searchWith(z, x);
  }

  // dot-1987: chuẩn hoá birth trước khi hiện (giữ dot-1863), ô ngày
  // sinh vẫn qua formatCellValue theo khóa dot-381.
  const row = foundRow
    ? { ...foundRow, birth: normalizeYplxCode(foundRow.birth) || null }
    : null;

  return (
    <div className="space-y-4">
      <form
        onSubmit={onSearch}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-48">
          <span className="mb-1 block text-sm font-medium text-slate-700">Số nhập viện</span>
          <input
            name="zyh"
            value={zyh}
            onChange={(e) => setZyh(e.target.value)}
            placeholder="Ví dụ: 01000"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Số nhập viện"
            data-testid="inpatient-search-zyh"
          />
        </label>
        <label className="min-w-0 flex-1 basis-48">
          <span className="mb-1 block text-sm font-medium text-slate-700">Họ tên bệnh nhân</span>
          <input
            name="xm"
            value={xm}
            onChange={(e) => setXm(e.target.value)}
            placeholder="Ví dụ: A Binh"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Họ tên bệnh nhân"
            data-testid="inpatient-search-xm"
          />
        </label>
        <AppButton type="submit" disabled={loading || !zyh.trim() || !xm.trim()}>
          Tra cứu
        </AppButton>
      </form>

      <div data-testid="inpatient-search-board">
        {loading && <p data-testid="inpatient-search-loading">Đang tải dữ liệu…</p>}
        {!loading && error && (
          <p data-testid="inpatient-search-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && !row && (
          <p data-testid="inpatient-search-empty">
            Không tìm thấy bệnh nhân nội trú nào khớp số nhập viện và họ tên đã nhập.
          </p>
        )}
        {!loading && !error && row && (
          <section aria-label="Thông tin bệnh nhân nội trú" className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-900" data-testid="inpatient-search-name">
              {cell(normalizeYplxCode(row.xm))} — {cell(normalizeYplxCode(row.zyh))}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Nguồn: thông tin nội trú từ hệ thống khám chữa bệnh gốc — 1 bệnh nhân theo số nhập viện và họ tên khớp chính xác.
              Số CCCD không hiển thị.
            </p>
            {/* dot-1855 (fix-forward verify dot-1848 §5): quyết phạm vi
                — mọi ô mã/tên chuỗi của hồ sơ nội trú (zyh/xm/blh/
                DeptCode/WardCode/BedCode/brxzmc/zdmc/Id, kể cả tiêu đề)
                chuẩn hoá cùng helper như py/wb dot-1848; chúng không
                phải field boolean thật nên boolean/mảng sai kiểu hiện
                '—' thay 'Có'/'k, n', giá trị thật giữ nguyên. */}
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {field('Số nhập viện', normalizeYplxCode(row.zyh), 'inpatient-search-zyh-value')}
              {field('Họ tên', normalizeYplxCode(row.xm))}
              {field('Giới tính', sexLabel(row.sex))}
              {field('Ngày sinh', formatCellValue(row.birth, 'birth'))}
              {field('Số bệnh án', normalizeYplxCode(row.blh))}
              {field('Ngày nhập viện', formatCellValue(normalizeYplxCode(row.ryrq) || null, 'ryrq'))}
              {field('Khoa (mã)', normalizeYplxCode(row.DeptCode))}
              {field('Buồng (mã)', normalizeYplxCode(row.WardCode))}
              {field('Giường (mã)', normalizeYplxCode(row.BedCode), 'inpatient-search-bed-value')}
              {field('Đối tượng chi trả', normalizeYplxCode(row.brxzmc))}
              {field('Chẩn đoán', normalizeYplxCode(row.zdmc))}
              {/* dot-1848 (fix-forward verify dot-1841 §5): py/wb là ô mã
                  như cột Mã vần dot-1841 — boolean/mảng sai kiểu từ JSON
                  cast (BFF chỉ strip sfzh/cardno) từng hiện 'Có'/'k, n';
                  chuẩn hoá cùng helper, mã thật giữ nguyên. Nhãn trùng
                  chữ 'Mã' sửa kèm theo verify. */}
              {field('Mã vần', normalizeYplxCode(row.py))}
              {field('Mã wubi', normalizeYplxCode(row.wb))}
              {field('Trạng thái nội trú', zybzLabel(row.zybz))}
              {field('Mã bệnh nhân', normalizeYplxCode(row.Id))}
            </dl>
          </section>
        )}
        {!loading && !error && !searched && (
          <p className="text-sm text-slate-600">Nhập số nhập viện và họ tên rồi bấm Tra cứu.</p>
        )}
      </div>
    </div>
  );
}
