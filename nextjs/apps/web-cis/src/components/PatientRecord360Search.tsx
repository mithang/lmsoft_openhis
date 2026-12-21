'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton } from '@his-next/ui-web';
import {
  DOCTOR_ADVICE_TABS,
  YZZT_LABELS,
  yzztLabel,
  type DoctorAdvice,
  type DoctorAdviceYzlx,
} from '@/lib/manage-api';
import type { InpatientBaseInfo, TreatmentInfo } from '@/lib/cis-api';
import { sexLabel, zybzLabel } from '@/components/InpatientInfoSearch';
import { formatCellValue } from '@his-next/i18n';
import {
  PATIENT_360_LIMITS,
  PATIENT_360_TABS,
  buildPatientBanner,
  inpatientDetailUrl,
  treatmentDetailUrl,
  treatmentRowKey,
  type Patient360TabId,
} from '@/lib/patient-360';
import { adviceTime } from '@/components/DoctorAdviceSearch';
import { errorText, foundFlagConsistent } from '@/lib/text-normalize';
import { treatmentInfoPageState } from '@/lib/treatment-info-page';
import { doctorAdvicePageState } from '@/lib/doctor-advice-page';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';

function cell(v: unknown, key?: string): string {
  // dot-1578: chuỗi trắng/đệm trim trước formatCellValue — ô trắng
  // hiện '—', ngày/zt đệm vẫn format/nhãn đúng.
  return formatCellValue(typeof v === 'string' ? v.trim() || null : v, key);
}

function field(label: string, value: unknown, testId?: string, key?: string) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-slate-900" data-testid={testId}>
        {cell(value, key)}
      </dd>
    </div>
  );
}

interface TabState<T> {
  status: 'idle' | 'loading' | 'error' | 'empty' | 'found';
  error: string | null;
  data: T | null;
}

const idleTab = <T,>(): TabState<T> => ({ status: 'idle', error: null, data: null });

interface DrgResult {
  Index: string;
  status: string;
  messages: string[];
  mdc: string;
  adrg: string;
  drg: string;
}

interface DrgPayload {
  input: { gender: string; age: number; dept: string; inHospitalTime: number; zdList: string[] };
  result: DrgResult;
}

/**
 * Hồ sơ bệnh nhân 360° (dot-108 #116) — 1 trang gộp 4 tab dữ liệu thật
 * (E4 lượt khám / E5 nội trú / y lệnh #96 / DRG #90) + tab Xét nghiệm
 * chỉ link sang trang tra cứu LIS/PACS đã có. Chỉ đọc; mỗi tab hiện đúng
 * trạng thái của nó (có dữ liệu / rỗng thật / chặn), không gộp số liệu của
 * 2 bệnh nhân khác nhau. Bấm 1 dòng trong tab → trang chi tiết đã có của
 * tab đó (link-out kèm mã tra cứu, KHÔNG viết lại trang chi tiết).
 * mzh và zyh là 2 ô nhập riêng — không tự suy zyh từ mzh. E5 yêu cầu cả
 * zyh + xm khớp chính xác nên ô họ tên là bắt buộc khi tra nội trú.
 * Deep-link (dot-110 #121): mở trang với `?zyh=&xm=` thì tự điền 2 ô
 * và tự tra cứu 1 lần — để link từ danh sách đi buồng mở thẳng hồ sơ
 * của BN đó thay vì mở trang trắng.
 */
export function PatientRecord360Search({
  initialZyh = '',
  initialXm = '',
}: {
  initialZyh?: string;
  initialXm?: string;
} = {}) {
  const [mzh, setMzh] = useState('');
  const [zyh, setZyh] = useState(initialZyh.trim());
  const [xm, setXm] = useState(initialXm.trim());
  const [tab, setTab] = useState<Patient360TabId>('treatment');
  const [adviceTab, setAdviceTab] = useState<DoctorAdviceYzlx>('cq');
  const [searched, setSearched] = useState(false);
  const [searchedMzh, setSearchedMzh] = useState('');
  const [searchedZyh, setSearchedZyh] = useState('');
  const [searchedXm, setSearchedXm] = useState('');
  const [treatment, setTreatment] = useState<TabState<TreatmentInfo[]>>(idleTab());
  const [inpatient, setInpatient] = useState<TabState<InpatientBaseInfo>>(idleTab());
  const [advice, setAdvice] = useState<TabState<DoctorAdvice[]>>(idleTab());
  const [adviceTotal, setAdviceTotal] = useState(0);
  const [drg, setDrg] = useState<TabState<DrgPayload>>(idleTab());
  const seqRef = useRef(0);
  // dot-1640: đổi tab y lệnh từng ++seqRef chung làm response
  // treatment/inpatient/DRG đang bay bị bỏ -> tab kẹt loading.
  const adviceSeqRef = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const autoSearchedRef = useRef(false);

  // Deep-link dot-110: đủ zyh + xm từ URL thì tự tra cứu 1 lần khi mở
  // trang (đi qua đúng onSearch — không fetch riêng). Thiếu 1 trong 2
  // thì không tự chạy (E5 bắt buộc cả 2 khớp chính xác).
  useEffect(() => {
    if (autoSearchedRef.current) return;
    if (!initialZyh.trim() || !initialXm.trim()) return;
    autoSearchedRef.current = true;
    formRef.current?.requestSubmit();
  }, [initialZyh, initialXm]);

  async function fetchTreatment(m: string, seq: number) {
    setTreatment({ status: 'loading', error: null, data: null });
    try {
      const res = await fetch(`/api/cis/treatment-info?mzh=${encodeURIComponent(m)}`);
      const json = (await res.json().catch(() => null)) as { ok: boolean; error?: string; found?: boolean; data?: TreatmentInfo[] } | null;
      if (seq !== seqRef.current) return;
      // dot-1816: cùng endpoint treatment-info như TreatmentInfoSearch
      // dot-1811 nhưng tab 360 bỏ qua found — found:false/'false'/thiếu
      // kèm dòng vẫn hiện lượt khám + banner, found:true không dòng
      // object nào lại báo rỗng thay vì sai shape. Cờ phải boolean
      // thật và khớp dòng object thật, fail-closed như dot-1811.
      // dot-2199: objectRows lọc lặng dòng rác + bỏ qua total/count
      // — nay treatmentInfoPageState fail-closed mọi invariant của
      // route như TreatmentInfoSearch; rỗng thật giữ nguyên.
      const page = treatmentInfoPageState<TreatmentInfo>(json);
      const rows = page?.data ?? null;
      if (!res.ok || page === null || rows === null) {
        setTreatment({ status: 'error', error: errorText(`Không tải được lượt khám (HTTP ${res.status})`, json?.error), data: null });
      } else if (rows.length === 0) {
        setTreatment({ status: 'empty', error: null, data: [] });
      } else {
        setTreatment({ status: 'found', error: null, data: rows });
      }
    } catch {
      if (seq !== seqRef.current) return;
      setTreatment({ status: 'error', error: 'Không kết nối được máy chủ, vui lòng thử lại', data: null });
    }
  }

  async function fetchInpatient(z: string, x: string, seq: number) {
    setInpatient({ status: 'loading', error: null, data: null });
    try {
      const qs = new URLSearchParams({ zyh: z, xm: x });
      const res = await fetch(`/api/cis/inpatient-info?${qs}`);
      const json = (await res.json().catch(() => null)) as { ok: boolean; error?: string; found?: boolean; data?: InpatientBaseInfo | null } | null;
      if (seq !== seqRef.current) return;
      // dot-1816: cùng endpoint inpatient-info như InpatientInfoSearch
      // dot-1811 nhưng tab 360 bỏ qua found — found:false/'false'/thiếu
      // kèm data vẫn hiện hồ sơ nội trú + banner, found:true thiếu
      // data lại báo rỗng thay vì sai shape.
      if (
        !res.ok ||
        json?.ok !== true ||
        !foundFlagConsistent(json.found, json.data != null) ||
        (json.data != null && (typeof json.data !== 'object' || Array.isArray(json.data)))
      ) {
        setInpatient({ status: 'error', error: errorText(`Không tải được thông tin nội trú (HTTP ${res.status})`, json?.error), data: null });
      } else if (!json.data) {
        setInpatient({ status: 'empty', error: null, data: null });
      } else {
        setInpatient({ status: 'found', error: null, data: json.data });
      }
    } catch {
      if (seq !== seqRef.current) return;
      setInpatient({ status: 'error', error: 'Không kết nối được máy chủ, vui lòng thử lại', data: null });
    }
  }

  async function fetchAdvice(z: string, t: DoctorAdviceYzlx, seq: number) {
    const adviceSeq = ++adviceSeqRef.current;
    const isLatest = () => seq === seqRef.current && adviceSeq === adviceSeqRef.current;
    setAdvice({ status: 'loading', error: null, data: null });
    try {
      const qs = new URLSearchParams({ zyh: z, yzlx: t, pageSize: '100' });
      const res = await fetch(`/api/cis/y-lenh-noi-tru?${qs}`);
      const json = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null;
      if (!isLatest()) return;
      // dot-2201: cùng endpoint/request y-lenh-noi-tru pageSize=100
      // không page như DoctorAdviceSearch dot-2189 nhưng tab 360 còn
      // objectRows lọc lặng dòng rác + safeCount lùi/nâng total hỏng
      // (total>0 mà data=[] vẫn báo rỗng, yzlx echo khác tab vẫn
      // hiện). Nay doctorAdvicePageState fail-closed mọi invariant
      // paginateRows trang 1; rỗng thật []/0 và trunc đúng 100 dòng
      // đầu khi total>100 (dot-1662 hiện "100 / total") giữ nguyên.
      const page = res.ok ? doctorAdvicePageState<DoctorAdvice>(json, t) : null;
      if (page === null) {
        setAdvice({ status: 'error', error: errorText(`Không tải được y lệnh (HTTP ${res.status})`, json?.error), data: null });
        setAdviceTotal(0);
      } else if (page.data.length === 0) {
        setAdvice({ status: 'empty', error: null, data: [] });
        setAdviceTotal(page.total);
      } else {
        setAdvice({ status: 'found', error: null, data: page.data });
        // dot-1662: trang 100 dòng đầu không phải tổng y lệnh.
        setAdviceTotal(page.total);
      }
    } catch {
      if (!isLatest()) return;
      setAdvice({ status: 'error', error: 'Không kết nối được máy chủ, vui lòng thử lại', data: null });
      // dot-1696: nhánh lỗi HTTP đã reset total, catch mạng còn giữ
      // total cũ của lần tra trước.
      setAdviceTotal(0);
    }
  }

  async function fetchDrg(z: string, seq: number) {
    setDrg({ status: 'loading', error: null, data: null });
    try {
      const res = await fetch(`/api/cis/nhom-drg?zyh=${encodeURIComponent(z)}`);
      const json = (await res.json().catch(() => null)) as { ok: boolean; error?: string; input?: DrgPayload['input']; result?: DrgResult } | null;
      if (seq !== seqRef.current) return;
      // dot-1640: 401 hết phiên/400 sai mã từng hiện 'không có hồ sơ'
      // như 404 thật; chỉ 404 (DrgRecordNotFoundError) mới là empty.
      if (res.status === 404) {
        setDrg({ status: 'empty', error: null, data: null });
      } else if (
        !res.ok ||
        json?.ok !== true ||
        !json.result ||
        typeof json.result !== 'object' ||
        !Array.isArray(json.result.messages) ||
        !json.input ||
        typeof json.input !== 'object' ||
        !Array.isArray(json.input.zdList)
      ) {
        setDrg({ status: 'error', error: errorText(`Không nhóm được DRG (HTTP ${res.status})`, json?.error), data: null });
      } else {
        setDrg({ status: 'found', error: null, data: { input: json.input, result: json.result } });
      }
    } catch {
      if (seq !== seqRef.current) return;
      setDrg({ status: 'error', error: 'Không kết nối được máy chủ, vui lòng thử lại', data: null });
    }
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const m = mzh.trim();
    const z = zyh.trim();
    const x = xm.trim();
    if (!m && !z) return;
    if (z && !x) return;
    const seq = ++seqRef.current;
    setSearchedMzh(m);
    setSearchedZyh(z);
    setSearchedXm(x);
    setSearched(true);
    if (m) void fetchTreatment(m, seq);
    else setTreatment(idleTab());
    if (z && x) void fetchInpatient(z, x, seq);
    else setInpatient(idleTab());
    if (z) {
      void fetchAdvice(z, adviceTab, seq);
      void fetchDrg(z, seq);
    } else {
      setAdvice(idleTab());
      setDrg(idleTab());
    }
  }

  function onAdviceTab(t: DoctorAdviceYzlx) {
    setAdviceTab(t);
    if (searchedZyh) void fetchAdvice(searchedZyh, t, seqRef.current);
  }

  const banner = buildPatientBanner(
    treatment.status === 'found' ? (treatment.data?.[0] ?? null) : null,
    inpatient.status === 'found' ? inpatient.data : null,
  );

  const tabCount = (id: Patient360TabId): string => {
    if (!searched) return '';
    if (id === 'treatment' && treatment.status === 'found') return ` (${treatment.data?.length ?? 0})`;
    if (id === 'advice' && advice.status === 'found') return ` (${advice.data?.length ?? 0})`;
    return '';
  };

  return (
    <div className="space-y-4">
      <form
        ref={formRef}
        onSubmit={onSearch}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-48">
          <span className="mb-1 block text-sm font-medium text-slate-700">Số khám bệnh ngoại trú</span>
          <input
            name="mzh"
            value={mzh}
            onChange={(e) => setMzh(e.target.value)}
            placeholder="Ví dụ: 2410221410001"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Số khám bệnh ngoại trú"
            data-testid="patient-360-mzh"
          />
        </label>
        <label className="min-w-0 flex-1 basis-48">
          <span className="mb-1 block text-sm font-medium text-slate-700">Số nhập viện</span>
          <input
            name="zyh"
            value={zyh}
            onChange={(e) => setZyh(e.target.value)}
            placeholder="Ví dụ: 01000"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Số nhập viện"
            data-testid="patient-360-zyh"
          />
        </label>
        <label className="min-w-0 flex-1 basis-48">
          <span className="mb-1 block text-sm font-medium text-slate-700">Họ tên bệnh nhân — bắt buộc khi tra nội trú</span>
          <input
            name="xm"
            value={xm}
            onChange={(e) => setXm(e.target.value)}
            placeholder="Ví dụ: A Binh"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Họ tên bệnh nhân"
            data-testid="patient-360-xm"
          />
        </label>
        <AppButton type="submit" disabled={(!mzh.trim() && !zyh.trim()) || (!!zyh.trim() && !xm.trim())}>
          Tra cứu
        </AppButton>
      </form>
      <p className="text-sm text-slate-600">
        Nhập mã ngoại trú hoặc mã nội trú — 2 mã khác nhau, không tự suy mã này từ mã kia. Tra nội trú
        cần thêm họ tên khớp chính xác. Không nhập gì thì mỗi mục báo chưa có mã tra cứu, không hiện dữ liệu giả.
      </p>

      {searched && banner && (
        <section
          aria-label="Thông tin bệnh nhân"
          className="rounded-lg border border-teal-700 bg-teal-50 p-4"
          data-testid="patient-360-banner"
        >
          <h2 className="text-lg font-semibold text-slate-900" data-testid="patient-360-banner-name">
            {cell(normalizeYplxCode(banner.name))}
          </h2>
          <dl className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {field('Khoa', normalizeYplxCode(banner.dept))}
            {field(banner.source === 'treatment' ? 'Ngày khám' : 'Ngày nhập viện', banner.date, undefined, 'date')}
            {field('Tuổi / cân nặng / dị ứng', 'Chưa có dữ liệu')}
          </dl>
          <p className="mt-2 text-xs text-slate-600">
            Banner lấy từ lượt khám ngoại trú (E4) / thông tin nội trú (E5). Tuổi, cân nặng và dị ứng chưa có điểm cuối
            nên ghi rõ là chưa có dữ liệu — không hiện số liệu giả.
          </p>
        </section>
      )}
      {searched && !banner && treatment.status !== 'loading' && inpatient.status !== 'loading' && (
        <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600" data-testid="patient-360-no-patient">
          Không tìm thấy bệnh nhân nào với mã đã nhập — các tab dưới đây hiện đúng trạng thái rỗng của chúng.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Hồ sơ bệnh nhân 360 độ">
        {PATIENT_360_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            data-testid={`patient-360-tab-${t.id}`}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
              tab === t.id
                ? 'border-teal-700 bg-teal-700 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-teal-700'
            }`}
          >
            {t.label}
            {tabCount(t.id)}
          </button>
        ))}
      </div>

      {tab === 'treatment' && (
        <div role="tabpanel" aria-label="Lượt khám" data-testid="patient-360-panel-treatment">
          {treatment.status === 'idle' && (
            <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
              {searched
                ? 'Chưa nhập mã ngoại trú — mục này không có dữ liệu để tra.'
                : 'Nhập mã ngoại trú rồi bấm Tra cứu để xem lượt khám.'}
            </p>
          )}
          {treatment.status === 'loading' && <p data-testid="patient-360-treatment-loading">Đang tải dữ liệu…</p>}
          {treatment.status === 'error' && (
            <p role="alert" className="text-sm text-red-700" data-testid="patient-360-treatment-error">
              {treatment.error}
            </p>
          )}
          {treatment.status === 'empty' && (
            <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600" data-testid="patient-360-treatment-empty">
              Không tìm thấy lượt khám nào với số khám bệnh {searchedMzh}.
            </p>
          )}
          {treatment.status === 'found' &&
            (treatment.data ?? []).map((row, rowIndex) => (
              <section
                key={`${treatmentRowKey(row, rowIndex)}-${rowIndex}`}
                aria-label="Thông tin lượt khám"
                className="rounded-lg border border-slate-200 bg-white p-4"
                data-testid="patient-360-treatment-row"
              >
                <h3 className="text-lg font-semibold text-slate-900">
                  {cell(normalizeYplxCode(row.xm))} — {cell(normalizeYplxCode(row.mzh))}
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Nguồn: thông tin lượt khám từ hệ thống khám chữa bệnh gốc. Số giấy tờ không hiển thị.
                </p>
                <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {field('Số khám bệnh', normalizeYplxCode(row.mzh))}
                  {field('Họ tên', normalizeYplxCode(row.xm))}
                  {field('Giới tính', normalizeYplxCode(row.xb))}
                  {field('Ngày sinh', normalizeYplxCode(row.csny))}
                  {field('Tuổi', normalizeYplxCode(row.nlshow))}
                  {field('Số bệnh án', normalizeYplxCode(row.blh))}
                  {field('Ngày khám', normalizeYplxCode(row.ghsj))}
                  {field('Khoa khám', normalizeYplxCode(row.ghksmc))}
                  {field('Bác sĩ khám', normalizeYplxCode(row.jzysmc))}
                  {field('Đối tượng chi trả', normalizeYplxCode(row.brxzmc))}
                  {field('Chẩn đoán chính', normalizeYplxCode(row.zyzdmc))}
                  {field('Chẩn đoán phụ', normalizeYplxCode(row.xyzdmc))}
                </dl>
                <p className="mt-3 text-sm">
                  <Link prefetch={false}
                    className="font-medium text-teal-700 underline"
                    href={treatmentDetailUrl(row, searchedMzh)}
                    data-testid="patient-360-treatment-detail-link"
                  >
                    Xem chi tiết lượt khám →
                  </Link>
                </p>
              </section>
            ))}
        </div>
      )}

      {tab === 'inpatient' && (
        <div role="tabpanel" aria-label="Nội trú" data-testid="patient-360-panel-inpatient">
          {inpatient.status === 'idle' && (
            <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
              {searched
                ? 'Chưa nhập đủ mã nội trú + họ tên — mục này không có dữ liệu để tra.'
                : 'Nhập mã nội trú và họ tên rồi bấm Tra cứu để xem thông tin nội trú.'}
            </p>
          )}
          {inpatient.status === 'loading' && <p data-testid="patient-360-inpatient-loading">Đang tải dữ liệu…</p>}
          {inpatient.status === 'error' && (
            <p role="alert" className="text-sm text-red-700" data-testid="patient-360-inpatient-error">
              {inpatient.error}
            </p>
          )}
          {inpatient.status === 'empty' && (
            <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600" data-testid="patient-360-inpatient-empty">
              Không tìm thấy bệnh nhân nội trú nào khớp số nhập viện {searchedZyh} và họ tên đã nhập.
            </p>
          )}
          {inpatient.status === 'found' && inpatient.data && (
            <section
              aria-label="Thông tin bệnh nhân nội trú"
              className="rounded-lg border border-slate-200 bg-white p-4"
              data-testid="patient-360-inpatient-row"
            >
              <h3 className="text-lg font-semibold text-slate-900">
                {cell(normalizeYplxCode(inpatient.data.xm))} — {cell(normalizeYplxCode(inpatient.data.zyh))}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Nguồn: thông tin nội trú từ hệ thống khám chữa bệnh gốc — 1 bệnh nhân theo số nhập viện và họ tên khớp chính xác. Số
                CCCD không hiển thị.
              </p>
              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {field('Số nhập viện', normalizeYplxCode(inpatient.data.zyh))}
                {field('Họ tên', normalizeYplxCode(inpatient.data.xm))}
                {field('Giới tính', sexLabel(inpatient.data.sex))}
                {field('Ngày sinh', formatCellValue(normalizeYplxCode(inpatient.data.birth) || null, 'birth'))}
                {field('Số bệnh án', normalizeYplxCode(inpatient.data.blh))}
                {field('Ngày nhập viện', formatCellValue(normalizeYplxCode(inpatient.data.ryrq) || null, 'ryrq'))}
                {field('Khoa (mã)', normalizeYplxCode(inpatient.data.DeptCode))}
                {field('Buồng (mã)', normalizeYplxCode(inpatient.data.WardCode))}
                {field('Giường (mã)', normalizeYplxCode(inpatient.data.BedCode))}
                {field('Đối tượng chi trả', normalizeYplxCode(inpatient.data.brxzmc))}
                {field('Chẩn đoán', normalizeYplxCode(inpatient.data.zdmc))}
                {field('Trạng thái nội trú', zybzLabel(inpatient.data.zybz))}
              </dl>
              <p className="mt-3 text-sm">
                <Link prefetch={false}
                  className="font-medium text-teal-700 underline"
                  href={inpatientDetailUrl(inpatient.data, searchedZyh, searchedXm)}
                  data-testid="patient-360-inpatient-detail-link"
                >
                  Xem chi tiết nội trú →
                </Link>
              </p>
            </section>
          )}
        </div>
      )}

      {tab === 'advice' && (
        <div role="tabpanel" aria-label="Y lệnh" data-testid="patient-360-panel-advice">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Loại y lệnh">
            {DOCTOR_ADVICE_TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={adviceTab === t.value}
                onClick={() => onAdviceTab(t.value)}
                data-testid={`patient-360-advice-tab-${t.value}`}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
                  adviceTab === t.value
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-teal-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {advice.status === 'idle' && (
            <p className="mt-3 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
              {searched
                ? 'Chưa nhập mã nội trú — mục này không có dữ liệu để tra.'
                : 'Nhập mã nội trú rồi bấm Tra cứu để xem y lệnh.'}
            </p>
          )}
          {advice.status === 'loading' && <p className="mt-3" data-testid="patient-360-advice-loading">Đang tải dữ liệu…</p>}
          {advice.status === 'error' && (
            <p role="alert" className="mt-3 text-sm text-red-700" data-testid="patient-360-advice-error">
              {advice.error}
            </p>
          )}
          {advice.status === 'empty' && (
            <p className="mt-3 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600" data-testid="patient-360-advice-empty">
              {/* dot-1696: dòng trả về toàn null/vô hướng bị lọc hết
                  nhưng total > 0 thì không phải rỗng thật. */}
              {adviceTotal > 0
                ? `Hệ thống báo tổng ${adviceTotal} y lệnh ${DOCTOR_ADVICE_TABS.find((t) => t.value === adviceTab)?.label.toLowerCase()} cho số nhập viện ${searchedZyh} nhưng không có dòng nào đọc được — dữ liệu trả về không đúng định dạng, không phải rỗng thật.`
                : `Không có y lệnh ${DOCTOR_ADVICE_TABS.find((t) => t.value === adviceTab)?.label.toLowerCase()} cho số nhập viện ${searchedZyh} — dữ liệu mẫu rỗng thật, không phải lỗi tải.`}
            </p>
          )}
          {advice.status === 'found' && (
            <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-2">Tên y lệnh</th>
                    <th className="px-3 py-2">Liều</th>
                    <th className="px-3 py-2">Đường dùng</th>
                    <th className="px-3 py-2">Tần suất</th>
                    <th className="px-3 py-2">Bác sĩ kê</th>
                    <th className="px-3 py-2">Trạng thái</th>
                    <th className="px-3 py-2">Bắt đầu</th>
                  </tr>
                </thead>
                <tbody>
                  {(advice.data ?? []).map((r, i) => (
                    <tr key={`${r.Xmdm ?? ''}-${i}`} className="border-b border-slate-100 last:border-0" data-testid="patient-360-advice-row">
                      <td className="px-3 py-2 font-medium text-slate-900">
                        <Link prefetch={false}
                          className="text-teal-700 underline"
                          href={`/danh-sach-noi-tru/y-lenh?zyh=${encodeURIComponent(searchedZyh)}&yzlx=${adviceTab}`}
                        >
                          {cell(normalizeYplxCode(r.Yzmc))}
                        </Link>
                        {cell(normalizeYplxCode(r.YztagName)) !== '—' ? (
                          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-normal text-amber-800">
                            {cell(normalizeYplxCode(r.YztagName))}
                          </span>
                        ) : null}
                        <span className="block text-xs font-normal text-slate-500">{cell(normalizeYplxCode(r.Yzlb))}</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.Yzjl))}</td>
                      <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.Yfmc))}</td>
                      <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.Yzpcmc))}</td>
                      <td className="whitespace-nowrap px-3 py-2">{cell(normalizeYplxCode(r.Ysmc))}</td>
                      <td className="whitespace-nowrap px-3 py-2">{yzztLabel(r.Yzzt, r)}</td>
                      <td className="whitespace-nowrap px-3 py-2">{adviceTime(r.Kssj)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {advice.status === 'found' && (
            <p className="mt-2 text-sm text-slate-600" data-testid="patient-360-advice-count">
              {advice.data?.length ?? 0} / {adviceTotal} y lệnh{' '}
              {DOCTOR_ADVICE_TABS.find((t) => t.value === adviceTab)?.label.toLowerCase()} cho số nhập viện{' '}
              {searchedZyh}. Bấm tên 1 y lệnh để mở trang y lệnh nội trú đầy đủ.
            </p>
          )}
        </div>
      )}

      {tab === 'drg' && (
        <div role="tabpanel" aria-label="Nhóm DRG" data-testid="patient-360-panel-drg">
          {drg.status === 'idle' && (
            <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
              {searched
                ? 'Chưa nhập mã nội trú — mục này không có dữ liệu để tra.'
                : 'Nhập mã nội trú rồi bấm Tra cứu để xem nhóm DRG.'}
            </p>
          )}
          {drg.status === 'loading' && <p data-testid="patient-360-drg-loading">Đang tải dữ liệu…</p>}
          {drg.status === 'error' && (
            <p role="alert" className="text-sm text-red-700" data-testid="patient-360-drg-error">
              {drg.error}
            </p>
          )}
          {drg.status === 'empty' && (
            <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600" data-testid="patient-360-drg-empty">
              Không nhóm được DRG cho số nhập viện {searchedZyh} — hồ sơ không có trong hệ thống hoặc không có chẩn
              đoán để nhóm (không bịa mã nhóm).
            </p>
          )}
          {drg.status === 'found' && drg.data && (
            <section
              aria-label="Kết quả nhóm DRG"
              className="rounded-lg border border-slate-200 bg-white p-4"
              data-testid="patient-360-drg-row"
            >
              <h3 className="text-lg font-semibold text-slate-900">
                Mã DRG: <span data-testid="patient-360-drg-code">{cell(drg.data.result.drg)}</span>
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Nguồn: phân nhóm DRG từ hệ thống gốc. Bộ xử lý phân nhóm chỉ trả
                mã nhóm — không có tên nhóm DRG. Trạng thái và thông báo của bộ xử lý giữ nguyên văn, không dịch.
              </p>
              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {field('Mã DRG', drg.data.result.drg)}
                {field('Nhóm MDC', drg.data.result.mdc)}
                {field('Nhóm ADRG', drg.data.result.adrg)}
                {field('Trạng thái bộ xử lý', drg.data.result.status)}
                {field('Giới tính', drg.data.input.gender)}
                {field('Tuổi', drg.data.input.age)}
                {field('Mã khoa', drg.data.input.dept)}
                {field('Số ngày nội trú', drg.data.input.inHospitalTime)}
                {field('Chẩn đoán', drg.data.input.zdList.join(', '))}
              </dl>
              {drg.data.result.messages.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Thông báo bộ xử lý</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-900">
                    {drg.data.result.messages.map((m, i) => (
                      <li key={i}>{cell(m)}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="mt-3 text-sm text-slate-600">
                Trang chi tiết nhóm DRG đầy đủ nằm ở cổng MRQC (/nhom-drg) — cổng CIS chỉ hiện kết quả nhóm của hồ
                sơ đang xem, không viết lại trang đó ở đây.
              </p>
            </section>
          )}
        </div>
      )}

      {tab === 'lab' && (
        <div role="tabpanel" aria-label="Xét nghiệm" data-testid="patient-360-panel-lab">
          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <h3 className="text-lg font-semibold text-slate-900">Xét nghiệm / chẩn đoán hình ảnh</h3>
            <p className="mt-1 text-sm text-slate-600">
              Không có báo cáo xét nghiệm theo bệnh nhân: nguồn gốc trả lỗi (dữ liệu mẫu
              trống) và nguồn PACS gốc chưa triển khai, trả danh sách rỗng. Tab này
              không hiện bảng kết quả giả — dùng trang tra cứu LIS/PACS đã có:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
              <li>
                <Link prefetch={false} className="font-medium text-teal-700 underline" href="/tra-cuu-lis-pacs/lis-his">
                  Tra cứu LIS — thông tin bệnh nhân HIS →
                </Link>
              </li>
              <li>
                <Link prefetch={false} className="font-medium text-teal-700 underline" href="/tra-cuu-lis-pacs/pacs">
                  Tra cứu PACS — khoa / bác sĩ chẩn đoán hình ảnh →
                </Link>
              </li>
              <li>
                <Link prefetch={false} className="font-medium text-teal-700 underline" href="/tra-cuu-lis-pacs/lis-tu-dien">
                  Tra cứu LIS — từ điển →
                </Link>
              </li>
            </ul>
          </section>
        </div>
      )}

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">Giới hạn dữ liệu thật</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {PATIENT_360_LIMITS.map((l, li) => (
            <li key={`${l}-${li}`}>{l}</li>
          ))}
        </ul>
        <p className="mt-2 text-xs">
          Nhãn trạng thái y lệnh: {Object.entries(YZZT_LABELS).map(([v, label]) => `${v} ${label}`).join(' · ')}.
        </p>
      </div>
    </div>
  );
}
