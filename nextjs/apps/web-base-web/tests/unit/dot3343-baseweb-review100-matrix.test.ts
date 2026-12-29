import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');

/**
 * dot-3343 slice 1/6 — khóa ma trận review100 web-base-web:
 * denominator 131 action Web MVC gốc (82 tường minh + 4 kế thừa Login
 * + 45 kế thừa Index/Form/Details), trạng thái khởi đầu
 * PASS 106 / PARTIAL 5 / MISSING 1 / BLOCKED 19; dot-3354
 * cập nhật sau vòng 1 đã merge (dot-3347 đóng 3 PARTIAL):
 * PASS 109 / PARTIAL 2 / MISSING 1 / BLOCKED 19.
 * Đổi trạng thái một mục phải sửa cả bảng tổng trong docs, test này đỏ
 * nếu tổng lệch 131 hoặc số đếm theo trạng thái không khớp bảng tổng.
 */
describe('dot-3343 ma trận review100 web-base-web', () => {
  const rows = [...doc.matchAll(/^\| (\d+) \| `([A-Za-z]+)\/([A-Za-z]+)` \|.*\| (PASS|PARTIAL|MISSING|BLOCKED) \|/gm)];

  it('đủ 131 mục, đánh số 1..131 không trùng controller/action', () => {
    expect(rows).toHaveLength(131);
    expect(rows.map((r) => Number(r[1]))).toEqual(Array.from({ length: 131 }, (_, i) => i + 1));
    const keys = rows.map((r) => `${r[2]}/${r[3]}`);
    expect(new Set(keys).size).toBe(131);
  });

  it('số đếm theo trạng thái khớp bảng tổng sau vòng 1 đã merge', () => {
    const count = (s: string) => rows.filter((r) => r[4] === s).length;
    expect(count('PASS')).toBe(109);
    expect(count('PARTIAL')).toBe(2);
    expect(count('MISSING')).toBe(1);
    expect(count('BLOCKED')).toBe(19);
    expect(doc).toContain('PASS 109 + PARTIAL 2 + MISSING 1 + BLOCKED 19 = 131');
  });

  it('denominator và mẫu số hiệu lực đề xuất ghi rõ, chưa tự loại', () => {
    expect(doc).toContain('| **Tổng denominator** | **131** |');
    expect(doc).toContain('131 − 18 BLOCKED chết/hard-ban');
    expect(doc).toContain('cần user ký; slice này không tự loại');
  });

  it('các mục không PASS đều có tên rõ để slice sau đóng', () => {
    const nonPass = rows.filter((r) => r[4] !== 'PASS').map((r) => `${r[2]}/${r[3]}:${r[4]}`);
    expect(nonPass).toContain('Login/GetUALoginAddres:MISSING');
    expect(nonPass).toContain('ClientsData/GetClientsDataJson:BLOCKED');
    expect(nonPass).toContain('Login/ReturnSSOHome:PARTIAL');
    expect(nonPass).toContain('Organize/GetGridJson:PARTIAL');
    expect(nonPass).not.toContain('Application/UpdateAuthOrganizeList:PARTIAL');
    expect(nonPass.filter((x) => x.endsWith('/Details:BLOCKED'))).toHaveLength(16);
  });
});
