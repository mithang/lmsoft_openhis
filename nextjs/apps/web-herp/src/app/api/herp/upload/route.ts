import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { herpContextFromSession } from '@/lib/herp-bff';
import { uploadHerpFile } from '@/lib/herp-api';
import { withSessionRefresh } from '@/lib/session';
import { HERP_UPLOAD_TOO_LARGE_MESSAGE, isHerpUploadTooLarge } from '@/lib/upload';

/**
 * POST /api/herp/upload — dot-164 upload multipart thật (giấy phép nhà cung
 * cấp / ảnh vật tư). Session bắt buộc; kind chỉ nhận licence|product;
 * identity + OrganizeId từ session, client không khai được.
 * Giới hạn 5MB một nguồn sự thật ở @/lib/upload (dot-533; dot-1296 bỏ
 * hằng số cục bộ 6MB lệch message 5MB — file 5-6MB nay bị chặn 400 tại
 * route thay vì lọt qua rồi thành 502 ở tầng sau).
 */

export async function POST(req: NextRequest) {
  const ctx = herpContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const form = await req.formData().catch(() => null);
  const kind = form?.get('kind');
  const file = form?.get('file');
  if (kind !== 'licence' && kind !== 'product') {
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Loại tải lên không hợp lệ' }, { status: 400 }));
  }
  if (!(file instanceof File) || file.size === 0) {
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Vui lòng chọn tập tin để tải lên' }, { status: 400 }));
  }
  if (isHerpUploadTooLarge(file.size)) {
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: HERP_UPLOAD_TOO_LARGE_MESSAGE }, { status: 400 }));
  }
  try {
    const data = await uploadHerpFile(
      kind === 'licence' ? 'UploadLicenceFile' : 'UploadProductImage',
      file,
      ctx,
    );
    return withSessionRefresh(req, NextResponse.json({ ok: true, data }));
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
        { status: 502 },
      ),
    );
  }
}
