import { describe, expect, it } from 'vitest';
import { EXPORT_ENDPOINT_FALLBACK, exportBlockedResult } from '@/components/ExportButton';

// dot-2128 (partial-fix82): ExportButton endpoint/unlock `??`/trần còn
// sót từ verify121 (detail/error đã guard dot-2109). Spec BFF POST
// /api/records/export: endpoint/unlock/detail/error đều chuỗi,
// endpoint/unlock có thể '' khi thiếu entry blocked.
describe('dot-2128 exportBlockedResult (web-mrms)', () => {
  it('payload BFF thật giữ nguyên (trim khoảng trắng thừa)', () => {
    expect(
      exportBlockedResult({
        ok: false,
        blocked: true,
        kind: 'HARD-BAN',
        error: 'Không hỗ trợ trong phiên bản này',
        detail: '  Thao tác gốc ghi tập tin xuống đĩa máy chủ. ',
        endpoint: 'Dữ liệu gốc của cổng tương ứng',
        unlock: 'Chỉ làm lại khi có luồng xuất an toàn.',
      }),
    ).toEqual({
      error: 'Không hỗ trợ trong phiên bản này',
      detail: 'Thao tác gốc ghi tập tin xuống đĩa máy chủ.',
      endpoint: 'Dữ liệu gốc của cổng tương ứng',
      unlock: 'Chỉ làm lại khi có luồng xuất an toàn.',
    });
  });

  it('endpoint rỗng/trắng/sai kiểu lùi fallback gốc, unlock sai kiểu bỏ như thiếu', () => {
    for (const bad of ['', '   ', null, undefined, 0, 451, true, {}, { endpoint: 'x' }, [], ['x']]) {
      const r = exportBlockedResult({ endpoint: bad, unlock: bad });
      expect(r.endpoint).toBe(EXPORT_ENDPOINT_FALLBACK);
      expect(r.unlock).toBeUndefined();
    }
    expect(EXPORT_ENDPOINT_FALLBACK).toBe(
      'Xuất bảng trang đầu bệnh án — ghi tệp CSV xuống đĩa máy chủ',
    );
  });

  it('detail/error chỉ chuỗi không trắng, còn lại bỏ (không [object Object])', () => {
    for (const bad of ['', '  ', null, 5, false, {}, []]) {
      const r = exportBlockedResult({ detail: bad, error: bad });
      expect(r.detail).toBeUndefined();
      expect(r.error).toBeUndefined();
    }
    // 401 BFF chỉ có error — giữ nguyên để panel hiện đúng nguyên nhân.
    expect(exportBlockedResult({ ok: false, error: 'Phiên đăng nhập không hợp lệ' })).toEqual({
      error: 'Phiên đăng nhập không hợp lệ',
      detail: undefined,
      endpoint: EXPORT_ENDPOINT_FALLBACK,
      unlock: undefined,
    });
  });

  it('payload không phải object về panel chặn fallback, không bịa detail/error', () => {
    for (const bad of [null, undefined, 5, 'x', true, []]) {
      expect(exportBlockedResult(bad)).toEqual({
        error: undefined,
        detail: undefined,
        endpoint: EXPORT_ENDPOINT_FALLBACK,
        unlock: undefined,
      });
    }
  });
});
