import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2941 (review165 slice2c, X-21 registry — chỉ docs/test,
 * respawn dot-2935/dot-2940 blocked execution-risk): khóa
 * docs/x21-live-coverage.md + docs/x21-promote-checklist.md đồng
 * bộ evidence r164 mà không nâng evidence: sweep 35 route còn
 * đúng 4 checkbox 24x24/viewport trên 2/35 route, dialog/
 * keyboard/ariaSnapshot PASS mẫu, promote chỉ khi re-sweep
 * under44=0 cả 2 viewport + dialog/keyboard/ariaSnapshot PASS
 * lại + parent verify, screen-reader thật BLOCKED (không
 * NVDA/VoiceOver/Orca). X-21 giữ PARTIAL, 459/461 mục.
 * Worker không tự promote.
 */
const root = join(__dirname, '..', '..');
const live = readFileSync(join(root, 'docs/x21-live-coverage.md'), 'utf8');
const checklist = readFileSync(
  join(root, 'docs/x21-promote-checklist.md'),
  'utf8',
);
const liveSection =
  live.split('## Cập nhật dot-2941')[1]?.split('## Registry 69 route')[0] ??
  '';
const checklistSection = checklist.split('## H. dot-2941')[1] ?? '';

describe('dot2941 X-21 registry 138 ô không đổi', () => {
  it('69 route duy nhất, 70 ô PASS r154 + 68 ô chờ r157 = 138', () => {
    const registry = live.split('## Registry 69 route')[1] ?? '';
    const rows = registry
      .split('\n')
      .filter((l) => l.startsWith('| /') || l.startsWith('| Trang'));
    expect(rows).toHaveLength(69);
    const routes = rows.map((l) => l.split('|')[1]?.trim());
    expect(new Set(routes).size).toBe(69);
    const cells = rows.join('\n');
    expect(cells.match(/PASS r154/g) ?? []).toHaveLength(70);
    expect(cells.match(/chờ web-checker r157/g) ?? []).toHaveLength(68);
    expect(70 + 68).toBe(138);
    expect(liveSection).toContain('138 ô = 70/138');
    expect(liveSection).toContain('68/138 evidence r157');
    expect(liveSection).toContain('không thay thế 138 ô');
    expect(checklistSection).toContain('138/138 lượt có evidence');
  });
});

describe('dot2941 X-21 residual r164 đúng 4 checkbox', () => {
  it('BUILD_ID r164, 4/viewport trên 2/35 route, tên checkbox/route', () => {
    for (const doc of [liveSection, checklistSection]) {
      expect(doc).toContain('hH-4M8Cant6koCTWF673Y');
      expect(doc).toContain('92bb3d169');
      expect(doc).toContain('4 control <44px/viewport');
      expect(doc).toContain('2/35 route');
      expect(doc).toContain('33/35 route sạch');
      expect(doc).toContain('/to-chuc/to-hop');
      expect(doc).toContain('`qb`/`yd`/`wd`');
      expect(doc).toContain('/he-thong/thu-vien-chung');
      expect(doc).toContain('1 checkbox `on`');
      expect(doc).toContain('24x24');
      expect(doc).toContain('1440x900');
      expect(doc).toContain('390x844');
    }
    expect(liveSection).toContain('158 control/15 route');
  });

  it('dialog/keyboard/ariaSnapshot PASS mẫu r164, chưa suy cho build mới', () => {
    for (const doc of [liveSection, checklistSection]) {
      expect(doc).toContain('0 control <44px trong dialog');
      expect(doc).toContain('ariaSnapshot');
      expect(doc).toContain('0 control name rỗng');
      expect(doc).toContain('post_delta=0');
    }
    expect(liveSection).toContain('không suy PASS từ test');
    expect(checklistSection).toContain('trước slice sửa');
  });
});

describe('dot2941 X-21 cổng promote + BLOCKED screen-reader', () => {
  it('promote chỉ khi under44=0 2 viewport + dialog/keyboard/ariaSnapshot + parent', () => {
    for (const doc of [liveSection, checklistSection]) {
      expect(doc).toContain('under44=0 cả 2 viewport');
      expect(doc).toContain('dialog');
      expect(doc).toContain('keyboard');
      expect(doc).toContain('ariaSnapshot');
      expect(doc).toContain('overflow ngang 0');
      expect(doc).toContain('#base-hosp-main-content');
      expect(doc).toContain('parent');
      expect(doc).toContain('459/461 mục');
      expect(doc).toContain('X-21 giữ PARTIAL');
      expect(doc).toContain('X-34');
    }
    // Mục H không thêm ô cổng mở: khóa dot2919 giữ đúng 5 ô mục E.
    expect(checklist.match(/- \[ \]/g) ?? []).toHaveLength(5);
  });

  it('BLOCKED thật không NVDA/VoiceOver/Orca, không tự promote', () => {
    for (const doc of [liveSection, checklistSection]) {
      expect(doc).toContain('BLOCKED');
      expect(doc).toContain('không có NVDA');
      expect(doc).toContain('không có VoiceOver');
      expect(doc).toContain('Orca/espeak');
      expect(doc).toContain('không phải PASS screen-reader');
      expect(doc).toContain('worker không');
      expect(doc).toContain('tự quyết (b)');
      expect(doc).not.toContain('X-21 PASS');
      expect(doc).not.toContain('promote X-21 ngay');
    }
  });
});
