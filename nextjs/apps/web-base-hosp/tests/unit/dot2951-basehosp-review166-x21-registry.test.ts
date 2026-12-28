import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2951 (review166 slice4b, X-21 registry — chỉ docs/test,
 * respawn dot-2946 blocked execution-risk, wt-2946 giữ nguyên):
 * khóa docs/x21-live-coverage.md + docs/x21-promote-checklist.md
 * đồng bộ evidence r165 mà không nâng evidence: sweep 35 route
 * vẫn 4 control 24x24/viewport trên 2/35 route vì globals
 * specificity 0-1-1 thắng utility h-11/w-11 (dot-2934 không
 * hiệu quả live), dialog/keyboard dot-2937 PASS (harness dialog
 * lỗi opener.first.focus nên chưa đo), 36 họ + idle PASS,
 * promote r166 chỉ khi sửa globals + re-sweep under44=0 cả 2
 * viewport + dialog đo thật + 36 họ/idle + parent verify,
 * screen-reader thật BLOCKED (không NVDA/VoiceOver/Orca).
 * X-21 giữ PARTIAL, 459/461 mục. Worker không tự promote.
 */
const root = join(__dirname, '..', '..');
const live = readFileSync(join(root, 'docs/x21-live-coverage.md'), 'utf8');
const checklist = readFileSync(
  join(root, 'docs/x21-promote-checklist.md'),
  'utf8',
);
const liveSection =
  live.split('## Cập nhật dot-2951')[1]?.split('## Registry 69 route')[0] ??
  '';
const checklistSection = checklist.split('## I. dot-2951')[1] ?? '';

describe('dot2951 X-21 registry 138 ô không đổi', () => {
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

describe('dot2951 X-21 residual r165 vẫn 4/viewport do specificity', () => {
  it('BUILD_ID r165, 4/viewport trên 2/35 route, radio/select-all', () => {
    for (const doc of [liveSection, checklistSection]) {
      expect(doc).toContain('px1MTq-cvDQfRdgHM_p3X');
      expect(doc).toContain('4144ac0a8');
      expect(doc).toContain('4');
      expect(doc).toContain('control <44px/viewport');
      expect(doc).toContain('2/35 route');
      expect(doc).toContain('33/35 route sạch');
      expect(doc).toContain('/to-chuc/to-hop');
      expect(doc).toContain('3 radio 24x24');
      expect(doc).toContain('`qb`/`yd`/`wd`');
      expect(doc).toContain('/he-thong/thu-vien-chung');
      expect(doc).toContain('select-all');
      expect(doc).toContain('1440x900');
      expect(doc).toContain('390x844');
      expect(doc).toContain('totalUnder44=4');
      expect(doc).toContain('under44Effective=1');
    }
  });

  it('root cause specificity 0-1-1 thắng 0-1-0, fix :where/not(.h-11)', () => {
    for (const doc of [liveSection, checklistSection]) {
      expect(doc).toContain('specificity');
      expect(doc).toContain('0-1-1');
      expect(doc).toContain('0-1-0');
      expect(doc).toContain('1.5rem');
      expect(doc).toContain(':where(');
      expect(doc).toContain('not(.h-11)');
      expect(doc).toContain('ConsultClient');
      expect(doc).toContain('p-2.5');
    }
    expect(checklistSection).toContain('không hiệu quả live');
    expect(liveSection).toContain('sửa class thêm nữa không có tác dụng');
  });

  it('dialog/keyboard PASS r165, harness dialog chưa đo ghi rõ', () => {
    for (const doc of [liveSection, checklistSection]) {
      expect(doc).toContain('0 control <44px trong');
      expect(doc).toContain('dialog');
      expect(doc).toContain('keyboard');
      expect(doc).toContain('ariaSnapshot');
      expect(doc).toContain('0 control name rỗng');
      expect(doc).toContain('post_delta=0');
      expect(doc).toContain('opener.first');
      expect(doc).toContain('chưa đo');
      expect(doc).toContain('36 họ PASS');
      expect(doc).toContain('idle');
    }
  });
});

describe('dot2951 X-21 cổng promote r166 + BLOCKED screen-reader', () => {
  it('promote chỉ khi under44=0 2 viewport + dialog đo thật + 36 họ/idle + parent', () => {
    for (const doc of [liveSection, checklistSection]) {
      expect(doc).toContain('under44=0 cả 2 viewport');
      expect(doc).toContain('dialog đo thật');
      expect(doc).toContain('opener.first()');
      expect(doc).toContain('36');
      expect(doc).toContain('họ PASS');
      expect(doc).toContain('overflow ngang 0');
      expect(doc).toContain('#base-hosp-main-content');
      expect(doc).toContain('parent');
      expect(doc).toContain('459/461 mục');
      expect(doc).toContain('X-21 giữ PARTIAL');
      expect(doc).toContain('X-34');
    }
    // Mục I không thêm ô cổng mở: khóa dot2919 giữ đúng 5 ô mục E.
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
