import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { herpContextFromSession } from '@/lib/herp-bff';
import { uploadHerpFile } from '@/lib/herp-api';

/**
 * POST /api/herp/upload — dot-164 upload multipart thật (giấy phép nhà cung
 * cấp / ảnh vật tư). Session bắt buộc; kind chỉ nhận licence|product;
 * identity + OrganizeId từ session, client không khai được.
 */
/**
 * dot-536 (carry dot-533): giới hạn thật/công bố là 5MB (backend
 * ValidateSize `imageMaxSize` mặc định 5, hint UI "tối đa 5MB") — trước
 * đây route để 6MB trong khi message báo 5MB, file 5–6MB lọt qua route
 * rồi bị chặn ở tầng sau và route bọc 502 thay vì 400. Hằng số định
 * nghĩa cục bộ vì `lib/upload.ts` của dot-533 chưa merge vào base này;
 * khi dot-533 merge, thay 3 hằng số dưới bằng import
 * HERP_UPLOAD_MAX_BYTES / HERP_UPLOAD_TOO_LARGE_MESSAGE từ '@/lib/upload'
 * (cùng giá trị/message, một nguồn sự thật). Message suy từ cùng hằng số
 * nên không drift lại được.
 */
const HERP_UPLOAD_MAX_MB = 5;
const MAX_BYTES = HERP_UPLOAD_MAX_MB * 1024 * 1024;
const TOO_LARGE_MESSAGE = `Tập tin vượt quá kích thước tối đa ${HERP_UPLOAD_MAX_MB}MB`;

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
    return NextResponse.json({ ok: false, error: TOO_LARGE_MESSAGE }, { status: 400 });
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
