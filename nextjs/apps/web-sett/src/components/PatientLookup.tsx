'use client';

import { bffErrorText, bffNoteText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useEffect, useRef, useState } from 'react';
import { fieldLabel } from '@his-next/i18n';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { ContactIdentityBlock } from './ContactIdentityBlock';
import { CsvExportButton } from './CsvExportButton';
import { contactIdentityFromRow } from '@/lib/contact-identity';
import { buildCsvDocument, csvFileName, genericRowsToSection } from '@/lib/csv-export';
import { dynamicColumnKeys } from '@/lib/dynamic-columns';
import { PrintButton, PrintFooter, PrintHeader } from './PrintButton';
import { hasPrintableData, printSectionClassName } from '@/lib/print';
import { BLOCKED_INTEGRATIONS } from '@/lib/blocked';
import { formatCountValue } from '@/lib/booking-esb';
import { formatStatementValue } from '@/lib/itemized-statement';
import { formatDateTimeVi, formatVND } from '@/lib/money';
import { dedupeRows, lookupQuerySets, normalizeLookupCode, orderNoOf, sqdhOf, type Row } from '@/lib/patient-lookup';
import { RecentLookups } from './RecentLookups';
import {
  clearRecentLookups,
  loadRecentLookups,
  nameFromRows,
  recordRecentLookup,
  type RecentLookup,
} from '@/lib/recent-lookups';

type SectionData = { rows: Row[]; note: string | null };
type Sections = Record<string, SectionData>;

const SECTION_ORDER = ['registration', 'reg-record', 'orders', 'in-hos-patients', 'in-hos-bill-unpaid', 'lis-report'] as const;

const SECTION_META: Record<string, { title: string; empty: string }> = {
  registration: { title: 'Đăng ký chờ khám — số thứ tự, khoa, bác sĩ, giờ đăng ký', empty: 'Không có ca chờ khám khớp mã này.' },
  'reg-record': { title: 'Hồ sơ đăng ký — phí khám đã trả', empty: 'Không có hồ sơ đăng ký khớp mã này.' },
  orders: { title: 'Đơn hàng', empty: 'Không tìm thấy đơn hàng — mẫu chưa có đơn hàng nào, không có đơn khớp là kết quả đúng.' },
  'in-hos-patients': { title: 'Bệnh nhân nội trú', empty: 'Không có bệnh nhân nội trú khớp mã này.' },
  'in-hos-bill-unpaid': { title: 'Hóa đơn nội trú chưa thanh toán', empty: 'Không có hóa đơn nội trú chưa thanh toán khớp mã này.' },
  'lis-report': { title: 'Kết quả xét nghiệm', empty: 'Không tìm thấy báo cáo xét nghiệm — mẫu chưa có báo cáo xét nghiệm nào, không có báo cáo khớp là kết quả đúng.' },
};

function blockedById(id: string) {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}

/**
 * Cổng tra cứu bệnh nhân tự phục vụ (bản nội bộ — tính năng #2, nghiên cứu
 * 2026-12-12). 1 ô nhập kh/mzh/zyh -> 6 khối kết quả trong 1 màn hình, gọi
 * CHỈ các BFF đã có sẵn (8/8 endpoint đọc Sett.API 7002, xem
 * lib/patient-lookup.ts — fan-out + gộp, không endpoint mới, không endpoint
 * ghi). Mỗi BFF trả 40004 "không có bản ghi" thì khối đó rỗng thật.
 *
 * Hiển thị field thật đã biết (ghf/zlf tiền VND vi-VN, queno, ksmc, ysxm,
 * ghsj); các khối passthrough (đơn hàng, nợ nội trú, xét nghiệm) render đúng
 * key/value Sett.API trả về như /tra-cuu-xet-nghiem đã làm — không hardcode
 * tên cột tiền. Nút thanh toán/đặt lịch KHÔNG có dạng bấm được: chỉ panel
 * chặn thật sett-write / sett-booking (xem lib/blocked.ts).
 *
 * In/tải hồ sơ (tính năng #18, dot-16): nút "In / Lưu PDF" dùng chung
 * (components/PrintButton.tsx) — chỉ BẬT khi ít nhất một khối có dữ liệu
 * thật; khối 0 dòng ẩn khỏi bản in (print-empty-section); disclaimer bản sao
 * hiện dưới nút + ở đầu/cuối bản in.
 * Xuất CSV (tính năng #28, dot-19): nút "Xuất CSV" cạnh nút in, chỉ các
 * khối kết quả đang hiển thị (khối 0 dòng không xuất), thuần client-side.
 */
export function PatientLookup({ initialCode = '' }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [sections, setSections] = useState<Sections | null>(null);
  const [searchedCode, setSearchedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [orderDetail, setOrderDetail] = useState<{ orderNo: string; rows: Row[]; note: string | null } | null>(null);
  const [orderDetailError, setOrderDetailError] = useState<string | null>(null);
  const [lisDetail, setLisDetail] = useState<{ sqdh: string; rows: Row[]; note: string | null } | null>(null);
  const [lisDetailError, setLisDetailError] = useState<string | null>(null);
  /** ywlx theo từng sqdh (1 ngoại trú / 2 nội trú) — chi tiết LIS bắt buộc đúng ywlx của dòng gốc. */
  const [lisYwlxBySqdh, setLisYwlxBySqdh] = useState<Record<string, '1' | '2'>>({});
  /** Lịch sử tra cứu gần đây (#27): lưu cục bộ, nạp sau mount (tránh SSR). */
  const [recent, setRecent] = useState<RecentLookup[]>([]);
  const seqRef = useRef(0); // dot-1675: bấm recent/chi tiết chồng tra cứu, kết quả BN cũ chậm không ghi đè BN mới
  useEffect(() => {
    setRecent(loadRecentLookups());
  }, []);

  // dot-1561: val cũ là bản sao formatStatementValue trước dot-1531/1545 —
  // object/array hiện "[object Object]"/"1,2", chuỗi rỗng/toàn khoảng
  // trắng hiện ô trống, Infinity hiện "∞". Dùng chung helper đã fail-closed
  // đó: 0 thật/chuỗi thật/bool giữ nguyên, còn lại -> '—'. Chỉ hiển thị.
  const val = (v: unknown): string => formatStatementValue(v);

  /** Cột bảng = hợp key Sett.API trả về, đã lọc denylist dot-1338. */
  const columnsOf = (rs: Row[]) =>
    dynamicColumnKeys(rs).map((k) => ({ key: k, header: fieldLabel(k), render: (r: Row) => val(r[k]) }));

  // dot-1796: envelope unknown that (ok/note/error runtime la khong con
  // type noi doi boolean/string; consumer guard Array.isArray + bff*Text).
  async function fetchJson(url: string): Promise<{ ok?: unknown; data?: unknown; note?: unknown; error?: unknown }> {
    const res = await fetch(url);
    return (bffObject(await res.json().catch(() => null)) ?? { ok: false }) as { ok?: unknown; data?: unknown; note?: unknown; error?: unknown };
  }

  /** Chạy tra cứu mới cho 1 mã (dùng chung cho submit form + chọn từ lịch sử gần đây). */
  async function runLookup(c: string) {
    const seq = ++seqRef.current;
    setLoading(true);
    setDetailLoading(false);
    setError(null);
    setSections(null);
    setSearchedCode(null);
    setOrderDetail(null);
    setOrderDetailError(null);
    setLisDetail(null);
    setLisDetailError(null);
    setLisYwlxBySqdh({});
    try {
      const calls = lookupQuerySets(c);
      const results = await Promise.all(
        calls.map(async (call) => {
          try {
            const json = await fetchJson(call.url);
            if (json.ok === true && Array.isArray(json.data)) return { section: call.section, rows: bffObjectRows<Row>(json.data), note: bffNoteText(json?.note), url: call.url, failed: false };
            // BFF registration trả {list, pagination}; các BFF còn lại trả mảng.
            if (json.ok === true && Array.isArray(bffObject(json.data)?.list)) {
              return { section: call.section, rows: bffObjectRows<Row>(bffObject(json.data)?.list), note: bffNoteText(json?.note), url: call.url, failed: false };
            }
            // 40004 "không có bản ghi" đã được BFF chuyển thành [] ở 7/8 BFF;
            // reg-record trả 502 kèm code 40004 thì coi là rỗng thật, không phải lỗi chặn.
            return { section: call.section, rows: [] as Row[], note: bffNoteText(json?.note) ?? bffNoteText(json?.error), url: call.url, failed: false };
          } catch {
            return { section: call.section, rows: [] as Row[], note: 'Không kết nối được máy chủ cho phần này.', url: call.url, failed: true };
          }
        }),
      );
      if (seq !== seqRef.current) return;
      const merged: Sections = {};
      for (const s of SECTION_ORDER) {
        const parts = results.filter((r) => r.section === s);
        merged[s] = { rows: dedupeRows(parts.flatMap((p) => p.rows)), note: parts.map((p) => p.note).find((n) => n) ?? null };
      }
      // Ghi nhớ ywlx gốc của từng báo cáo xét nghiệm để tra chi tiết đúng.
      const ywlxMap: Record<string, '1' | '2'> = {};
      for (const p of results.filter((r) => r.section === 'lis-report')) {
        const ywlx = new URLSearchParams(p.url.split('?')[1] ?? '').get('ywlx');
        if (ywlx !== '1' && ywlx !== '2') continue;
        for (const row of p.rows) {
          const sqdh = sqdhOf(row);
          if (sqdh && !ywlxMap[sqdh]) ywlxMap[sqdh] = ywlx;
        }
      }
      setLisYwlxBySqdh(ywlxMap);
      setSections(merged);
      setSearchedCode(c);
      // Lịch sử tra cứu gần đây (#27): chỉ ghi khi tra cứu đã chạy xong (kể
      // cả 0 dòng) và ít nhất một BFF đã trả lời — nếu TẤT CẢ các BFF đều
      // lỗi kết nối thì tra cứu chưa chạy, không ghi lịch sử. Lưu ý: BFF trả
      // ok:false ở 1 khối (vd reg-record 502 kèm 40004 "không có bản ghi")
      // vẫn là kết quả rỗng thật của khối đó, không chặn ghi khi các khối
      // khác đã trả lời. Tên lấy từ dòng kết quả, null khi không có tên thật.
      if (results.some((r) => !r.failed)) {
        setRecent(
          recordRecentLookup({
            code: c,
            name: nameFromRows([...merged.registration.rows, ...merged['reg-record'].rows]),
            at: new Date().toISOString(),
          }),
        );
      }
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const c = normalizeLookupCode(code);
    if (!c) {
      // dot-1956: anh em duy nhat thieu mau dot-1692 — tra/chi tiet
      // dang chay ma xoa ma roi Enter (nut disabled van submit) thi
      // loi nhap ma bi ban cu ghi de (setSections/setSearchedCode +
      // ghi lich su BN cu) va loading/detailLoading khong tat dung
      // luc. Huy seq + tat ca hai loading nhu BillUnpaidLookup.
      ++seqRef.current;
      setLoading(false);
      setDetailLoading(false);
      setError('Nhập mã thẻ, số khám bệnh hoặc số nhập viện để tra cứu.');
      return;
    }
    await runLookup(c);
  }

  /** Bấm 1 dòng trong "Tra cứu gần đây": điền mã + chạy LẠI tra cứu mới (dữ liệu tươi, không snapshot cũ). */
  async function onSelectRecent(entry: RecentLookup) {
    const c = normalizeLookupCode(entry.code);
    if (!c) return;
    setCode(c);
    await runLookup(c);
  }

  function onClearRecent() {
    clearRecentLookups();
    setRecent([]);
  }

  async function fetchOrderDetail(orderNo: string) {
    const seq = ++seqRef.current;
    setDetailLoading(true);
    setOrderDetailError(null);
    setOrderDetail(null);
    try {
      const json = await fetchJson(`/api/sett/order-detail?${new URLSearchParams({ orderNo }).toString()}`);
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setOrderDetailError(bffErrorText(json?.error, 'Không tải được chi tiết đơn hàng'));
        return;
      }
      setOrderDetail({ orderNo, rows: bffObjectRows<Row>(json.data), note: bffNoteText(json?.note) });
    } catch {
      if (seq !== seqRef.current) return;
      setOrderDetailError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setDetailLoading(false);
    }
  }

  async function fetchLisDetail(sqdh: string, ywlx: '1' | '2') {
    const seq = ++seqRef.current;
    setDetailLoading(true);
    setLisDetailError(null);
    setLisDetail(null);
    try {
      const json = await fetchJson(`/api/sett/lis-report-detail?${new URLSearchParams({ sqdh, ywlx }).toString()}`);
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !Array.isArray(json.data)) {
        setLisDetailError(bffErrorText(json?.error, 'Không tải được chi tiết báo cáo'));
        return;
      }
      setLisDetail({ sqdh, rows: bffObjectRows<Row>(json.data), note: bffNoteText(json?.note) });
    } catch {
      if (seq !== seqRef.current) return;
      setLisDetailError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setDetailLoading(false);
    }
  }

  const writeBlock = blockedById('sett-write');
  const bookingBlock = blockedById('sett-booking');
  /** Có dữ liệu thật để in khi ít nhất một khối (kể cả chi tiết đơn/xét nghiệm) có dòng. */
  const hasPrintData = sections
    ? hasPrintableData([
        ...Object.values(sections).map((s) => s.rows.length),
        orderDetail?.rows.length ?? 0,
        lisDetail?.rows.length ?? 0,
      ])
    : false;

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <p className="text-sm text-slate-600">
          Nhập một mã duy nhất — số thẻ, số khám bệnh hoặc số nhập viện — hệ thống tra cứu chéo hồ sơ
          đăng ký, số thứ tự chờ khám, đơn hàng, nợ nội trú và kết quả xét nghiệm trong một màn hình. Khối “Đăng ký chờ
          khám” còn khớp theo tên hoặc mã vần (vd AB cho A Binh); các khối khác cần mã chính xác.
        </p>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Mã tra cứu (kh / mzh / zyh)
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Ví dụ: 10000 (số thẻ) hoặc 2410120860003 (số khám bệnh)"
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang tra cứu…' : 'Tra cứu bệnh nhân'}
          </AppButton>
        </div>
      </form>

      {/* Lịch sử tra cứu gần đây (#27): dropdown chung, lưu cục bộ trên máy này. */}
      <div className="mt-4">
        <RecentLookups lookups={recent} onSelect={onSelectRecent} onClear={onClearRecent} />
      </div>

      {error ? (
        <div data-testid="patient-lookup-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được dữ liệu"
            endpoint="Sett.API — 8 API đọc qua máy chủ API gốc"
            unlock="Kiểm tra Sett.API đang chạy; nhập đúng mã kh/mzh/zyh."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading ? <p role="status" className="mt-4 text-sm text-slate-600">Đang tra cứu qua Sett.API — hồ sơ đăng ký, đơn hàng, nội trú, xét nghiệm…</p> : null}

      {sections && searchedCode ? (
        <div data-testid="patient-lookup-result" aria-live="polite" className="mt-4 flex flex-col gap-6">
          <PrintHeader title="Tra cứu bệnh nhân" />
          <p className="text-sm text-slate-600">
            Kết quả tra cứu cho mã <strong className="text-slate-900">{searchedCode}</strong> (dữ liệu thật từ Sett.API
            7002 qua máy chủ — phần nào không có bản ghi khớp thì hiển thị rỗng thật, không phải lỗi).
          </p>
          <PrintButton hasData={hasPrintData} loading={loading} error={error !== null} />
          {/* Xuất CSV — tính năng #28: các khối kết quả đang hiển thị (khối 0 dòng không xuất). */}
          <CsvExportButton
            csv={buildCsvDocument({
              source: `Tra cứu bệnh nhân (/tra-cuu-benh-nhan) — mã ${searchedCode}`,
              sections: [
                ...SECTION_ORDER.map((s) =>
                  genericRowsToSection(SECTION_META[s].title, sections[s].rows as Record<string, unknown>[]),
                ),
                ...(orderDetail
                  ? [genericRowsToSection(`Chi tiết đơn hàng — ${orderDetail.orderNo}`, orderDetail.rows as Record<string, unknown>[])]
                  : []),
                ...(lisDetail
                  ? [genericRowsToSection(`Chi tiết báo cáo xét nghiệm — số phiếu ${lisDetail.sqdh}`, lisDetail.rows as Record<string, unknown>[])]
                  : []),
              ],
            })}
            fileName={csvFileName('tra-cuu-benh-nhan')}
            hasData={hasPrintData}
            loading={loading}
            error={error !== null}
          />

          <section
            data-testid="section-registration"
            aria-label="Đăng ký chờ khám"
            className={printSectionClassName(sections.registration.rows.length)}
          >
            <h2 className="text-lg font-semibold text-slate-900">{SECTION_META.registration.title}</h2>
            <div className="mt-2 overflow-x-auto">
              <AppTable
                caption="Đăng ký chờ khám"
                columns={[
                  { key: 'mzh', header: 'Số khám bệnh', render: (r: Row) => val(r.mzh) },
                  { key: 'brxm', header: 'Họ tên', render: (r: Row) => val(r.brxm) },
                  { key: 'blh', header: 'Số bệnh án', render: (r: Row) => val(r.blh) },
                  { key: 'ksmc', header: 'Khoa', render: (r: Row) => val(r.ksmc) },
                  { key: 'ysxm', header: 'Bác sĩ', render: (r: Row) => val(r.ysxm) },
                  { key: 'ghsj', header: 'Giờ đăng ký', render: (r: Row) => formatDateTimeVi(typeof r.ghsj === 'string' ? r.ghsj : null) },
                  { key: 'mjzbzValue', header: 'Loại khám', render: (r: Row) => val(r.mjzbzValue ?? r.mjzbz) },
                  { key: 'brxzmc', header: 'Đối tượng', render: (r: Row) => val(r.brxzmc) },
                  // dot-1561: queno là count (short? nullable) như dot-1545 —
                  // chuỗi chữ/object/bool/rỗng/NaN/Infinity -> '—', 0 thật giữ 0.
                  { key: 'queno', header: 'Số thứ tự', render: (r: Row) => formatCountValue(r.queno) },
                ]}
                rows={sections.registration.rows}
                emptyTitle="Không có ca chờ khám khớp mã này"
                emptyDescription={sections.registration.note ?? SECTION_META.registration.empty}
              />
            </div>
            {sections.registration.rows.length === 0 && sections.registration.note ? <p className="mt-2 text-sm text-slate-600">Sett.API: {sections.registration.note}</p> : null}
          </section>

          {/* #37 — Thông tin liên hệ & nhân thân, từ dòng registration đầu tiên
              (mẫu chỉ có 1 dòng). 0 dòng registration thì khối không hiện —
              section trên đã hiện trạng thái rỗng thật. */}
          {sections.registration.rows.length > 0 ? (
            <ContactIdentityBlock
              identity={contactIdentityFromRow(sections.registration.rows[0])}
              mzh={typeof sections.registration.rows[0].mzh === 'string' ? sections.registration.rows[0].mzh : null}
              sourceLabel="Lấy từ dòng đăng ký chờ khám đầu tiên — dữ liệu thật từ Sett.API, không gọi thêm."
            />
          ) : null}

          <section
            data-testid="section-reg-record"
            aria-label="Hồ sơ đăng ký"
            className={printSectionClassName(sections['reg-record'].rows.length)}
          >
            <h2 className="text-lg font-semibold text-slate-900">{SECTION_META['reg-record'].title}</h2>
            <div className="mt-2 overflow-x-auto">
              <AppTable
                caption="Hồ sơ đăng ký"
                columns={[
                  { key: 'xm', header: 'Họ tên', render: (r: Row) => val(r.xm) },
                  { key: 'mzh', header: 'Số khám bệnh', render: (r: Row) => val(r.mzh) },
                  { key: 'kh', header: 'Số thẻ', render: (r: Row) => val(r.kh) },
                  { key: 'blh', header: 'Số bệnh án', render: (r: Row) => val(r.blh) },
                  // dot-1561: chỉ chặn số không hữu hạn hiện "∞ ₫"; số tiền
                  // hữu hạn/không phải số giữ đúng hành vi cũ, không đổi amount.
                  { key: 'ghf', header: 'Phí khám', render: (r: Row) => formatVND(typeof r.ghf === 'number' && Number.isFinite(r.ghf) ? r.ghf : null) },
                  { key: 'zlf', header: 'Phí chẩn đoán', render: (r: Row) => formatVND(typeof r.zlf === 'number' && Number.isFinite(r.zlf) ? r.zlf : null) },
                  { key: 'ghrq', header: 'Ngày đăng ký', render: (r: Row) => formatDateTimeVi(typeof r.ghrq === 'string' ? r.ghrq : null) },
                  { key: 'brxz', header: 'Đối tượng', render: (r: Row) => val(r.brxz) },
                ]}
                rows={sections['reg-record'].rows}
                emptyTitle="Không có hồ sơ đăng ký khớp mã này"
                emptyDescription={sections['reg-record'].note ?? SECTION_META['reg-record'].empty}
              />
            </div>
            {sections['reg-record'].rows.length === 0 && sections['reg-record'].note ? <p className="mt-2 text-sm text-slate-600">Sett.API: {sections['reg-record'].note}</p> : null}
          </section>

          <section
            data-testid="section-orders"
            aria-label="Đơn hàng"
            className={printSectionClassName(sections.orders.rows.length)}
          >
            <h2 className="text-lg font-semibold text-slate-900">{SECTION_META.orders.title}</h2>
            <div className="mt-2 overflow-x-auto">
              <AppTable
                caption="Đơn hàng"
                columns={[
                  ...columnsOf(sections.orders.rows),
                  {
                    key: '__detail',
                    header: 'Chi tiết',
                    render: (r: Row) => {
                      const orderNo = orderNoOf(r);
                      return orderNo ? (
                        <AppButton type="button" disabled={detailLoading} onClick={() => fetchOrderDetail(orderNo)}>
                          Xem chi tiết
                        </AppButton>
                      ) : (
                        '—'
                      );
                    },
                  },
                ]}
                rows={sections.orders.rows}
                emptyTitle="Không tìm thấy đơn hàng"
                emptyDescription={sections.orders.note ?? SECTION_META.orders.empty}
              />
            </div>
            {sections.orders.rows.length === 0 && sections.orders.note ? <p className="mt-2 text-sm text-slate-600">Sett.API: {sections.orders.note}</p> : null}
          </section>

          {orderDetailError ? (
            <div data-testid="order-detail-result" className="mt-4">
              <BlockedPanel
                kind="BLOCKED-NO-API"
                title="Chưa tải được chi tiết đơn hàng"
                endpoint="Sett.API — API gốc"
                unlock="Kiểm tra Sett.API đang chạy; phải là số đơn có trong đơn hàng."
              >
                <p className="mt-2 text-sm text-slate-600">{orderDetailError}</p>
              </BlockedPanel>
            </div>
          ) : null}
          {orderDetail ? (
            <div
              data-testid="order-detail-result"
              className={`mt-4 ${printSectionClassName(orderDetail.rows.length)}`}
            >
              <h2 className="text-lg font-semibold text-slate-900">Chi tiết đơn hàng — {orderDetail.orderNo}</h2>
              <div className="mt-2 overflow-x-auto">
                <AppTable
                  caption="Chi tiết đơn hàng"
                  columns={columnsOf(orderDetail.rows)}
                  rows={orderDetail.rows}
                  emptyTitle="Không tìm thấy chi tiết đơn hàng"
                  emptyDescription={orderDetail.note ?? 'Đơn này không có chi tiết — kết quả đúng, không phải lỗi.'}
                />
              </div>
              {orderDetail.note ? <p className="mt-2 text-sm text-slate-600">Sett.API: {orderDetail.note}</p> : null}
            </div>
          ) : null}

          <section
            data-testid="section-in-hos"
            aria-label="Bệnh nhân nội trú"
            className={printSectionClassName(sections['in-hos-patients'].rows.length)}
          >
            <h2 className="text-lg font-semibold text-slate-900">{SECTION_META['in-hos-patients'].title}</h2>
            <div className="mt-2 overflow-x-auto">
              <AppTable
                caption="Bệnh nhân nội trú"
                columns={[
                  { key: 'zyh', header: 'Số nhập viện', render: (r: Row) => val(r.zyh) },
                  { key: 'xm', header: 'Họ tên', render: (r: Row) => val(r.xm) },
                  { key: 'kh', header: 'Số thẻ', render: (r: Row) => val(r.kh) },
                  { key: 'bqmc', header: 'Khoa', render: (r: Row) => val(r.bqmc) },
                  { key: 'cw', header: 'Giường', render: (r: Row) => val(r.cw) },
                  { key: 'ryrq', header: 'Ngày nhập viện', render: (r: Row) => formatDateTimeVi(typeof r.ryrq === 'string' ? r.ryrq : null) },
                  // dot-1561: zyts là count ngày nằm viện, cùng lớp queno trên.
                  { key: 'zyts', header: 'Số ngày nằm viện', render: (r: Row) => formatCountValue(r.zyts) },
                ]}
                rows={sections['in-hos-patients'].rows}
                emptyTitle="Không có bệnh nhân nội trú khớp mã này"
                emptyDescription={sections['in-hos-patients'].note ?? SECTION_META['in-hos-patients'].empty}
              />
            </div>
            {sections['in-hos-patients'].rows.length === 0 && sections['in-hos-patients'].note ? <p className="mt-2 text-sm text-slate-600">Sett.API: {sections['in-hos-patients'].note}</p> : null}
          </section>

          <section
            data-testid="section-in-hos-bill"
            aria-label="Hóa đơn nội trú chưa thanh toán"
            className={printSectionClassName(sections['in-hos-bill-unpaid'].rows.length)}
          >
            <h2 className="text-lg font-semibold text-slate-900">{SECTION_META['in-hos-bill-unpaid'].title}</h2>
            <div className="mt-2 overflow-x-auto">
              <AppTable
                caption="Hóa đơn nội trú chưa thanh toán"
                columns={columnsOf(sections['in-hos-bill-unpaid'].rows)}
                rows={sections['in-hos-bill-unpaid'].rows}
                emptyTitle="Không có hóa đơn nội trú chưa thanh toán"
                emptyDescription={sections['in-hos-bill-unpaid'].note ?? SECTION_META['in-hos-bill-unpaid'].empty}
              />
            </div>
            {sections['in-hos-bill-unpaid'].rows.length === 0 && sections['in-hos-bill-unpaid'].note ? <p className="mt-2 text-sm text-slate-600">Sett.API: {sections['in-hos-bill-unpaid'].note}</p> : null}
          </section>

          <section
            data-testid="section-lis-report"
            aria-label="Kết quả xét nghiệm"
            className={printSectionClassName(sections['lis-report'].rows.length)}
          >
            <h2 className="text-lg font-semibold text-slate-900">{SECTION_META['lis-report'].title}</h2>
            <div className="mt-2 overflow-x-auto">
              <AppTable
                caption="Báo cáo xét nghiệm"
                columns={[
                  ...columnsOf(sections['lis-report'].rows),
                  {
                    key: '__detail',
                    header: 'Chi tiết',
                    render: (r: Row) => {
                      const sqdh = sqdhOf(r);
                      return sqdh ? (
                        <AppButton type="button" disabled={detailLoading} onClick={() => fetchLisDetail(sqdh, lisYwlxBySqdh[sqdh] ?? '1')}>
                          Xem chi tiết
                        </AppButton>
                      ) : (
                        '—'
                      );
                    },
                  },
                ]}
                rows={sections['lis-report'].rows}
                emptyTitle="Không tìm thấy báo cáo xét nghiệm"
                emptyDescription={sections['lis-report'].note ?? SECTION_META['lis-report'].empty}
              />
            </div>
            {sections['lis-report'].rows.length === 0 && sections['lis-report'].note ? <p className="mt-2 text-sm text-slate-600">Sett.API: {sections['lis-report'].note}</p> : null}
          </section>

          {lisDetailError ? (
            <div data-testid="lis-report-detail-result" className="mt-4">
              <BlockedPanel
                kind="BLOCKED-NO-API"
                title="Chưa tải được chi tiết báo cáo"
                endpoint="Sett.API — API gốc"
                unlock="Kiểm tra Sett.API đang chạy; sqdh phải là số phiếu có trong báo cáo."
              >
                <p className="mt-2 text-sm text-slate-600">{lisDetailError}</p>
              </BlockedPanel>
            </div>
          ) : null}
          {lisDetail ? (
            <div
              data-testid="lis-report-detail-result"
              className={`mt-4 ${printSectionClassName(lisDetail.rows.length)}`}
            >
              <h2 className="text-lg font-semibold text-slate-900">Chi tiết báo cáo xét nghiệm — số phiếu {lisDetail.sqdh}</h2>
              <div className="mt-2 overflow-x-auto">
                <AppTable
                  caption="Chi tiết báo cáo xét nghiệm"
                  columns={columnsOf(lisDetail.rows)}
                  rows={lisDetail.rows}
                  emptyTitle="Không tìm thấy chi tiết báo cáo xét nghiệm"
                  emptyDescription={lisDetail.note ?? 'Số phiếu này không có chi tiết xét nghiệm — kết quả đúng, không phải lỗi.'}
                />
              </div>
              {lisDetail.note ? <p className="mt-2 text-sm text-slate-600">Sett.API: {lisDetail.note}</p> : null}
            </div>
          ) : null}

          <div className="no-print">
            <h2 className="text-lg font-semibold text-slate-900">Thanh toán / đặt lịch — trạng thái chặn thật</h2>
            <p className="mt-1 text-sm text-slate-600">
              Tra cứu ở trang này chỉ đọc dữ liệu. Thanh toán viện phí và đặt lịch khám là ghi tiền thật, chưa được mở
              — không có nút giả, không lưu giả.
            </p>
            {writeBlock ? (
              <BlockedPanel kind={writeBlock.kind} title={writeBlock.name} endpoint={writeBlock.endpoint} unlock={writeBlock.unlock} />
            ) : null}
            {bookingBlock ? (
              <BlockedPanel kind={bookingBlock.kind} title={bookingBlock.name} endpoint={bookingBlock.endpoint} unlock={bookingBlock.unlock} />
            ) : null}
          </div>
          <PrintFooter />
        </div>
      ) : null}
    </div>
  );
}
