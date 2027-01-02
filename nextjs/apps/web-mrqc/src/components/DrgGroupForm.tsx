'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useRef, useState } from 'react';
import { trimmedCode, uniqueRowKey } from '@/lib/code-match';

/**
 * Form tra cứu nhóm DRG (dot-86 #90) — client component.
 * Gọi BFF GET /api/qc/nhom-drg (?zyh= / ?batch=1). Đủ 4 trạng thái:
 * loading / empty (chưa tra cứu + không tìm thấy hồ sơ) / error / success.
 * Không nút thêm/sửa/xóa (chỉ đọc). Status/messages của engine hiển thị
 * nguyên văn tiếng Trung — UI chỉ chú thích, không dịch nghĩa mã.
 * dot-1599: bỏ khẳng định tĩnh hồ sơ mẫu duy nhất (giữ số điền sẵn 01000,
 * việc bỏ mặc định chờ parent quyết), kết quả/lỗi gắn số hồ sơ đã gửi và
 * ghi rõ khi ô nhập đã đổi chưa tra lại, batch/messages/mã rỗng hiện rõ
 * thay vì bảng/danh sách trống. dot-1616: race guard tra một hồ sơ + hàng
 * loạt (Enter khi đang tải không ghi đè), body rỗng/không JSON là lỗi.
 */

interface GroupResult {
  Index: string;
  status: string;
  mdc: string;
  adrg: string;
  drg: string;
  messages: string[];
  isVendorExample?: boolean;
}

interface SingleResponse {
  ok: boolean;
  error?: string;
  zyh?: string;
  input?: { gender: string; age: number; dept: string; inHospitalTime: number; zdList: string[] };
  result?: GroupResult;
}

interface BatchResponse {
  ok: boolean;
  error?: string;
  results?: GroupResult[];
}

type Phase = 'idle' | 'loading' | 'error' | 'not-found' | 'success';

// MRQC r16 S2: bảng hàng loạt — trạng thái/mã rỗng hiện '—' (có chú
// thích trên bảng) thay ô trống, như thẻ tra một hồ sơ ở GroupCodes.
// MRQC r62 S2: qua nameLabel — trim đệm, rỗng hiện fallback tiếng
// Việt có dấu theo từng ô thay "—" trần, mã lạ giữ nguyên đã trim.
// MRQC r73 S2 (residual vòng 71): gạch trần "-"/" — " cũng là
// placeholder chưa có dữ liệu như rỗng — trước đây nameLabel/show
// chỉ chặn rỗng nên gạch trần hiện nguyên ở ô trạng thái/mã/giới
// tính/khoa/chẩn đoán thay fallback có dấu.
function nameLabel(v: unknown, fallback: string): string {
  // MRQC r75 S2: sai kiểu thành fallback như kiểm typeof cũ ở
  // thông điệp máy chủ; gạch trần cũng lùi fallback (vòng 73).
  const text = typeof v === 'string' ? v.trim() : '';
  return text === '' || text === '—' || text === '-' ? fallback : text;
}

function statusNote(status: string): string {
  // MRQC r40 S2: trạng thái rỗng hiện "—" qua cellText — chú
  // thích không được nói bộ xử lý đã trả trạng thái nguyên văn.
  // MRQC r73 S2: trạng thái gạch trần cũng là không trả trạng thái.
  if (nameLabel(status, '') === '') return 'Bộ xử lý không trả trạng thái cho hồ sơ này.';
  if (status.trim() === '分组成功') return 'Bộ xử lý báo nhóm thành công.';
  if (status.trim() === '无法入组') return 'Bộ xử lý báo hồ sơ không vào được nhóm nào (không phải lỗi hệ thống).';
  return 'Trạng thái do bộ xử lý trả (nguyên văn, chưa dịch).';
}

function GroupCodes({ result }: { result: GroupResult }) {
  // MRQC r62 S2: mã đệm trim, rỗng hiện fallback có dấu thay
  // dấu gạch trần; mã lạ giữ nguyên mã đã trim. MRQC r73 S2:
  // mã gạch trần "-"/" — " cũng lùi fallback như rỗng.
  const show = (v: string) => nameLabel(v, '(bộ xử lý không trả mã)');
  return (
    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3" data-testid="drg-codes">
      {(
        [
          ['MDC', result.mdc],
          ['ADRG', result.adrg],
          ['DRG', result.drg],
        ] as const
      ).map(([label, value]) => (
        <div key={label} className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-4 text-center">
          <div className="text-sm font-medium uppercase tracking-wide text-slate-500">{label}</div>
          <div className="mt-1 break-all text-2xl font-bold text-slate-900" data-testid={`drg-${label.toLowerCase()}`}>
            {show(value)}
          </div>
        </div>
      ))}
    </div>
  );
}

// MRQC r51 S2: ô số đầu vào (Tuổi/Số ngày nội trú) — guard client
// chỉ kiểm zdList nên số thiếu/sai kiểu trước đây thành ô trống
// hoặc "NaN"; số hữu hạn giữ nguyên, còn lại fallback tiếng Việt.
function numText(v: unknown, fallback: string): string {
  return typeof v === 'number' && Number.isFinite(v) ? String(v) : fallback;
}

function EngineMessages({ messages, label }: { messages: string[]; label?: string }) {
  return (
    <div className="mt-4">
      <h3 className="break-words [overflow-wrap:anywhere] text-sm font-semibold text-slate-900">
        Thông điệp của bộ máy phân nhóm (nguyên văn){label ? ` — ${label}` : ''}
      </h3>
      {messages.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">Bộ máy phân nhóm không trả thông điệp nào cho hồ sơ này.</p>
      ) : (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700" data-testid="drg-messages">
          {messages.map((m, i) => (
            // MRQC r39 S2: thông điệp rỗng/toàn khoảng trắng (schema
            // BFF z.array(z.string()) vẫn cho qua) trước đây thành
            // bullet trống; hiện fallback tiếng Việt, thông điệp
            // thật giữ nguyên văn. MRQC r73 S2: thông điệp gạch
            // trần "-"/" — " cũng là thông điệp trống.
            <li key={i} className="break-words [overflow-wrap:anywhere]">{nameLabel(typeof m === 'string' ? m : '', '') !== '' ? m : '— (thông điệp trống)'}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function DrgGroupForm() {
  const [zyh, setZyh] = useState('01000');
  // MRQC r7 S3: chỉ để trống số hồ sơ mới đánh dấu ô sai; lỗi không
  // tìm thấy/máy chủ không phải lỗi nhập nên không gắn aria-invalid.
  const [zyhInvalid, setZyhInvalid] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const [single, setSingle] = useState<SingleResponse | null>(null);
  const [batch, setBatch] = useState<BatchResponse | null>(null);
  const [submittedZyh, setSubmittedZyh] = useState('');
  const [batchPhase, setBatchPhase] = useState<Phase>('idle');
  const [batchError, setBatchError] = useState('');
  const singleSeqRef = useRef(0);
  const batchSeqRef = useRef(0);
  // MRQC r36 S3: ô số hồ sơ để chuyển focus khi gửi trống.
  const zyhRef = useRef<HTMLInputElement | null>(null);
  // MRQC r64 S3: vùng cuộn bảng hàng loạt + dòng trạng thái của
  // nó để giữ focus khi chạy lại tháo bảng cũ (xem runBatch).
  const batchRegionRef = useRef<HTMLDivElement | null>(null);
  const batchStatusRef = useRef<HTMLParagraphElement | null>(null);

  async function runSingle() {
    // MRQC r11 S3: nút giữ focus bằng aria-disabled nên chặn gửi
    // trùng tại đây thay cho disabled.
    if (phase === 'loading') return;
    // MRQC r77 S2: số hồ sơ gạch trần "-"/" — " như chưa nhập —
    // qua nameLabel như số hồ sơ máy chủ trả vòng 73, trước đây
    // trim() cho gửi tra hồ sơ gạch trần.
    const target = nameLabel(zyh, '');
    if (target === '') {
      setPhase('error');
      setSubmittedZyh('');
      setSingle(null);
      setZyhInvalid(true);
      setError('Chưa nhập số hồ sơ — nhập số hồ sơ rồi bấm “Nhóm DRG”.');
      // MRQC r36 S3: đưa focus về ô sai sau khi aria-invalid/
      // describedby đã gắn, như LoginForm r34 — focus ở nút gửi
      // thì không nghe nhãn + mô tả lỗi của chính ô đó, gửi lại
      // cùng lỗi chữ alert không đổi nên không thông báo lại.
      requestAnimationFrame(() => zyhRef.current?.focus());
      return;
    }
    const seq = ++singleSeqRef.current;
    setZyhInvalid(false);
    setPhase('loading');
    setError('');
    setSingle(null);
    setSubmittedZyh(target);
    try {
      const res = await fetch(`/api/qc/nhom-drg?zyh=${encodeURIComponent(target)}`);
      const json = (await res.json().catch(() => null)) as SingleResponse | null;
      if (seq !== singleSeqRef.current) return;
      if (res.status === 404) {
        setPhase('not-found');
        setError(nameLabel(json?.error, `Không tìm thấy hồ sơ ${target}`));
        return;
      }
      // dot-1642: ok:true nhưng thiếu result/messages (hoặc zdList sai
      // shape) trước đây là phase success trắng / crash .join — là lỗi.
      if (
        !res.ok ||
        json?.ok !== true ||
        !json.result ||
        typeof json.result !== 'object' ||
        Array.isArray(json.result) ||
        !Array.isArray(json.result.messages) ||
        (json.input !== undefined && !Array.isArray(json.input?.zdList))
      ) {
        setPhase('error');
        setError(nameLabel(json?.error, `Không nhóm được DRG (HTTP ${res.status})`));
        return;
      }
      setSingle(json);
      setPhase('success');
    } catch (e) {
      if (seq !== singleSeqRef.current) return;
      setPhase('error');
      setError(friendlyErrorMessage(e, 'Không nhóm được DRG'));
    }
  }

  async function runBatch() {
    if (batchPhase === 'loading') return;
    // MRQC r64 S3: focus đang ở vùng cuộn bảng kết quả cũ thì
    // chuyển sang dòng trạng thái luôn mounted TRƯỚC khi xóa
    // batch tháo vùng bảng — kích hoạt nút từ xa (trình đọc màn
    // hình/giọng nói/chuột không đưa focus vào nút) không làm
    // focus rơi về body; focus nơi khác không bị cướp.
    const active = document.activeElement;
    if (active && batchRegionRef.current?.contains(active)) batchStatusRef.current?.focus();
    const seq = ++batchSeqRef.current;
    setBatchPhase('loading');
    setBatchError('');
    setBatch(null);
    try {
      const res = await fetch('/api/qc/nhom-drg?batch=1');
      const json = (await res.json().catch(() => null)) as BatchResponse | null;
      if (seq !== batchSeqRef.current) return;
      if (
        !res.ok ||
        json?.ok !== true ||
        !Array.isArray(json.results) ||
        json.results.some((r) => !r || typeof r !== 'object' || !Array.isArray(r.messages))
      ) {
        setBatchPhase('error');
        setBatchError(nameLabel(json?.error, `Không chạy được nhóm hàng loạt (HTTP ${res.status})`));
        return;
      }
      setBatch(json);
      setBatchPhase('success');
    } catch (e) {
      if (seq !== batchSeqRef.current) return;
      setBatchPhase('error');
      setBatchError(friendlyErrorMessage(e, 'Không chạy được nhóm hàng loạt'));
    }
  }

  return (
    <div className="mt-4 min-w-0 max-w-full space-y-6">
      {/* MRQC r49 S2: hộp giới hạn + mục liệt kê co ngang, bẻ chuỗi liền mobile. */}
      <div role="note" aria-label="Giới hạn thật của tính năng phân nhóm DRG" className="min-w-0 max-w-full rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-semibold">Giới hạn thật của tính năng này</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li className="min-w-0 break-words [overflow-wrap:anywhere]">Bộ máy phân nhóm chỉ trả MÃ nhóm (MDC / ADRG / DRG) — không có tên DRG (377 tên DRG vẫn chặn, không bịa tên).</li>
          <li className="min-w-0 break-words [overflow-wrap:anywhere]">
            Ô số hồ sơ điền sẵn <strong>01000</strong> để kiểm chứng; trang này không khẳng định đó là
            hồ sơ duy nhất có dữ liệu. Nếu chẩn đoán của hồ sơ đã tra không phải mã ICD-10 thật, bộ máy
            phân nhóm có thể trả &ldquo;không vào được nhóm&rdquo; — đó là kết quả trung thực của bộ máy
            phân nhóm, không phải lỗi.
          </li>
          <li className="min-w-0 break-words [overflow-wrap:anywhere]">Trạng thái và thông điệp của bộ máy phân nhóm hiển thị nguyên văn (tiếng Trung), không dịch nghĩa mã.</li>
          <li className="min-w-0 break-words [overflow-wrap:anywhere]">Chỉ đọc — không có nút thêm/sửa/xóa.</li>
        </ul>
      </div>

      <section aria-label="Tra cứu nhóm DRG một hồ sơ" aria-busy={phase === 'loading'} className="min-w-0 max-w-full rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-lg font-semibold text-slate-900">Nhóm DRG một hồ sơ</h2>
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void runSingle();
          }}
        >
          <label className="block min-w-0 max-w-full">
            <span className="text-sm font-medium text-slate-700">Số hồ sơ</span>
            <input
              ref={zyhRef}
              name="zyh"
              enterKeyHint="search"
              autoComplete="off"
              // MRQC r51 S2: số hồ sơ là mã định danh — tắt tự
              // viết hoa/sửa chính tả như ô mã vòng 49–50.
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="mt-1 block min-h-[44px] w-48 max-w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
              value={zyh}
              onChange={(e) => { setZyh(e.target.value); if (zyhInvalid) setZyhInvalid(false); }}
              placeholder="01000"
              inputMode="text"
              // MRQC r64 S3: placeholder đang hiện nằm trong tên
              // truy cập (Label-in-Name, mẫu ManageBrowse vòng
              // 48) — nói theo placeholder vẫn khớp ô này.
              aria-label="Số hồ sơ (01000)"
              aria-invalid={zyhInvalid ? true : undefined}
              aria-describedby={zyhInvalid ? 'mrqc-drg-zyh-hint mrqc-drg-zyh-error' : 'mrqc-drg-zyh-hint'}
            />
          </label>
          {/* MRQC r80 S3: nút khóa khi đang gọi bộ xử lý trỏ
              aria-describedby tới vùng status luôn mounted bên
              dưới (div bọc id, thẻ p vòng 36 nguyên văn) để
              nghe được lý do khóa, mẫu HangMucClient vòng 79. */}
          <button
            type="submit"
            aria-disabled={phase === 'loading' || undefined}
            aria-busy={phase === 'loading' || undefined}
            aria-label={phase === 'loading' ? 'Đang nhóm… DRG một hồ sơ' : undefined}
            aria-describedby={phase === 'loading' ? 'mrqc-drg-single-status' : undefined}
            className={`min-h-[44px] rounded-md bg-[#003087] px-4 py-2 text-sm font-medium text-white min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${phase === 'loading' ? ' cursor-not-allowed opacity-50' : ''}`}
          >
            {phase === 'loading' ? 'Đang nhóm…' : 'Nhóm DRG'}
          </button>
        </form>
        <p id="mrqc-drg-zyh-hint" className="mt-2 min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm text-slate-600">
          Gợi ý: 01000 là số hồ sơ điền sẵn để kiểm chứng. Nhập số hồ sơ khác để kiểm tra hồ sơ khác (nếu có trong hệ thống).
        </p>

        {/* MRQC r36 S3: ba vùng sống luôn mounted, trống thì
            sr-only — vùng sống chèn kèm nội dung không được
            thông báo tin cậy (mẫu TinNhanClient r31); thành
            công cũng thông báo qua vùng status (chữ sr-only,
            kết quả hiện bên dưới cho mắt). */}
        <p
          className={
            submittedZyh !== '' && zyh.trim() !== submittedZyh && phase !== 'loading'
              ? 'mt-3 break-words [overflow-wrap:anywhere] text-sm text-amber-800'
              : 'sr-only'
          }
          role="status"
        >
          {submittedZyh !== '' && zyh.trim() !== submittedZyh && phase !== 'loading'
            ? `Số hồ sơ trên biểu mẫu đã thay đổi nhưng chưa được tra; kết quả/lỗi bên dưới vẫn thuộc số hồ sơ đã gửi “${submittedZyh}”.`
            : ''}
        </p>
        {/* MRQC r80 S3: div bọc mang id lý do khóa cho nút
            Nhóm DRG aria-describedby — thẻ p status cũ giữ
            nguyên văn, không thêm vùng sống mới. */}
        <div id="mrqc-drg-single-status">
        <p className={phase === 'loading' ? 'mt-4 text-sm text-slate-600' : 'sr-only'} role="status">
          {phase === 'loading'
            ? 'Đang gọi bộ xử lý DRG…'
            : phase === 'success' && single?.result
              ? `Đã nhóm DRG xong cho số hồ sơ ${nameLabel(single.zyh, '') || trimmedCode(submittedZyh) || '(không rõ số hồ sơ)'}.`
              : ''}
        </p>
        </div>
        {phase === 'idle' && (
          <p className="mt-4 min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm text-slate-600" data-testid="drg-empty">
            Chưa tra cứu — nhập số hồ sơ rồi bấm &ldquo;Nhóm DRG&rdquo;.
          </p>
        )}
        <p
          id="mrqc-drg-zyh-error"
          className={
            phase === 'error' || phase === 'not-found'
              ? 'mt-4 break-words [overflow-wrap:anywhere] text-sm text-red-700'
              : 'sr-only'
          }
          role="alert"
          data-testid={phase === 'error' || phase === 'not-found' ? 'drg-error' : undefined}
        >
          {phase === 'not-found'
            ? `Không tìm thấy hồ sơ${submittedZyh ? ` ${submittedZyh}` : ''}: ${error}`
            : phase === 'error'
              ? `Lỗi: ${error}`
              : ''}
        </p>
        {phase === 'success' && single?.result && (
          <div data-testid="drg-result">
            {/* MRQC r73 S2: số hồ sơ máy chủ trả gạch trần không
                chặn số hồ sơ đã gửi thật phía sau. */}
            <p className="mt-4 break-words [overflow-wrap:anywhere] text-sm font-medium text-slate-800">
              Kết quả cho số hồ sơ đã tra: {nameLabel(single.zyh, '') || trimmedCode(submittedZyh) || '(không rõ số hồ sơ)'}
            </p>
            <GroupCodes result={single.result} />
            <p className="mt-3 break-words [overflow-wrap:anywhere] text-sm text-slate-700">
              <span className="font-medium">Trạng thái xử lý (nguyên văn): </span>
              {nameLabel(single.result.status, '(không rõ trạng thái)')} — {statusNote(single.result.status)}
            </p>
            <EngineMessages messages={single.result.messages} />
            {single.input && (
              <div className="mt-4">
                <h3 className="break-words [overflow-wrap:anywhere] text-sm font-semibold text-slate-900">Dữ liệu đầu vào đã gửi cho bộ máy phân nhóm</h3>
                <table className="mt-2 w-full text-sm" data-testid="drg-input">
                  <caption className="sr-only">Dữ liệu đầu vào đã gửi cho bộ máy phân nhóm</caption>
                  <tbody>
                    <tr className="border-t border-slate-200">
                      {/* MRQC r32 S2: ô đầu vào rỗng hiện — qua cellText. */}
                      <th scope="row" className="py-1 pr-2 text-left font-medium text-slate-600">Giới tính</th>
                      <td className="break-words [overflow-wrap:anywhere] py-1">{nameLabel(single.input.gender, '(không rõ giới tính)')}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <th scope="row" className="py-1 pr-2 text-left font-medium text-slate-600">Tuổi</th>
                      <td className="break-words [overflow-wrap:anywhere] py-1">{numText(single.input.age, '— (không rõ tuổi)')}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <th scope="row" className="py-1 pr-2 text-left font-medium text-slate-600">Khoa</th>
                      <td className="break-words [overflow-wrap:anywhere] py-1">{nameLabel(single.input.dept, '(không rõ khoa)')}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <th scope="row" className="py-1 pr-2 text-left font-medium text-slate-600">Số ngày nội trú</th>
                      <td className="break-words [overflow-wrap:anywhere] py-1">{numText(single.input.inHospitalTime, '— (không rõ số ngày nội trú)')}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <th scope="row" className="py-1 pr-2 text-left font-medium text-slate-600">Chẩn đoán</th>
                      <td className="break-words [overflow-wrap:anywhere] py-1">{nameLabel(single.input.zdList.map((z) => z.trim()).filter((z) => nameLabel(z, '') !== '').join(', '), '(không rõ chẩn đoán)')}</td>
                    </tr>
                  </tbody>
                </table>
                <p className="mt-1 text-sm text-slate-500">
                  Thủ thuật trống vì dữ liệu đầu vào không có thủ thuật; trạng thái ra viện mặc định
                  &ldquo;1&rdquo; (đang nội trú) theo kiểm tra.
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      <section aria-label="Nhóm DRG hàng loạt" aria-busy={batchPhase === 'loading'} className="min-w-0 max-w-full rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-lg font-semibold text-slate-900">Nhóm hàng loạt (2 hồ sơ mẫu kiểm chứng)</h2>
        <p className="mt-1 min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm text-slate-600">
          Chạy bộ xử lý cho 2 hồ sơ kiểm chứng cố định: hồ sơ thật 01000 dựng từ hệ thống gốc và ví dụ mẫu của nhà cung cấp gốc 22058878
          (dữ liệu mẫu của nhà cung cấp gốc, không phải hồ sơ thật).
        </p>
        {/* MRQC r80 S3: nút khóa hàng loạt trỏ aria-describedby
            tới vùng status luôn mounted bên dưới (div bọc id,
            thẻ p vòng 36/64 nguyên văn) như nút một hồ sơ. */}
        <button
          type="button"
          onClick={() => void runBatch()}
          aria-disabled={batchPhase === 'loading' || undefined}
          aria-busy={batchPhase === 'loading' || undefined}
          aria-label={batchPhase === 'loading' ? 'Đang nhóm… DRG hàng loạt (2 hồ sơ mẫu kiểm chứng)' : undefined}
          aria-describedby={batchPhase === 'loading' ? 'mrqc-drg-batch-status' : undefined}
          className={`mt-3 min-h-[44px] rounded-md bg-[#003087] px-4 py-2 text-sm font-medium text-white min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${batchPhase === 'loading' ? ' cursor-not-allowed opacity-50' : ''}`}
        >
          {batchPhase === 'loading' ? 'Đang nhóm…' : 'Chạy nhóm hàng loạt (2 hồ sơ mẫu kiểm chứng)'}
        </button>
        {/* MRQC r36 S3: vùng sống hàng loạt luôn mounted như
            phần một hồ sơ ở trên; chữ đếm dòng/rỗng chuyển vào
            vùng status này thay vì mount kèm bảng kết quả.
            MRQC r80 S3: div bọc mang id lý do khóa cho nút
            hàng loạt aria-describedby, thẻ p cũ nguyên văn. */}
        <div id="mrqc-drg-batch-status">
        <p
          ref={batchStatusRef}
          tabIndex={-1}
          className={
            batchPhase === 'loading' || (batchPhase === 'success' && batch?.results)
              ? 'mt-4 text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'
              : 'sr-only'
          }
          role="status"
        >
          {batchPhase === 'loading'
            ? 'Đang gọi bộ xử lý DRG…'
            : batchPhase === 'success' && batch?.results
              ? batch.results.length === 0
                ? 'Bộ xử lý không trả dòng kết quả nào cho lần chạy hàng loạt này; điều này không có nghĩa là các hồ sơ kiểm chứng không tồn tại.'
                : `Bộ xử lý trả ${batch.results.length} dòng kết quả cho lần chạy này. Ô ghi “(không rõ …)” nghĩa là bộ xử lý không trả trạng thái/mã cho hồ sơ đó.`
              : ''}
        </p>
        </div>
        <p
          className={
            batchPhase === 'error'
              ? 'mt-4 break-words [overflow-wrap:anywhere] text-sm text-red-700'
              : 'sr-only'
          }
          role="alert"
          data-testid={batchPhase === 'error' ? 'drg-batch-error' : undefined}
        >
          {batchPhase === 'error' ? `Lỗi: ${batchError}` : ''}
        </p>
        {batchPhase === 'success' && batch?.results && batch.results.length > 0 && (
          <>
          {/* MRQC r24 S3: khung cuộn ngang là vùng cuộn có tên
              + tabIndex 0, mẫu toàn văn r21 — bảng không phần
              tử focusable nào nên bàn phím không cuộn tới cột
              DRG/Loại hồ sơ được. */}
          <div className="mt-4 min-w-0 max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]" role="region" aria-label="Bảng kết quả chạy nhóm DRG hàng loạt" tabIndex={0} ref={batchRegionRef}>
          <table className="w-full min-w-[560px] text-sm" data-testid="drg-batch-result">
            <caption className="sr-only">Kết quả chạy nhóm DRG hàng loạt</caption>
            <thead>
              <tr className="border-b border-slate-200 text-left">
                <th scope="col" className="py-2 pr-2">Thứ tự</th>
                <th scope="col" className="py-2 pr-2">Trạng thái xử lý</th>
                <th scope="col" className="py-2 pr-2">MDC</th>
                <th scope="col" className="py-2 pr-2">ADRG</th>
                <th scope="col" className="py-2 pr-2">DRG</th>
                <th scope="col" className="py-2">Loại hồ sơ</th>
              </tr>
            </thead>
            <tbody>
              {batch.results.map((r, i) => (
                <tr key={uniqueRowKey(r.Index, i)} className="border-t border-slate-200 align-top">
                  {/* MRQC r38 S2: ô Thứ tự qua cellText như trạng
                      thái/mã — Index rỗng hiện "—", không ô trống. */}
                  <td className="break-words [overflow-wrap:anywhere] py-2 pr-2 font-medium">{nameLabel(r.Index, '(không rõ thứ tự)')}</td>
                  <td className="break-words [overflow-wrap:anywhere] py-2 pr-2">{nameLabel(r.status, '(không rõ trạng thái)')}</td>
                  <td className="break-words [overflow-wrap:anywhere] py-2 pr-2">{nameLabel(r.mdc, '(không rõ mã MDC)')}</td>
                  <td className="break-words [overflow-wrap:anywhere] py-2 pr-2">{nameLabel(r.adrg, '(không rõ mã ADRG)')}</td>
                  <td className="break-words [overflow-wrap:anywhere] py-2 pr-2 font-semibold">{nameLabel(r.drg, '(không rõ mã DRG)')}</td>
                  <td className="break-words [overflow-wrap:anywhere] py-2">
                    {/* MRQC r44 S2 (residual vòng 38): Index rỗng/
                        toàn khoảng trắng trước đây thành "Hồ sơ
                        thật   " cụt đuôi trong khi ô Thứ tự đã
                        hiện "—"; trim + fallback tiếng Việt. */}
                    {r.isVendorExample
                      ? 'Ví dụ mẫu của nhà cung cấp (không phải hồ sơ thật)'
                      : `Hồ sơ thật ${nameLabel(r.Index, '(không rõ số hồ sơ)')}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          </>
        )}
        {batchPhase === 'success' && batch?.results && (
          <div className="mt-4">
            {/* MRQC r51 S2: Index rỗng nhãn không còn "hồ sơ —"
                trơ, cùng fallback ô Loại hồ sơ vòng 44. */}
            {batch.results.map((r, i) => (
              <EngineMessages key={uniqueRowKey(r.Index, i)} messages={r.messages} label={`hồ sơ ${nameLabel(r.Index, '(không rõ số hồ sơ)')}`} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
