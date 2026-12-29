'use client';

import { useEffect, useRef, useState } from 'react';
import {
  catalogEmptyWarning,
  fetchTradePricePlus,
  fetchXnhMedicines,
  fetchYbMedicines,
  fetchYbNames,
  lxLabelForSfdl,
  retailPricePreview,
  ybMedicineFill,
  ybNameFill,
  type CatalogResult,
  type MedicineBhytFetch,
  type XnhMedicineRow,
  type YbMedicineRow,
  type YbNameRow,
} from './medicine-bhyt';
import { parseViDecimalText } from '@/lib/decimal-precision';
import { formatViDecimalDisplay } from '@/lib/culture'; // dot-2544
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2870 X-36

/**
 * dot-2407 (review vòng 12, A265/A266/A269/A273): panel tra cứu
 * danh mục BHYT dưới CRUD thuốc, đúng floating selector gốc
 * SysMedicineAdd (thuốc BHYT + BHYT nông thôn mới) và
 * SysChargeItem/Form (tên hạng mục BHYT theo loại thu phí).
 * Chọn 1 dòng hiện đúng các giá trị form gốc sẽ điền để đối chiếu
 * trước khi nhập tay vào form thuốc/hạng mục phí. Hệ số
 * TradePricePlus chỉ xem trước giá bán lẻ — gốc đã bỏ tự động sửa
 * giá nên panel không tự sửa giá bán lẻ của form. Chỉ đọc.
 */

const browserFetch: MedicineBhytFetch = (input, init) => fetch(input, init);
const RENDER_CAP = 100;

function errText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : 'Không gọi được API gốc';
}

// dot-3313 premium đợt 4 (chỉ trình bày): ô nhập/nút/bảng/pill đếm/
// badge phân loại-đơn vị-dạng bào chế; id/testid/aria/chữ giữ nguyên.
const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-500 focus:border-[#0A5C8C] focus:outline-none focus:ring-2 focus:ring-[#0A5C8C]/40';
const btnCls =
  'inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#0A4D73] to-[#073B5C] px-4 py-1.5 text-sm font-semibold text-white shadow-[0_12px_24px_-14px_rgba(7,59,92,0.9)] ring-1 ring-[#062F49]/30 transition hover:from-[#073B5C] hover:to-[#062F49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-1 disabled:opacity-50';
const thCls =
  'whitespace-nowrap bg-gradient-to-b from-[#073B5C] to-[#062F49] px-4 py-3.5 shadow-[inset_0_-2px_0_rgba(156,198,222,0.45)] text-left text-xs font-bold uppercase tracking-wide text-[#F4F9FC] first:rounded-tl-2xl last:rounded-tr-2xl';
const tdCls = 'px-4 py-3 align-top leading-relaxed text-slate-800 first:font-semibold first:text-slate-900';
const countPillCls =
  'inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-gradient-to-r from-[#073B5C] to-[#0A5C8C] px-4 py-2 text-sm font-bold text-[#F4F9FC] shadow-[0_14px_28px_-16px_rgba(6,47,73,0.85)] ring-1 ring-[#062F49]/30 before:h-2 before:w-2 before:shrink-0 before:rounded-full before:bg-[#9CC6DE] before:shadow-[0_0_0_4px_rgba(156,198,222,0.3)] before:content-[""]';
const panelCls =
  'relative min-w-0 space-y-4 overflow-hidden rounded-[24px] border border-[#E3F0F7]/80 bg-gradient-to-b from-white via-white to-[#F4F9FC]/50 p-4 shadow-[0_24px_52px_-32px_rgba(6,47,73,0.6)] ring-1 ring-slate-900/5 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A5C8C] before:via-[#5FA8CF] before:to-[#1283C3] before:content-[""] sm:p-6';
const toolbarCls =
  'flex flex-wrap items-end gap-3 rounded-[20px] border border-[#E3F0F7] bg-gradient-to-r from-[#F4F9FC]/90 via-white/85 to-[#F4F9FC]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_16px_36px_-26px_rgba(7,59,92,0.6)] backdrop-blur max-sm:flex-col max-sm:items-stretch [&>*]:max-sm:w-full [&_button]:max-sm:w-full';
const tableWrapCls =
  'max-w-full overflow-x-auto rounded-[20px] border border-slate-200 bg-white shadow-[0_24px_52px_-34px_rgba(6,47,73,0.65)] ring-1 ring-[#062F49]/10';
const chooseBtnCls =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-3.5 text-sm font-semibold text-[#073B5C] underline decoration-[#9CC6DE] underline-offset-4 ring-1 ring-[#C7DFEE] transition hover:bg-[#F4F9FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C]';

/** Badge trình bày cho giá trị phân loại/đơn vị/dạng bào chế thật;
 *  rỗng thì không hiện badge trống. */
function ValueBadge({ value, tone = 'ocean' }: { value: string; tone?: 'ocean' | 'accent' | 'slate' }) {
  if (!value) return null;
  const toneCls =
    tone === 'accent'
      ? 'bg-[#E3F0F7] text-[#073B5C] ring-[#9CC6DE]'
      : tone === 'slate'
        ? 'bg-slate-100 text-slate-800 ring-slate-300'
        : 'bg-[#F4F9FC] text-[#062F49] ring-[#C7DFEE]';
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 break-words rounded-full px-3 py-1.5 text-xs font-bold leading-snug shadow-sm ring-1 ring-inset before:h-1.5 before:w-1.5 before:shrink-0 before:rounded-full before:bg-current before:opacity-70 before:content-[""] ${toneCls}`}
    >
      {value}
    </span>
  );
}

function NoteIcon() {
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-600 to-amber-800 text-white shadow-[0_12px_24px_-12px_rgba(146,64,14,0.8)] ring-1 ring-amber-700/30"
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

function NullNote() {
  return (
    <p className="flex items-start gap-2.5 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50/90 px-4 py-3 text-sm leading-relaxed text-amber-900 shadow-sm">
      <NoteIcon />
      <span className="min-w-0">
        Hệ thống gốc không trả danh sách (bảng danh mục BHYT có thể chưa được nạp
        cho cơ sở này) — đây không phải kết quả rỗng đã xác nhận.
      </span>
    </p>
  );
}

/** dot-2413: [] thật cũng phải cảnh báo danh mục có thể chưa nạp,
 *  không hiện "0 dòng"/im lặng như rỗng đã xác nhận (verify389). */
function EmptyNote({ warning }: { warning: string | null }) {
  if (!warning) return null;
  return (
    <p className="flex items-start gap-2.5 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50/90 px-4 py-3 text-sm leading-relaxed text-amber-900 shadow-sm">
      <NoteIcon />
      <span className="min-w-0">{warning}</span>
    </p>
  );
}

// dot-2658 (X-21): preview là section landmark gắn tiêu đề,
// id riêng từng panel để nút Chọn aria-controls tới đúng panel.
function FillPreview({ fill, id }: { fill: Record<string, string>; id: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-[#F4F9FC]/80 to-white p-4 text-sm text-slate-700 shadow-sm ring-1 ring-slate-900/5">
      <p id={`${id}-title`} className="font-bold tracking-tight text-slate-900">
        Giá trị form gốc sẽ điền khi chọn dòng này:
      </p>
      <ul className="mt-1 grid gap-1 sm:grid-cols-2">
        {Object.entries(fill).map(([k, v]) => (
          <li key={k} className="min-w-0 break-words rounded-xl bg-white/80 px-3 py-2 ring-1 ring-[#E3F0F7]/80">
            <span className="font-mono text-xs font-semibold text-[#062F49]">{k}</span> = {v || '(rỗng)'}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MedicineBhytClient() {
  const [ybKeyword, setYbKeyword] = useState('');
  const [yb, setYb] = useState<CatalogResult<YbMedicineRow> | null>(null);
  const [ybSelected, setYbSelected] = useState<YbMedicineRow | null>(null);
  const [xnhKeyword, setXnhKeyword] = useState('');
  const [xnh, setXnh] = useState<CatalogResult<XnhMedicineRow> | null>(null);
  const [xnhSelected, setXnhSelected] = useState<XnhMedicineRow | null>(null);
  const [nameKeyword, setNameKeyword] = useState('');
  const [sfdlCode, setSfdlCode] = useState('');
  const [names, setNames] = useState<CatalogResult<YbNameRow> | null>(null);
  const [nameSelected, setNameSelected] = useState<YbNameRow | null>(null);
  const [coefficient, setCoefficient] = useState<number | null | undefined>(undefined);
  const [pfj, setPfj] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  // dot-2870 (review155 X-36): lỗi tải riêng từng panel cho nhãn
  // đếm — error/busy dùng chung cả hệ số nên không suy ra lỗi
  // tải của panel từ đó (mẫu tách loadError dot-2830); lỗi panel
  // khác/hệ số không biến nhãn panel này thành chưa xác định.
  const [panelErrors, setPanelErrors] = useState({ yb: '', xnh: '', name: '' });
  // dot-2628 (review110 X-21): từ khóa BHYT nông thôn mới bắt
  // buộc (fetchXnhMedicines ném lỗi khi rỗng) — gắn lỗi vào ô
  // (aria-invalid/aria-describedby + lỗi inline + focus, mẫu
  // BaseCrudClient dot-2614); các ô tra cứu còn lại tùy chọn.
  const [fieldError, setFieldError] = useState<{ id: string; message: string } | null>(null);
  function failField(id: string, message: string) {
    setError(message);
    setFieldError({ id, message });
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }
  const requestRef = useRef(0);
  // dot-2811 (review146 X-21): 4 nút Tra cứu/Tra hệ số
  // disabled={busy!==''} làm focus rơi BODY suốt chu kỳ tra,
  // tra xong không ai trả — run() ghi pending {nút gốc, panel}
  // theo key trước setBusy, armed gate theo chu kỳ busy thật,
  // chỉ trả khi focus đã rơi BODY (mẫu dot-2752/2758). Nhánh
  // failField từ khóa rỗng không qua run() nên không cướp focus.
  const pendingFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (busy !== '') {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else document.getElementById(target.fallbackId)?.focus();
    }
  }, [busy]);

  async function run(key: string, fn: () => Promise<void>) {
    pendingFocusRef.current = {
      id: `medicine-bhyt-${key}-search-btn`,
      fallbackId: `medicine-bhyt-${key}-panel`,
    };
    const token = ++requestRef.current;
    setBusy(key);
    setError('');
    if (key === 'yb' || key === 'xnh' || key === 'name') {
      setPanelErrors((prev) => ({ ...prev, [key]: '' }));
    }
    try {
      await fn();
    } catch (e) {
      if (requestRef.current === token) {
        setError(errText(e));
        if (key === 'yb' || key === 'xnh' || key === 'name') {
          setPanelErrors((prev) => ({ ...prev, [key]: errText(e) }));
        }
      }
    } finally {
      if (requestRef.current === token) setBusy('');
    }
  }

  // dot-2539: giá xem trước gõ comma vi-VN ('1.234,56') parse như
  // binder gốc thay Number() NaN mất preview; rác -> null.
  const pfjCanonical = pfj.trim() === '' ? null : parseViDecimalText(pfj);
  const pfjNumber = pfjCanonical === null ? null : Number(pfjCanonical);
  const preview =
    coefficient != null && pfjNumber !== null && Number.isFinite(pfjNumber) && pfjNumber >= 0
      ? retailPricePreview(pfjNumber, coefficient)
      : null;

  // dot-2661 (X-21, residual dot-2658): giá trị dẫn xuất đổi
  // theo phím ("Loại hiện tại" theo sfdlCode, giá xem trước
  // theo pfj) không gắn aria-live trực tiếp (đọc mỗi ký tự)
  // mà qua announcer sr-only debounce 600ms; bỏ lượt mount
  // đầu để không báo lúc mở trang.
  const [sfdlAnnouncement, setSfdlAnnouncement] = useState('');
  const sfdlFirstRef = useRef(true);
  useEffect(() => {
    if (sfdlFirstRef.current) {
      sfdlFirstRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setSfdlAnnouncement(`Loại hiện tại: ${lxLabelForSfdl(sfdlCode)}.`);
    }, 600);
    return () => clearTimeout(timer);
  }, [sfdlCode]);
  const [coefAnnouncement, setCoefAnnouncement] = useState('');
  const coefFirstRef = useRef(true);
  useEffect(() => {
    if (coefFirstRef.current) {
      coefFirstRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setCoefAnnouncement(
        coefficient === null
          ? 'Chưa cấu hình hệ số TradePricePlus trong từ điển hệ thống.'
          : coefficient != null
            ? `Hệ số hiện tại: ${formatViDecimalDisplay(coefficient)}${
                preview !== null
                  ? ` — giá bán lẻ xem trước: ${formatViDecimalDisplay(preview)}`
                  : ''
              }.`
            : '',
      );
    }, 600);
    return () => clearTimeout(timer);
  }, [coefficient, preview]);

  return (
    <section aria-labelledby="medicine-bhyt-heading" className="mt-6 min-w-0 space-y-5 rounded-[20px] border border-[#E3F0F7]/80 bg-gradient-to-b from-white to-slate-50/60 p-4 shadow-[0_20px_44px_-32px_rgba(6,47,73,0.6)] ring-1 ring-slate-900/5 sm:p-5">
      <div>
        <h2 id="medicine-bhyt-heading" className="text-lg font-extrabold tracking-tight text-slate-900">
          Tra cứu danh mục BHYT
        </h2>
        <p className="text-sm text-slate-600">
          Đúng các lớp nổi chọn BHYT của form gốc: thuốc BHYT và BHYT nông thôn
          mới cho form thuốc, tên hạng mục BHYT cho form hạng mục phí. Chọn một
          dòng để xem giá trị sẽ điền; panel chỉ đọc, không ghi dữ liệu và không
          đồng bộ BHYT bên ngoài.
        </p>
        {error ? (
          <p role="alert" className="mt-3 flex items-start gap-2.5 rounded-2xl border border-red-200 border-l-4 border-l-red-500 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-900 shadow-sm">
            <NoteIcon />
            <span className="min-w-0">{error}</span>
          </p>
        ) : null}
      </div>

      <div id="medicine-bhyt-yb-panel" tabIndex={-1} role="region" aria-labelledby="medicine-bhyt-yb-title" aria-busy={busy === 'yb'} className={panelCls}>
        <h3 id="medicine-bhyt-yb-title" className="flex flex-wrap items-center gap-2 text-base font-extrabold tracking-tight text-slate-900">Thuốc BHYT</h3>
        <div className={toolbarCls}>
          <input
            className={`${inputCls} max-w-md flex-1`}
            value={ybKeyword}
            onChange={(e) => setYbKeyword(e.target.value)}
            placeholder="Tên/mã BHYT/mã BHYT quốc gia/số đăng ký/nhà sản xuất"
            aria-label="Từ khóa thuốc BHYT"
          />
          <button
            type="button"
            id="medicine-bhyt-yb-search-btn"
            aria-controls="medicine-bhyt-yb-panel"
            className={btnCls}
            disabled={busy !== ''}
            onClick={() =>
              run('yb', async () => {
                setYbSelected(null);
                // dot-2651 X-36: xóa kết quả cũ trước khi tra từ
                // khóa mới — nhãn dòng/bảng lọc cũ không trình như
                // kết quả hiện tại lúc tra và khi tra lỗi.
                setYb(null);
                setYb(await fetchYbMedicines(browserFetch, ybKeyword));
              })
            }
          >
            {busy === 'yb' ? 'Đang tra…' : 'Tra cứu'}
          </button>
        </div>
        {yb?.nullResult ? <NullNote /> : null}
        <EmptyNote warning={catalogEmptyWarning(yb, 'danh mục thuốc BHYT')} />
        {/* dot-2870 (review155 X-36): nhãn đếm bền vững (mẫu
            dot-2830) — idle/loading/lỗi/nullResult chưa xác định
            thay vì mất nhãn, rỗng thật Tổng 0 cạnh EmptyNote;
            trần 200 + cắt hiển thị giữ nguyên. */}
        <p
          className={countPillCls}
          data-testid="medicine-bhyt-yb-count"
          aria-live="polite"
        >
          {pagedCountStateLabel({
            loading: busy === 'yb',
            error: panelErrors.yb,
            total: yb && !yb.nullResult ? yb.rows.length : null,
            unit: 'dòng',
            page: 1,
            totalPages: null,
            showPage: false,
          })}{' '}
          (hệ thống gốc trả tối đa 200 dòng đầu)
          {yb && !yb.nullResult && yb.rows.length > RENDER_CAP
            ? `, hiển thị ${RENDER_CAP} dòng đầu`
            : ''}
        </p>
        {yb && yb.rows.length > 0 ? (
          <div className={tableWrapCls} tabIndex={0} role="region" aria-label="Bảng Thuốc BHYT (cuộn ngang)">
            <table className="w-full min-w-[720px] text-sm">
              <caption className="sr-only">Thuốc BHYT</caption>
              <thead>
                <tr>
                  <th scope="col" className={thCls}>Tên</th>
                  <th scope="col" className={thCls}>Mã BHYT</th>
                  <th scope="col" className={thCls}>Quy cách</th>
                  <th scope="col" className={thCls}>Nhà sản xuất</th>
                  <th scope="col" className={thCls}>Số đăng ký</th>
                  <th scope="col" className={thCls}>Tính chất</th>
                  <th scope="col" className={thCls}>Giá trần BHYT</th>
                  <th scope="col" className={thCls}>Mã BHYT quốc gia</th>
                  <th scope="col" className={thCls}>Dạng bào chế</th>
                  <th scope="col" className={thCls}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {yb.rows.slice(0, RENDER_CAP).map((r, i) => (
                  <tr key={`${r.ybdm}-${r.gjybdm}-${i}`} className={`border-b border-slate-100 transition-colors odd:bg-white even:bg-[#F4F9FC]/60 hover:bg-[#F4F9FC]/90 ${ybSelected === r ? 'bg-[#E3F0F7]/70 shadow-[inset_4px_0_0_#0A4D73]' : ''}`}>
                    <td className={tdCls}>{r.ypmc}</td>
                    <td className={tdCls}>{r.ybdm}</td>
                    <td className={tdCls}>{r.gg}</td>
                    <td className={tdCls}>{r.ycmc}</td>
                    <td className={tdCls}>{r.pzwh}</td>
                    <td className={tdCls}><ValueBadge value={r.ypxz} tone="slate" /></td>
                    <td className={tdCls}>{r.ybdj ?? ''}</td>
                    <td className={tdCls}>{r.gjybdm}</td>
                    <td className={tdCls}><ValueBadge value={r.jxmc} /></td>
                    <td className={tdCls}>
                      <button
                        type="button"
                        className={chooseBtnCls}
                        aria-label={`Chọn thuốc BHYT ${r.ypmc} (${r.ybdm})`}
                        aria-pressed={ybSelected === r}
                        aria-controls={ybSelected === r ? 'medicine-bhyt-yb-fill-preview' : undefined}
                        onClick={() => setYbSelected(r)}
                      >
                        Chọn
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {/* dot-2658 (X-21): announcer thường trực từng panel. */}
        <p role="status" className="sr-only">
          {ybSelected
            ? `Đã chọn thuốc BHYT ${ybSelected.ypmc} (${ybSelected.ybdm}) — giá trị form gốc sẽ điền hiện bên dưới bảng.`
            : ''}
        </p>
        {ybSelected ? <FillPreview id="medicine-bhyt-yb-fill-preview" fill={ybMedicineFill(ybSelected)} /> : null}
      </div>

      <div id="medicine-bhyt-xnh-panel" tabIndex={-1} role="region" aria-labelledby="medicine-bhyt-xnh-title" aria-busy={busy === 'xnh'} className={panelCls}>
        <h3 id="medicine-bhyt-xnh-title" className="flex flex-wrap items-center gap-2 text-base font-extrabold tracking-tight text-slate-900">
          Thuốc BHYT nông thôn mới
        </h3>
        <div className={toolbarCls}>
          <div className="max-w-md flex-1">
            <input
              id="medicine-bhyt-xnh-keyword"
              className={`${inputCls} w-full`}
              value={xnhKeyword}
              onChange={(e) => {
                setXnhKeyword(e.target.value);
                setFieldError((prev) => (prev?.id === 'medicine-bhyt-xnh-keyword' ? null : prev));
              }}
              placeholder="Tên/mã BHYT nông thôn mới (bắt buộc nhập từ khóa)"
              aria-label="Từ khóa BHYT nông thôn mới"
              required
              aria-required="true"
              aria-invalid={fieldError?.id === 'medicine-bhyt-xnh-keyword' ? true : undefined}
              aria-describedby={fieldError?.id === 'medicine-bhyt-xnh-keyword' ? 'medicine-bhyt-xnh-keyword-error' : undefined}
            />
            {fieldError?.id === 'medicine-bhyt-xnh-keyword' ? (
              <span id="medicine-bhyt-xnh-keyword-error" className="mt-1.5 block rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-900">{fieldError.message}</span>
            ) : null}
          </div>
          <button
            type="button"
            id="medicine-bhyt-xnh-search-btn"
            aria-controls="medicine-bhyt-xnh-panel"
            className={btnCls}
            disabled={busy !== ''}
            onClick={() => {
              if (!xnhKeyword.trim()) {
                failField(
                  'medicine-bhyt-xnh-keyword',
                  'Vui lòng nhập từ khóa tra cứu BHYT nông thôn mới',
                );
                return;
              }
              setFieldError(null);
              void run('xnh', async () => {
                setXnhSelected(null);
                setXnh(null); // dot-2651 X-36: như panel thuốc BHYT
                setXnh(await fetchXnhMedicines(browserFetch, xnhKeyword));
              });
            }}
          >
            {busy === 'xnh' ? 'Đang tra…' : 'Tra cứu'}
          </button>
        </div>
        {xnh?.nullResult ? <NullNote /> : null}
        <EmptyNote
          warning={catalogEmptyWarning(xnh, 'danh mục BHYT nông thôn mới')}
        />
        {/* dot-2870 (review155 X-36): nhãn đếm bền vững như panel
            thuốc BHYT; cắt hiển thị RENDER_CAP giữ nguyên. */}
        <p
          className={countPillCls}
          data-testid="medicine-bhyt-xnh-count"
          aria-live="polite"
        >
          {pagedCountStateLabel({
            loading: busy === 'xnh',
            error: panelErrors.xnh,
            total: xnh && !xnh.nullResult ? xnh.rows.length : null,
            unit: 'dòng',
            page: 1,
            totalPages: null,
            showPage: false,
          })}
          {xnh && !xnh.nullResult && xnh.rows.length > RENDER_CAP
            ? `, hiển thị ${RENDER_CAP} dòng đầu`
            : ''}
        </p>
        {xnh && xnh.rows.length > 0 ? (
          <div className={tableWrapCls} tabIndex={0} role="region" aria-label="Bảng Thuốc BHYT nông thôn mới (cuộn ngang)">
            <table className="w-full min-w-[560px] text-sm">
              <caption className="sr-only">Thuốc BHYT nông thôn mới</caption>
              <thead>
                <tr>
                  <th scope="col" className={thCls}>Tên</th>
                  <th scope="col" className={thCls}>Mã BHYT nông thôn mới</th>
                  <th scope="col" className={thCls}>Dạng bào chế</th>
                  <th scope="col" className={thCls}>Thuốc cơ bản</th>
                  <th scope="col" className={thCls}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {xnh.rows.slice(0, RENDER_CAP).map((r, i) => (
                  <tr key={`${r.code}-${i}`} className={`border-b border-slate-100 transition-colors odd:bg-white even:bg-[#F4F9FC]/60 hover:bg-[#F4F9FC]/90 ${xnhSelected === r ? 'bg-[#E3F0F7]/70 shadow-[inset_4px_0_0_#0A4D73]' : ''}`}>
                    <td className={tdCls}>{r.name}</td>
                    <td className={tdCls}>{r.code}</td>
                    <td className={tdCls}><ValueBadge value={r.dosageForm} /></td>
                    <td className={tdCls}><ValueBadge value={r.isBase} tone="accent" /></td>
                    <td className={tdCls}>
                      <button
                        type="button"
                        className={chooseBtnCls}
                        aria-label={`Chọn thuốc ${r.name} (${r.code})`}
                        aria-pressed={xnhSelected === r}
                        aria-controls={xnhSelected === r ? 'medicine-bhyt-xnh-fill-preview' : undefined}
                        onClick={() => setXnhSelected(r)}
                      >
                        Chọn
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <p role="status" className="sr-only">
          {xnhSelected
            ? `Đã chọn thuốc BHYT nông thôn mới ${xnhSelected.name} (${xnhSelected.code}) — giá trị form gốc sẽ điền hiện bên dưới bảng.`
            : ''}
        </p>
        {xnhSelected ? (
          <FillPreview id="medicine-bhyt-xnh-fill-preview" fill={{ xnhybdm: xnhSelected.code }} />
        ) : null}
      </div>

      <div id="medicine-bhyt-name-panel" tabIndex={-1} role="region" aria-labelledby="medicine-bhyt-name-title" aria-busy={busy === 'name'} className={panelCls}>
        <h3 id="medicine-bhyt-name-title" className="flex flex-wrap items-center gap-2 text-base font-extrabold tracking-tight text-slate-900">
          Tên hạng mục BHYT (cho hạng mục phí)
        </h3>
        <div className={toolbarCls}>
          <input
            className={`${inputCls} max-w-md flex-1`}
            value={nameKeyword}
            onChange={(e) => setNameKeyword(e.target.value)}
            placeholder="Tên/mã BHYT/mã BHYT quốc gia hạng mục"
            aria-label="Từ khóa tên hạng mục BHYT"
          />
          <input
            className={`${inputCls} max-w-[220px]`}
            value={sfdlCode}
            onChange={(e) => setSfdlCode(e.target.value)}
            placeholder="Mã loại thu phí (sfdlCode)"
            aria-label="Mã loại thu phí"
          />
          <button
            type="button"
            id="medicine-bhyt-name-search-btn"
            aria-controls="medicine-bhyt-name-panel"
            className={btnCls}
            disabled={busy !== ''}
            onClick={() =>
              run('name', async () => {
                setNameSelected(null);
                setNames(null); // dot-2651 X-36: như panel thuốc BHYT
                setNames(await fetchYbNames(browserFetch, nameKeyword, sfdlCode));
              })
            }
          >
            {busy === 'name' ? 'Đang tra…' : 'Tra cứu'}
          </button>
        </div>
        <p className="text-sm text-slate-600">
          Loại hiện tại: {lxLabelForSfdl(sfdlCode)} (mã 126/00000015/00000016 là
          Vật tư, còn lại Hạng mục như hệ thống gốc). Hệ thống gốc trả tối đa 50
          dòng đầu.
        </p>
        <p role="status" className="sr-only">
          {sfdlAnnouncement}
        </p>
        {names?.nullResult ? <NullNote /> : null}
        <EmptyNote
          warning={catalogEmptyWarning(names, 'danh mục tên hạng mục BHYT')}
        />
        {/* dot-2870 (review155 X-36): nhãn đếm bền vững như panel
            thuốc BHYT; trần 50 giữ nguyên. */}
        <p
          className={countPillCls}
          data-testid="medicine-bhyt-name-count"
          aria-live="polite"
        >
          {pagedCountStateLabel({
            loading: busy === 'name',
            error: panelErrors.name,
            total: names && !names.nullResult ? names.rows.length : null,
            unit: 'dòng',
            page: 1,
            totalPages: null,
            showPage: false,
          })}{' '}
          (hệ thống gốc trả tối đa 50 dòng đầu)
        </p>
        {names && names.rows.length > 0 ? (
          <div className={tableWrapCls} tabIndex={0} role="region" aria-label="Bảng Tên hạng mục BHYT (cho hạng mục phí) (cuộn ngang)">
            <table className="w-full min-w-[720px] text-sm">
              <caption className="sr-only">Tên hạng mục BHYT (cho hạng mục phí)</caption>
              <thead>
                <tr>
                  <th scope="col" className={thCls}>Loại</th>
                  <th scope="col" className={thCls}>Tên hạng mục quốc gia</th>
                  <th scope="col" className={thCls}>Mã BHYT quốc gia</th>
                  <th scope="col" className={thCls}>Quy cách</th>
                  <th scope="col" className={thCls}>Đơn vị</th>
                  <th scope="col" className={thCls}>Giá trần BHYT</th>
                  <th scope="col" className={thCls}>Số đăng ký</th>
                  <th scope="col" className={thCls}>Nhà sản xuất</th>
                  <th scope="col" className={thCls}>Mã BHYT</th>
                  <th scope="col" className={thCls}>
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {names.rows.slice(0, RENDER_CAP).map((r) => (
                  <tr key={r.id} className={`border-b border-slate-100 transition-colors odd:bg-white even:bg-[#F4F9FC]/60 hover:bg-[#F4F9FC]/90 ${nameSelected === r ? 'bg-[#E3F0F7]/70 shadow-[inset_4px_0_0_#0A4D73]' : ''}`}>
                    <td className={tdCls}><ValueBadge value={r.lx} tone="accent" /></td>
                    <td className={tdCls}>{r.xmmc}</td>
                    <td className={tdCls}>{r.gjybdm}</td>
                    <td className={tdCls}>{r.gg}</td>
                    <td className={tdCls}><ValueBadge value={r.dw} /></td>
                    <td className={tdCls}>{r.ybxj ?? ''}</td>
                    <td className={tdCls}>{r.pzwh}</td>
                    <td className={tdCls}>{r.sccj}</td>
                    <td className={tdCls}>{r.dfybdm}</td>
                    <td className={tdCls}>
                      <button
                        type="button"
                        className={chooseBtnCls}
                        aria-label={`Chọn hạng mục ${r.xmmc} (${r.gjybdm})`}
                        aria-pressed={nameSelected === r}
                        aria-controls={nameSelected === r ? 'medicine-bhyt-name-fill-preview' : undefined}
                        onClick={() => setNameSelected(r)}
                      >
                        Chọn
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <p role="status" className="sr-only">
          {nameSelected
            ? `Đã chọn hạng mục BHYT ${nameSelected.xmmc} (${nameSelected.gjybdm}) — giá trị form gốc sẽ điền hiện bên dưới bảng.`
            : ''}
        </p>
        {nameSelected ? <FillPreview id="medicine-bhyt-name-fill-preview" fill={ybNameFill(nameSelected)} /> : null}
      </div>

      <div id="medicine-bhyt-coef-panel" tabIndex={-1} role="region" aria-labelledby="medicine-bhyt-coef-title" aria-busy={busy === 'coef'} className={panelCls}>
        <h3 id="medicine-bhyt-coef-title" className="flex flex-wrap items-center gap-2 text-base font-extrabold tracking-tight text-slate-900">
          Hệ số giá bán lẻ (TradePricePlus)
        </h3>
        <p className="text-sm text-slate-600">
          Tra hệ số cấu hình trong từ điển hệ thống và xem trước giá bán lẻ =
          giá bán buôn × hệ số. Form gốc đã bỏ tự động sửa giá bán lẻ nên panel
          không tự sửa giá bán lẻ của form thuốc.
        </p>
        <div className={toolbarCls}>
          <button
            type="button"
            id="medicine-bhyt-coef-search-btn"
            aria-controls="medicine-bhyt-coef-panel"
            className={btnCls}
            disabled={busy !== ''}
            onClick={() =>
              run('coef', async () => {
                setCoefficient(await fetchTradePricePlus(browserFetch));
              })
            }
          >
            {busy === 'coef' ? 'Đang tra…' : 'Tra hệ số'}
          </button>
          <label className="text-sm text-slate-700">
            Giá bán buôn xem trước
            <input
              className={`${inputCls} mt-1 max-w-[200px]`}
              value={pfj}
              onChange={(e) => setPfj(e.target.value)}
              inputMode="decimal"
              placeholder="Ví dụ 10.000"
            />
          </label>
        </div>
        {coefficient === null ? (
          <p className="flex items-start gap-2.5 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50/90 px-4 py-3 text-sm leading-relaxed text-amber-900 shadow-sm">
            <NoteIcon />
            <span className="min-w-0">Chưa cấu hình hệ số TradePricePlus trong từ điển hệ thống.</span>
          </p>
        ) : null}
        {coefficient != null ? (
          <p className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full bg-[#073B5C] px-3.5 py-1.5 text-sm font-semibold text-[#F4F9FC] shadow-sm ring-1 ring-[#062F49]/30">
            Hệ số hiện tại: {formatViDecimalDisplay(coefficient)}
            {preview !== null
              ? ` — giá bán lẻ xem trước: ${formatViDecimalDisplay(preview)}`
              : ''}
          </p>
        ) : null}
        <p role="status" className="sr-only">
          {coefAnnouncement}
        </p>
      </div>
    </section>
  );
}
