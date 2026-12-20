import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inferredColumnKeys } from '@/components/BaseCrudClient';

// dot-2043: BaseCrudClient (web-base-web) cột suy từ row khi fields
// rỗng cắt slice(0, 8) im lặng — cột thứ 9 trở đi mất không dấu vết.
// Nay ghi rõ tổng cột suy được (mẫu dot-2042 EMR/MRMS), không đổi
// payload/form/cột hiển thị.
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8');

describe('dot-2043 base-web BaseCrudClient cột suy', () => {
  it('inferredColumnKeys giữ thứ tự, loại trường kỹ thuật dot-1410, giữ mã nghiệp vụ', () => {
    const rows = [
      { Id: '1', code: 'A', name: 'a', OrganizeId: 'o', CreatorCode: 'c', CreateTime: 't' },
      { code: 'B', zt: '1', parentCode: 'P', LastModifyTime: 't2', ModifierCode: 'm' },
    ];
    expect(inferredColumnKeys(rows)).toEqual(['code', 'name', 'zt', 'parentCode']);
    expect(inferredColumnKeys([])).toEqual([]);
  });

  it('tổng cột suy > 8 là điều kiện hiện ghi chú; hiển thị vẫn 8 cột đầu', () => {
    const row = Object.fromEntries(
      Array.from({ length: 12 }, (_, i) => [`col${i}`, i]),
    );
    const keys = inferredColumnKeys([row]);
    expect(keys).toHaveLength(12);
    expect(keys.slice(0, 8)).toHaveLength(8);
  });

  it('chỉ quét 20 dòng đầu như cũ', () => {
    const rows = [
      ...Array.from({ length: 20 }, () => ({ a: 1 })),
      { late: 1 },
    ];
    expect(inferredColumnKeys(rows)).toEqual(['a']);
  });

  it('UI ghi rõ hiển thị X cột đầu trên tổng Y, chỉ khi fields rỗng và bị cắt', () => {
    const text = read('src/components/BaseCrudClient.tsx');
    expect(text).toContain('inferredKeys.slice(0, 8)');
    expect(text).toContain('!config.fields.length && inferredKeys.length > columns.length');
    expect(text).toContain(
      'Hiển thị {columns.length} cột đầu trên tổng {inferredKeys.length} cột dữ liệu gốc.',
    );
  });
});
