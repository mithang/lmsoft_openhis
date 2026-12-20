import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildSaveInventoryPayload } from '@/lib/kiem-ke-save';

// dot-2091 partial-fix46: pdId/pdmxId backend long, sjsl int
// (SaveInventoryRequest/SaveInventoryDTO) nhưng Number() trần nhận
// "0x10"->16/"1e2"->100/"5.5"/"+5" thành đợt/lô giả để Lưu ghi
// nhầm; baseline/zhyz "0x10"/"5.9" trunc thành hệ số giả -> sjsl sai.
const row = { pdmxId: 101, productId: 'wz-1', wzmc: 'Gạc', zhyz: 10, deptSjsl: 2, minSjsl: 3 };
const edits = { '101': { deptSjsl: '3', minSjsl: '3' } };

describe('dot-2091 herp kiem-ke int guard', () => {
  it('pdId hex/scientific/thập phân/+dấu bị chặn, nguyên thuần giữ nguyên', () => {
    for (const bad of ['0x10', '1e2', '5.5', '+5', ' 0b101 ', '9007199254740993']) {
      const built = buildSaveInventoryPayload({ rows: [row], edits, theoLo: true, pdId: bad });
      expect(built.ok).toBe(false);
      if (!built.ok) expect(built.error).toContain('Chưa chọn đợt kiểm kê');
    }
    const ok = buildSaveInventoryPayload({ rows: [row], edits, theoLo: true, pdId: ' 999 ' });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.payload.pdId).toBe(999);
      expect(JSON.parse(ok.payload.resultObjArr)).toEqual([{ pdmxId: 101, sjsl: 33 }]);
    }
  });

  it('pdmxId chuỗi hex/scientific/thập phân bị chặn, " 101 " giữ nguyên', () => {
    for (const bad of ['0x65', '1e2', '101.5', '+101']) {
      const built = buildSaveInventoryPayload({
        rows: [{ ...row, pdmxId: bad }],
        edits: { [bad]: { deptSjsl: '3', minSjsl: '3' } },
        theoLo: true,
        pdId: '999',
      });
      expect(built.ok).toBe(false);
      if (!built.ok) expect(built.error).toContain('thiếu pdmxId');
    }
    const ok = buildSaveInventoryPayload({
      rows: [{ ...row, pdmxId: ' 101 ' }],
      edits,
      theoLo: true,
      pdId: '999',
    });
    expect(ok.ok).toBe(true);
  });

  it('zhyz/baseline hex/thập phân không thành hệ số/baseline giả', () => {
    // zhyz "0x10" trước đây =16 qua được; nay 0 -> chặn thiếu hệ số.
    const badZhyz = buildSaveInventoryPayload({
      rows: [{ ...row, zhyz: '0x10' }],
      edits,
      theoLo: true,
      pdId: '999',
    });
    expect(badZhyz.ok).toBe(false);
    if (!badZhyz.ok) expect(badZhyz.error).toContain('thiếu hệ số quy đổi');
    // baseline dept "1e1"=10 trước đây làm delta sai; nay baseline 0,
    // sửa dept 3/min 3 với zhyz 10 -> delta (3-0)*10+(3-3)=30.
    const delta = buildSaveInventoryPayload({
      rows: [{ ...row, deptSjsl: '1e1' }],
      edits: { 'wz-1': { deptSjsl: '3', minSjsl: '3' } },
      theoLo: false,
      pdId: '999',
    });
    expect(delta.ok).toBe(true);
    if (delta.ok) expect(JSON.parse(delta.payload.resultObjArr)).toEqual([{ productId: 'wz-1', sjsl: 30 }]);
  });

  it('KiemKeClient dropdown pdId qua intParamOf (needle)', () => {
    const kiem = readFileSync(join(process.cwd(), 'src/components/KiemKeClient.tsx'), 'utf8');
    expect(kiem).toContain('pdId: intParamOf(identityText((r as Row).pdId), NaN)');
    expect(kiem).not.toContain('pdId: Number(identityText((r as Row).pdId))');
  });
});
