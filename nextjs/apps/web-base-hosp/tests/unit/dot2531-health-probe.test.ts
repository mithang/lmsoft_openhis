import { describe, expect, it, vi } from 'vitest';
import {
  PROBE_TIMEOUT_MS,
  deriveDatabaseProbe,
  probeHttpDependency,
  probeRedisDependency,
  summarizeProbes,
  withProbeTimeout,
  type DependencyProbe,
} from '@/lib/health-probe';

/**
 * dot-2531 (review78 X-18): health/connection probe phủ HOSP.API/Redis/DB.
 * Fail-closed, timeout rõ, typed, không lộ secret/host trong detail.
 */

const SECRET_URL = 'http://127.0.0.1:5333/secret-path?token=abc123';

describe('probeHttpDependency', () => {
  it('HTTP bất kỳ status (kể cả 404) = process sống, detail chỉ chứa status code', async () => {
    let seenInit: RequestInit | undefined;
    const fetchFn = vi.fn(async (_url: string, init?: RequestInit) => {
      seenInit = init;
      return new Response('not found', { status: 404 });
    });
    const r = await probeHttpDependency({
      id: 'hosp-api', name: 'HOSP.API', url: SECRET_URL, fetchFn,
    });
    expect(r.status).toBe('up');
    expect(r.reachable).toBe(true);
    expect(r.blocked).toBe(false);
    expect(r.detail).toContain('404');
    expect(r.detail).not.toContain('secret-path');
    expect(r.detail).not.toContain('abc123');
    expect(r.latencyMs).toBeGreaterThanOrEqual(0);
    // GET, redirect manual, có AbortSignal timeout
    expect(seenInit).toBeDefined();
    expect(seenInit?.method).toBe('GET');
    expect(seenInit?.redirect).toBe('manual');
    expect(seenInit?.signal).toBeInstanceOf(AbortSignal);
  });

  it('thiếu cấu hình URL = misconfigured fail-closed, không gọi fetch, không lộ env', async () => {
    const fetchFn = vi.fn(async () => new Response('ok'));
    for (const url of [undefined, '', '   ', 'not-a-url', 'ftp://x']) {
      const r = await probeHttpDependency({ id: 'hosp-api', name: 'HOSP.API', url, fetchFn });
      expect(r.status).toBe('misconfigured');
      expect(r.reachable).toBe(false);
      expect(r.blocked).toBe(true);
      expect(r.latencyMs).toBeNull();
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('kết nối bị từ chối = down, detail đã khử host/secret', async () => {
    const fetchFn = vi.fn(async () => {
      throw new TypeError(`fetch failed ${SECRET_URL} ECONNREFUSED`);
    });
    const r = await probeHttpDependency({ id: 'hosp-api', name: 'HOSP.API', url: SECRET_URL, fetchFn });
    expect(r.status).toBe('down');
    expect(r.reachable).toBe(false);
    expect(r.detail).not.toContain('5333');
    expect(r.detail).not.toContain('abc123');
  });

  it('quá timeout = timeout (không treo), timeout mặc định rõ ràng', async () => {
    expect(PROBE_TIMEOUT_MS).toBeGreaterThan(0);
    expect(PROBE_TIMEOUT_MS).toBeLessThanOrEqual(10_000);
    const fetchFn = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
          );
        }),
    );
    const r = await probeHttpDependency({
      id: 'hosp-api', name: 'HOSP.API', url: SECRET_URL, fetchFn, timeoutMs: 20,
    });
    expect(r.status).toBe('timeout');
    expect(r.reachable).toBe(false);
    expect(r.detail).toContain('20');
  });
});

describe('probeRedisDependency', () => {
  it('PING trả PONG = up', async () => {
    const r = await probeRedisDependency({
      id: 'redis', name: 'Redis phiên đăng nhập', configured: true,
      pingFn: async () => 'PONG',
    });
    expect(r.status).toBe('up');
    expect(r.reachable).toBe(true);
  });

  it('chưa cấu hình = misconfigured, không ping', async () => {
    const pingFn = vi.fn(async () => 'PONG');
    const r = await probeRedisDependency({
      id: 'redis', name: 'Redis phiên đăng nhập', configured: false, pingFn,
    });
    expect(r.status).toBe('misconfigured');
    expect(pingFn).not.toHaveBeenCalled();
  });

  it('PING sai/lỗi auth = down, detail không lộ mật khẩu', async () => {
    const bad = await probeRedisDependency({
      id: 'redis', name: 'Redis', configured: true, pingFn: async () => 'NOPE',
    });
    expect(bad.status).toBe('down');
    const err = await probeRedisDependency({
      id: 'redis', name: 'Redis', configured: true,
      pingFn: async () => { throw new Error('WRONGPASS password=hunter2'); },
    });
    expect(err.status).toBe('down');
    expect(err.detail).not.toContain('hunter2');
  });

  it('PING treo = timeout theo hạn rõ', async () => {
    const r = await probeRedisDependency({
      id: 'redis', name: 'Redis', configured: true, timeoutMs: 20,
      pingFn: () => new Promise<string>(() => {}),
    });
    expect(r.status).toBe('timeout');
  });
});

describe('deriveDatabaseProbe — DB suy ra trung thực, BFF không giữ credential DB', () => {
  it('ít nhất 1 truy vấn DB-backed thành công = up, ghi rõ là suy ra', () => {
    const r = deriveDatabaseProbe([true, false]);
    expect(r.id).toBe('database');
    expect(r.status).toBe('up');
    expect(r.detail).toContain('suy ra');
  });

  it('mọi truy vấn đều lỗi = unknown fail-closed (không kết luận DB chết, có thể lỗi auth)', () => {
    const r = deriveDatabaseProbe([false, false]);
    expect(r.status).toBe('unknown');
    expect(r.reachable).toBe(false);
    expect(r.blocked).toBe(true);
  });

  it('không có tín hiệu = unknown', () => {
    expect(deriveDatabaseProbe([]).status).toBe('unknown');
  });
});

describe('withProbeTimeout + summarizeProbes', () => {
  it('promise treo bị cắt theo timeout, lỗi thường giữ nguyên', async () => {
    await expect(withProbeTimeout(new Promise(() => {}), 20)).rejects.toThrow(/20/);
    await expect(withProbeTimeout(Promise.reject(new Error('boom')), 1000)).rejects.toThrow('boom');
    await expect(withProbeTimeout(Promise.resolve(7), 1000)).resolves.toBe(7);
  });

  it('summary đếm đúng và healthy chỉ khi mọi probe up', () => {
    const mk = (status: DependencyProbe['status']): DependencyProbe => ({
      id: status, name: status, endpoint: 'x', unlock: 'y',
      status, reachable: status === 'up', blocked: status !== 'up',
      detail: 'd', latencyMs: 1,
    });
    expect(summarizeProbes([mk('up'), mk('up')])).toEqual({
      total: 2, up: 2, down: 0, healthy: true,
    });
    const s = summarizeProbes([mk('up'), mk('down'), mk('timeout'), mk('unknown')]);
    expect(s).toEqual({ total: 4, up: 1, down: 3, healthy: false });
    expect(summarizeProbes([]).healthy).toBe(false);
  });
});
