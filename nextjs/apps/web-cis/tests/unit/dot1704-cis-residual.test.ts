import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deptOptionsNextOffset } from '@/app/nguoi-dung/UsersClient';
import { isValidInvokeDate, pickInvokeArgs } from '@/lib/cis-workspaces';

const src = (p: string) =>
  readFileSync(join(process.cwd(), 'src', p), 'utf8');

describe('dot-1704 dept options trang ngắn do BFF lọc null', () => {
  it('total còn thì gom tiếp theo cửa sổ vendor, hết/trần thì dừng', () => {
    // Vendor 250 dòng, trang 1 đủ 100 nhưng 2 dòng null bị BFF lọc
    // -> client nhận 98. Cũ: 98 < 100 coi hết, khoa trang sau thiếu.
    expect(deptOptionsNextOffset(0, 250, 98)).toBe(100);
    // Cả trang 100 dòng null -> nhận 0, vẫn còn dữ liệu phía sau.
    expect(deptOptionsNextOffset(0, 250, 0)).toBe(100);
    expect(deptOptionsNextOffset(100, 250, 97)).toBe(200);
    // Chuẩn giữ nguyên: đủ trang, trang cuối, demo 7 user 1 fetch.
    expect(deptOptionsNextOffset(0, 250, 100)).toBe(100);
    expect(deptOptionsNextOffset(200, 250, 50)).toBeNull();
    expect(deptOptionsNextOffset(0, 7, 7)).toBeNull();
    expect(deptOptionsNextOffset(0, 100, 98)).toBeNull();
    // Trần 1000 + total hỏng/khai giả không lặp vô hạn.
    expect(deptOptionsNextOffset(900, 5000, 0)).toBeNull();
    expect(deptOptionsNextOffset(800, 5000, 0)).toBe(900);
    expect(deptOptionsNextOffset(0, NaN, 98)).toBeNull();
    // Caller bước theo offset hiện tại, không theo số dòng đã lọc.
    expect(src('app/nguoi-dung/UsersClient.tsx')).toContain(
      'deptOptionsNextOffset(\n            offset,',
    );
  });
});

describe('dot-1704 trang chủ q/page lặp mâu thuẫn cảnh báo', () => {
  it('wiring cảnh báo qConflict/pageConflict như yplx', () => {
    const page = src('app/page.tsx');
    expect(page).toContain('const qConflict = Array.isArray(sp.q)');
    expect(page).toContain('const pageConflict = Array.isArray(sp.page)');
    expect(page).toContain('bị lặp với giá trị khác nhau');
    expect(page).toContain('chưa lọc theo từ khóa');
    expect(page).toContain('đang hiển thị trang đầu');
  });
});

describe('dot-1704 invoke field date validate', () => {
  it('chỉ ngày lịch thật yyyy-mm-dd; chuẩn client giữ nguyên', () => {
    expect(isValidInvokeDate('2026-02-28')).toBe(true);
    expect(isValidInvokeDate('2024-02-29')).toBe(true);
    expect(isValidInvokeDate('2026-02-29')).toBe(false);
    expect(isValidInvokeDate('2026-02-30')).toBe(false);
    expect(isValidInvokeDate('2026-13-01')).toBe(false);
    expect(isValidInvokeDate('2026-00-10')).toBe(false);
    expect(isValidInvokeDate('2026-01-00')).toBe(false);
    expect(isValidInvokeDate('abc')).toBe(false);
    expect(isValidInvokeDate('2026/01/01')).toBe(false);
    expect(isValidInvokeDate('20260101')).toBe(false);
    expect(isValidInvokeDate('2026-1-1')).toBe(false);
    expect(isValidInvokeDate('0000-01-01')).toBe(false);
    expect(isValidInvokeDate('2026-01-01 00:00:00')).toBe(false);
  });

  it('pickInvokeArgs chặn ngày sai/khoảng ngược, payload chuẩn qua', () => {
    const svc = 'IOutpatientQueryDmnService';
    const method = 'GetOutpatientDetailGridJson';
    expect(
      pickInvokeArgs(svc, method, { kssj: '2026-01-01', jssj: '2026-01-31' }),
    ).toEqual({
      ok: true,
      args: { rows: 20, page: 1, kssj: '2026-01-01', jssj: '2026-01-31' },
    });
    // Rỗng/trắng bỏ như cũ (input date chưa chọn), một đầu vẫn qua.
    expect(pickInvokeArgs(svc, method, { kssj: '', jssj: '  ' })).toEqual({
      ok: true,
      args: { rows: 20, page: 1 },
    });
    expect(pickInvokeArgs(svc, method, { kssj: '2026-01-01' })?.ok).toBe(true);
    expect(pickInvokeArgs(svc, method, { kssj: 'abc' })?.ok).toBe(false);
    expect(pickInvokeArgs(svc, method, { jssj: '2026-02-30' })?.ok).toBe(false);
    expect(pickInvokeArgs(svc, method, { kssj: 20260101 })?.ok).toBe(false);
    // Khoảng ngược từng thành rỗng im lặng.
    expect(
      pickInvokeArgs(svc, method, { kssj: '2026-02-01', jssj: '2026-01-01' })
        ?.ok,
    ).toBe(false);
    expect(
      pickInvokeArgs(svc, method, { kssj: '2026-01-15', jssj: '2026-01-15' })
        ?.ok,
    ).toBe(true);
    // Cặp zxsj/zxsjend của in-an-ngoai-le cũng khóa.
    expect(
      pickInvokeArgs('IExceReportPrintDmnService', 'QueryExecDetailGridJson', {
        zxsj: '2026-02-01',
        zxsjend: '2026-01-01',
      })?.ok,
    ).toBe(false);
    // Field text không bị validate ngày.
    expect(
      pickInvokeArgs('IReportDmnService', 'ReportList', { keyword: 'abc' })
        ?.ok,
    ).toBe(true);
  });
});
