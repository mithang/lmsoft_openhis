import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';
import { callParity, ParityError } from '@/lib/mrms-api';
import { SSO_COOKIE } from '@/lib/cookies';
import { buildRecordsCsv, recordsRowsOf, recordsTotalOf, RECORDS_EXPORT_MAX_ROWS } from '@/lib/records-export-csv';

/**
 * POST /api/records/export — xuất bảng trang đầu bệnh án (CSV).
 *
 * HARD-BAN — ROUTE NÀY KHÔNG BAO GIỜ GỌI ACTION .NET GỐC.
 * `MainRecord.MedicalRecordExportQuery` ghi file CSV xuống đĩa máy chủ mỗi
 * lần gọi (FileStream + StreamWriter, tên file cứng tên bệnh viện cũ,
 * proc usp_sync_basy_Exportscv*) — gọi nó để "kiểm tra" cũng là ghi file.
 * POST chỉ trả trạng thái chặn thật (451) — không gọi .NET, không ghi file.
 * GET (dot-2007, verify28): tải CSV danh sách trang đầu từ dữ liệu lưới
 * thật MainRecord/GetGridList (đọc parity allowlist, cùng bộ lọc
 * ksrq/jsrq/bazt/keyword/cykb), tối đa RECORDS_EXPORT_MAX_ROWS dòng đầu,
 * stream qua BFF — không ghi đĩa máy chủ, không phải file N041 gốc.
 */
export async function POST(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const blocked = findBlocked('mrms-export');
  return NextResponse.json(
    {
      ok: false,
      blocked: true,
      kind: 'HARD-BAN',
      error: 'Không hỗ trợ trong phiên bản này',
      detail: blockKindExplainer('HARD-BAN'),
      endpoint: blocked?.endpoint ?? '',
      unlock: blocked?.unlock ?? '',
    },
    { status: 451 },
  );
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const ksrq = sp.get('ksrq')?.trim() || undefined;
  const jsrq = sp.get('jsrq')?.trim() || undefined;
  const bazt = sp.get('bazt')?.trim() || undefined;
  // dot-2047: keyword/cykb >100 truoc day bi slice cat cut im lang thanh
  // bo loc khac (file xuat khong dung dieu kien da go); nay 400 ro rang.
  const keyword = sp.get('keyword')?.trim() || undefined;
  const cykb = sp.get('cykb')?.trim() || undefined;
  if ((keyword && keyword.length > 100) || (cykb && cykb.length > 100)) {
    return NextResponse.json({ ok: false, error: 'Từ khóa/khoa xuất viện quá dài' }, { status: 400 });
  }
  if ((ksrq && !DATE_RE.test(ksrq)) || (jsrq && !DATE_RE.test(jsrq)) || (ksrq && jsrq && ksrq > jsrq)) {
    return NextResponse.json({ ok: false, error: 'Khoảng ngày xuất không hợp lệ' }, { status: 400 });
  }
  if (bazt && !['1', '2', '3'].includes(bazt)) {
    return NextResponse.json({ ok: false, error: 'Trạng thái bệnh án không hợp lệ' }, { status: 400 });
  }
  try {
    const data = await callParity(
      {
        organizeId: operator.organizeId ?? operator.topOrganizeId,
        topOrganizeId: operator.topOrganizeId,
        userCode: operator.userCode ?? operator.rygh,
      },
      '/api/MainRecord/GetGridList',
      // dot-2049: xin thừa 1 dòng để detect bị cắt khi payload
      // không có records/total; CSV vẫn chỉ ghi MAX dòng đầu.
      { ksrq, jsrq, bazt, keyword, cykb, page: 1, rows: RECORDS_EXPORT_MAX_ROWS + 1 },
      req.cookies.get(SSO_COOKIE)?.value,
    );
    return new NextResponse(buildRecordsCsv(recordsRowsOf(data), recordsTotalOf(data)), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="trang-dau-benh-an.csv"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    const status = e instanceof ParityError ? 422 : 502;
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
      { status },
    );
  }
}
