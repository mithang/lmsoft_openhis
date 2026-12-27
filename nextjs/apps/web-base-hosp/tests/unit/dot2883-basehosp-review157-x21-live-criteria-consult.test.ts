import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2883 (review157 slice4, X-21): khóa tiêu chí live 68 lượt
 * còn lại (34 route chờ × desktop/mobile) cho web-checker r157
 * trong docs/x21-live-coverage.md — từng route chờ phải có đúng
 * 1 dòng tiêu chí probe đặc thù + evidence, không route nào bị
 * bỏ sót/trùng, và checklist PASS/FAIL/stop dùng chung phải đủ
 * (invalid-only, 0 POST ghi, counts, keyboard/focus-return,
 * aria-invalid/label, screenshot, session). Kèm sửa defect a11y
 * Consult còn lại: nút Tạo phòng khám chuyên gia disabled vì
 * prerequisite (chưa nạp/lỗi/rỗng/chưa chọn) nên bàn phím/screen
 * reader không tới được lý do (họ dot-2805/2860), 2 ô tổ chức/
 * khoa disabled gắn "*" không required/aria-readonly (residual
 * dot-2685), vùng bấm 36/40px dưới chuẩn 44px của portal.
 */
const root = join(__dirname, '..', '..');
const doc = readFileSync(join(root, 'docs/x21-live-coverage.md'), 'utf8');
const consult = readFileSync(
  join(root, 'src/app/he-thong/tu-van/ConsultClient.tsx'),
  'utf8',
);

function registryRows(): string[][] {
  return doc
    .slice(doc.indexOf('## Registry 69 route'))
    .split('\n')
    .filter((l) => l.startsWith('| /'))
    .map((l) => l.split('|').map((c) => c.trim()));
}

function criteriaSection(): string {
  const start = doc.indexOf('## Tiêu chí khóa 68 lượt live r157');
  expect(start, 'thiếu mục tiêu chí r157').toBeGreaterThan(-1);
  const end = doc.indexOf('\n## Registry 69 route', start);
  expect(end, 'mục tiêu chí phải đứng trước registry').toBeGreaterThan(start);
  return doc.slice(start, end).replace(/\s+/g, ' ');
}

describe('dot-2883 X-21 tiêu chí khóa 68 lượt live r157', () => {
  it('registry vẫn 138 ô: 70 PASS-evidence r154 + 68 chờ (34 route)', () => {
    const rows = registryRows();
    expect(rows).toHaveLength(69);
    const pass = rows.filter((r) => r[5].includes('PASS r154') && r[6].includes('PASS r154'));
    const waiting = rows.filter(
      (r) => r[5].includes('chờ web-checker') && r[6].includes('chờ web-checker'),
    );
    expect(pass).toHaveLength(35);
    expect(waiting).toHaveLength(34);
  });

  it('bảng tiêu chí phủ đúng 34 route chờ, không trùng/không sót, mỗi dòng có probe + evidence', () => {
    const waitingRoutes = registryRows()
      .filter((r) => r[5].includes('chờ web-checker'))
      .map((r) => r[1])
      .sort();
    const rawSection = doc.slice(
      doc.indexOf('## Tiêu chí khóa 68 lượt live r157'),
      doc.indexOf('\n## Registry 69 route'),
    );
    const criteriaRows = rawSection
      .split('\n')
      .filter((l) => l.startsWith('| /'))
      .map((l) => l.split('|').map((c) => c.trim()));
    expect(criteriaRows).toHaveLength(34);
    expect(criteriaRows.map((r) => r[1]).sort()).toEqual(waitingRoutes);
    for (const r of criteriaRows) {
      expect(r[2].length, `${r[1]} thiếu probe đặc thù`).toBeGreaterThan(20);
      expect(r[3], `${r[1]} thiếu evidence`).toContain('screenshot');
      expect(r[3], `${r[1]} thiếu post_delta`).toContain('post_delta=0');
    }
  });

  it('checklist PASS dùng chung đủ 10 nhóm kiểm từng lượt', () => {
    const s = criteriaSection();
    for (const term of [
      'BUILD_ID',
      'Locked=0',
      'overflow ngang 0px',
      'console error 0',
      'ảnh vỡ 0',
      'title',
      'h1',
      'screenshot desktop',
      'screenshot mobile',
      'focus-visible',
      'Escape',
      'aria-invalid',
      'aria-describedby',
      'focus ô sai đầu tiên',
      '44px',
      'invalid-only',
      '0 POST ghi DB',
      'counts',
      'session',
      'idle',
    ]) {
      expect(s, `checklist thiếu ${term}`).toContain(term);
    }
  });

  it('điều kiện FAIL/stop + trường hợp đặc biệt ghi rõ, không bịa PASS', () => {
    const s = criteriaSection();
    for (const term of [
      'FAIL',
      'BLOCKED',
      'dừng',
      'không bịa mã',
      'ZZFAKE',
      '/forbidden',
      '403',
      '/doi-mat-khau',
      'must-change',
      'Route động',
      'mã thật từ trang danh sách cha',
      'Screen-reader',
      'Shell aside',
    ]) {
      expect(s, `tiêu chí thiếu ${term}`).toContain(term);
    }
  });
});

describe('dot-2883 Consult a11y defect còn lại', () => {
  it('nút Tạo chuyên gia chỉ disabled khi saving, bấm thiếu prerequisite ra lỗi inline + focus', () => {
    expect(consult).not.toContain(
      'disabled={saving || !experts || experts.length === 0 || picked.length === 0}',
    );
    expect(consult).toContain('id="consult-expert-submit-btn"');
    expect(consult).toMatch(/id="consult-expert-submit-btn"[\s\S]{0,300}disabled=\{saving\}/);
    expect(consult).toContain('consult-expert-pick-error');
    expect(consult).toContain('Hãy chọn ít nhất một chuyên gia');
    expect(consult).toContain('data-consult-expert-check');
  });

  it('checkbox chuyên gia gắn aria-invalid/describedby khi lỗi chọn, đổi chọn xóa lỗi', () => {
    expect(consult).toMatch(
      /data-consult-expert-check[\s\S]{0,500}aria-invalid=\{expertPickError \? true : undefined\}/,
    );
    expect(consult).toMatch(
      /aria-describedby=\{expertPickError \? 'consult-expert-pick-error' : undefined\}/,
    );
    expect(consult).toContain('setExpertPickError(\'\')');
  });

  it('2 ô tổ chức/khoa readonly tới được bằng bàn phím, không "*" treo', () => {
    expect(consult).not.toContain('Tổ chức *');
    expect(consult).not.toContain('Khoa *');
    expect(consult).toMatch(/id="consult-org-name"[^>]*readOnly/);
    expect(consult).toMatch(/id="consult-dept-name"[^>]*readOnly/);
    expect(consult).toContain('aria-readonly="true"');
  });

  it('vùng bấm Consult đạt 44px (nút/input/nhãn checkbox chuyên gia)', () => {
    expect(consult).not.toContain('min-h-[36px]');
    expect(consult).not.toContain('min-h-[40px]');
    expect(consult).toContain('min-h-[44px]');
  });
});
