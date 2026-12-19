import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-458: DaySettle list là dictionary SQL (key 'Id' nguyên văn), còn
// SaveOutpatient/SaveInpatient/Cancle trả anonymous { Id } -> Newtonsoft
// camelCase thành 'id'. Cột Mã của 3 section submit phải đọc 'id',
// nếu đọc 'Id' sẽ trống. Field payload hủy vẫn giữ name 'Id'.
const page = readFileSync(
  join(process.cwd(), 'src/app/quyet-toan-ngay/page.tsx'),
  'utf8',
);

describe('dot-458 quyết toán ngày cột Mã Id/id', () => {
  it('section danh sách (dictionary) vẫn đọc key Id', () => {
    expect(page).toContain("action: 'DaySettle_GetDaySettListJson'");
    expect(page).toContain("columns: [{ key: 'Id', label: 'Mã' }, { key: 'mzzybz'");
  });

  it('3 section submit đọc key id camelCase, không còn cột Id', () => {
    const submitIdColumns = page.match(/\{ key: 'id', label: 'Mã' \}/g) ?? [];
    expect(submitIdColumns).toHaveLength(3);
    for (const action of [
      'DaySettle_SaveOutpatientDaySettle',
      'DaySettle_SaveInpatientDaySettle',
      'DaySettle_CancleDaySettleInfo',
    ]) {
      expect(page).toContain(`action: '${action}'`);
    }
    // Chỉ còn đúng 1 cột key 'Id' (section danh sách).
    expect(page.match(/\{ key: 'Id', label: 'Mã' \}/g) ?? []).toHaveLength(1);
  });

  it('payload hủy giữ nguyên field name Id', () => {
    expect(page).toContain("{ name: 'Id', label: 'Mã quyết toán ngày'");
  });
});
