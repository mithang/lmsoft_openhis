import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2989 (review171 slice5b, respawn dot-2987 blocked):
 * submitExpert/submitNormal thieu guard savingRef.current o dau
 * ham. Nut Tao disabled={saving} chi chan click sau khi React
 * render lai; double-click/Enter xep hang truoc render hoac goi
 * thang handler lan 2 van chay tron validate -> savingRef=true
 * (ghi de) -> before/POST/after lan 2 = 2 POST tao phong trung
 * (normal khong dedupe o goc, expert dua backend continue).
 * dot-2959 da guard selectDept/openExpert/openNormal nhung bo
 * sot chinh 2 ham ghi. Senior tu approve (6 buoc trong report
 * slice5b): guard la lenh dau tien ca 2 submit (truoc validate/
 * focus de lan goi thua khong ghi de loi/focus giua submit),
 * savingRef bat dong bo truoc await dau tien nen lan 2 luon thay
 * true; finally tat ref giu nguyen de loi xong bam lai duoc.
 * Khong doi nghiep vu/API/nhan/aria/tick san/44px.
 */
const root = join(__dirname, '..', '..');
const consult = readFileSync(
  join(root, 'src/app/he-thong/tu-van/ConsultClient.tsx'),
  'utf8',
);

function fnSlice(start: string, end: string): string {
  const at = consult.indexOf(start);
  expect(at, start).toBeGreaterThanOrEqual(0);
  const stop = consult.indexOf(end, at);
  expect(stop, end).toBeGreaterThan(at);
  return consult.slice(at, stop);
}

describe('dot2989 review171 slice5b consult submit saving guard', () => {
  it('submitExpert: guard savingRef la lenh dau tien, truoc validate + POST', () => {
    const body = fnSlice('async function submitExpert() {', 'async function submitNormal() {');
    expect(body).toMatch(
      /^async function submitExpert\(\) \{\s*if \(savingRef\.current\) return;/,
    );
    expect(body.indexOf('if (savingRef.current) return;')).toBeLessThan(
      body.indexOf('picked.length === 0'),
    );
    expect(body.indexOf('if (savingRef.current) return;')).toBeLessThan(
      body.indexOf('createExpertConsult('),
    );
  });

  it('submitNormal: guard savingRef la lenh dau tien, truoc validateZssl + POST', () => {
    const body = fnSlice('async function submitNormal() {', '  return (');
    expect(body).toMatch(
      /^async function submitNormal\(\) \{\s*if \(savingRef\.current\) return;/,
    );
    expect(body.indexOf('if (savingRef.current) return;')).toBeLessThan(
      body.indexOf('validateZssl(zssl)'),
    );
    expect(body.indexOf('if (savingRef.current) return;')).toBeLessThan(
      body.indexOf('createNormalConsult('),
    );
  });

  it('tong guard 5 (3 handler dot-2959 + 2 submit), bat/tat ref van 2/2 o finally', () => {
    expect(consult.split('if (savingRef.current) return;').length - 1).toBe(5);
    expect(consult.split('savingRef.current = true;').length - 1).toBe(2);
    expect(consult.split('savingRef.current = false;').length - 1).toBe(2);
    expect(consult).toContain('dot-2989 (review171 slice5b)');
    // Nut Tao van disabled={saving}: guard bo sung, khong thay khoa nut.
    for (const id of ['consult-expert-submit-btn', 'consult-normal-submit-btn']) {
      const at = consult.indexOf(`id="${id}"`);
      const tag = consult.slice(consult.lastIndexOf('<button', at), consult.indexOf('>', at) + 1);
      expect(tag, id).toContain('disabled={saving}');
    }
  });

  it('khoa tick san dot-2968/2981: initialPicked/half + legend + indeterminate', () => {
    expect(consult).toContain('setPicked(selection.initialPicked)');
    expect(consult).toContain('setHalfPicked(selection.halfPicked)');
    expect(consult).toContain('được chọn sẵn như bản gốc');
    expect(consult).toContain('bỏ tick người không tạo');
    expect(consult).toContain('el.indeterminate =');
    expect(consult).toContain('checked={picked.includes(expert.gh)}');
  });

  it('khoa 44px: checkbox h-11 w-11 p-2.5, label/nut/o nhap min-h-[44px]', () => {
    expect(consult).toContain('className="h-11 w-11 shrink-0 p-2.5 accent-teal-700"');
    expect(consult).toContain(
      '<label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-900">',
    );
    expect(consult).toContain("'min-h-[44px] w-full min-w-0 rounded-md border");
    expect(consult).toContain("'inline-flex min-h-[44px] items-center rounded-md bg-teal-700");
    expect(consult).toContain("'inline-flex min-h-[44px] items-center rounded-md border");
    expect(consult).toContain('min-h-[44px] min-w-[44px]');
  });
});
