'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useState } from 'react';

/**
 * Form tra cứu nhóm DRG (dot-86 #90) — client component.
 * Gọi BFF GET /api/qc/nhom-drg (?zyh= / ?batch=1). Đủ 4 trạng thái:
 * loading / empty (chưa tra cứu + không tìm thấy hồ sơ) / error / success.
 * Không nút thêm/sửa/xóa (chỉ đọc). Status/messages của engine hiển thị
 * nguyên văn tiếng Trung — UI chỉ chú thích, không dịch nghĩa mã.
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

function statusNote(status: string): string {
  if (status === '分组成功') return 'Bộ xử lý báo nhóm thành công.';
  if (status === '无法入组') return 'Bộ xử lý báo hồ sơ không vào được nhóm nào (không phải lỗi hệ thống).';
  return 'Trạng thái do bộ xử lý trả (nguyên văn, chưa dịch).';
}

function GroupCodes({ result }: { result: GroupResult }) {
  return (
    <div className="mt-4 grid grid-cols-3 gap-3" data-testid="drg-codes">
      {(
        [
          ['MDC', result.mdc],
          ['ADRG', result.adrg],
          ['DRG', result.drg],
        ] as const
      ).map(([label, value]) => (
        <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
          <div className="mt-1 break-all text-2xl font-bold text-slate-900" data-testid={`drg-${label.toLowerCase()}`}>
            {value}
          </div>
        </div>
      ))}
    </div>
  );
}

function EngineMessages({ messages, label }: { messages: string[]; label?: string }) {
  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold text-slate-900">
        Thông điệp của bộ máy phân nhóm (nguyên văn){label ? ` — ${label}` : ''}
      </h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700" data-testid="drg-messages">
        {messages.map((m, i) => (
          <li key={i}>{m}</li>
        ))}
      </ul>
    </div>
  );
}

export function DrgGroupForm() {
  const [zyh, setZyh] = useState('01000');
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const [single, setSingle] = useState<SingleResponse | null>(null);
  const [batch, setBatch] = useState<BatchResponse | null>(null);
  const [batchPhase, setBatchPhase] = useState<Phase>('idle');
  const [batchError, setBatchError] = useState('');

  async function runSingle() {
    setPhase('loading');
    setError('');
    setSingle(null);
    try {
      const res = await fetch(`/api/qc/nhom-drg?zyh=${encodeURIComponent(zyh.trim())}`);
      const json = (await res.json()) as SingleResponse;
      if (res.status === 404) {
        setPhase('not-found');
        setError(json.error ?? `Không tìm thấy hồ sơ ${zyh.trim()}`);
        return;
      }
      if (!res.ok || !json.ok) {
        setPhase('error');
        setError(json.error ?? `Không nhóm được DRG (HTTP ${res.status})`);
        return;
      }
      setSingle(json);
      setPhase('success');
    } catch (e) {
      setPhase('error');
      setError(friendlyErrorMessage(e, 'Không nhóm được DRG'));
    }
  }

  async function runBatch() {
    setBatchPhase('loading');
    setBatchError('');
    setBatch(null);
    try {
      const res = await fetch('/api/qc/nhom-drg?batch=1');
      const json = (await res.json()) as BatchResponse;
      if (!res.ok || !json.ok) {
        setBatchPhase('error');
        setBatchError(json.error ?? `Không chạy được nhóm hàng loạt (HTTP ${res.status})`);
        return;
      }
      setBatch(json);
      setBatchPhase('success');
    } catch (e) {
      setBatchPhase('error');
      setBatchError(friendlyErrorMessage(e, 'Không chạy được nhóm hàng loạt'));
    }
  }

  return (
    <div className="mt-4 space-y-6">
      <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-semibold">Giới hạn thật của tính năng này</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>Bộ máy phân nhóm chỉ trả MÃ nhóm (MDC / ADRG / DRG) — không có tên DRG (377 tên DRG vẫn chặn, không bịa tên).</li>
          <li>
            Hồ sơ mẫu duy nhất có dữ liệu là <strong>01000</strong>; chẩn đoán mẫu &ldquo;0.001 / Cho xac
            dinh&rdquo; không phải mã ICD-10 thật nên bộ máy phân nhóm trả &ldquo;không vào được nhóm&rdquo; (MDC 0000) — đó
            là kết quả trung thực của bộ máy phân nhóm, không phải lỗi.
          </li>
          <li>Trạng thái và thông điệp của bộ máy phân nhóm hiển thị nguyên văn (tiếng Trung), không dịch nghĩa mã.</li>
          <li>Chỉ đọc — không có nút thêm/sửa/xóa.</li>
        </ul>
      </div>

      <section aria-label="Tra cứu nhóm DRG một hồ sơ" className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Nhóm DRG một hồ sơ</h2>
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void runSingle();
          }}
        >
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Số hồ sơ</span>
            <input
              className="mt-1 block w-48 rounded-md border border-slate-300 px-3 py-2 text-sm"
              value={zyh}
              onChange={(e) => setZyh(e.target.value)}
              placeholder="01000"
              inputMode="text"
              aria-label="Số hồ sơ"
            />
          </label>
          <button
            type="submit"
            disabled={phase === 'loading'}
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {phase === 'loading' ? 'Đang nhóm…' : 'Nhóm DRG'}
          </button>
        </form>
        <p className="mt-2 text-xs text-slate-500">
          Gợi ý: 01000 là hồ sơ mẫu duy nhất có dữ liệu. Nhập zyh khác để kiểm tra hồ sơ khác (nếu có trong hệ thống).
        </p>

        {phase === 'loading' && (
          <p className="mt-4 text-sm text-slate-600" role="status">
            Đang gọi bộ xử lý DRG…
          </p>
        )}
        {phase === 'idle' && (
          <p className="mt-4 text-sm text-slate-600" data-testid="drg-empty">
            Chưa tra cứu — nhập số hồ sơ rồi bấm &ldquo;Nhóm DRG&rdquo;.
          </p>
        )}
        {phase === 'not-found' && (
          <p className="mt-4 text-sm text-red-700" role="alert" data-testid="drg-error">
            Không tìm thấy hồ sơ: {error}
          </p>
        )}
        {phase === 'error' && (
          <p className="mt-4 text-sm text-red-700" role="alert" data-testid="drg-error">
            Lỗi: {error}
          </p>
        )}
        {phase === 'success' && single?.result && (
          <div data-testid="drg-result">
            <GroupCodes result={single.result} />
            <p className="mt-3 text-sm text-slate-700">
              <span className="font-medium">Trạng thái xử lý (nguyên văn): </span>
              {single.result.status} — {statusNote(single.result.status)}
            </p>
            <EngineMessages messages={single.result.messages} />
            {single.input && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold text-slate-900">Dữ liệu đầu vào đã gửi cho bộ máy phân nhóm</h3>
                <table className="mt-2 w-full text-sm" data-testid="drg-input">
                  <tbody>
                    <tr className="border-t border-slate-200">
                      <td className="py-1 pr-2 font-medium text-slate-600">Giới tính</td>
                      <td className="py-1">{single.input.gender}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <td className="py-1 pr-2 font-medium text-slate-600">Tuổi</td>
                      <td className="py-1">{single.input.age}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <td className="py-1 pr-2 font-medium text-slate-600">Khoa</td>
                      <td className="py-1">{single.input.dept}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <td className="py-1 pr-2 font-medium text-slate-600">Số ngày nội trú</td>
                      <td className="py-1">{single.input.inHospitalTime}</td>
                    </tr>
                    <tr className="border-t border-slate-200">
                      <td className="py-1 pr-2 font-medium text-slate-600">Chẩn đoán</td>
                      <td className="py-1">{single.input.zdList.join(', ')}</td>
                    </tr>
                  </tbody>
                </table>
                <p className="mt-1 text-xs text-slate-500">
                  Thủ thuật trống vì 2 điểm cuối dữ liệu đầu vào không có thủ thuật; leavingType mặc định
                  &ldquo;1&rdquo; (đang nội trú) theo kiểm tra.
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      <section aria-label="Nhóm DRG hàng loạt" className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Nhóm hàng loạt (2 hồ sơ mẫu kiểm chứng)</h2>
        <p className="mt-1 text-sm text-slate-600">
          Chạy bộ xử lý cho 2 hồ sơ đã xác minh ở kiểm tra: hồ sơ mẫu thật 01000 và ví dụ mẫu của nhà cung cấp gốc 22058878
          (dữ liệu mẫu của nhà cung cấp gốc, không phải hồ sơ thật).
        </p>
        <button
          type="button"
          onClick={() => void runBatch()}
          disabled={batchPhase === 'loading'}
          className="mt-3 rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {batchPhase === 'loading' ? 'Đang nhóm…' : 'Chạy nhóm hàng loạt (2 hồ sơ mẫu kiểm chứng)'}
        </button>
        {batchPhase === 'loading' && (
          <p className="mt-4 text-sm text-slate-600" role="status">
            Đang gọi bộ xử lý DRG…
          </p>
        )}
        {batchPhase === 'error' && (
          <p className="mt-4 text-sm text-red-700" role="alert" data-testid="drg-batch-error">
            Lỗi: {batchError}
          </p>
        )}
        {batchPhase === 'success' && batch?.results && (
          <table className="mt-4 w-full text-sm" data-testid="drg-batch-result">
            <thead>
              <tr className="border-b border-slate-200 text-left">
                <th className="py-2 pr-2">Thứ tự</th>
                <th className="py-2 pr-2">Trạng thái xử lý</th>
                <th className="py-2 pr-2">MDC</th>
                <th className="py-2 pr-2">ADRG</th>
                <th className="py-2 pr-2">DRG</th>
                <th className="py-2">Loại hồ sơ</th>
              </tr>
            </thead>
            <tbody>
              {batch.results.map((r) => (
                <tr key={r.Index} className="border-t border-slate-200 align-top">
                  <td className="py-2 pr-2 font-medium">{r.Index}</td>
                  <td className="py-2 pr-2">{r.status}</td>
                  <td className="py-2 pr-2">{r.mdc}</td>
                  <td className="py-2 pr-2">{r.adrg}</td>
                  <td className="py-2 pr-2 font-semibold">{r.drg}</td>
                  <td className="py-2">
                    {r.isVendorExample
                      ? 'Ví dụ mẫu của nhà cung cấp (không phải hồ sơ thật)'
                      : 'Hồ sơ mẫu thật'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {batchPhase === 'success' && batch?.results && (
          <div className="mt-4">
            {batch.results.map((r) => (
              <EngineMessages key={r.Index} messages={r.messages} label={`hồ sơ ${r.Index}`} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
