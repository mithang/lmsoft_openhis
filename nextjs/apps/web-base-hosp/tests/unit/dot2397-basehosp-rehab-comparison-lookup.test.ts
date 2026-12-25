import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  applyLookupSelection,
  lookupPairsFromRows,
} from '@/components/BaseCrudClient';

/**
 * dot-2397 (Partial C, ma trận review100 A180/A182/A183/A185):
 * RehabChargeItemComparison/Form gốc — kfsfxmName/xtsfxmName required
 * + floating selector GetRehabBindSelect (Code/Name/py, minlength 2)
 * / GetHisBindSelect (sfxmCode/sfxmmc/py/dj/duration) chọn tên điền
 * mã, zt checkbox. Next cũ: tên hideInForm (mã gõ tay mù, không
 * selector), không zt, 2 action BFF-only. Entity chỉ lưu mã+zt
 * (tên VO join) nên tên submitExclude.
 */
const page = readFileSync(
  new URL('../../src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx', import.meta.url),
  'utf8',
);
const client = readFileSync(
  new URL('../../src/components/BaseCrudClient.tsx', import.meta.url),
  'utf8',
);

describe('dot2397 rehab comparison lookup pairs', () => {
  it('chuẩn hóa rows gốc Rehab (Code/Name) + HIS (sfxmCode/sfxmmc/dj/duration)', () => {
    expect(
      lookupPairsFromRows(
        [
          { Code: 'KF01', Name: 'Điện trị liệu', py: 'dtl' },
          { Code: ' KF01 ', Name: 'Điện trị liệu', py: 'dtl' },
          { Code: '', Name: 'Thiếu mã' },
          { Code: 'KF02', Name: '  ' },
          { Code: { x: 1 }, Name: 'Mã object' },
          null,
        ],
        'Name',
        'Code',
      ),
    ).toEqual([{ name: 'Điện trị liệu', code: 'KF01', label: 'KF01', value: 'Điện trị liệu (KF01)' }]);
    expect(
      lookupPairsFromRows(
        { rows: [{ sfxmCode: 'XM01', sfxmmc: 'Khám phục hồi', dj: 50000, duration: 30 }] },
        'sfxmmc',
        'sfxmCode',
        ['dj', 'duration'],
      ),
    ).toEqual([
      { name: 'Khám phục hồi', code: 'XM01', label: 'XM01 · 50000 · 30', value: 'Khám phục hồi (XM01 · 50000 · 30)' },
    ]);
  });

  it('chọn đúng tên duy nhất mới điền mã; trùng tên khác mã thì không đoán', () => {
    const pairs = [
      { name: 'Điện trị liệu', code: 'KF01', label: 'KF01', value: 'Điện trị liệu (KF01)' },
      { name: 'Siêu âm', code: 'KF02', label: 'KF02', value: 'Siêu âm (KF02)' },
      { name: 'Siêu âm', code: 'KF03', label: 'KF03', value: 'Siêu âm (KF03)' },
    ];
    expect(
      applyLookupSelection({ kfsfxmName: '', kfsfxmCode: 'OLD' }, 'kfsfxmName', 'kfsfxmCode', pairs, 'Điện trị liệu'),
    ).toEqual({ kfsfxmName: 'Điện trị liệu', kfsfxmCode: 'KF01' });
    // Trùng tên: giữ mã người dùng đang có, không tự chọn một trong hai.
    expect(
      applyLookupSelection({ kfsfxmName: '', kfsfxmCode: 'OLD' }, 'kfsfxmName', 'kfsfxmCode', pairs, 'Siêu âm'),
    ).toEqual({ kfsfxmName: 'Siêu âm', kfsfxmCode: 'OLD' });
    // Gõ tay chưa khớp: chỉ cập nhật tên như form gốc cho phép.
    expect(
      applyLookupSelection({ kfsfxmName: '', kfsfxmCode: 'OLD' }, 'kfsfxmName', 'kfsfxmCode', pairs, 'Điện'),
    ).toEqual({ kfsfxmName: 'Điện', kfsfxmCode: 'OLD' });
  });

  it('trang khai lookup đúng 2 action gốc, tên required vào form, có zt', () => {
    expect(page).toContain("lookupAction: 'RehabChargeItemComparison_GetRehabBindSelect'");
    expect(page).toContain("lookupAction: 'RehabChargeItemComparison_GetHisBindSelect'");
    expect(page).toContain("lookupNameField: 'Name'");
    expect(page).toContain("lookupCodeField: 'Code'");
    expect(page).toContain("lookupTargetField: 'kfsfxmCode'");
    expect(page).toContain("lookupNameField: 'sfxmmc'");
    expect(page).toContain("lookupCodeField: 'sfxmCode'");
    expect(page).toContain("lookupTargetField: 'xtsfxmCode'");
    // dot-2513: bản cột-only hideInForm giữ thứ tự Index mã→tên,
    // bản form-only hideInTable + lookup đúng thứ tự Form tên→mã.
    expect(page).toMatch(
      /kfsfxmName'[^}]*hideInForm: true[^}]*\}, \{ name: 'xtsfxmCode'/,
    );
    expect(page).toMatch(
      /kfsfxmName', placeholder: '', label: 'Tên hạng mục phục hồi chức năng', required: true, hideInTable: true, lookupAction/,
    );
    expect(page).toMatch(
      /xtsfxmName', placeholder: '', label: 'HIS Tên hạng mục', required: true, hideInTable: true, lookupAction/,
    );
    expect(page).toMatch(/kfsfxmName'[^}]*required: true/);
    expect(page).toMatch(/xtsfxmName'[^}]*required: true/);
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page.match(/submitExclude: true/g)).toHaveLength(2);
  });

  it('client fetch lookup theo keyword khi >=2 ký tự như minlength gốc', () => {
    expect(client).toContain('lookupAction');
    expect(client).toMatch(/trim\(\)\.length < 2/);
    expect(client).toContain('keyword: value.trim()');
  });
});
