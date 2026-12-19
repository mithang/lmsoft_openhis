'use client';
import { formatCellValue, formatDateISO, friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';

type Row = Record<string, unknown>;

function fmt(v: unknown): string {
  return v === null || v === undefined || v === '' ? '—' : String(v);
}

const NOTICE_STU: Record<string, string> = {
  '0': 'Chưa gửi',
  '1': 'Đã gửi',
  '2': 'Đã đọc',
  '9': 'Chờ xử lý',
};

/**
 * Tin nhắn QC (MedicalCenter/QcMessageManage + SendMsg + MessageQuery gốc,
 * dot-143): gửi tin thật cho bác sĩ điều trị, danh sách tin đã gửi
 * (NoticeQuery) và tin chờ xử lý nhóm ZKNoticeBl (GetDclMsgJson).
 */
export function TinNhanClient({ initialJzh, initialXm }: { initialJzh?: string; initialXm?: string }) {
  const [doctors, setDoctors] = useState<Row[]>([]);
  const [zyysgh, setZyysgh] = useState('');
  const [form, setForm] = useState({
    xm: initialXm ?? '',
    jzh: initialJzh ?? '',
    ks: '',
    ch: '',
    zyys: '',
    zklx: '',
    hzwd: '',
    fknr: '',
    wtdj: '0',
    qxclsj: '',
    // dot-1492 (residual dot-1242): ngày kiểm soát mặc định theo ICT,
    // không phải UTC — ngày UTC lùi 1 ngày trong 00:00–06:59 ICT.
    // formatDateISO do dot-1242 thêm vào @his-next/i18n: phải merge
    // dot-1137 + dot-1242 trước khi dot-1492 lên live.
    zkrq: formatDateISO(),
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [sent, setSent] = useState<Row[]>([]);
  const [dcl, setDcl] = useState<Row[]>([]);
  const [status, setStatus] = useState('');

  const loadSent = useCallback(async (st: string) => {
    try {
      const [a, b] = await Promise.all([
        fetch(`/api/qc/thong-bao/da-gui?status=${encodeURIComponent(st)}`),
        fetch('/api/qc/thong-bao/da-gui?status=9&dcl=1'),
      ]);
      const ja = (await a.json()) as { ok: boolean; data?: Row[] };
      const jb = (await b.json()) as { ok: boolean; data?: Row[] };
      setSent(ja.ok ? (ja.data ?? []) : []);
      setDcl(jb.ok ? (jb.data ?? []) : []);
    } catch {
      setSent([]);
      setDcl([]);
    }
  }, []);

  useEffect(() => {
    void loadSent('');
    void (async () => {
      try {
        const res = await fetch('/api/qc/bac-si');
        const json = (await res.json()) as { ok: boolean; data?: Row[] };
        setDoctors(json.ok ? (json.data ?? []) : []);
      } catch {
        setDoctors([]);
      }
    })();
  }, [loadSent]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    // dot-321: trống bắt buộc chặn tiếng Việt, không gọi API.
    if (!zyysgh.trim()) { setError('Vui lòng chọn Người nhận — bác sĩ điều trị'); setMessage(null); return; }
    if (!form.zyys.trim()) { setError('Vui lòng nhập Bác sĩ điều trị'); setMessage(null); return; }
    if (!form.fknr.trim()) { setError('Vui lòng nhập Nội dung phản hồi'); setMessage(null); return; }
    setSending(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/qc/tin-nhan/gui', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sendvo: form, zyysgh }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string; error?: string };
      if (!json.ok) throw new Error(json.error ?? 'Gửi tin nhắn thất bại');
      setMessage(json.message ?? 'Gửi tin nhắn kiểm soát chất lượng thành công');
      await loadSent(status);
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Gửi tin nhắn thất bại'));
    } finally {
      setSending(false);
    }
  }

  const inputCls =
    'min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
  const fields: { name: keyof typeof form; label: string; type?: string; required?: boolean; options?: { value: string; label: string }[] }[] = [
    { name: 'xm', label: 'Họ tên bệnh nhân' },
    { name: 'jzh', label: 'Số nhập viện' },
    { name: 'ks', label: 'Khoa' },
    { name: 'ch', label: 'Số giường' },
    { name: 'zyys', label: 'Bác sĩ điều trị', required: true },
    { name: 'zklx', label: 'Loại kiểm soát' },
    { name: 'hzwd', label: 'Văn bản hồ sơ' },
    { name: 'fknr', label: 'Nội dung phản hồi', required: true, type: 'textarea' },
    { name: 'wtdj', label: 'Mức độ vấn đề', options: [{ value: '0', label: 'Bình thường' }, { value: '1', label: 'Nghiêm trọng' }, { value: '2', label: 'Đặc biệt nghiêm trọng' }, { value: '3', label: 'Sự cố' }] },
    { name: 'zkrq', label: 'Ngày kiểm soát', type: 'date' },
    { name: 'qxclsj', label: 'Thời hạn xử lý', type: 'date' },
  ];

  return (
    <div className="mt-4">
      <form noValidate onSubmit={send} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-base font-semibold text-slate-900">Gửi tin kiểm soát chất lượng</h2>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Người nhận — bác sĩ điều trị
          <select required value={zyysgh} onChange={(e) => setZyysgh(e.target.value)} className={inputCls}>
            <option value="">— Chọn bác sĩ —</option>
            {doctors.map((d, i) => (
              <option key={`${String(d.RYDM ?? i)}`} value={String(d.RYDM ?? '')}>
                {fmt(d.RYXM)} ({fmt(d.RYDM)})
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Hoặc nhập mã người nhận trực tiếp
          <input value={zyysgh} onChange={(e) => setZyysgh(e.target.value)} placeholder="Mã bác sĩ điều trị" className={inputCls} />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          {fields.map((f) => (
            <label key={f.name} className="flex flex-col gap-1 text-sm font-medium text-slate-800">
              {f.label}{f.required ? ' *' : ''}
              {f.type === 'textarea' ? (
                <textarea required={f.required} rows={3} value={form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} className={inputCls} />
              ) : f.options ? (
                <select required={f.required} value={form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} className={inputCls}>
                  {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input
                  required={f.required}
                  type={f.type ?? 'text'}
                  value={form[f.name]}
                  onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                  className={inputCls}
                />
              )}
            </label>
          ))}
        </div>
        <div>
          <AppButton type="submit" loading={sending}>
            Gửi tin QC
          </AppButton>
        </div>
      </form>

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

      <h2 className="mt-6 text-lg font-semibold text-slate-900">Tin chờ xử lý</h2>
      <div className="mt-2">
        <AppTable
          caption="Tin QC chờ xử lý"
          columns={[
            { key: 'title', header: 'Tiêu đề', render: (r: Row) => fmt(r.Title) },
            { key: 'recipient', header: 'Người nhận', render: (r: Row) => fmt(r.Recipient) },
            {
              key: 'patient',
              header: 'Bệnh nhân',
              render: (r: Row) => {
                const p = r.parsed as Row | null;
                return p ? `${fmt(p.xm)} (${fmt(p.jzh)})` : '—';
              },
            },
            {
              key: 'feedback',
              header: 'Nội dung phản hồi',
              render: (r: Row) => {
                const p = r.parsed as Row | null;
                return p ? fmt(p.fknr) : fmt(r.Content);
              },
            },
            { key: 'stu', header: 'Trạng thái', render: (r: Row) => NOTICE_STU[String(r.NoticeStu)] ?? fmt(r.NoticeStu) },
          ]}
          rows={dcl}
          getRowKey={(r: Row, i: number) => `${String(r.NoticeId ?? r.Id ?? i)}`}
          emptyTitle="Không có tin chờ xử lý"
          emptyDescription="Chưa có tin QC nào đang chờ bác sĩ xử lý trong tháng này."
        />
      </div>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">Tin đã gửi</h2>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Lọc trạng thái tin">
        {[
          { value: '', label: 'Tất cả' },
          { value: '0', label: 'Chưa gửi' },
          { value: '1', label: 'Đã gửi' },
          { value: '2', label: 'Đã đọc' },
          { value: '9', label: 'Chờ xử lý' },
        ].map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => {
              setStatus(s.value);
              void loadSent(s.value);
            }}
            className={`min-h-[44px] rounded-full border px-4 text-sm font-medium ${
              status === s.value ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="mt-2">
        <AppTable
          caption="Tin QC đã gửi"
          columns={[
            { key: 'title', header: 'Tiêu đề', render: (r: Row) => fmt(r.Title) },
            { key: 'group', header: 'Nhóm', render: (r: Row) => fmt(r.GroupName ?? r.GroupTag) },
            { key: 'from', header: 'Người gửi', render: (r: Row) => fmt(r.SendFrom) },
            { key: 'recipient', header: 'Người nhận', render: (r: Row) => fmt(r.Recipient) },
            { key: 'stu', header: 'Trạng thái', render: (r: Row) => NOTICE_STU[String(r.NoticeStu)] ?? fmt(r.NoticeStu) },
            { key: 'time', header: 'Thời gian tạo nhóm', render: (r: Row) => formatCellValue(r.CreateTime, 'CreateTime') },
          ]}
          rows={sent}
          getRowKey={(r: Row, i: number) => `${String(r.NoticeId ?? r.Id ?? i)}`}
          emptyTitle="Chưa có tin đã gửi"
          emptyDescription="Không có tin QC nào ở trạng thái đã chọn trong tháng này."
        />
      </div>
    </div>
  );
}
