import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2964 (review168 slice5, ma tran 460/461 muc con X-34):
 * residual r167 web-checker — probe Consult panel strict-mode
 * resolved 2 elements khi driver tu tag DOM (tag cu khong xoa
 * giua cac khoa), idle/session chua chay vi VM reboot + RAM.
 * Ra code: bang khoa chi render 1 ban (khong ban desktop/mobile
 * an), nhung id nut dong theo deptIdx khong on dinh — tim khoa
 * khi panel dang mo thi id cung chi so tro sang khoa khac, dong
 * panel tra focus ve sai khoa; opener bi loc khoi luoi thi focus
 * roi BODY. Senior tu approve theo pattern panel HIS trong
 * portal (CatalogClient select-${code}, UsersClient
 * row-${account}, SysDictionary open-${type}, SystemApps
 * app-detail-btn-${appId}): id + data-testid duy nhat theo ma
 * khoa (deptsFromRows dedupe Code, cam khoang trang) / gh
 * chuyen gia (expertsFromRows dedupe gh, cam khoang trang/phay)
 * de web-checker locate strict-mode visible-only khong can tag
 * DOM; dong panel fallback ve consult-dept-panel khi opener
 * khong con; 3 nut Tai lai (khoa/chuyen gia/thuong) khoa khi
 * saving nhu dot-2959 (phong/phong kham da khoa). Giu 44px,
 * focus opener, saving lock dot-2959, nghiep vu/API khong doi.
 * Idle/session la viec live cua web-checker (checklist trong
 * report slice5 r168), test nay khoa tien dieu kien selector.
 */
const root = join(__dirname, '..', '..');
const consult = readFileSync(
  join(root, 'src/app/he-thong/tu-van/ConsultClient.tsx'),
  'utf8',
);
const consultLib = readFileSync(
  join(root, 'src/app/he-thong/tu-van/consult.ts'),
  'utf8',
);

function tagAround(needle: string, open = '<button'): string {
  const at = consult.indexOf(needle);
  expect(at, needle).toBeGreaterThanOrEqual(0);
  const start = consult.lastIndexOf(open, at);
  const end = consult.indexOf('>', at);
  return consult.slice(start, end + 1);
}

describe('dot2964 review168 slice5 consult panel selector/focus/saving', () => {
  it('id + data-testid nut dong duy nhat theo ma khoa, khong theo chi so dong', () => {
    expect(consult).not.toContain('deptIdx');
    expect(consult).toContain('id={`consult-expert-btn-${dept.code}`}');
    expect(consult).toContain('id={`consult-normal-btn-${dept.code}`}');
    expect(consult).toContain('data-testid={`consult-expert-open-${dept.code}`}');
    expect(consult).toContain('data-testid={`consult-normal-open-${dept.code}`}');
    expect(consult).toContain('data-testid={`consult-dept-select-${dept.code}`}');
    expect(consult).toContain(
      'void openExpert(dept, `consult-expert-btn-${dept.code}`)',
    );
    expect(consult).toContain(
      'void openNormal(dept, `consult-normal-btn-${dept.code}`)',
    );
    // Tien dieu kien duy nhat: dedupe Code + cam khoang trang.
    expect(consultLib).toContain('if (seen.has(code)) continue;');
    expect(consultLib).toContain('/\\s/.test(code)');
  });

  it('checkbox chuyen gia data-testid duy nhat theo gh, giu hook cu + 44px', () => {
    const tag = tagAround('data-consult-expert-check=""', '<input');
    expect(tag).toContain('data-testid={`consult-expert-check-${expert.gh}`}');
    expect(tag).toContain('h-11 w-11 shrink-0 p-2.5');
    expect(tag).toContain('disabled={saving}');
    expect(consultLib).toContain('/[\\s,]/.test(gh)');
    // Nhan bao checkbox >=44px, nut dong/panel min-h 44px.
    expect(consult).toContain('flex min-h-[44px] items-center gap-2');
    expect(consult).toContain('min-h-[44px] min-w-[44px]');
    expect(consult).toContain("'inline-flex min-h-[44px] items-center rounded-md bg-teal-700");
    expect(consult).toContain("'inline-flex min-h-[44px] items-center rounded-md border");
  });

  it('panel singleton data-testid duy nhat cho submit/dong/tai lai', () => {
    for (const testId of [
      'consult-dept-retry',
      'consult-room-retry',
      'consult-expert-retry',
      'consult-expert-submit',
      'consult-expert-close',
      'consult-normal-retry',
      'consult-normal-submit',
      'consult-normal-close',
      'consult-dept-count',
      'consult-room-count',
      'consult-expert-count',
    ]) {
      const occurrences = consult.split(`data-testid="${testId}"`).length - 1;
      expect(occurrences, testId).toBe(1);
    }
    // Bang khoa/phong chi 1 ban render: khong ban an desktop/mobile.
    expect(consult.split('aria-labelledby="consult-dept-heading"').length - 1).toBe(3);
    expect(consult).not.toMatch(/hidden[^"]*(?:md:|lg:)|(?:md:|lg:)[^"]*hidden/);
  });

  it('dong panel tra focus ve opener dung khoa, opener mat thi fallback board khoa', () => {
    const closeAt = consult.indexOf('function closePanel() {');
    const closeBody = consult.slice(closeAt, consult.indexOf('\n  }', closeAt));
    expect(closeBody).toContain('document.getElementById(openerId)');
    expect(closeBody).toContain("document.getElementById('consult-dept-panel')?.focus()");
    expect(consult).toContain('id="consult-dept-panel"');
    expect(consult).toContain('tabIndex={-1}');
  });

  it('saving lock dot-2959 giu + 3 nut Tai lai khoa khi saving', () => {
    expect(consult.split('if (savingRef.current) return;').length - 1).toBeGreaterThanOrEqual(3);
    for (const testId of [
      'consult-dept-retry',
      'consult-room-retry',
      'consult-expert-retry',
      'consult-normal-retry',
      'consult-expert-submit',
      'consult-expert-close',
      'consult-normal-submit',
      'consult-normal-close',
      'consult-expert-open-${dept.code}',
      'consult-normal-open-${dept.code}',
      'consult-dept-select-${dept.code}',
    ]) {
      const needle = testId.includes('${') ? `data-testid={\`${testId}\`}` : `data-testid="${testId}"`;
      expect(tagAround(needle), testId).toContain('disabled={saving}');
    }
    expect(consult).toContain('disabled={deptLoading || saving}');
    const codeOnly = consult
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('//'))
      .join('\n');
    // 11 khoa dot-2959 + 3 Tai lai dot-2964.
    expect(codeOnly.split('disabled={saving}').length - 1).toBe(14);
  });
});
