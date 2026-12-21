import { describe, expect, it } from 'vitest';
import { parseHeldRoles } from '@/lib/user-roles';
import {
  buildApprovalPayload,
  buildChungTuPayload,
  chungTuTotal,
  emptyChungTuLine,
  type ChungTuHeader,
  type ChungTuLine,
} from '@/lib/chung-tu';
import { flattenCheckTree } from '@/lib/herp-check-tree';
import { herpDashboardExpiredModule } from '@/lib/kho-grid';

// dot-2093 (verify88): mẫu dot-2092 đóng parseHeldRoles 9/9 +
// Number() trần còn sót Herp chứng từ/check-tree/kho-grid.
describe('dot-2093 parseHeldRoles checkstate guard (herp)', () => {
  it('chỉ int dương/chuỗi nguyên thập phân/selected=true là đang giữ', () => {
    const rows = [
      { id: 'a', text: 'A', checkstate: 1 },
      { id: 'b', text: 'B', checkstate: 2 },
      { id: 'c', text: 'C', checkstate: '1' },
      { id: 'd', text: 'D', checkstate: ' 2 ' },
      { id: 'e', text: 'E', checkstate: '01' },
      { id: 'f', text: 'F', checkstate: 0, selected: true },
      { id: 'g', text: 'G', checkstate: 0 },
      { id: 'h', text: 'H', checkstate: '00' },
      { id: 'j', text: 'J', checkstate: true },
      { id: 'k', text: 'K', checkstate: [1] },
      { id: 'l', text: 'L', checkstate: '0x1' },
      { id: 'm', text: 'M', checkstate: '1e0' },
      { id: 'n', text: 'N', checkstate: '+1' },
      { id: 'o', text: 'O', checkstate: '1.0' },
      { id: 'p', text: 'P', checkstate: 0.5 },
      { id: 'q', text: 'Q', checkstate: Infinity },
      { id: 'r', text: 'R', checkstate: -1 },
      { id: 's', text: 'S', selected: 'true' },
      { id: 't', text: 'T' },
    ];
    // dot-2160: parseHeldRoles trả HeldRole[] | null (fail-closed).
    expect(parseHeldRoles(rows)?.map((r) => r.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });
});

const headerIn: ChungTuHeader = { pdh: 'RK001', deliveryNo: 'GH1', crkfs: '1', partnerId: 'gys-1' };
const line = (over: Partial<ChungTuLine> = {}): ChungTuLine => ({
  ...emptyChungTuLine(),
  productId: 'wz-1', wzmc: 'Gạc', sl: '10', unitId: 'dv-1', unitName: 'Hộp',
  ph: 'L1', yxq: '2027-01-01', jj: '1500', lsj: '2000',
  ...over,
});

describe('dot-2093 chung-tu số thập phân thuần', () => {
  it('hex/scientific/+/.5/5. ở sl/zhyz/jj/lsj bị chặn, hợp lệ giữ nguyên', () => {
    for (const over of [
      { sl: '0x10' }, { sl: '1e2' }, { sl: '+5' }, { sl: '5.0' },
      { zhyz: '0x2' }, { zhyz: '1e1' },
      { jj: '0x10' }, { jj: '1e3' }, { jj: '.5' }, { jj: '5.' }, { jj: '+5' },
      { lsj: '0b101' },
    ]) {
      const r = buildChungTuPayload('in', headerIn, [line(over)]);
      expect(r.payload, JSON.stringify(over)).toBeUndefined();
      expect(r.errors.length).toBeGreaterThan(0);
    }
    const ok = buildChungTuPayload('in', headerIn, [
      line({ sl: ' 10 ', zhyz: '2', jj: '1500,5', lsj: '2000.25' }),
    ]);
    expect(ok.errors).toEqual([]);
    expect(ok.payload?.crkdjmx[0]).toMatchObject({ sl: 10, zhyz: 2, jj: 1500.5, lsj: 2000.25 });
  });

  it('chungTuTotal không tính dòng hex/scientific giả', () => {
    expect(chungTuTotal([
      line(),
      line({ sl: '0x10', jj: '100' }),
      line({ sl: '2', jj: '1e3' }),
      line({ sl: '2', jj: '100,5' }),
    ])).toBe(15000 + 201);
  });

  it('buildApprovalPayload: djId/djlx chỉ nguyên dương thuần', () => {
    expect(buildApprovalPayload({ crkId: 42, djlx: 1 }, '1')).toEqual({
      dto: { djId: 42, djlx: 1, shzt: '1' },
    });
    expect(buildApprovalPayload({ crkId: ' 7 ', djlx: '02' }, '2')).toEqual({
      dto: { djId: 7, djlx: 2, shzt: '2' },
    });
    for (const row of [
      { crkId: true, djlx: 1 }, { crkId: [42], djlx: 1 },
      { crkId: '0x10', djlx: 1 }, { crkId: '1e2', djlx: 1 },
      { crkId: 5.5, djlx: 1 }, { crkId: Infinity, djlx: 1 },
      { crkId: 42, djlx: '0x1' }, { crkId: 42, djlx: 1.5 },
      { crkId: 42, djlx: true }, { crkId: 0, djlx: 1 }, { crkId: -3, djlx: 1 },
    ]) {
      expect(buildApprovalPayload(row, '1'), JSON.stringify(row)).toHaveProperty('error');
    }
  });
});

describe('dot-2093 check-tree/kho-grid cấp 1 thuần', () => {
  it('checkstate chuỗi hex/scientific/+1/1.0 không tự tick, 1/01 tick', () => {
    const nodes = flattenCheckTree([
      { id: 'a', text: 'A', checkstate: 1 },
      { id: 'b', text: 'B', checkstate: '1' },
      { id: 'c', text: 'C', checkstate: '01' },
      { id: 'd', text: 'D', checkstate: '0x1' },
      { id: 'e', text: 'E', checkstate: '1e0' },
      { id: 'f', text: 'F', checkstate: '+1' },
      { id: 'g', text: 'G', checkstate: '1.0' },
      { id: 'h', text: 'H', checkstate: 2 },
      { id: 'i', text: 'I', checkstate: 0 },
    ]);
    expect(nodes.filter((n) => n.checked).map((n) => n.id)).toEqual(['a', 'b', 'c']);
  });

  it('kfLeve rác không thành kho cấp 1, 1/"1"/"01" giữ đích cấp 1', () => {
    for (const kfLeve of [1, '1', '01', ' 1 ']) {
      expect(herpDashboardExpiredModule([{ kfLeve }]).href).toBe('/kho/het-han');
    }
    for (const kfLeve of [2, '2', true, [1], '0x1', '1e0', '+1', '1.0', 1.5, Infinity, null, undefined]) {
      expect(herpDashboardExpiredModule([{ kfLeve }]).href, String(kfLeve))
        .toBe('/kho/ton-kho?ygq=true');
    }
  });
});
