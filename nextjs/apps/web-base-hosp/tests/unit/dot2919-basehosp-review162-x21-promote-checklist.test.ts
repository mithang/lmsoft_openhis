import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2919 (review162 slice6, X-21 promote checklist — chỉ
 * docs/test): khóa số liệu trong docs/x21-promote-checklist.md
 * khớp docs hiện có (x21-live-coverage, a11y-responsive-matrix)
 * và quét code thật, để checklist không lệch evidence khi xét
 * promote. Không sửa component/Shell/test dot2901/2907/2912.
 * Verdict khóa cứng: chưa promote, screen-reader BLOCKED không
 * NVDA/VoiceOver/Orca, aria-tree không phải PASS screen-reader.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const checklist = read('docs/x21-promote-checklist.md');
const live = read('docs/x21-live-coverage.md');
const matrix = read('docs/a11y-responsive-matrix.md');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return name.endsWith('.tsx') ? [p] : [];
  });
}
const srcTsx = tsxFiles(join(root, 'src')).map((p) =>
  readFileSync(p, 'utf8'),
);

describe('dot2919 X-21 checklist registry 138/138 khớp docs', () => {
  it('69 route x 2 = 138, 70 r154 + 68 r157, BUILD_ID khớp', () => {
    for (const doc of [checklist, live]) {
      expect(doc).toContain('138/138');
      expect(doc).toContain('70/138');
      expect(doc).toContain('68/138');
      expect(doc).toContain('VZ31vwlTRUXf-H1pyTw_U');
      expect(doc).toContain('WTPO5TvasoCu3ZiJiMopK');
    }
    expect(70 + 68).toBe(138);
    expect(checklist).toContain('66 lượt PASS http 200');
    expect(checklist).toContain('2 lượt');
    expect(live).toContain('66 lượt PASS');
  });

  it('bảng registry đúng 69 dòng, 70 ô PASS r154, 68 ô chờ r157', () => {
    const registry = live.split('## Registry 69 route')[1] ?? '';
    const rows = registry
      .split('\n')
      .filter((l) => l.startsWith('| /') || l.startsWith('| Trang'));
    expect(rows.length).toBe(69);
    const cells = rows.join('\n');
    expect(cells.match(/PASS r154/g) ?? []).toHaveLength(70);
    expect(cells.match(/chờ web-checker r157/g) ?? []).toHaveLength(68);
    // Checklist không tự nâng evidence: ghi rõ ô chờ + parent cập nhật.
    expect(checklist).toContain('không phải PASS toàn bộ 138');
    expect(checklist).toContain('parent cập nhật từng ô');
  });
});

describe('dot2919 X-21 checklist 44px khớp chuỗi residual', () => {
  it('19 + 29 + 33 + 28 = 109/109, từng bước có trong docs gốc', () => {
    expect(19 + 29 + 33 + 28).toBe(109);
    expect(checklist).toContain('19 + 29 + 33 + 28 = 109/109');
    expect(live).toContain('19/109');
    expect(matrix).toContain('19/109');
    expect(live).toContain('90 -> **61 instance/16 file**');
    expect(live).toContain('61/16 -> **33 instance/9 file**');
    expect(checklist).toContain('90 instance/19 file');
    expect(checklist).toContain('61 instance/16 file');
    expect(checklist).toContain('28 instance/7 file');
  });

  it('quét code: min-h/min-w dưới 44px = 0, min-h-[44px] >= 109', () => {
    const under = srcTsx.flatMap(
      (s) => s.match(/min-[hw]-\[(?:3[0-9]|4[0-3])px\]/g) ?? [],
    );
    expect(under).toEqual([]);
    const at44 = srcTsx.flatMap((s) => s.match(/min-h-\[44px\]/g) ?? []);
    expect(at44.length).toBeGreaterThanOrEqual(109);
    expect(checklist).toContain('= 0 instance');
    // Residual ngoài mẫu số ghi trung thực, chưa verdict live.
    expect(checklist).toContain('h-6 w-6');
    expect(checklist).toContain('boundingBox');
  });
});

describe('dot2919 X-21 checklist keyboard/aria + BLOCKED', () => {
  it('Shell 3 landmark + audit tĩnh khớp docs gốc', () => {
    for (const name of [
      'Thanh bên quản trị Base HOSP',
      'Điều hướng chính Base HOSP',
      'Nội dung chính Base HOSP',
    ]) {
      expect(checklist).toContain(name);
      expect(live).toContain(name);
    }
    expect(checklist).toContain('#base-hosp-main-content');
    expect(live).toContain('291 `aria-label`');
    expect(checklist).toContain('291 `aria-label`');
    expect(checklist).toContain('ariaSnapshot()');
    expect(checklist).toContain('chưa chạy');
  });

  it('screen-reader BLOCKED rõ không NVDA/VoiceOver/Orca', () => {
    for (const needle of [
      'BLOCKED',
      'không có NVDA',
      'không có VoiceOver',
      'không có Orca',
      'không phải PASS screen-reader',
      'worker không',
      'tự quyết (b)',
    ]) {
      expect(checklist).toContain(needle);
    }
    expect(live).toContain('VM không có NVDA/Orca/espeak');
    expect(live).toContain('BLOCKED không NVDA/VoiceOver');
  });

  it('verdict chưa promote, cổng còn lại để mở cho parent', () => {
    expect(checklist).toContain('CHƯA promote, X-21 giữ PARTIAL');
    expect(checklist).toContain('- [x] Registry 138/138');
    expect(checklist.match(/- \[ \]/g) ?? []).toHaveLength(5);
    expect(checklist).not.toContain('X-21 PASS');
    expect(checklist).not.toContain('promote X-21 ngay');
  });
});
