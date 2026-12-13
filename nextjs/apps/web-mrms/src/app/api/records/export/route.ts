import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * POST /api/records/export — xuất bảng trang đầu bệnh án (CSV).
 *
 * HARD-BAN — ROUTE NÀY KHÔNG BAO GIỜ GỌI ACTION .NET GỐC.
 * `MainRecord.MedicalRecordExportQuery` ghi file CSV xuống đĩa máy chủ mỗi
 * lần gọi (FileStream + StreamWriter, tên file cứng tên bệnh viện cũ,
 * proc usp_sync_basy_Exportscv*) — gọi nó để "kiểm tra" cũng là ghi file.
 * Route này chỉ trả trạng thái chặn thật (451) để nút "Xuất" trên giao diện
 * có phản hồi rõ ràng thay vì nút chết — không gọi .NET, không ghi file.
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
      error: 'Không hỗ trợ trong phiên bản này (HARD-BAN)',
      detail: blockKindExplainer('HARD-BAN'),
      endpoint: blocked?.endpoint ?? '',
      unlock: blocked?.unlock ?? '',
    },
    { status: 451 },
  );
}
