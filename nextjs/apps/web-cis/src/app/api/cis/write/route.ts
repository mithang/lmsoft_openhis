import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { invokeCis } from '@/lib/cis-api';
import { cleanOperatorIdentity } from '@/lib/operator-identity';
import {
  CONSULTATION_STATUS_SCOPE,
  findCisWriteAction,
  pickCisWriteArgs,
  validateCisWriteArgs,
  validateConsultationStatusArgs,
  verifyConsultationStatusResult,
} from '@/lib/cis-write';

/**
 * POST /api/cis/write — BFF ghi CIS theo allowlist action gốc (dot-149).
 * Browser chỉ gửi {slug, action, args}; service/method lấy từ allowlist
 * server-side, identity (account/org/userId/userName/rygh/khoa) lấy từ
 * session — không nhận identity từ client.
 */
const Body = z.object({
  // dot-1597: đệm trim để khớp allowlist, trắng -> 400 (trước qua min(1) rồi 403).
  slug: z.string().trim().min(1),
  action: z.string().trim().min(1),
  args: z.record(z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  const cfg = findCisWriteAction(parsed.data.slug, parsed.data.action);
  if (!cfg) {
    return NextResponse.json({ ok: false, error: `Thao tác ghi không nằm trong allowlist: ${parsed.data.slug}/${parsed.data.action}` }, { status: 403 });
  }
  // dot-1578: identity phiên trim, trắng = thiếu (không gửi mã trắng).
  const identity = cleanOperatorIdentity(operator);
  // dot-1406: chỉ forward field allowlist (chặn conflinktoOR/yyId/
  // startDateTime/Iskf... tiêm qua gọi thẳng BFF — xem cis-write.ts).
  const args = pickCisWriteArgs(cfg, parsed.data.args ?? {});
  // dot-454: deep-validate required/hình dạng JSON lồng nhau ở BFF trước
  // khi gọi domain gốc; args hợp lệ giữ nguyên, không mutate.
  const invalid = validateCisWriteArgs(cfg, args);
  if (invalid) return NextResponse.json({ ok: false, error: invalid.error }, { status: 400 });
  // dot-463: Updatesqzt void/no-op im lặng khi không thấy đơn — kiểm trước,
  // đọc lại sau; entity đọc lại chỉ dùng nội bộ (có zjh/kh), không trả browser.
  const isConsultationStatus = parsed.data.slug === 'hoi-chan' && cfg.action === 'Updatesqzt';
  const consultation = isConsultationStatus ? validateConsultationStatusArgs(args) : null;
  if (consultation && 'error' in consultation) {
    return NextResponse.json({ ok: false, error: consultation.error }, { status: 400 });
  }
  try {
    // dot-1406: Grouping gốc tự tạo groupNo = CreateGroupNo(kh, mzh);
    // không nhận groupNo từ client (pickCisWriteArgs đã bỏ nếu có gửi).
    if (parsed.data.slug === 'truyen-dich' && cfg.action === 'Grouping') {
      const kh = typeof args.kh === 'string' ? args.kh.trim() : '';
      const mzh = typeof args.mzh === 'string' ? args.mzh.trim() : '';
      if (!kh || !mzh) {
        return NextResponse.json({ ok: false, error: 'Thiếu số thẻ/số khám bệnh để tạo số nhóm truyền dịch' }, { status: 400 });
      }
      const groupNo = await invokeCis('IInfusionApp', 'CreateGroupNo', { kh, mzh }, identity);
      if (typeof groupNo !== 'string' || !groupNo.trim()) {
        throw new Error('Không tạo được số nhóm truyền dịch từ số thẻ/số khám bệnh');
      }
      // dot-1607: groupNo đệm trim trước khi forward Grouping.
      const data = await invokeCis(cfg.service, cfg.method, { tags: args.tags, groupNo: groupNo.trim() }, identity);
      return NextResponse.json({ ok: true, data });
    }
    const data = await invokeCis(cfg.service, cfg.method, consultation ? { Id: consultation.Id, sqzt: consultation.sqzt } : args, identity);
    if (consultation) {
      let readBack: unknown;
      try {
        readBack = await invokeCis('IClinicApplyRepo', 'GetYczl', { Id: consultation.Id }, identity);
      } catch (e) {
        throw new Error(
          `Đã gửi cập nhật nhưng chưa xác nhận được trạng thái hội chẩn: ${friendlyErrorMessage(e, 'Lỗi API gốc')} — kiểm tra lại danh sách trước khi gửi lại.`,
        );
      }
      const verifyError = verifyConsultationStatusResult(consultation.sqzt, readBack);
      if (verifyError) throw new Error(verifyError);
      return NextResponse.json({
        ok: true,
        data: { ok: true, sqzt: consultation.sqzt, scope: CONSULTATION_STATUS_SCOPE },
      });
    }
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi API gốc') }, { status: 502 });
  }
}
