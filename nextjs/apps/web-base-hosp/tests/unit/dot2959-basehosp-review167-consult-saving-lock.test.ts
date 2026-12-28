import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2959 (review167 slice1b, respawn dot-2953 blocked): nut
 * dong khoa Consult (chon khoa / Phong kham chuyen gia / Phong
 * kham thuong) khong khoa khi saving=true. Mo panel khoa khac
 * giua submit (before/POST/after) thi completion closePanel()
 * dong luon panel moi + setSelectedDept/setRooms ghi de ve khoa
 * cu + focus tra ve opener moi. Senior tu approve: khoa nut
 * dong khi saving (disabled={saving}) + guard handler bang
 * savingRef (phong click da xep hang / goi thang handler),
 * checkbox chuyen gia + o zssl cung khoa khi saving de picked/
 * zssl khong doi giua verify-after-write. Khong doi nghiep vu/
 * API/nhan/aria; nut Tao/Dong da disabled={saving} tu truoc.
 */
const root = join(__dirname, '..', '..');
const consult = readFileSync(
  join(root, 'src/app/he-thong/tu-van/ConsultClient.tsx'),
  'utf8',
);

function tagAround(needle: string): string {
  const at = consult.indexOf(needle);
  expect(at, needle).toBeGreaterThanOrEqual(0);
  const start = consult.lastIndexOf('<button', at);
  const end = consult.indexOf('>', at);
  return consult.slice(start, end + 1);
}

describe('dot2959 review167 slice1b consult saving lock', () => {
  it('3 nut dong khoa khoa khi saving (chon khoa/chuyen gia/thuong)', () => {
    expect(tagAround('onClick={() => selectDept(dept)}')).toContain(
      'disabled={saving}',
    );
    expect(tagAround('consult-expert-btn-${dept.code}')).toContain(
      'disabled={saving}',
    );
    expect(tagAround('consult-normal-btn-${dept.code}')).toContain(
      'disabled={saving}',
    );
  });

  it('guard handler: selectDept/openExpert/openNormal tra som khi dang saving', () => {
    expect(consult).toContain('const savingRef = useRef(false);');
    expect(consult.split('savingRef.current = true;').length - 1).toBe(2);
    expect(consult.split('savingRef.current = false;').length - 1).toBe(2);
    // selectDept la cua duy nhat doi selectedDept/rooms tu dong;
    // openExpert/openNormal deu qua selectDept nhung guard rieng
    // de khong mo panel moi + khong ghi de panelOpenerRef.
    const guards = consult.split('if (savingRef.current) return;').length - 1;
    expect(guards).toBeGreaterThanOrEqual(3);
  });

  it('checkbox chuyen gia + o zssl khoa khi saving (picked/zssl bat bien luc verify)', () => {
    const checkAt = consult.indexOf('data-consult-expert-check=""');
    const checkTag = consult.slice(
      consult.lastIndexOf('<input', checkAt),
      consult.indexOf('/>', checkAt) + 2,
    );
    expect(checkTag).toContain('disabled={saving}');
    const zsslAt = consult.indexOf('id="consult-zssl"');
    const zsslTag = consult.slice(
      consult.lastIndexOf('<input', zsslAt),
      consult.indexOf('/>', zsslAt) + 2,
    );
    expect(zsslTag).toContain('disabled={saving}');
  });

  it('tim khoa + tai lai phong khoa cung khoa khi saving (khong ghi de rooms/panel)', () => {
    expect(consult).toContain('disabled={deptLoading || saving}');
    expect(tagAround('consult-room-retry-btn')).toContain('disabled={saving}');
    const kwAt = consult.indexOf('id="consult-keyword"');
    expect(
      consult.slice(consult.lastIndexOf('<input', kwAt), consult.indexOf('/>', kwAt) + 2),
    ).toContain('disabled={saving}');
  });

  it('giu nguyen nghiep vu: submit/verify/closePanel khong doi', () => {
    expect(consult).toContain('consultWriteReflected(before, after');
    expect(consult).toContain('dot-2959 (review167 slice1b)');
    // Nut Tao/Dong van khoa saving nhu truoc (4 nut panel).
    // dot-2964: +3 nut Tai lai khoa/chuyen gia/thuong khoa saving
    // (11 -> 14), id nut dong doi deptIdx -> dept.code.
    const codeOnly = consult
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('//'))
      .join('\n');
    const savingDisabled = codeOnly.split('disabled={saving}').length - 1;
    expect(savingDisabled).toBe(14);
  });
});
