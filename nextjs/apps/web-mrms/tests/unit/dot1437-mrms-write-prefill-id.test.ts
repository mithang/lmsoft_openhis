import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PARITY_PREFILL_ID_EVENT,
  prefillIdForChannel,
  prefillIdFromRow,
} from '@/lib/mrms-prefill-id';

// dot-1437: prefill Id tu luoi vao ParityWriteForm (residual dot-1404).
// Mapping doi chieu backend MRMS.API @848bf66af: DicDept Id, MrFee
// id3>id2>id1 (goc MrFee/Index.cshtml btn_edit/btn_delete), PatList Id
// (zy_brjbxx), GetGridList Id (mr_basy). Trang luoi khong mang dung Id
// cua form (xoa quan he chi-tiet-phi, chinh-sua trang dau) giu nguyen
// go tay; dot-1532 chi-tiet-phi chi prefill code tu cay getFeeTree.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const parity = read('src/components/MrmsParity.tsx');
const khoa = read('src/app/danh-muc/khoa/page.tsx');
const phi = read('src/app/danh-muc/phi/page.tsx');
const nhanHoSo = read('src/app/nhan-ho-so/page.tsx');
const trangDau = read('src/app/trang-dau-benh-an/page.tsx');

describe('dot-1437 prefillIdFromRow mapping', () => {
  it('phi: id3 thang id2 thang id1, rong/null thi tut cap', () => {
    const keys = ['id3', 'id2', 'id1'];
    expect(prefillIdFromRow({ id1: 'A', id2: 'B', id3: 'C' }, keys)).toBe('C');
    expect(prefillIdFromRow({ id1: 'A', id2: 'B', id3: null }, keys)).toBe('B');
    expect(prefillIdFromRow({ id1: 'A', id2: '  ', id3: '' }, keys)).toBe('A');
    expect(prefillIdFromRow({ id1: null, id2: null, id3: null }, keys)).toBeNull();
  });

  it('Id khong phan biet hoa thuong, khop nguyen van thang', () => {
    expect(prefillIdFromRow({ Id: 'X1' }, ['Id'])).toBe('X1');
    expect(prefillIdFromRow({ id: 'X2' }, ['Id'])).toBe('X2');
    expect(prefillIdFromRow({ ID: 'X3' }, ['Id'])).toBe('X3');
    expect(prefillIdFromRow({ id: 'lower', Id: 'exact' }, ['Id'])).toBe('exact');
    expect(prefillIdFromRow({ Id: '  X4  ' }, ['Id'])).toBe('X4');
    expect(prefillIdFromRow({ Id: 42 }, ['Id'])).toBe('42');
  });

  it('khong lay code/ksbm/zyh/field nhay cam thay Id, gia tri la bi bo', () => {
    expect(prefillIdFromRow({ code: 'C1', ksbm: 'K1', zyh: 'Z1' }, ['Id'])).toBeNull();
    expect(prefillIdFromRow({ sfzh: 'S1', xm: 'Ten', bah: 'B1' }, ['Id'])).toBeNull();
    expect(prefillIdFromRow({ Id: true }, ['Id'])).toBeNull();
    expect(prefillIdFromRow({ Id: { nested: 'X' } }, ['Id'])).toBeNull();
    expect(prefillIdFromRow({ Id: Number.NaN }, ['Id'])).toBeNull();
    expect(prefillIdFromRow({}, ['Id'])).toBeNull();
    expect(prefillIdFromRow({ Id: 'X' }, [])).toBeNull();
  });

  it('channel guard: sai channel/detail la/rong thi null', () => {
    expect(PARITY_PREFILL_ID_EVENT).toBe('mrms:parity-prefill-id');
    expect(prefillIdForChannel({ channel: 'mrms-phi', id: ' C ' }, 'mrms-phi')).toBe('C');
    expect(prefillIdForChannel({ channel: 'mrms-khoa-dicdept', id: 'C' }, 'mrms-phi')).toBeNull();
    expect(prefillIdForChannel({ channel: 'mrms-phi', id: ' ' }, 'mrms-phi')).toBeNull();
    expect(prefillIdForChannel({ channel: 'mrms-phi' }, 'mrms-phi')).toBeNull();
    expect(prefillIdForChannel(null, 'mrms-phi')).toBeNull();
    expect(prefillIdForChannel('mrms-phi', 'mrms-phi')).toBeNull();
  });
});

describe('dot-1437 wiring trang', () => {
  it('khoa: chi luoi DicDept + 2 form keyValue, form quan he khong gan', () => {
    expect(khoa).toContain('prefillIdChannel="mrms-khoa-dicdept" prefillRowKeys={[\'Id\']} endpoint="/api/MrDept/GetPagintionDicDeptList"');
    expect(khoa.match(/prefillIdChannel="mrms-khoa-dicdept" prefillIdField="keyValue"/g)).toHaveLength(2);
    const relGrid = khoa.split('\n').find((l) => l.includes('/api/MrDept/GetPagintionList"')) ?? '';
    expect(relGrid).not.toContain('prefillId');
    const relForm = khoa.split('\n').find((l) => l.includes('/api/MrDept/SubmitForm"')) ?? '';
    expect(relForm).not.toContain('prefillId');
  });

  it('phi: luoi 3 cap id3/id2/id1 + 2 form keyValue, GetFeeOne khong gan', () => {
    expect(phi).toContain('prefillIdChannel="mrms-phi" prefillRowKeys={[\'id3\', \'id2\', \'id1\']} endpoint="/api/MrFee/GetPagintionList"');
    expect(phi.match(/prefillIdChannel="mrms-phi" prefillIdField="keyValue"/g)).toHaveLength(2);
    const feeOne = phi.split('\n').find((l) => l.includes('/api/MrFee/GetFeeOne"')) ?? '';
    expect(feeOne).not.toContain('prefillId');
  });

  it('nhan ho so recordId va trang dau dataId tu Id dong luoi', () => {
    expect(nhanHoSo).toContain('prefillIdChannel="mrms-nhan-ho-so" prefillRowKeys={[\'Id\']} endpoint="/api/Record/PatList"');
    expect(nhanHoSo).toContain('prefillIdChannel="mrms-nhan-ho-so" prefillIdField="recordId"');
    expect(trangDau).toContain('prefillIdChannel="mrms-trang-dau" prefillRowKeys={[\'Id\']} endpoint="/api/MainRecord/GetGridList"');
    expect(trangDau).toContain('prefillIdChannel="mrms-trang-dau" prefillIdField="dataId"');
  });

  it('trang khong chac key / khong field Id giu nguyen, khong gan prefill', () => {
    for (const rel of [
      'src/app/trang-dau-benh-an/chinh-sua/page.tsx',
      'src/app/trang-dau-benh-an/phau-thuat/page.tsx',
      'src/app/trang-dau-benh-an/chan-doan/page.tsx',
      'src/app/cai-dat/page.tsx',
      'src/app/he-thong/tham-so/page.tsx',
      'src/app/nhan-ho-so/xem-truoc/page.tsx',
    ]) {
      expect(read(rel), rel).not.toContain('prefillId');
    }
  });
});

describe('dot-1437 co che opt-in trong MrmsParity', () => {
  it('luoi chi phat event khi opt-in va co Id, form chi dien 1 field', () => {
    expect(parity).toContain('if (props.prefillIdChannel && props.prefillRowKeys?.length)');
    expect(parity).toContain('const id = prefillIdFromRow(row, props.prefillRowKeys);');
    expect(parity).toContain('window.dispatchEvent(new CustomEvent(PARITY_PREFILL_ID_EVENT');
    expect(parity).toContain('setValues((prev) => ({ ...prev, [prefillField]: id }))');
    expect(parity).toContain('window.removeEventListener(PARITY_PREFILL_ID_EVENT, onPrefill)');
    // dot-1532: note prefill theo nhan field dich (code loai phi khong
    // phai Id ban ghi) thay text co dinh.
    expect(parity).toContain("điền sẵn {props.fields.find((f) => f.name === props.prefillIdField)?.label ?? 'mã bản ghi (Id)'}; vẫn sửa tay được và không tự gửi.");
  });

  it('listener khong submit/khong goi API, field khai sai thi khong nghe', () => {
    const start = parity.indexOf('const onPrefill');
    const listener = parity.slice(start, parity.indexOf('window.addEventListener', start));
    expect(listener).not.toContain('callParity');
    expect(listener).not.toContain('confirm');
    expect(parity).toContain("if (!fieldNames.split(',').includes(prefillField)) return;");
    expect(parity).toContain('if (!prefillChannel || !prefillField) return;');
  });
});
