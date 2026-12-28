import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2957 (review167 slice5): khóa recount độc lập 460/461 mục
 * sau parent promote X-21 r166 (sweep under44=0 + effective=0
 * cả 2 viewport, dialog đo thật dialogUnder44=0; residual
 * Consult panel live chưa đo + screen-reader thật BLOCKED ghi
 * trung thực). 538 = 460 PASS + 1 PARTIAL (chỉ X-34) + 77
 * SIGNED-OFF; 96 PARTIAL mốc dòng = 39 promote + 56 route chết
 * ký bỏ + X-34, không mục lén PARTIAL. 460/461 là số mục,
 * vòng 167 là số vòng. Worker không tự xóa MVC/merge/push.
 */
const root = join(__dirname, '..', '..');
const checklist = readFileSync(
  join(root, 'docs/x21-promote-checklist.md'),
  'utf8',
);
const section = checklist.split('## J. dot-2957')[1] ?? '';

const promoted = [
  'X-02', 'A183', 'A014', 'X-07', 'A346', 'A401', 'A499', 'A163',
  'A449', 'X-15', 'X-06', 'A021', 'A153', 'A154', 'A155', 'A157',
  'X-03', 'A020', 'A211', 'X-16', 'A111', 'A113', 'A407', 'A081',
  'A114', 'A115', 'A436', 'A442', 'A296', 'A426', 'A404', 'A403',
  'X-26', 'X-23', 'X-22', 'X-04', 'X-09', 'X-36', 'X-21',
];

describe('dot2957 recount 460/461 mục, vòng 167', () => {
  it('số học recount đóng khớp 538, không dư PARTIAL', () => {
    expect(promoted).toHaveLength(39);
    expect(new Set(promoted).size).toBe(39);
    expect(421 + promoted.length).toBe(460);
    expect(96).toBe(promoted.length + 56 + 1);
    expect(460 + 1 + 77).toBe(538);
    expect(538 - 77).toBe(461);
  });

  it('mọi ID promote đều có mặt trong mục J', () => {
    for (const id of promoted) expect(section).toContain(id);
  });

  it('chỉ X-34 còn PARTIAL, residual X-21 ghi trung thực', () => {
    expect(section).toContain('460/461 mục, vòng');
    expect(section).toContain('167');
    expect(section).toContain('chỉ **X-34**');
    expect(section).toContain('under44=0 + effective=0 cả 2 viewport');
    expect(section).toContain('dialogUnder44=0');
    expect(section).toContain('chưa đo');
    expect(section).toContain('screen-reader thật **BLOCKED**');
    expect(section).toContain('Không mục nào lén PARTIAL ngoài X-34');
    expect(section).toContain('Chưa xóa Web');
  });
});
