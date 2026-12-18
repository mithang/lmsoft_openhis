import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { herpContextFromSession } from '@/lib/herp-bff';
import { uploadHerpFile } from '@/lib/herp-api';

/**
 * POST /api/herp/upload — dot-164 upload multipart thật (giấy phép nhà cung
 * cấp / ảnh vật tư). Session bắt buộc; kind chỉ nhận licence|product;
 * identity + OrganizeId từ session, client không khai được.
 */
const MAX_BYTES = 6 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const ctx = herpContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const form = await req.formData().catch(() => null);
  const kind = form?.get('kind');
  const file = form?.get('file');
  if (kind !== 'licence' && kind !== 'product') {
    return NextResponse.json({ ok: false, error: 'Loại tải lên không hợp lệ' }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ ok: false, error: 'Vui lòng chọn tập tin để tải lên' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: 'Tập tin vượt quá kích thước tối đa 5MB' }, { status: 400 });
  }
  try {
    const data = await uploadHerpFile(
      kind === 'licence' ? 'UploadLicenceFile' : 'UploadProductImage',
      file,
      ctx,
    );
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
      { status: 502 },
    );
  }
}
