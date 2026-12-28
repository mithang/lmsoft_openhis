import Redis from 'ioredis';

/**
 * dot-2531 (review78 X-18): probe phụ thuộc cho /api/connection-status.
 *
 * Bối cảnh: gốc MVC/API không có health endpoint nào (grep Health/Ping/
 * heartbeat trong HOSP.Web + HOSP.API = rỗng); /api/health là liveness
 * hằng số của Next.js (dot-1271) và /api/connection-status chỉ probe
 * 5 endpoint BaseAPI — không phủ HOSP.API/Redis/DB (matrix X-18).
 *
 * Thiết kế theo mẫu ASP.NET Core Health Checks / k8s: liveness
 * (/api/health, unauthenticated) chỉ khẳng định process sống, KHÔNG
 * chạm phụ thuộc và không lộ chi tiết hạ tầng; readiness chi tiết nằm
 * ở /api/connection-status sau guard phiên. Mọi probe fail-closed:
 * thiếu/sai cấu hình = `misconfigured`, quá hạn = `timeout`, lỗi =
 * `down`, không đủ tín hiệu = `unknown` — không bao giờ báo `up` khi
 * chưa chứng minh được. Detail đã khử: không chứa URL/host/port/env/
 * secret của upstream, chỉ status code hoặc thông điệp generic.
 * Timeout mỗi probe rõ ràng (PROBE_TIMEOUT_MS), chạy song song.
 */

export const PROBE_TIMEOUT_MS = 3000;

export type ProbeStatus = 'up' | 'down' | 'timeout' | 'misconfigured' | 'unknown';

/** Kết quả probe typed; giữ field cũ (reachable/blocked/detail/endpoint/unlock) cho consumer hiện tại. */
export interface DependencyProbe {
  id: string;
  name: string;
  endpoint: string;
  unlock: string;
  status: ProbeStatus;
  reachable: boolean;
  blocked: boolean;
  detail: string;
  latencyMs: number | null;
}

export interface ProbeSummary {
  total: number;
  up: number;
  down: number;
  healthy: boolean;
}

function base(id: string, name: string, endpoint: string, unlock: string) {
  return { id, name, endpoint, unlock };
}

function settled(
  b: ReturnType<typeof base>,
  status: ProbeStatus,
  detail: string,
  latencyMs: number | null,
): DependencyProbe {
  const up = status === 'up';
  return { ...b, status, reachable: up, blocked: !up, detail, latencyMs };
}

/** Cắt promise treo theo hạn rõ; lỗi gốc giữ nguyên để caller phân loại. */
export function withProbeTimeout<T>(p: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Quá thời gian chờ probe (${timeoutMs}ms)`)),
      timeoutMs,
    );
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

function isTimeoutError(err: unknown, timeoutMs: number): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.name === 'AbortError' ||
    err.name === 'TimeoutError' ||
    err.message.includes(`(${timeoutMs}ms)`)
  );
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

/**
 * Probe process HTTP upstream (vd HOSP.API): GET gốc origin, bất kỳ
 * HTTP status nào (kể cả 404/401) cũng chứng minh process đang trả lời;
 * đây là reachability, không khẳng định nghiệp vụ/token đúng — detail
 * ghi rõ điều đó. Không mint token, không login, không ghi dữ liệu.
 */
export async function probeHttpDependency(opts: {
  id: string;
  name: string;
  url: string | undefined;
  timeoutMs?: number;
  fetchFn?: FetchFn;
}): Promise<DependencyProbe> {
  const timeoutMs = opts.timeoutMs ?? PROBE_TIMEOUT_MS;
  const b = base(
    opts.id,
    opts.name,
    'Kiểm tra tiến trình dịch vụ qua HTTP',
    'Kiểm tra dịch vụ đã chạy và cấu hình địa chỉ phía máy chủ.',
  );
  let origin: string;
  try {
    const parsed = new URL((opts.url ?? '').trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('giao thức không hỗ trợ');
    origin = parsed.origin;
  } catch {
    return settled(b, 'misconfigured', 'Chưa cấu hình địa chỉ dịch vụ phía máy chủ', null);
  }
  const fetchFn = opts.fetchFn ?? ((u: string, i?: RequestInit) => fetch(u, i));
  const started = Date.now();
  try {
    const res = await withProbeTimeout(
      fetchFn(`${origin}/`, {
        method: 'GET',
        redirect: 'manual',
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
      }),
      timeoutMs,
    );
    return settled(
      b,
      'up',
      `Tiến trình đang trả lời (HTTP ${res.status}); chưa kiểm chứng nghiệp vụ/token`,
      Date.now() - started,
    );
  } catch (err) {
    const latencyMs = Date.now() - started;
    if (isTimeoutError(err, timeoutMs)) {
      return settled(b, 'timeout', `Không phản hồi trong ${timeoutMs}ms`, latencyMs);
    }
    return settled(b, 'down', 'Không kết nối được tới dịch vụ', latencyMs);
  }
}

/**
 * Probe Redis phiên SSO bằng PING thật (chỉ đọc, không chạm key phiên).
 * `configured=false` (thiếu REDIS_URL) = misconfigured, không thử nối.
 */
export async function probeRedisDependency(opts: {
  id: string;
  name: string;
  configured: boolean;
  timeoutMs?: number;
  pingFn: () => Promise<string>;
}): Promise<DependencyProbe> {
  const timeoutMs = opts.timeoutMs ?? PROBE_TIMEOUT_MS;
  const b = base(
    opts.id,
    opts.name,
    'Kiểm tra PING tới kho phiên đăng nhập',
    'Kiểm tra dịch vụ phiên đăng nhập đã chạy và cấu hình phía máy chủ.',
  );
  if (!opts.configured) {
    return settled(b, 'misconfigured', 'Chưa cấu hình kho phiên đăng nhập phía máy chủ', null);
  }
  const started = Date.now();
  try {
    const pong = await withProbeTimeout(opts.pingFn(), timeoutMs);
    const latencyMs = Date.now() - started;
    if (pong === 'PONG') return settled(b, 'up', 'PING trả lời bình thường', latencyMs);
    return settled(b, 'down', 'Phản hồi PING không hợp lệ', latencyMs);
  } catch (err) {
    const latencyMs = Date.now() - started;
    if (isTimeoutError(err, timeoutMs)) {
      return settled(b, 'timeout', `Không phản hồi trong ${timeoutMs}ms`, latencyMs);
    }
    return settled(b, 'down', 'Không kết nối được tới kho phiên đăng nhập', latencyMs);
  }
}

/** PING Redis thật từ env server-side; client dùng một lần rồi đóng, không retry. */
export async function pingRedisFromEnv(timeoutMs: number = PROBE_TIMEOUT_MS): Promise<string> {
  const url = process.env.REDIS_URL?.trim();
  if (!url) throw new Error('Thiếu cấu hình Redis kho phiên đăng nhập');
  const client = new Redis(url, {
    password: process.env.REDIS_PASSWORD || undefined,
    lazyConnect: true,
    connectTimeout: timeoutMs,
    commandTimeout: timeoutMs,
    maxRetriesPerRequest: 0,
    enableOfflineQueue: false,
    retryStrategy: () => null,
  });
  // ioredis ném 'error' không listener sẽ crash process — nuốt tại đây,
  // lỗi thật vẫn nổi qua connect/ping để probe phân loại.
  client.on('error', () => {});
  try {
    await client.connect();
    return await client.ping();
  } finally {
    client.disconnect();
  }
}

/**
 * Trạng thái DB suy ra trung thực: BFF không giữ credential DB trực
 * tiếp (đúng ranh giới bảo mật hiện tại) nên không probe SQL thẳng.
 * Ít nhất 1 truy vấn DB-backed qua BaseAPI thành công chứng minh DB
 * đang phục vụ; mọi truy vấn đều lỗi thì `unknown` fail-closed vì lỗi
 * có thể do auth/token chứ chưa kết luận được DB chết.
 */
export function deriveDatabaseProbe(dbBackedResults: boolean[]): DependencyProbe {
  const b = base(
    'database',
    'Cơ sở dữ liệu (suy ra qua API)',
    'Suy ra từ truy vấn thật qua API, không nối thẳng cơ sở dữ liệu',
    'Kiểm tra API và cơ sở dữ liệu phía máy chủ.',
  );
  if (dbBackedResults.some(Boolean)) {
    return settled(
      b,
      'up',
      'Đang phục vụ — suy ra từ truy vấn qua API thành công (BFF không giữ thông tin đăng nhập cơ sở dữ liệu)',
      null,
    );
  }
  return settled(
    b,
    'unknown',
    'Chưa xác định được — mọi truy vấn qua API đều lỗi (có thể do xác thực); không kết luận cơ sở dữ liệu đã chết',
    null,
  );
}

/** Tổng hợp fail-closed: healthy chỉ khi có probe và mọi probe đều up. */
export function summarizeProbes(probes: DependencyProbe[]): ProbeSummary {
  const up = probes.filter((p) => p.status === 'up').length;
  return {
    total: probes.length,
    up,
    down: probes.length - up,
    healthy: probes.length > 0 && up === probes.length,
  };
}
