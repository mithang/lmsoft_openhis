import { NextRequest, NextResponse } from 'next/server';
import { friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getMenuList, getOrgList, getRegAppList, getSysUserPage } from '@/lib/baseapi';
import {
  PROBE_TIMEOUT_MS,
  deriveDatabaseProbe,
  pingRedisFromEnv,
  probeHttpDependency,
  probeRedisDependency,
  summarizeProbes,
  withProbeTimeout,
  type DependencyProbe,
} from '@/lib/health-probe';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

/**
 * GET /api/connection-status — probe LIVE từng endpoint cần JWT của BaseAPI.
 * Không bịa trạng thái: mỗi endpoint gọi thật và trả `reachable: true/false`
 * + thông điệp lỗi thật (vd 401 "Xác thực token thất bại"). Dashboard và các
 * trang shell dùng kết quả này để hiển thị trạng thái chặn đúng sự thật.
 *
 * dot-2531 (review78 X-18): phủ thêm phụ thuộc ngoài 5 endpoint BaseAPI —
 * HOSP.API (reachability HTTP, không mint token/login), Redis phiên SSO
 * (PING thật, chỉ đọc) và DB suy ra trung thực từ truy vấn DB-backed
 * (BFF không giữ credential DB). Mọi probe typed + fail-closed + timeout
 * rõ (PROBE_TIMEOUT_MS) + latencyMs; detail không lộ URL/host/secret.
 * /api/health giữ nguyên liveness hằng số unauthenticated — chi tiết
 * phụ thuộc chỉ lộ sau guard phiên tại route này.
 */
// dot-2017: probe không còn nằm trong catalog chặn (lib/blocked đã prune)
// nhưng contract response giữ nguyên: unlock inline theo từng probe ở defs.
export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  const startedAt = Date.now();
  const timed = async <T,>(p: Promise<T>): Promise<{ value: T; latencyMs: number }> => {
    const t0 = Date.now();
    const value = await withProbeTimeout(p, PROBE_TIMEOUT_MS);
    return { value, latencyMs: Date.now() - t0 };
  };
  const [probes, hospApi, redis] = await Promise.all([
    Promise.allSettled([
      timed(getOrgList(operator)),
      timed(getDepartList(operator)),
      timed(getSysUserPage(1, 1, undefined, operator)),
      timed(getMenuList(operator)),
      timed(getRegAppList(operator)),
    ]),
    probeHttpDependency({
      id: 'hosp-api',
      name: 'HOSP.API',
      url: process.env.HOSP_API_URL,
    }),
    probeRedisDependency({
      id: 'redis',
      name: 'Redis phiên đăng nhập',
      configured: Boolean(process.env.REDIS_URL?.trim()),
      pingFn: () => pingRedisFromEnv(),
    }),
  ]);
  const defs = [
    { id: 'orgs', name: 'Tổ chức', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
    { id: 'departments', name: 'Khoa / Phòng', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
    { id: 'users', name: 'Người dùng', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
    { id: 'menu', name: 'Menu theo vai trò', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực. Lưu ý: menu HOSP là menu động theo vai trò (khác menu cố định của Base Web); kể cả khi mở khóa, máy chủ vẫn cần trạng thái đăng nhập để có tổ chức + danh sách vai trò.' },
    { id: 'reg-apps', name: 'Ứng dụng đã đăng ký', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
  ];
  const results: DependencyProbe[] = defs.map((d, i) => {
    const r = probes[i];
    if (r?.status === 'fulfilled') {
      const value = r.value.value as unknown[];
      const count = Array.isArray(value) ? value.length : undefined;
      return {
        ...d,
        status: 'up' as const,
        reachable: true,
        blocked: false,
        detail: count !== undefined ? `${count} mục` : 'Kết nối được',
        latencyMs: r.value.latencyMs,
        unlock: d.unlock,
      };
    }
    const reason = r?.status === 'rejected' ? r.reason : undefined;
    const timedOut =
      reason instanceof Error && reason.message.includes(`(${PROBE_TIMEOUT_MS}ms)`);
    return {
      ...d,
      status: timedOut ? ('timeout' as const) : ('down' as const),
      reachable: false,
      blocked: true,
      detail: timedOut
        ? `Không phản hồi trong ${PROBE_TIMEOUT_MS}ms`
        : friendlyErrorMessage(reason, 'Không rõ lỗi'),
      latencyMs: null,
      unlock: d.unlock,
    };
  });
  // DB suy ra từ 2 truy vấn DB-backed đầu (tổ chức + khoa/phòng).
  const database = deriveDatabaseProbe([
    probes[0]?.status === 'fulfilled',
    probes[1]?.status === 'fulfilled',
  ]);
  const data = [...results, hospApi, redis, database];
  const summary = summarizeProbes(data);
  return applySessionCookie(
    req,
    resolution,
    NextResponse.json({
      ok: true,
      healthy: summary.healthy,
      summary,
      checkedAt: new Date(startedAt).toISOString(),
      timeoutMs: PROBE_TIMEOUT_MS,
      data,
    }),
  );
}
