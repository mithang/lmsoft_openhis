import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as projectMx from '@/app/to-chuc/du-an/project-mx';

/**
 * dot-2625 review109 slice2 (A157 Project/UpdateProjectMx): UI caller
 * đã có từ dot-2520 nhưng còn 2 lỗ trung thực: (1) mxFromRows giữ
 * xmdm không chuẩn ("005"/"+5"/"abc") nên ứng viên 5 không bị loại
 * khỏi danh sách thêm (trùng Mx) và nút xóa dòng "abc" chắc chắn
 * lỗi; (2) reload sau ghi báo "Xóa thành công!" vô điều kiện dù
 * dòng vẫn còn hiệu lực sau reload (backend cũ/race). Fix: chuẩn
 * hoá xmdm id nguyên dương int32 fail-closed + verify-after-write.
 */
const mxFromRows = projectMx.mxFromRows;
const mxWriteReflected = (
  projectMx as unknown as {
    mxWriteReflected?: (
      mx: { xmdm: string }[],
      xmdm: string,
      mode: 'added' | 'removed',
    ) => boolean;
  }
).mxWriteReflected;

const row = (xmdm: unknown) => ({
  kmdm: 'KM1',
  xmdm,
  zt: 1,
  CreatorCode: '000000',
  CreateTime: '2026-12-25',
});

describe('dot2625 A157 mxFromRows chuẩn hoá xmdm', () => {
  it('"005"/"+5" gộp thành một dòng xmdm "5" count 2', () => {
    const mx = mxFromRows([row('005'), row('+5')], 'KM1');
    expect(mx).toHaveLength(1);
    expect(mx[0].xmdm).toBe('5');
    expect(mx[0].count).toBe(2);
  });
  it('xmdm không phải id nguyên dương int32 -> MALFORMED', () => {
    for (const bad of ['abc', '0', '-3', '5.5', '2147483648', true, null]) {
      expect(() => mxFromRows([row(bad)], 'KM1')).toThrow();
    }
  });
  it('xmdm số nguyên dương giữ nguyên dạng chuỗi chuẩn', () => {
    expect(mxFromRows([row(7)], 'KM1')[0].xmdm).toBe('7');
  });
});

describe('dot2625 A157 verify-after-write', () => {
  it('removed: còn dòng (kể cả dạng 005) -> false, hết -> true', () => {
    expect(mxWriteReflected).toBeTypeOf('function');
    expect(mxWriteReflected!([{ xmdm: '5' }], '5', 'removed')).toBe(false);
    expect(mxWriteReflected!([{ xmdm: '005' }], '5', 'removed')).toBe(false);
    expect(mxWriteReflected!([{ xmdm: '6' }], '5', 'removed')).toBe(true);
    expect(mxWriteReflected!([], '5', 'removed')).toBe(true);
  });
  it('added: có dòng -> true, chưa có -> false; xmdm lạ -> false', () => {
    expect(mxWriteReflected!([{ xmdm: '5' }], '005', 'added')).toBe(true);
    expect(mxWriteReflected!([], '5', 'added')).toBe(false);
    expect(mxWriteReflected!([{ xmdm: '5' }], 'abc', 'added')).toBe(false);
    expect(mxWriteReflected!([], 'abc', 'removed')).toBe(false);
  });
});

describe('dot2625 A157 UI caller trung thực', () => {
  const client = readFileSync(
    join(process.cwd(), 'src/app/to-chuc/du-an/ProjectMxClient.tsx'),
    'utf8',
  );
  it('xóa/thêm verify sau reload, không báo thành công vô điều kiện', () => {
    expect(client).toContain('mxWriteReflected');
    expect(client).toContain('vẫn còn hiệu lực');
  });
  it('ghi dùng kmdm của dữ liệu đang hiển thị, nút xóa có aria-label', () => {
    expect(client).toContain('data.detail.kmdm');
    expect(client).toMatch(/aria-label=\{`Xóa chi tiết/);
    expect(client).toContain('role="alert"');
  });
});
