import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { noticePageState } from '@/app/quan-tri/thong-bao/NoticeClient';
import { sysUserPageState } from '@/app/quan-tri/nguoi-dung/SysUserClient';

// dot-2105 (partial-fix60): Notice/SysUser total/page/totalPages trần
// còn sót mẫu dot-2104 — Infinity/âm/lẻ/chuỗi/1e21 phân trang + tổng
// giả, dòng không-object crash render, rows không-mảng crash .map.
describe('dot-2105 noticePageState (web-sso)', () => {
  it('total thật > trang giữ nguyên, nhỏ hơn dòng thật nâng bằng số dòng', () => {
    expect(noticePageState({ total: 125, rows: [{ id: '1' }, { id: '2' }] }).total).toBe(125);
    const st = noticePageState({ total: 1, rows: [{ id: '1' }, { id: '2' }] });
    expect(st.rows).toHaveLength(2);
    expect(st.total).toBe(2);
  });

  it('total Infinity/NaN/âm/lẻ/chuỗi/1e21 lùi số dòng thật', () => {
    const rows = [{ id: '1' }, { id: '2' }];
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -5, 2.5, '25', 1e21, null]) {
      expect(noticePageState({ total: bad, rows }).total).toBe(2);
    }
  });

  it('rows không phải mảng / raw null / dòng rác fail-closed (dot-2151)', () => {
    // dot-2151: trước đây các payload này thành rỗng/dòng trắng giả;
    // spec GetNoticeList luôn trả object {total, rows: List<VO>}.
    expect(() => noticePageState({ total: 25, rows: 'x' })).toThrow('Dữ liệu thông báo không hợp lệ');
    expect(() => noticePageState(null)).toThrow('Dữ liệu thông báo không hợp lệ');
    expect(() => noticePageState({ rows: [null, 5] })).toThrow('Dữ liệu thông báo không hợp lệ');
    // [] thật + total thật vẫn giữ nguyên.
    expect(noticePageState({ total: 25, rows: [] })).toEqual({ rows: [], total: 25 });
  });
});

describe('dot-2105 sysUserPageState (web-sso)', () => {
  it('lọc dòng không-object, totalPages suy từ total thật (5/trang)', () => {
    const st = sysUserPageState(
      [{ account: 'a' }, null, 5, 'x', [{ account: 'b' }], { account: 'b' }],
      25,
      2,
      999,
      2,
    );
    expect(st.rows).toHaveLength(2);
    expect(st).toMatchObject({ total: 25, page: 2, totalPages: 5 });
    expect(sysUserPageState([{ account: 'a' }], 0, 1, 1, 1).total).toBe(1);
  });

  it('total Infinity/NaN/âm/lẻ/chuỗi/1e21 lùi số dòng, tin totalPages thật', () => {
    const rows = [{ account: 'a' }, { account: 'b' }];
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -5, 2.5, '25', 1e21, null]) {
      expect(sysUserPageState(rows, bad, 1, 1, 1).total).toBe(2);
    }
    expect(sysUserPageState(rows, '25', 3, 7, 3)).toMatchObject({ total: 2, page: 3, totalPages: 7 });
  });

  it('page/totalPages Infinity/âm/lẻ/chuỗi kẹp/lùi trang đã xin', () => {
    const rows = [{ account: 'a' }];
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 1.5, '2', 0, null]) {
      expect(sysUserPageState(rows, 25, bad, bad, 2).page).toBe(2);
      expect(sysUserPageState(rows, 25, bad, bad, 2).totalPages).toBe(5);
    }
    // page vượt totalPages thật bị kẹp, không hiện trang giả.
    expect(sysUserPageState(rows, 25, 99, 99, 99).page).toBe(5);
    expect(sysUserPageState(null, 25, 1, 5, 1)).toEqual({
      rows: [], total: 25, page: 1, totalPages: 5,
    });
  });

  it('error object không thành [object Object] (source lock)', () => {
    for (const rel of [
      'src/app/quan-tri/nguoi-dung/SysUserClient.tsx',
      'src/lib/sso-admin-client.ts',
    ]) {
      const src = readFileSync(join(process.cwd(), rel), 'utf8');
      // dot-2140: sso-admin-client dung json?.error (body null khong
      // crash) con SysUserClient json.error — ca hai cung guard typeof
      // + trim, khong '[object Object]'.
      expect(src).toMatch(/typeof json\??\.error === 'string' && json\.error\.trim\(\)/);
      expect(src).not.toContain('json.error ??');
    }
  });
});
