import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { OperatorModel } from '@his-next/shared-types';
import { getSession, SESSION_COOKIE, withSessionRefresh } from './session';

/** Lớp bảo vệ 2 (server): page tự validate session, không chỉ dựa middleware. */
export async function requireOperator(): Promise<OperatorModel> {
  const operator = getSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!operator) redirect('/login');
  return operator;
}

/**
 * Vòng 5 S1: guard phiên cho route nghiệp vụ kèm gia hạn cookie
 * trượt — đóng residual vòng 4 trong phạm vi lib. Trước đây route
 * nghiệp vụ chỉ gọi getSession (trượt 30 phút phía máy chủ) mà
 * không phát lại Set-Cookie, còn requireOperator ở RSC không
 * Set-Cookie khi render được (giới hạn Next), nên thao tác nghiệp
 * vụ liên tục vẫn bị trình duyệt xóa cookie ở phút 30 từ lúc mint
 * (chỉ route auth session/sso-adopt vòng 4 mới gia hạn).
 *
 * Hợp đồng fail-closed: phiên vắng/chết/hết hạn idle/quá trần
 * tuyệt đối 12 giờ/chữ ký sai, hoặc production thiếu secret mạnh
 * -> null, caller trả 401 của route mình và KHÔNG có đường gia
 * hạn nào để gắn nhầm vào response chưa xác thực. Phiên sống ->
 * { operator, withRefresh }: caller bọc MỌI response sau guard
 * (kể cả lỗi nghiệp vụ 4xx/5xx sau xác thực, vì getSession đã
 * trượt phía máy chủ) bằng withRefresh(res) để cookie trình duyệt
 * đồng bộ mốc trượt; throttle 60 giây, kẹp trần 12 giờ và
 * signed-only production do session.ts chốt như vòng 1-4.
 * Type cấu trúc như withSessionRefresh để không phụ thuộc
 * next/server; NextRequest khớp.
 */
export function requireApiOperator(req: {
  cookies?: { get(name: string): { value: string } | undefined };
}): {
  operator: OperatorModel;
  withRefresh: <T extends { headers: Headers }>(res: T) => T;
} | null {
  const operator = getSession(req.cookies?.get(SESSION_COOKIE)?.value);
  if (!operator) return null;
  return {
    operator,
    withRefresh: (res) => withSessionRefresh(req, res),
  };
}
