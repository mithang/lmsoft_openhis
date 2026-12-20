import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1324 (W191, theo scan W187 baseweb-basecrud25-scan.md) — khóa
 * idField = PK thật của 6+1 config BaseCrud BaseWeb từng khai 'Id'
 * trong khi entity không có property Id (PK tên riêng, list select *
 * nên row chỉ có key PK) → openEdit không lấy được id, sửa thành
 * tạo mới, xóa gửi keyValue rỗng.
 *
 * PK kiểm độc lập trên entity (SugarColumn IsPrimaryKey):
 * zhId SysTCMSyndromeEntity, ypdwId SysMedicineUnitEntity,
 * ypflId SysMedicineClassificationEntity,
 * crkfsId SysMedicineStorageIOModeEntity,
 * sfxmId RehabChargeItemEntity/VO, sfflId RehabChargeClassificationEntity,
 * dlId SysChargeCategory{,Base}Entity.
 * Backend đọc key qua KeyInt(r) (mặc định keyValue/id) hoặc
 * Key(r, "sfxmId"/"sfflId", "keyValue") nên FE chỉ cần gửi đúng
 * keyValue=editingId + entity[idField]=editingId như BaseCrudClient.
 *
 * Row dưới đây là fixture đúng SHAPE entity để khóa contract,
 * không phải dữ liệu thật và không chứng minh live.
 */

const readSrc = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

type Row = Record<string, unknown>;

/** Mô phỏng đúng BaseCrudClient.openEdit/deleteRow (fmt + fallback). */
function fmt(v: unknown): string {
  if (v == null) return '—';
  return String(v);
}
function extractId(row: Row, idField: string): string {
  const id = fmt(row[idField] ?? row.Id ?? row.id ?? '');
  return id === '—' ? '' : id;
}

const CASES: Array<{ page: string; idField: string; row: Row }> = [
  {
    page: 'src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx',
    idField: 'zhId',
    row: { zhId: 11, zhCode: 'ZH01', zhmc: 'Chứng hậu mẫu (fixture shape)', py: 'ZH', zt: '1' },
  },
  {
    page: 'src/app/du-lieu-co-ban/don-vi-thuoc/page.tsx',
    idField: 'ypdwId',
    row: { ypdwId: 12, ypdwCode: 'VIEN', ypdwmc: 'Viên (fixture shape)', zt: '1' },
  },
  {
    page: 'src/app/du-lieu-co-ban/phan-loai-thuoc/page.tsx',
    idField: 'ypflId',
    row: { ypflId: 13, ypflCode: 'KS', ypflmc: 'Kháng sinh (fixture shape)', zt: '1' },
  },
  {
    page: 'src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx',
    idField: 'crkfsId',
    row: { crkfsId: 14, crkfsCode: 'NK', crkfsmc: 'Nhập kho (fixture shape)', crkbz: '0', zt: '1' },
  },
  {
    page: 'src/app/phuc-hoi/khoan-thu/page.tsx',
    idField: 'sfxmId',
    row: { sfxmId: 'fixture-sfxm', Code: 'PH01', Name: 'Khoản thu mẫu (fixture shape)', sfflCode: 'PH', zt: '1' },
  },
  {
    page: 'src/app/phuc-hoi/phan-loai-phi/page.tsx',
    idField: 'sfflId',
    row: { sfflId: 'fixture-sffl', Code: 'PH', Name: 'Phân loại mẫu (fixture shape)', zt: '1' },
  },
  {
    // TreeRow gắn thêm id=dlId (string) nên fallback row.id từng cứu
    // được sửa; idField dlId lấy thẳng PK int, không phụ thuộc TreeRow.
    page: 'src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx',
    idField: 'dlId',
    row: { dlId: 15, id: '15', dlCode: 'DL01', dlmc: 'Nhóm mẫu (fixture shape)', zt: '1' },
  },
];

describe('dot-1324 idField = PK thật (6 hỏng + 1 mong manh)', () => {
  for (const c of CASES) {
    it(`${c.page} khai idField '${c.idField}', không còn 'Id'`, () => {
      const src = readSrc(c.page);
      expect(src).toContain(`idField: '${c.idField}'`);
      expect(src).not.toContain("idField: 'Id'");
    });

    it(`${c.idField}: openEdit lấy đúng PK; idField cũ 'Id' cho rỗng (trừ dlId nhờ TreeRow.id)`, () => {
      const pk = String(c.row[c.idField]);
      expect(extractId(c.row, c.idField)).toBe(pk);
      if (c.idField === 'dlId') {
        // Hành vi cũ: chỉ cứu được nhờ TreeRow.id, không phải row.Id.
        expect(extractId(c.row, 'Id')).toBe('15');
        expect(extractId({ dlId: 15 }, 'Id')).toBe('');
      } else {
        expect(c.row).not.toHaveProperty('Id');
        expect(c.row).not.toHaveProperty('id');
        expect(extractId(c.row, 'Id')).toBe('');
      }
    });

    it(`${c.idField}: submit/delete payload gửi keyValue + entity[${c.idField}] đúng PK`, () => {
      const editingId = extractId(c.row, c.idField);
      const submitPayload = { keyValue: editingId, entity: { [c.idField]: editingId } };
      const deletePayload = { keyValue: editingId, entity: { [c.idField]: editingId } };
      expect(submitPayload.keyValue).toBe(String(c.row[c.idField]));
      expect(submitPayload.entity[c.idField]).toBe(String(c.row[c.idField]));
      expect(deletePayload.keyValue).not.toBe('');
    });
  }

  it("nhom-thu-phi rowAction Đổi trạng thái lấy keyValue từ dlId, không phải 'Id' (row không có Id → keyValue rỗng → backend Fail)", () => {
    const src = readSrc('src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx');
    expect(src).toContain("params: { keyValue: 'dlId' }");
    expect(src).not.toContain("params: { keyValue: 'Id' }");
    const row = CASES[CASES.length - 1].row;
    // runAction: payload[param] = fmt(row[src] ?? '')
    expect(fmt(row['dlId'] ?? '')).toBe('15');
    expect(fmt(row['Id'] ?? '')).toBe('');
  });
});
