import { NextRequest, NextResponse } from 'next/server';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import {
  PRINT_FORM_CATALOG,
  ZZFAKE_SAMPLE_PRINT_DATA,
  renderPrintFormHtml,
  type PrintFormId,
} from '@/lib/print-forms';

/**
 * dot-2769 (review139 slice6) X-15 bước 1: HTML in/PDF-ready biểu
 * mẫu TT 32/2023 mẫu ZZFAKE, sau đăng nhập; người in = operator
 * thật của phiên, thời gian in = lúc gọi. Dữ liệu người bệnh vẫn
 * là mẫu ZZFAKE (chưa nối hồ sơ thật) — banner cảnh báo trên bản in.
 */
export async function GET(req: NextRequest) {
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json(
      { ok: false, error: 'Chưa đăng nhập' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const form = new URL(req.url).searchParams.get('form') ?? '';
  if (!PRINT_FORM_CATALOG.some((f) => f.id === form)) {
    return applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        { ok: false, error: 'Biểu mẫu in không hỗ trợ' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      ),
    );
  }
  const { operator } = resolution;
  const html = renderPrintFormHtml(form as PrintFormId, {
    ...ZZFAKE_SAMPLE_PRINT_DATA,
    printedAt: new Date(),
    printedBy: `${operator.userName ?? ''} (${operator.userCode ?? ''})`.trim(),
  });
  return applySessionCookie(
    req,
    resolution,
    new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }),
  );
}
