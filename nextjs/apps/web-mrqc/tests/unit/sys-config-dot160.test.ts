import { describe, expect, it } from 'vitest';
import { SysConfigSchema } from '@/lib/mrqc-api';

describe('dot-160 Sys_Config MRQC', () => {
  it('parse dòng Sys_Config (số/bool ép chuỗi, px giữ số)', () => {
    const row = SysConfigSchema.parse({
      Id: 'id1', Code: 'A', Name: 'Tên', Value: 123, Memo: null, px: 1, zt: '1',
    });
    expect(row.Code).toBe('A');
    expect(row.Value).toBe('123');
    expect(row.px).toBe(1);
  });
  it('danh sách rỗng hợp lệ (DB demo MRQC 0 dòng)', () => {
    expect(SysConfigSchema.array().parse([])).toEqual([]);
  });
});
