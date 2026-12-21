'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { fieldLabel } from '@his-next/i18n';
import { DEFAULT_ZYH, cellText, groupRecordTree, sexLabel } from '@/lib/emr-record';
import { detailEntries, emrFieldLabel, isDeniedAutoColumn } from '@/lib/emr-ui-helpers';
import { identityText } from '@/lib/identity-text';
import {
  emrRecordData, emrRecordRows, normalizeEmrRecordResp,
  type EmrRecordKind, type EmrRecordResp,
} from '@/lib/emr-record-payload';

/** dot-1344: nhãn cục bộ EMR trước, map chung i18n sau. */
const labelOf = (key: string) => emrFieldLabel(key, fieldLabel);

/**
 * Hiển thị bệnh án EMR chỉ-đọc (dot-144 parity) — dữ liệu thật qua BFF
 * /api/benh-an/* (Manage 8016). 4 trạng thái loading/rỗng/lỗi/có dữ liệu,
 * bảng cuộn ngang trong khung để không tràn trang ở mobile. Không nút
 * ghi/giả; nội dung nguyên văn API trả.
 */

type Resp = EmrRecordResp;

// dot-2156: payload BFF sai shape (list không phải mảng row / trang bìa
// không phải object|null) -> lỗi tường minh qua normalizeEmrRecordResp,
// không còn set trần Array.isArray nuốt thành rỗng/trắng giả.
function useBff(url: string, kind: EmrRecordKind) {
  const [res, setRes] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(true);
  const seqRef = useRef(0);
  const load = useCallback(async (u: string) => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const r = await fetch(u);
      const json: unknown = await r.json();
      if (seq === seqRef.current) setRes(normalizeEmrRecordResp(json, kind));
    } catch {
      if (seq === seqRef.current) setRes({ ok: false, error: 'Không gọi được máy chủ' });
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [kind]);
  useEffect(() => { void load(url); }, [url, load]);
  return { res, loading };
}

function State({ loading, res, emptyText }: { loading: boolean; res: Resp | null; emptyText: string }) {
  if (loading) return <p className="mt-4 text-sm text-slate-600">Đang tải dữ liệu thật…</p>;
  if (res?.ok !== true) return <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-700">Lỗi: {typeof res?.error === 'string' && res.error.trim() ? res.error.trim() : 'không rõ'}</p>;
  const d = res.data;
  if (!d || (Array.isArray(d) && d.length === 0))
    return <p className="mt-4 rounded bg-amber-50 p-3 text-sm text-amber-800">{emptyText}</p>;
  return null;
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="mt-4 overflow-x-auto rounded border border-slate-200 bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>{head.map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-100">
              {r.map((c, j) => <td key={j} className="whitespace-nowrap px-3 py-2">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const inputCls = 'rounded border border-slate-300 px-2 py-1.5 text-sm';
const btnCls = 'rounded bg-slate-900 px-3 py-1.5 text-sm font-medium text-white';

function ZyhForm({ zyh, setZyh, onSubmit }: { zyh: string; setZyh: (v: string) => void; onSubmit: () => void }) {
  return (
    <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <label className="text-sm text-slate-600">Số nhập viện
        <input className={`${inputCls} ml-2`} value={zyh} onChange={(e) => setZyh(e.target.value)} />
      </label>
      <button className={btnCls} type="submit">Tra cứu</button>
    </form>
  );
}

export function PatientsView() {
  const [ksrq, setKsrq] = useState('2020-01-01');
  const [jsrq, setJsrq] = useState('2026-12-31');
  const [srz, setSrz] = useState('');
  const [url, setUrl] = useState('/api/benh-an/patients');
  const { res, loading } = useBff(url, 'list');
  const rows = emrRecordRows(res); // dot-2228: fail-closed, không fallback [] lặng
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setUrl(`/api/benh-an/patients?${new URLSearchParams({ ksrq, jsrq, srz })}`);
      }}>
        <label className="text-sm text-slate-600">Từ ngày <input type="date" className={inputCls} value={ksrq} onChange={(e) => setKsrq(e.target.value)} /></label>
        <label className="text-sm text-slate-600">Đến ngày <input type="date" className={inputCls} value={jsrq} onChange={(e) => setJsrq(e.target.value)} /></label>
        <label className="text-sm text-slate-600">Từ khóa <input className={inputCls} value={srz} onChange={(e) => setSrz(e.target.value)} placeholder="Tên / số nhập viện" /></label>
        <button className={btnCls} type="submit">Tìm bệnh nhân</button>
      </form>
      <State loading={loading} res={res} emptyText="Không có bệnh nhân nội trú nào trong khoảng đã chọn." />
      {rows.length > 0 && (
        <>
          <p className="mt-4 text-sm text-slate-600">{rows.length} bệnh nhân nội trú</p>
          <Table head={['Số nhập viện', 'Họ tên', 'Giới', 'Tuổi', 'Khoa', 'Giường', 'Ngày vào', 'Ngày ra', 'Loại phí', '']}
            rows={rows.map((r) => [
              cellText(r.Zyh, 'Zyh'), cellText(r.Xm, 'Xm'), sexLabel(r.Sex as string), cellText(r.Age, 'Age'),
              cellText(r.DeptName, 'DeptName'), cellText(r.BedName, 'BedName'), cellText(r.Ryrq, 'Ryrq'), cellText(r.Cyrq, 'Cyrq'), cellText(r.Fylb, 'Fylb'),
              <Link prefetch={false} key="l" className="text-blue-700 underline" href={`/benh-an/thong-tin?zyh=${encodeURIComponent(identityText(r.Zyh))}`}>Bệnh án</Link>,
            ])} />
        </>
      )}
    </>
  );
}

export function PatientDetailView({ initialZyh }: { initialZyh: string }) {
  const [zyh, setZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [applied, setApplied] = useState(initialZyh || DEFAULT_ZYH);
  const { res, loading } = useBff('/api/benh-an/patients', 'list');
  const rows = emrRecordRows(res); // dot-2228: fail-closed, không fallback [] lặng
  // dot-2060: Zyh qua identityText — mảng [applied]/bool/object
  // không khớp giả bệnh nhân, chuỗi đệm trắng vẫn khớp applied đã trim.
  const p = rows.find((r) => identityText(r.Zyh) !== '' && identityText(r.Zyh) === applied);
  // dot-1356: dt chi tiết lọc theo denylist dot-1344 trên TÊN TRƯỜNG gốc
  // (Lxrdh bị strip khỏi hiển thị; dữ liệu row p giữ nguyên cho thao tác).
  const fields: [string, string, unknown][] = p ? ([
    ['Zyh', 'Số nhập viện', p.Zyh], ['Xm', 'Họ tên', p.Xm], ['Sex', 'Giới', sexLabel(p.Sex as string)], ['Age', 'Tuổi', p.Age],
    ['DeptName', 'Khoa', p.DeptName], ['BedName', 'Giường', p.BedName], ['Ryrq', 'Ngày vào viện', p.Ryrq], ['Cyrq', 'Ngày ra viện', p.Cyrq],
    ['Fylb', 'Loại phí', p.Fylb], ['HealthCardNo', 'Thẻ y tế', p.HealthCardNo], ['RyysGh', 'Bác sĩ vào viện (mã)', p.RyysGh],
    ['Zyys', 'Bác sĩ điều trị', p.Zyys], ['Lxrxm', 'Người liên hệ', p.Lxrxm], ['Lxrdh', 'Điện thoại liên hệ', p.Lxrdh],
  ] as [string, string, unknown][])
    .filter(([key]) => !isDeniedAutoColumn(key))
    .map(([key, label, v]) => [key, label, v] as [string, string, unknown]) : [];
  return (
    <>
      <ZyhForm zyh={zyh} setZyh={setZyh} onSubmit={() => setApplied(zyh.trim())} />
      <State loading={loading} res={res} emptyText="Không tải được danh sách bệnh nhân." />
      {!loading && res?.ok === true && !p && (
        <p className="mt-4 rounded bg-amber-50 p-3 text-sm text-amber-800">Không tìm thấy bệnh nhân số nhập viện {applied} trong danh sách nội trú.</p>
      )}
      {p && (
        <>
          <dl className="mt-4 grid grid-cols-1 gap-2 rounded border border-slate-200 bg-white p-4 text-sm sm:grid-cols-2">
            {fields.map(([key, label, v]) => (
              <div key={key} className="flex justify-between gap-4 border-b border-slate-100 pb-1">
                {/* dot-1430: label đã là nhãn tiếng Việt curated — render trực tiếp, đưa qua map nhãn sẽ miss -> 'Trường dữ liệu' */}
                <dt className="text-slate-500">{label}</dt><dd className="font-medium">{cellText(v, key)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 flex flex-wrap gap-3 text-sm">
            <Link prefetch={false} className="text-blue-700 underline" href={`/benh-an/chan-doan?zyh=${applied}`}>Chẩn đoán</Link>
            <Link prefetch={false} className="text-blue-700 underline" href={`/benh-an/cay-benh-an?zyh=${applied}`}>Cây bệnh án</Link>
            <Link prefetch={false} className="text-blue-700 underline" href={`/benh-an/trang-bia?zyh=${applied}`}>Trang bìa</Link>
            <Link prefetch={false} className="text-blue-700 underline" href={`/xem-y-lenh?zyh=${applied}`}>Y lệnh</Link>
          </p>
        </>
      )}
    </>
  );
}

export function DiagView({ initialZyh }: { initialZyh: string }) {
  const [zyh, setZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [url, setUrl] = useState(`/api/benh-an/diag?zyh=${encodeURIComponent(initialZyh || DEFAULT_ZYH)}`);
  const { res, loading } = useBff(url, 'list');
  const rows = emrRecordRows(res); // dot-2228: fail-closed, không fallback [] lặng
  return (
    <>
      <ZyhForm zyh={zyh} setZyh={setZyh} onSubmit={() => setUrl(`/api/benh-an/diag?zyh=${encodeURIComponent(zyh.trim())}`)} />
      <State loading={loading} res={res} emptyText="Bệnh nhân chưa có chẩn đoán nào trong bệnh án." />
      {rows.length > 0 && (
        <Table head={['Thứ tự', 'Loại', 'Mã chẩn đoán', 'Tên chẩn đoán', 'Ngày chẩn đoán', 'Bác sĩ']}
          rows={rows.map((r) => [cellText(r.ZdOrder, 'ZdOrder'), cellText(r.ZdType, 'ZdType'), cellText(r.Zddm, 'Zddm'), cellText(r.Zdmc, 'Zdmc'), cellText(r.Zdrq, 'Zdrq'), cellText(r.Zdys, 'Zdys')])} />
      )}
    </>
  );
}

export function TreeView({ initialZyh, docsOnly }: { initialZyh: string; docsOnly?: boolean }) {
  const [zyh, setZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [url, setUrl] = useState(`/api/benh-an/tree?zyh=${encodeURIComponent(initialZyh || DEFAULT_ZYH)}`);
  const { res, loading } = useBff(url, 'list');
  const rows = emrRecordRows(res); // dot-2228: fail-closed, không fallback [] lặng
  const { roots, docs } = groupRecordTree(rows as never[]);
  return (
    <>
      <ZyhForm zyh={zyh} setZyh={setZyh} onSubmit={() => setUrl(`/api/benh-an/tree?zyh=${encodeURIComponent(zyh.trim())}`)} />
      <State loading={loading} res={res} emptyText="Bệnh nhân chưa có văn bản bệnh án nào." />
      {rows.length > 0 && (
        <>
          <p className="mt-4 text-sm text-slate-600">{roots.length} nhóm văn bản · {docs.length} văn bản đã ghi</p>
          <Table head={['Văn bản / nhóm', 'Người ghi', 'Ngày ghi', 'Trạng thái']}
            rows={(docsOnly ? docs : rows).map((r) => [
              `${r.IsRoot === '1' ? '▸ ' : '— '}${cellText(r.Blmc, 'Blmc')}`,
              cellText(r.Docname, 'Docname'), cellText(r.Blrq, 'Blrq'), cellText(r.Blzt, 'Blzt'),
            ])} />
          <p className="mt-3 text-sm text-slate-600">Đọc nội dung từng văn bản và soạn bệnh án cần API bọc nghiệp vụ gốc — chưa có API, không hiển thị nội dung giả.</p>
        </>
      )}
    </>
  );
}

export function HomeRecordView({ initialZyh }: { initialZyh: string }) {
  const [zyh, setZyh] = useState(initialZyh || DEFAULT_ZYH);
  const [url, setUrl] = useState(`/api/benh-an/trang-bia?zyh=${encodeURIComponent(initialZyh || DEFAULT_ZYH)}`);
  const { res, loading } = useBff(url, 'record');
  const data = emrRecordData(res); // dot-2228: null thật giữ, lệch shape ném lỗi
  return (
    <>
      <ZyhForm zyh={zyh} setZyh={setZyh} onSubmit={() => setUrl(`/api/benh-an/trang-bia?zyh=${encodeURIComponent(zyh.trim())}`)} />
      <State loading={loading} res={res} emptyText="Bệnh nhân này chưa có trang bìa bệnh án trong hệ thống — dữ liệu gốc trả về rỗng, không hiển thị trang bìa giả. Soạn/ghi trang bìa cần API ghi của bản gốc (chưa có)." />
      {data && (
        <dl className="mt-4 grid grid-cols-1 gap-2 rounded border border-slate-200 bg-white p-4 text-sm sm:grid-cols-2">
          {detailEntries(data).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-slate-100 pb-1">
              <dt className="text-slate-500">{labelOf(k)}</dt><dd className="font-medium">{cellText(v, k)}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

export function TemplatesView() {
  const [keyword, setKeyword] = useState('');
  const [url, setUrl] = useState('/api/benh-an/mau');
  const { res, loading } = useBff(url, 'list');
  const rows = emrRecordRows(res); // dot-2228: fail-closed, không fallback [] lặng
  return (
    <>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        setUrl(`/api/benh-an/mau?${new URLSearchParams({ keyword })}`);
      }}>
        <label className="text-sm text-slate-600">Từ khóa <input className={inputCls} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Mã / tên mẫu / loại bệnh án" /></label>
        <button className={btnCls} type="submit">Tìm mẫu</button>
      </form>
      <State loading={loading} res={res} emptyText="Không có mẫu bệnh án nào khớp từ khóa." />
      {rows.length > 0 && (
        <>
          <p className="mt-4 text-sm text-slate-600">{rows.length}{res?.total ? ` / ${res.total}` : ''} mẫu bệnh án (chỉ đọc — không sửa nội dung mẫu gốc)</p>
          <Table head={['Mã mẫu', 'Tên mẫu', 'Loại bệnh án', 'Đường dẫn mẫu gốc']}
            rows={rows.map((r) => [cellText(r.Mbbm, 'Mbbm'), cellText(r.Mbmc, 'Mbmc'), cellText(r.Bllxmc, 'Bllxmc'), cellText(r.Mblj, 'Mblj')])} />
          <p className="mt-3 text-sm text-slate-600">Soạn/sửa mẫu cần API ghi và trình soạn thay thế DCSoft — chưa mở, không lưu mẫu giả.</p>
        </>
      )}
    </>
  );
}
