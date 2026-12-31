'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { AppButton, AppTable } from '@his-next/ui-web';
import { firstNonBlank, objectRows, trimmedCode, uniqueRowKey } from '@/lib/code-match';

type Row = Record<string, unknown>;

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

const STATUS = [
  { value: '', label: 'Tất cả' },
  { value: '0', label: 'Chưa phê duyệt' },
  { value: '1', label: 'Đã phê duyệt' },
];

/**
 * Đơn xin bệnh án (Apply/Index + GetBlApplyList + ApprovalApply gốc, dot-143):
 * lọc trạng thái, chọn đơn chưa phê duyệt, phê duyệt thật qua BFF.
 * dot-1562: empty chỉ kết luận cho đúng trạng thái đã tải thành công;
 * chưa tải/lỗi tải hiện riêng kèm thử lại, không nhắc khoảng ngày
 * (giao diện không có lọc ngày). dot-1616: race guard khi đổi tab nhanh,
 * HTTP lỗi/body rỗng là lỗi tải, thử lại đúng trạng thái của lần yêu cầu
 * lỗi, tải lại sau phê duyệt theo trạng thái đã tải (không theo tab vừa
 * đổi), thông báo gắn số đơn đã duyệt và xóa khi đổi tab.
 */
export function DonXinClient() {
  const [status, setStatus] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedStatus, setLoadedStatus] = useState<string | null>(null);
  const [requestedStatus, setRequestedStatus] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const seqRef = useRef(0);

  const load = useCallback(async (st: string) => {
    const seq = ++seqRef.current;
    setLoading(true);
    setLoadError(null);
    setRequestedStatus(st);
    try {
      const res = await fetch(`/api/qc/don-xin?applyStutas=${encodeURIComponent(st)}`);
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: Row[]; error?: string } | null;
      if (seq !== seqRef.current) return;
      const dataRows = objectRows<Row>(json?.data); // dot-2145: objectRows phòng thủ FE (BFF applyRows fail-closed dot-2248)
      if (!res.ok || json?.ok !== true || dataRows === null)
        throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Không tải được danh sách đơn xin (HTTP ${res.status})`);
      setRows(dataRows);
      setLoadedStatus(st);
      setChecked(new Set());
    } catch (e) {
      if (seq !== seqRef.current) return;
      setLoadError(friendlyErrorMessage(e, 'Không kết nối được máy chủ'));
      setLoadedStatus(null);
      setRows([]);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load('');
  }, [load]);

  async function approve() {
    const shbhlist = [...checked].join(',');
    if (!shbhlist) return;
    setApproving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/qc/don-xin/phe-duyet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shbhlist }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
      // dot-460: HTTP lỗi (vd 409) luôn là thất bại kể cả khi body mâu thuẫn.
      if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : 'Phê duyệt thất bại');
      setMessage(`${typeof json.message === 'string' && json.message.trim() ? json.message.trim() : 'Phê duyệt thành công'} (số đơn đã duyệt: ${shbhlist})`);
      await load(loadedStatus ?? status);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Phê duyệt thất bại'));
    } finally {
      setApproving(false);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo trạng thái phê duyệt">
        {STATUS.map((s) => (
          <button
            key={s.value}
            type="button"
            aria-pressed={status === s.value}
            onClick={() => {
              setStatus(s.value);
              setMessage(null);
              setError(null);
              void load(s.value);
            }}
            className={`min-h-[44px] rounded-full border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] ${
              status === s.value ? 'border-[#003087] bg-[#003087] text-white' : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {loadError ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          <span>{loadError} Danh sách trống ở đây không có nghĩa là không có đơn xin nào.</span>
          <button type="button" className="min-h-[44px] rounded-md border border-red-300 px-3 font-semibold" disabled={loading}
            onClick={() => void load(requestedStatus)}>Thử lại</button>
        </div>
      ) : null}
      {error ? (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="mt-4 rounded-md bg-teal-50 px-3 py-2 text-sm text-teal-900" role="status">
          {message}
        </p>
      ) : null}

      <div className="mt-4">
        <AppTable
          caption="Danh sách đơn xin bệnh án"
          columns={[
            {
              key: 'check',
              header: 'Chọn',
              // dot-1919: khóa chọn là Id đã trim — Id đệm char nguyên
              // văn vào shbhlist bị BFF phe-duyet từ chối (đoạn đệm/
              // trùng sau trim); Id trắng/vắng không chọn được.
              render: (r: Row) => {
                const id = trimmedCode(r.Id);
                return trimmedCode(r.ApplyStatus) === '0' && id !== '' ? (
                  // MRQC r1 S3: vùng chạm 44px quanh ô kiểm 20px.
                  <label className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center cursor-pointer">
                    <input
                      type="checkbox"
                      aria-label={`Chọn đơn ${fmt(r.Id)}`}
                      checked={checked.has(id)}
                      onChange={(e) => {
                        const next = new Set(checked);
                        if (e.target.checked) next.add(id);
                        else next.delete(id);
                        setChecked(next);
                      }}
                      className="h-5 w-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
                    />
                  </label>
                ) : (
                  '—'
                );
              },
            },
            { key: 'id', header: 'Số đơn', render: (r: Row) => fmt(r.Id) },
            { key: 'dept', header: 'Khoa đăng ký', render: (r: Row) => fmt(firstNonBlank(r.ApplyDeptName, r.ApplyDept)) },
            { key: 'bed', header: 'Số giường', render: (r: Row) => fmt(r.Bed) },
            { key: 'name', header: 'Họ tên', render: (r: Row) => fmt(r.PatName) },
            { key: 'doctor', header: 'Bác sĩ đăng ký', render: (r: Row) => fmt(firstNonBlank(r.ApplyDoctorName, r.ApplyDoctor)) },
            { key: 'medical', header: 'Tên hồ sơ đăng ký', render: (r: Row) => fmt(r.MedicalName) },
            { key: 'applyDate', header: 'Thời gian đăng ký', render: (r: Row) => formatCellValue(r.ApplyDate ?? '', 'ApplyDate') },
            { key: 'reason', header: 'Lý do đăng ký', render: (r: Row) => fmt(r.ApplyReason) },
            {
              key: 'status',
              header: 'Trạng thái',
              // dot-1969: ApplyStatus nullableNum vắng/lạ (2…) trước đây
              // đều bị gán 'Chưa phê duyệt' — chỉ 0/1 có nhãn, còn lại raw.
              render: (r: Row) =>
                trimmedCode(r.ApplyStatus) === '1'
                  ? 'Đã phê duyệt'
                  : trimmedCode(r.ApplyStatus) === '0'
                    ? 'Chưa phê duyệt'
                    : fmt(r.ApplyStatus),
            },
            { key: 'approver', header: 'Người phê duyệt', render: (r: Row) => fmt(firstNonBlank(r.ApproverName, r.Approver)) },
            { key: 'approvalDate', header: 'Thời gian phê duyệt', render: (r: Row) => formatCellValue(r.ApprovalDate ?? '', 'ApprovalDate') },
          ]}
          rows={rows}
          loading={loading}
          // dot-1948: Id nullableStr nguyên văn đệm/trắng/trùng — khóa trim + chỉ số, không giấu dòng trùng.
          getRowKey={(r: Row, i: number) => uniqueRowKey(r.Id, i)}
          emptyTitle={
            loadError
              ? 'Chưa tải được danh sách đơn xin'
              : loadedStatus === status
                ? 'Không có đơn xin nào'
                : 'Đang tải danh sách đơn xin…'
          }
          emptyDescription={
            loadError
              ? 'Kiểm tra lỗi phía trên rồi bấm Thử lại.'
              : loadedStatus === status
                ? status === ''
                  ? 'Chưa có đơn xin bệnh án nào trong dữ liệu trả về.'
                  : `Không có đơn xin bệnh án ở trạng thái “${STATUS.find((x) => x.value === status)?.label ?? status}” trong dữ liệu trả về.`
                : 'Danh sách sẽ hiện khi tải xong.'
          }
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AppButton type="button" loading={approving} disabled={checked.size === 0} onClick={() => void approve()}>
          Phê duyệt đơn đã chọn ({checked.size})
        </AppButton>
        <span className="text-sm text-slate-600">
          Phê duyệt qua hệ thống trung tâm trước rồi cập nhật trạng thái cục bộ, đúng luồng gốc.
        </span>
      </div>
    </div>
  );
}
