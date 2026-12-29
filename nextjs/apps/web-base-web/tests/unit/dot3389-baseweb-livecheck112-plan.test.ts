import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const planPath = join(root, 'docs/livecheck112-plan.md');
const plan = readFileSync(planPath, 'utf8');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');

/**
 * dot-3389 vòng 8 slice 2/6 — khóa kế hoạch kiểm tra trực tiếp 112
 * mục của web-base-web: tổng đúng 112, mã LC và số mục ma trận không
 * trùng, phủ đúng tập PASS-code của mẫu số hiệu lực trong ma trận,
 * bảy họ chức năng cộng đúng 112, trạng thái trung thực là PASS-code
 * chưa live (PASS live 0/112), thứ tự đợt L1–L7 rồi L8 hồi quy và
 * tiêu chí promote từng mục kèm parent verify.
 */
describe('dot-3389 kế hoạch kiểm tra trực tiếp 112 mục web-base-web', () => {
  const rows = [
    ...plan.matchAll(
      /^\| (LC-\d{3}) \| (\d+) \| `([A-Za-z]+)\/([A-Za-z]+)` \| .* \| (F[1-7]) \| (L[1-7]) \| ([^|]+) \|/gm,
    ),
  ];

  it('bảng có đúng 112 mục, mã LC và số mục ma trận không trùng', () => {
    expect(existsSync(planPath)).toBe(true);
    expect(rows).toHaveLength(112);
    expect(new Set(rows.map((r) => r[1])).size).toBe(112);
    expect(new Set(rows.map((r) => Number(r[2]))).size).toBe(112);
    expect(rows.map((r) => r[1])).toEqual(
      Array.from({ length: 112 }, (_, i) => `LC-${String(i + 1).padStart(3, '0')}`),
    );
  });

  it('phủ đúng tập 112 mục PASS-code của ma trận, không thừa không thiếu', () => {
    const passItems = [
      ...matrix.matchAll(/^\| (\d+) \| `[^`]+` \|.*\| PASS \|/gm),
    ].map((r) => Number(r[1]));
    expect(passItems).toHaveLength(112);
    expect(rows.map((r) => Number(r[2])).sort((a, b) => a - b)).toEqual(passItems);
    // Controller/action trong kế hoạch khớp ma trận theo từng số mục.
    const matrixByItem = new Map(
      [...matrix.matchAll(/^\| (\d+) \| `([A-Za-z]+)\/([A-Za-z]+)` \|/gm)].map(
        (r) => [Number(r[1]), `${r[2]}/${r[3]}`],
      ),
    );
    for (const r of rows) {
      expect(`${r[3]}/${r[4]}`, r[1]).toBe(matrixByItem.get(Number(r[2])));
    }
  });

  it('bảy họ chức năng cộng đúng 112 với số mục từng họ cố định', () => {
    const count = (fam: string) => rows.filter((r) => r[5] === fam).length;
    expect(count('F1')).toBe(10);
    expect(count('F2')).toBe(13);
    expect(count('F3')).toBe(16);
    expect(count('F4')).toBe(25);
    expect(count('F5')).toBe(20);
    expect(count('F6')).toBe(15);
    expect(count('F7')).toBe(13);
    expect(plan).toContain('10 + 16 + 13 + 25 + 20 + 15 + 13 = 112');
  });

  it('trạng thái trung thực: mọi mục PASS-code chưa live, PASS live 0/112', () => {
    for (const r of rows) {
      expect(r[7].trim(), r[1]).toBe('PASS-code — chưa live');
    }
    expect(plan).toContain('PASS-code **112/112**');
    expect(plan).toContain('PASS trực tiếp (live) **0/112**');
    expect(plan).toContain('chưa live **112/112**');
    expect(plan).toContain('không nâng mục nào lên');
    expect(plan).toContain('không mở cổng xóa Web MVC');
  });

  it('thứ tự đợt L1–L7 theo họ rồi L8 hồi quy toàn bộ', () => {
    const dotOf = (fam: string) =>
      [...new Set(rows.filter((r) => r[5] === fam).map((r) => r[6]))];
    expect(dotOf('F1')).toEqual(['L1']);
    expect(dotOf('F3')).toEqual(['L2']);
    expect(dotOf('F2')).toEqual(['L3']);
    expect(dotOf('F4')).toEqual(['L4']);
    expect(dotOf('F5')).toEqual(['L5']);
    expect(dotOf('F6')).toEqual(['L6']);
    expect(dotOf('F7')).toEqual(['L7']);
    expect(plan).toContain('**L8 hồi quy toàn bộ**');
    expect(plan).toContain('phiên để yên quá 30 phút');
    expect(plan).toContain('100 vòng review thật');
  });

  it('tiêu chí promote từng mục và quy tắc an toàn live-check', () => {
    for (const needle of [
      '## Tiêu chí nâng trạng thái (promote) từng mục',
      'parent verify bằng chứng rồi mới ghi PASS live',
      'hạ xuống PARTIAL',
      'Không nâng theo họ hàng',
      'Đăng nhập demo tối đa một lần mỗi cổng',
      'sai một lần là dừng',
      'hàng giả đánh dấu rõ',
      'IDENTITY_SIG_INVALID',
      'http://127.0.0.1:5208',
      'desktop + mobile',
      'tiếng Việt đủ dấu',
    ]) {
      expect(plan, needle).toContain(needle);
    }
    // Mỗi mục có tiêu chí promote riêng không rỗng ở cột cuối.
    const criteria = [...plan.matchAll(/^\| LC-\d{3} \|.*\| ([^|]{20,}) \|$/gm)];
    expect(criteria).toHaveLength(112);
  });

  it('kế hoạch không chứa chữ Hán và ghi nguồn đối chiếu thật', () => {
    expect(plan).not.toMatch(/[㐀-鿿]/);
    expect(plan).toContain('dot-3389');
    expect(plan).toContain('5dc9c9148');
    expect(plan).toContain('37 `page.tsx`');
    expect(plan).toContain('20 controller');
  });
});
