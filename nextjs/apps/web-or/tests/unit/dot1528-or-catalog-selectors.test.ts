import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  catalogField,
  parseAnesList,
  parseBqList,
  parseRoomList,
} from '@/lib/or-catalog-options';

/**
 * dot-1528 OR residual: form/filter còn nhập mã tay trong khi gốc .NET
 * bindSelect danh mục thật và endpoint đã có sẵn trong allowlist parity
 * (không mở allowlist mới, payload/filter vẫn gửi đúng Code như gốc):
 * - AnesCode: GetAneslist id=AnesCode text=AnesName (ApplyOPDetail,
 *   ArrangementDetail #mzfs, PostoperativeReg; CommonDmnService
 *   GetAneslistlist SELECT AnesCode,AnesName FROM OR_Anesthesia zt='1').
 * - oproom/room: GetRoomlist id=Code text=Name (ArrangementDetail,
 *   PostoperativeReg, Arrangement Index #roomlist; GetRoomlist SELECT
 *   Code,Name FROM OR_Room zt='1'; filter backend oproom=@room).
 * - bq: Getbqlist id=bqcode text=bqmc (OpApply/OpArrangement/OpRegister
 *   Index #bqlist; GetBqlist SELECT bqcode,bqmc FROM xt_bq zt='1';
 *   filter backend WardCode=@bq / a.bq=@bq nên value phải là bqcode).
 * Chưa tải/lỗi tải/danh mục rỗng -> nhập mã tay như qkdj dot-1497.
 * Không đụng or-api.ts/Shell.tsx/backend.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1528 parse danh mục gốc Anes/Room/Bq', () => {
  it('AnesCode/AnesName PascalCase + camelCase, trùng mã giữ mục đầu', () => {
    expect(parseAnesList([
      { AnesCode: 'GM01', AnesName: 'Gây mê nội khí quản' },
      { anesCode: 'GM02', anesName: 'Tê tủy sống' },
      { AnesCode: 'GM01', AnesName: 'Trùng' },
      { AnesCode: '', AnesName: 'Thiếu mã' },
      { AnesCode: 'GM03' },
      null,
      'rác',
    ])).toEqual([
      { code: 'GM01', name: 'Gây mê nội khí quản' },
      { code: 'GM02', name: 'Tê tủy sống' },
    ]);
  });

  it('Room Code/Name và Bq bqcode/bqmc đúng shape SQL gốc', () => {
    expect(parseRoomList([{ Code: 'P1', Name: 'Phòng mổ 1' }]))
      .toEqual([{ code: 'P1', name: 'Phòng mổ 1' }]);
    expect(parseBqList([{ bqcode: 'BQ01', bqmc: 'Khu bệnh ngoại' }]))
      .toEqual([{ code: 'BQ01', name: 'Khu bệnh ngoại' }]);
  });

  it('không phải mảng -> null (chưa tải/lỗi), mảng rỗng -> []', () => {
    expect(parseAnesList(null)).toBeNull();
    expect(parseRoomList({})).toBeNull();
    expect(parseBqList([])).toEqual([]);
  });
});

describe('dot-1528 catalogField select/fallback nhập mã', () => {
  const opts = [{ code: 'P1', name: 'Phòng mổ 1' }];

  it('có danh mục -> select value=Code text=Name, giữ required', () => {
    const f = catalogField({
      name: 'oproom', label: 'Phòng mổ', required: true,
      options: opts, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Phòng mổ (mã phòng)',
    });
    expect(f).toEqual({
      name: 'oproom', label: 'Phòng mổ', type: 'select', required: true,
      options: [
        { value: '', label: 'Vui lòng chọn' },
        { value: 'P1', label: 'Phòng mổ 1' },
      ],
    });
  });

  it('chưa tải/lỗi/rỗng -> nhập mã tay, giữ required, payload không đổi', () => {
    for (const options of [null, []] as const) {
      const f = catalogField({
        name: 'oproom', label: 'Phòng mổ', required: true,
        options, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Phòng mổ (mã phòng)',
      });
      expect(f).toEqual({ name: 'oproom', label: 'Phòng mổ (mã phòng)', required: true });
    }
  });

  it('filter không required: option rỗng là Tất cả, value vẫn là mã', () => {
    const f = catalogField({
      name: 'bq', label: 'Khu bệnh',
      options: [{ code: 'BQ01', name: 'Khu bệnh ngoại' }],
      emptyLabel: 'Tất cả khu bệnh', fallbackLabel: 'Khu bệnh (mã khu bệnh)',
    });
    expect(f.type).toBe('select');
    expect(f.options?.[0]).toEqual({ value: '', label: 'Tất cả khu bệnh' });
    expect(f.options?.[1].value).toBe('BQ01');
    expect(f.required).toBeUndefined();
  });
});

describe('dot-1528 wiring form/filter + allowlist sẵn có', () => {
  it('endpoint selector đã có trong allowlist, không mở mới', () => {
    const allow = read('src/lib/or-parity-allowlist.ts');
    for (const p of ['/api/Common/GetAneslist', '/api/Common/GetRoomlist', '/api/Common/Getbqlist']) {
      expect(allow).toContain(`{ path: '${p}' }`);
    }
  });

  it('hook tải danh mục không gửi code lọc (gốc lọc exact-match theo code)', () => {
    const parity = read('src/components/OrParity.tsx');
    expect(parity).toContain('export function useCatalogOptions');
    expect(parity).toContain('callParity(endpoint, {})');
  });

  it('sap-xep: filter bq/room + form oproom/AnesCode select, payload nguyên', () => {
    const t = read('src/app/sap-xep/Client.tsx');
    expect(t).toContain("useCatalogOptions('/api/Common/Getbqlist', parseBqList)");
    expect(t).toContain("useCatalogOptions('/api/Common/GetRoomlist', parseRoomList)");
    expect(t).toContain("useCatalogOptions('/api/Common/GetAneslist', parseAnesList)");
    expect(t).toContain("oproom: v.oproom || null");
    expect(t).toContain("AnesCode: v.AnesCode || null");
    expect(t).toContain('bq:v.bq||null, room:v.room||null');
    expect(t).not.toContain("{name:'oproom',label:'Phòng mổ (tối đa 20 ký tự)',required:true}");
  });

  it('dang-ky-sau-mo: filter bq + form oproom/AnesCode select, payload nguyên', () => {
    const t = read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx');
    expect(t).toContain("useCatalogOptions('/api/Common/Getbqlist', parseBqList)");
    expect(t).toContain("useCatalogOptions('/api/Common/GetRoomlist', parseRoomList)");
    expect(t).toContain("useCatalogOptions('/api/Common/GetAneslist', parseAnesList)");
    expect(t).toContain('oproom: v.oproom || null');
    expect(t).toContain('AnesCode: v.AnesCode || null');
  });

  it('lich-mo filter bq + dang-ky AnesCode select, payload nguyên', () => {
    const lich = read('src/app/lich-mo/Client.tsx');
    expect(lich).toContain("useCatalogOptions('/api/Common/Getbqlist', parseBqList)");
    expect(lich).not.toContain("{name:'bq',label:'Mã khu bệnh'}");
    const dangKy = read('src/app/lich-mo/dang-ky/Client.tsx');
    expect(dangKy).toContain("useCatalogOptions('/api/Common/GetAneslist', parseAnesList)");
    expect(dangKy).toContain('AnesCode: v.AnesCode || null');
    expect(dangKy).not.toContain("{name:'AnesCode',label:'Mã gây mê'}");
  });
});
