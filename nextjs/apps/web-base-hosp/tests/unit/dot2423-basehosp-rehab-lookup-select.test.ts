import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  applyLookupSelection,
  lookupPairsFromRows,
} from '@/components/BaseCrudClient';

/**
 * dot-2423 (review23, A182 GetHisBindSelect / A183 GetRehabBindSelect):
 * Form.cshtml gốc floating selector là lưới Code/Name/py (phục hồi)
 * và sfxmCode/sfxmmc/py/dj/duration (HIS), tìm theo mã/tên/mã đầu
 * chữ (SQL LIKE cả ba), double-click dòng nào điền đúng mã dòng đó
 * kể cả trùng tên khác mã. Next cũ dùng datalist value=tên thuần,
 * nhãn thiếu py: gõ mã/py thì trình duyệt lọc datalist theo value
 * nên dòng backend trả về bị ẩn; trùng tên khác mã không chọn được
 * dòng cụ thể (applyLookupSelection giữ mã cũ). Fix: value gợi ý là
 * "Tên (Mã · py · …)" chứa cả ba khóa tìm, chọn xong rút về tên
 * thuần + mã đúng dòng; gõ tên thuần khớp duy nhất vẫn điền mã,
 * trùng tên thuần vẫn không đoán.
 */
const page = readFileSync(
  new URL('../../src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx', import.meta.url),
  'utf8',
);
const client = readFileSync(
  new URL('../../src/components/BaseCrudClient.tsx', import.meta.url),
  'utf8',
);

describe('dot2423 rehab lookup select exact row', () => {
  it('value gợi ý chứa tên+mã+py (+dj/duration HIS) như cột lưới gốc', () => {
    expect(
      lookupPairsFromRows(
        [{ Code: 'KF01', Name: 'Điện trị liệu', py: 'dtl' }],
        'Name',
        'Code',
        ['py'],
      ),
    ).toEqual([
      {
        name: 'Điện trị liệu',
        code: 'KF01',
        label: 'KF01 · dtl',
        value: 'Điện trị liệu (KF01 · dtl)',
      },
    ]);
    expect(
      lookupPairsFromRows(
        [
          {
            sfxmCode: 'XM01',
            sfxmmc: 'Khám phục hồi',
            py: 'kph',
            dj: 50000,
            duration: 30,
          },
        ],
        'sfxmmc',
        'sfxmCode',
        ['py', 'dj', 'duration'],
      ),
    ).toEqual([
      {
        name: 'Khám phục hồi',
        code: 'XM01',
        label: 'XM01 · kph · 50000 · 30',
        value: 'Khám phục hồi (XM01 · kph · 50000 · 30)',
      },
    ]);
  });

  it('trùng tên khác mã: chọn dòng cụ thể điền đúng mã, tên thuần không đoán', () => {
    const pairs = lookupPairsFromRows(
      [
        { Code: 'KF02', Name: 'Siêu âm', py: 'sa' },
        { Code: 'KF03', Name: 'Siêu âm', py: 'sa' },
        { Code: 'KF01', Name: 'Điện trị liệu', py: 'dtl' },
      ],
      'Name',
      'Code',
      ['py'],
    );
    // Double-click dòng KF03 ở gốc -> tên thuần + mã KF03.
    expect(
      applyLookupSelection(
        { kfsfxmName: '', kfsfxmCode: 'OLD' },
        'kfsfxmName',
        'kfsfxmCode',
        pairs,
        'Siêu âm (KF03 · sa)',
      ),
    ).toEqual({ kfsfxmName: 'Siêu âm', kfsfxmCode: 'KF03' });
    // Gõ tên thuần trùng hai mã: giữ mã hiện có, không tự chọn.
    expect(
      applyLookupSelection(
        { kfsfxmName: '', kfsfxmCode: 'OLD' },
        'kfsfxmName',
        'kfsfxmCode',
        pairs,
        'Siêu âm',
      ),
    ).toEqual({ kfsfxmName: 'Siêu âm', kfsfxmCode: 'OLD' });
    // Gõ tên thuần khớp duy nhất: điền mã như cũ.
    expect(
      applyLookupSelection(
        { kfsfxmName: '', kfsfxmCode: 'OLD' },
        'kfsfxmName',
        'kfsfxmCode',
        pairs,
        'Điện trị liệu',
      ),
    ).toEqual({ kfsfxmName: 'Điện trị liệu', kfsfxmCode: 'KF01' });
  });

  it('trang khai py cho cả hai lookup, datalist dùng value tổng hợp', () => {
    expect(page).toContain("lookupExtraFields: ['py']");
    expect(page).toContain("lookupExtraFields: ['py', 'dj', 'duration']");
    expect(page).toContain('tên/mã/mã đầu chữ');
    expect(client).toContain('value={o.value}');
  });

  it('xóa dưới 2 ký tự / mở form mới hủy gợi ý cũ, không để kết quả muộn hồi sinh', () => {
    // Nhánh <2 phải hủy timer + vô hiệu request đang bay, không chỉ
    // xóa pairs hiện tại (timer/fetch cũ về sau sẽ nạp lại gợi ý của
    // keyword đã xóa).
    expect(client).toMatch(
      /value\.trim\(\)\.length < 2\) \{[^}]*clearTimeout\(lookupTimerRef\.current\[f\.name\]\)/,
    );
    expect(client).toContain('clearLookupState()');
  });
});
