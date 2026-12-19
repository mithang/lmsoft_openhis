import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cellText } from '@/lib/emr-record';

/**
 * dot-1425 — cellText home EMR truyền key thật của cột + nhãn ghzt/blzt.
 * Căn cứ nhãn: ghzt ParityService.cs:13 (0=chưa thu,1=đã thu,2=đã hủy);
 * blzt formatter Blzt cây văn bản gốc (0=Chưa ký,1=Đã ký); RecordStu
 * EnumRecordStu EMR EnumDB.cs (0 Chưa nộp/1 Đã nộp/2 Trả lại/3 Đã nhận).
 * bazt không có trường/enum gốc -> giữ mã thô (residual dot-1312).
 */
const root = join(__dirname, '..', '..');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return p.endsWith('.tsx') ? [p] : [];
  });
}

describe('dot-1425 — EMR cellText key + nhãn trạng thái', () => {
  it('ghzt đủ 0/1/2, blzt ký, RecordStu enum; mã lạ/bazt giữ thô', () => {
    expect(cellText('0', 'ghzt')).toBe('0 — Chưa thu phí');
    expect(cellText(1, 'ghzt')).toBe('1 — Đã thu phí');
    expect(cellText('2', 'ghzt')).toBe('2 — Đã hủy');
    expect(cellText(0, 'blzt')).toBe('0 — Chưa ký');
    expect(cellText('1', 'Blzt')).toBe('1 — Đã ký');
    expect(cellText(2, 'blzt')).toBe('2');
    expect(cellText(0, 'RecordStu')).toBe('0 — Chưa nộp');
    expect(cellText('1', 'RecordStu')).toBe('1 — Đã nộp');
    expect(cellText(2, 'RecordStu')).toBe('2 — Trả lại');
    expect(cellText(3, 'RecordStu')).toBe('3 — Đã nhận');
    expect(cellText(4, 'RecordStu')).toBe('4');
    expect(cellText(1, 'bazt')).toBe('1');
    expect(cellText(null, 'blzt')).toBe('—');
  });

  it('key phân biệt mã/ngày/trạng thái (không key thì sai)', () => {
    expect(cellText(1234567, 'zyh')).toBe('1234567');
    expect(cellText('01000', 'zyh')).toBe('01000');
    expect(cellText(1, 'zt')).toBe('1 — Đang dùng');
    expect(cellText('2026-12-20T00:00:00', 'ryrq')).toBe('20/12/2026');
  });

  it('mọi lời gọi cellText trong src/**/*.tsx đều truyền key', () => {
    const offenders: string[] = [];
    for (const file of tsxFiles(join(root, 'src'))) {
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(/cellText\(([^)]*)\)/g)) {
        if (!m[1].includes(',')) offenders.push(`${file}: cellText(${m[1]})`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('home 8 cột truyền đúng key cột (dot-1439: sex/age/RecordStu thật)', () => {
    const page = readFileSync(join(root, 'src/app/page.tsx'), 'utf8');
    for (const key of ['zyh', 'xm', 'age', 'bqmc', 'cwmc', 'ryrq', 'RecordStu']) {
      expect(page).toContain(`, '${key}')`);
    }
    expect(page).toContain('sexLabel(r.sex');
  });
});
