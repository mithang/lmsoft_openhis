'use client';

import { bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useEffect, useRef, useState } from 'react';
import { dedupeRows, lookupQuerySets, normalizeLookupCode, type Row } from '@/lib/patient-lookup';
import {
  buildVisitChoices,
  distinctMzhs,
  registrationCallsForMzhs,
  registrationRowsForMzh,
  type KioskVisitChoice,
} from '@/lib/kiosk-derive';
import {
  MASK_RULE_NOTE,
  maskPatientName,
  normalizeScannedCode,
} from '@/lib/kiosk';
import { formatCountValue } from '@/lib/booking-esb';
import { formatDateTimeVi, formatTextValue } from '@/lib/money';
import { deptLabel, type QueueRow } from '@/lib/queue-board';
import { QueueTicketButton } from './QueueTicketButton';
import { PrintButton, PrintFooter, PrintHeader } from './PrintButton';

/**
 * Tra cứu kiosk #22 — đặt trên cổng tra cứu #2 (không sửa PatientLookup).
 *
 * Nhập mã 3 cách (đều điền vào CÙNG 1 ô rồi chạy tra cứu #2):
 * (a) gõ tay kh/mzh/zyh; (b) máy quét mã vạch dạng keyboard-wedge — máy quét
 *     gõ nhanh mã + Enter như bàn phím thường nên submit form như thường
 *     (không cần code riêng, chỉ cần ô input autofocus + form onSubmit);
 * (c) quét bằng camera trình duyệt: BarcodeDetector (Chrome/Edge) + getUserMedia
 *     — mã đọc được điền thẳng vào ô rồi tự chạy tra cứu.
 * Trạng thái camera luôn rõ ràng: chưa hỗ trợ (vd Firefox không có
 * BarcodeDetector) / đang quét / từ chối quyền (hướng dẫn bật lại quyền +
 * gõ tay thay thế) / không đọc được mã (ánh sáng, thử lại).
 *
 * Tra cứu gọi đúng lookupQuerySets(code) — 13 lần gọi /api/sett/* đã wire
 * của #2, KHÔNG endpoint mới, KHÔNG endpoint ghi. Trên màn hình công khai
 * CHỈ hiện khối đăng ký chờ khám (queno, khoa, bác sĩ, giờ đăng ký) với tên
 * đã che; các khối còn lại (hồ sơ đăng ký, đơn hàng, nội trú, xét nghiệm)
 * KHÔNG hiện chi tiết — chỉ dòng "Chi tiết hồ sơ xem tại quầy lễ tân".
 * Lý do riêng tư: màn hình kiosk ở sảnh là màn hình công khai, ai đi ngang
 * cũng nhìn thấy — chỉ hiện đúng phần bệnh nhân cần để biết số chờ của mình.
 * Không có chế độ "xem tất cả" — kiosk không bao giờ lộ danh sách BN chung.
 *
 * SUY SỐ KHÁM TỪ SỐ THẺ (dot-33, quyết user 2026-12-12 ~16:53 ICT):
 * OutPatientRegistrationQuery với q là số thẻ (kh) KHÔNG khớp ca chờ — proc
 * chỉ LIKE theo tên/mzh/py/blh nên q=10000 trả 0 dòng dù ca chờ
 * mzh 2410120860003 đúng là của kh 10000 (probe live dot-31). Khi đăng ký
 * trả rỗng mà reg-record (đã gọi trong fan-out #2) có dòng, kiosk tự gọi
 * registration theo từng mzh rồi hiện danh sách lần khám (ngày/giờ, khoa,
 * mzh) để bệnh nhân chọn — chọn xong hiện đăng ký của mzh đó. Không có
 * lần khám nào thì hiện trống trung thực. Nhập mzh trực tiếp vẫn khớp ngay
 * như trước, không qua bước suy ra.
 */

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => {
      detect(source: ImageBitmapSource): Promise<Array<{ rawValue: string }>>;
    };
  }
}

type CameraStatus = 'idle' | 'unsupported' | 'scanning' | 'denied' | 'no-code' | 'error';

const CAMERA_STATUS_TEXT: Record<CameraStatus, string> = {
  idle: 'Chưa quét bằng máy ảnh — bấm “Quét bằng máy ảnh” để mở máy ảnh, hoặc gõ mã / dùng máy quét mã vạch.',
  unsupported:
    'Trình duyệt này không hỗ trợ quét mã bằng máy ảnh (ví dụ Firefox). Hãy gõ mã bằng tay hoặc dùng máy quét mã vạch.',
  scanning: 'Đang quét — đưa mã vạch/QR trên thẻ khám vào khung máy ảnh, giữ yên và đủ sáng.',
  denied:
    'Trình duyệt đã từ chối quyền máy ảnh — bấm biểu tượng ổ khóa/máy ảnh trên thanh địa chỉ để bật lại quyền, hoặc gõ mã bằng tay thay thế.',
  'no-code':
    'Chưa đọc được mã — kiểm tra ánh sáng, lau ống kính, đưa mã lại gần hơn rồi thử lại, hoặc gõ mã bằng tay.',
  error: 'Không mở được máy ảnh — kiểm tra máy ảnh có đang bị ứng dụng khác dùng không, hoặc gõ mã bằng tay.',
};

// dot-1796: envelope unknown that (ok/note/error runtime la khong con
// type noi doi boolean/string; consumer guard Array.isArray + bff*Text).
async function fetchJson(url: string): Promise<{ ok?: unknown; data?: unknown; note?: unknown; error?: unknown }> {
  const res = await fetch(url);
  return (bffObject(await res.json().catch(() => null)) ?? { ok: false }) as { ok?: unknown; data?: unknown; note?: unknown; error?: unknown };
}

export function KioskLookup() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registrationRows, setRegistrationRows] = useState<QueueRow[] | null>(null);
  const [searchedCode, setSearchedCode] = useState<string | null>(null);
  // Suy mzh từ kh (dot-33): danh sách lần khám để bệnh nhân chọn + mã gốc đã nhập.
  const [visitChoices, setVisitChoices] = useState<KioskVisitChoice[] | null>(null);
  const [derivedFromCode, setDerivedFromCode] = useState<string | null>(null);
  const [selectedVisitMzh, setSelectedVisitMzh] = useState<string | null>(null);
  const [phase2Registrations, setPhase2Registrations] = useState<Row[]>([]);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraSupported, setCameraSupported] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const scanStartRef = useRef<number>(0);
  const noCodeShownRef = useRef(false);
  const seqRef = useRef(0); // dot-1683: quét camera khi tra tay đang chạy (nút camera không disabled theo loading) -> kết quả mã cũ ghi đè
  const cameraSeqRef = useRef(0); // dot-1683: bấm Dừng/unmount khi getUserMedia đang chờ -> stream về sau vẫn bật camera

  // Phát hiện BarcodeDetector sau khi mount (tránh lệch SSR).
  useEffect(() => {
    setCameraSupported(typeof window !== 'undefined' && 'BarcodeDetector' in window);
  }, []);

  useEffect(() => {
    if (cameraSupported === false) setCameraStatus('unsupported');
  }, [cameraSupported]);

  // Dọn camera khi unmount (kiosk reset về màn hình chào cũng unmount trang này).
  useEffect(
    () => () => {
      stopCamera();
    },
    [],
  );

  function stopCamera() {
    cameraSeqRef.current++;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  /** Chạy 1 lần gọi BFF đã wire, trả dòng (rỗng thật khi 40004) + cờ lỗi mạng/BFF. */
  async function fetchCallRows(call: { section: string; url: string }) {
    try {
      const json = await fetchJson(call.url);
      if (json.ok === true && Array.isArray(json.data))
        return { section: call.section, rows: bffObjectRows<Row>(json.data), failed: false };
      if (
        json.ok === true &&
        Array.isArray(bffObject(json.data)?.list) // dot-1801: bffObject thay cast list
      ) {
        return { section: call.section, rows: bffObjectRows<Row>(bffObject(json.data)?.list), failed: false };
      }
      return { section: call.section, rows: [] as Row[], failed: false };
    } catch {
      return { section: call.section, rows: [] as Row[], failed: true };
    }
  }

  /**
   * Chạy tra cứu mới cho 1 mã — fan-out 13 lần gọi BFF của #2, chỉ giữ khối
   * đăng ký chờ khám. Nếu registration rỗng mà reg-record có dòng (vd nhập
   * số thẻ kh — proc q không khớp theo kh) thì tự suy mzh từ reg-record
   * (dot-33): gọi registration theo từng mzh rồi hiện danh sách lần khám
   * để bệnh nhân chọn. Không có lần khám nào thì trống trung thực.
   */
  async function runLookup(c: string) {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setRegistrationRows(null);
    setSearchedCode(null);
    setVisitChoices(null);
    setDerivedFromCode(null);
    setSelectedVisitMzh(null);
    setPhase2Registrations([]);
    try {
      const results = await Promise.all(lookupQuerySets(c).map(fetchCallRows));
      if (seq !== seqRef.current) return;
      const regParts = results.filter((r) => r.section === 'registration');
      if (regParts.every((r) => r.failed)) {
        setError('Không kết nối được máy chủ, vui lòng thử lại');
        return;
      }
      const regRows = dedupeRows(regParts.flatMap((p) => p.rows)) as QueueRow[];
      if (regRows.length > 0) {
        setRegistrationRows(regRows);
        setSearchedCode(c);
        return;
      }
      // Registration rỗng — suy mzh từ reg-record đã gọi trong fan-out.
      const recordRows = dedupeRows(
        results.filter((r) => r.section === 'reg-record').flatMap((p) => p.rows),
      );
      if (recordRows.length === 0) {
        setRegistrationRows([]);
        setSearchedCode(c);
        return;
      }
      const mzhs = distinctMzhs(recordRows);
      const phase2 = await Promise.all(registrationCallsForMzhs(mzhs).map(fetchCallRows));
      if (seq !== seqRef.current) return;
      if (mzhs.length > 0 && phase2.length > 0 && phase2.every((r) => r.failed)) {
        setError('Không kết nối được máy chủ, vui lòng thử lại');
        return;
      }
      const phase2Rows = dedupeRows(phase2.flatMap((p) => p.rows));
      const choices = buildVisitChoices(recordRows, phase2Rows);
      if (choices.length === 0) {
        setRegistrationRows([]);
        setSearchedCode(c);
        return;
      }
      setPhase2Registrations(phase2Rows);
      setVisitChoices(choices);
      setDerivedFromCode(c);
      setSearchedCode(c);
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  /** Bệnh nhân chọn 1 lần khám trong danh sách đã suy ra — hiện đăng ký của mzh đó. */
  function chooseVisit(mzh: string) {
    const rows = dedupeRows(registrationRowsForMzh(phase2Registrations, mzh)) as QueueRow[];
    setSelectedVisitMzh(mzh);
    setRegistrationRows(rows);
    setSearchedCode(mzh);
  }

  /** Quay lại danh sách lần khám đã suy ra (chọn lần khác). */
  function backToChoices() {
    setSelectedVisitMzh(null);
    setRegistrationRows(null);
    setSearchedCode(derivedFromCode);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const c = normalizeLookupCode(code);
    if (!c) {
      ++seqRef.current; // dot-1692: tra cũ không ghi đè lỗi nhập mã, loading không kẹt
      setLoading(false);
      setError('Nhập mã thẻ, số khám bệnh hoặc số nhập viện để tra cứu.');
      return;
    }
    stopCamera();
    setCameraStatus(cameraSupported === false ? 'unsupported' : 'idle');
    await runLookup(c);
  }

  async function startCameraScan() {
    if (typeof window === 'undefined' || !window.BarcodeDetector) {
      setCameraStatus('unsupported');
      return;
    }
    stopCamera(); // dot-1692 steer verify dot-1683: stream no-code cũ không mồ côi khi quét lại
    setCameraStatus('scanning');
    noCodeShownRef.current = false;
    const cameraSeq = ++cameraSeqRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (cameraSeq !== cameraSeqRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        setCameraStatus('error');
        return;
      }
      video.srcObject = stream;
      await video.play();
      if (cameraSeq !== cameraSeqRef.current) {
        // dot-1712: Dừng rồi quét lại đúng lúc play() đang chờ — gọi hàm
        // dừng toàn cục ở đây tăng token lần nữa + stop stream/cancel raf
        // của lần quét MỚI (status vẫn scanning mà stream đã chết). Chỉ
        // stop track của chính stream cũ này, như nhánh getUserMedia về
        // muộn ở trên; không đụng stream/token của lần mới.
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      scanStartRef.current = Date.now();
      const detector = new window.BarcodeDetector({
        formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'ean_8', 'upc_a', 'upc_e'],
      });
      const tick = async () => {
        if (!streamRef.current || cameraSeq !== cameraSeqRef.current) return;
        try {
          const codes = await detector.detect(video);
          if (cameraSeq !== cameraSeqRef.current) return; // dot-1692: Dừng/quét lại lúc detect chờ -> mã cũ không giết lần quét mới
          const first = codes[0]?.rawValue;
          if (first) {
            const scanned = normalizeScannedCode(first);
            if (scanned) {
              stopCamera();
              setCameraStatus('idle');
              setCode(scanned);
              await runLookup(scanned);
              return;
            }
          }
        } catch {
          // 1 frame lỗi thì bỏ qua, quét tiếp frame sau.
        }
        // dot-1700 (steer verify dot-1692): detect reject sau khi Dừng/quét
        // lại rơi xuống đây (guard sau await chỉ ở nhánh resolve) — token
        // cũ thì dừng hẳn, không set no-code đè idle/scanning mới, không
        // schedule raf mồ côi.
        if (cameraSeq !== cameraSeqRef.current) return;
        // Quét hơn 20 giây chưa đọc được mã: hiện gợi ý ánh sáng, vẫn quét tiếp.
        if (!noCodeShownRef.current && Date.now() - scanStartRef.current > 20_000) {
          noCodeShownRef.current = true;
          setCameraStatus('no-code');
        }
        rafRef.current = requestAnimationFrame(() => void tick());
      };
      rafRef.current = requestAnimationFrame(() => void tick());
    } catch (err) {
      if (cameraSeq !== cameraSeqRef.current) return;
      stopCamera();
      if (err instanceof DOMException && err.name === 'NotAllowedError') setCameraStatus('denied');
      else setCameraStatus('error');
    }
  }

  function stopCameraScan() {
    stopCamera();
    setCameraStatus(cameraSupported === false ? 'unsupported' : 'idle');
  }

  return (
    <div data-testid="kiosk-lookup">
      <form
        onSubmit={onSubmit}
        role="search"
        className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4 sm:p-6"
      >
        <p className="text-base text-slate-600">
          Quét hoặc gõ mã thẻ, số khám bệnh hoặc số nhập viện để xem số thứ tự chờ khám của bạn.
          Máy quét mã vạch dạng keyboard-wedge: quét mã rồi Enter để tra cứu (máy quét gõ nhanh + Enter như bàn phím
          thường). {MASK_RULE_NOTE}
        </p>
        <label className="flex flex-col gap-2 text-lg font-medium text-slate-800">
          Mã thẻ / số khám bệnh / số nhập viện
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Ví dụ: 10000 (số thẻ)"
            autoFocus
            inputMode="text"
            autoComplete="off"
            aria-label="Mã thẻ, số khám bệnh hoặc số nhập viện"
            data-testid="kiosk-code-input"
            className="min-h-[64px] min-w-0 rounded-md border border-slate-300 px-4 text-2xl outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            data-testid="kiosk-lookup-submit"
            className="min-h-[64px] rounded-md bg-teal-700 px-8 text-xl font-semibold text-white disabled:opacity-50"
          >
            {loading ? 'Đang tra cứu…' : 'Tra cứu'}
          </button>
          {cameraStatus === 'scanning' ? (
            <button
              type="button"
              onClick={stopCameraScan}
              data-testid="kiosk-camera-stop"
              className="min-h-[64px] rounded-md border border-slate-300 px-5 text-lg font-semibold text-slate-800"
            >
              Dừng quét camera
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startCameraScan()}
              disabled={cameraSupported === false}
              data-testid="kiosk-camera-start"
              className="min-h-[64px] rounded-md border border-teal-700 px-5 text-lg font-semibold text-teal-800 disabled:opacity-50"
            >
              Quét bằng camera
            </button>
          )}
        </div>
        <p data-testid="kiosk-camera-status" role="status" className="text-base text-slate-600">
          {CAMERA_STATUS_TEXT[cameraStatus]}
        </p>
        {cameraStatus === 'scanning' ? (
          <video
            ref={videoRef}
            data-testid="kiosk-camera-video"
            className="aspect-video w-full rounded-md border border-slate-300 bg-black"
            playsInline
            muted
          />
        ) : null}
      </form>

      {error ? (
        <div data-testid="kiosk-lookup-error" role="alert" className="mt-4 rounded-md border border-red-300 bg-red-50 p-4">
          <p className="font-semibold text-red-800">Chưa tra cứu được</p>
          <p className="mt-1 text-sm text-red-700">{error}</p>
        </div>
      ) : null}

      {loading ? (
        <p data-testid="kiosk-lookup-loading" role="status" className="mt-4 text-base text-slate-600">
          Đang tra cứu qua Sett.API…
        </p>
      ) : null}

      {visitChoices !== null && selectedVisitMzh === null && derivedFromCode ? (
        <div data-testid="kiosk-visit-picker" aria-live="polite" className="no-print mt-4">
          <h2 className="text-xl font-bold text-slate-900">Chọn lần khám của bạn</h2>
          <p className="mt-1 text-base text-slate-600">
            Không tìm thấy ca chờ khớp trực tiếp mã{' '}
            <strong className="text-slate-900">{derivedFromCode}</strong> — tìm thấy {visitChoices.length} lần khám
            của mã này trong hồ sơ đăng ký (dữ liệu thật từ Sett.API). Chọn 1 lần khám để xem số thứ tự chờ khám
            của lần đó.
          </p>
          <ul className="mt-3 flex flex-col gap-3">
            {visitChoices.map((v, i) => (
              <li key={`${v.mzh}-${i}`}> {/* dot-1849: trung mzh khong trung React key (chooseVisit/data-mzh giu) */}
                <button
                  type="button"
                  onClick={() => chooseVisit(v.mzh)}
                  data-testid="kiosk-visit-choice"
                  data-mzh={v.mzh}
                  className="flex w-full min-h-[64px] flex-col items-start gap-1 rounded-md border border-slate-300 bg-white px-4 py-3 text-left hover:border-teal-700 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <span className="text-lg font-bold text-slate-900">
                    {formatDateTimeVi(v.visitDate)}
                    {v.queno !== null ? ` · Số chờ ${formatCountValue(v.queno)}` : ''}
                  </span>
                  <span className="break-words text-base text-slate-700">
                    {v.ksmc ?? 'Chưa phân khoa'} · Số khám: {v.mzh}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-base text-slate-600">
            Không thấy lần khám của mình? Kiểm tra lại mã đã nhập, hoặc hỏi quầy lễ tân.
          </p>
        </div>
      ) : null}

      {registrationRows !== null && searchedCode ? (
        <div data-testid="kiosk-lookup-result" aria-live="polite" className="mt-4">
          <PrintHeader title="Kiosk — Số thứ tự chờ khám" />
          <h2 className="text-xl font-bold text-slate-900">Số thứ tự chờ khám</h2>
          <p className="mt-1 text-base text-slate-600">
            Kết quả cho mã <strong className="text-slate-900">{searchedCode}</strong> — chỉ hiện khối đăng ký chờ
            khám trên màn hình công khai này.
          </p>
          {/* In / Lưu PDF — tính năng #42 (dot-37, mẫu #18): in phiếu lần khám
              đã chọn (kết quả suy ra hoặc khớp trực tiếp), nối với nút
              "In phiếu số chờ" đã có trên từng dòng — nút này in toàn
              bộ kết quả đang hiển thị, nút phiếu in phiếu gọn từng ca. Chỉ
              bật khi có ca chờ thật; rỗng thì disabled, không in trang trắng.
              KHÔNG có Xuất CSV trên màn hình kiosk công khai (tên bệnh nhân
              trong file tải về là rủi ro riêng tư). */}
          <PrintButton hasData={registrationRows.length > 0} loading={loading} testId="kiosk-print-button" />
          {selectedVisitMzh ? (
            <button
              type="button"
              onClick={backToChoices}
              data-testid="kiosk-back-to-visits"
              className="mt-3 min-h-[48px] rounded-md border border-teal-700 px-5 text-base font-semibold text-teal-800"
            >
              Chọn lần khám khác
            </button>
          ) : null}
          {registrationRows.length === 0 ? (
            <div data-testid="kiosk-lookup-empty" role="status" className="mt-3 rounded-md border border-slate-200 bg-white p-4">
              {selectedVisitMzh ? (
                <>
                  <p className="font-semibold text-slate-900">Lần khám này hiện không có ca chờ khám</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Lần khám {selectedVisitMzh} không có ca chờ khớp — có thể lần khám đã kết thúc hoặc chưa tới
                    lượt đăng ký. Chọn lần khám khác, hoặc hỏi quầy lễ tân.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-slate-900">Không có ca chờ khám khớp mã này</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Không tìm thấy lần khám nào khớp mã này — kiểm tra lại mã đã nhập, hoặc hỏi quầy lễ tân. Chi
                    tiết hồ sơ xem tại quầy lễ tân.
                  </p>
                </>
              )}
            </div>
          ) : (
            <ul className="mt-3 flex flex-col gap-4">
              {registrationRows.map((r, i) => (
                <li
                  key={`${r.mzh ?? ''}|${r.queno ?? ''}-${i}`} /* dot-1839: cung mzh+queno khong trung key (i truoc chi khi queno null) */
                  data-testid="kiosk-registration-row"
                  className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-4 sm:p-5"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <span className="w-16 shrink-0 text-center text-6xl font-bold leading-none text-teal-800">
                      <span className="sr-only">Số thứ tự: </span>
                      {formatCountValue(r.queno)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-2xl font-bold text-slate-900">
                        {maskPatientName(typeof r.brxm === 'string' ? r.brxm : null)}
                      </span>
                      <span className="mt-1 block break-words text-lg text-slate-700">
                        {/* dot-1915: dong tho cast thang chua trim upstream — ksmc
                            toan khoang trang truoc day khong roi ve 'Chua phan khoa'
                            (?? chi bat null), ysxm/mzh dem trang hien thua, object
                            runtime crash render; dung deptLabel/formatTextValue
                            nhu CashierDesk/QueueBoard anh em (trim dot-1909). */}
                        {deptLabel(r.ksmc)}
                        {formatTextValue(r.ysxm) !== '—' ? ` · BS ${formatTextValue(r.ysxm)}` : ''}
                      </span>
                      <span className="mt-1 block break-words text-base text-slate-600">
                        Giờ đăng ký: {formatDateTimeVi(typeof r.ghsj === 'string' ? r.ghsj : null)}
                        {formatTextValue(r.mzh) !== '—' ? ` · Số khám: ${formatTextValue(r.mzh)}` : ''}
                      </span>
                    </span>
                  </div>
                  <div>
                    <QueueTicketButton
                      ticket={{
                        queno: r.queno,
                        ksmc: r.ksmc,
                        ysxm: r.ysxm,
                        ghsj: r.ghsj,
                        code: searchedCode,
                      }}
                      testId="queue-ticket-button"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 rounded-md border border-slate-200 bg-white p-4 text-base text-slate-600">
            Chi tiết hồ sơ xem tại quầy lễ tân — kiosk chỉ hiện số thứ tự chờ khám, không hiện hồ sơ đăng ký, đơn
            hàng, nội trú hay xét nghiệm trên màn hình công khai.
          </p>
          <PrintFooter />
        </div>
      ) : null}
    </div>
  );
}
