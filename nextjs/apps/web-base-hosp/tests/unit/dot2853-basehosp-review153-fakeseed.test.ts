import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  RegistorFormSchema,
  SysMedicineElectronicPrescriptionGridRowSchema,
} from '@/lib/base-api';
import {
  validateRegistorRead,
  validateRegistorSubmit,
} from '@/lib/registor-submit';
import { validateSysMedicineElectronicPrescriptionRead } from '@/lib/sys-medicine-electronic-prescription';

/**
 * dot-2853 (review153 slice4, A296/A426 fake-seed): demo DB đã có
 * xt_accessregistor + Dzcf.zt từ ZZFAKE139 (residual r152 stale),
 * defect thật là dòng fake Dzcf listType='ZZFAKE139' ngoài miền
 * select gốc 101/102. Bộ script ZZFAKE153 riêng sửa miền chỉ trên
 * dòng ZZFAKE%, không nhân đôi khi 139 đã có, không sửa seed139.
 * A403 IsRoot không cùng họ. Script không chạy trong test.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const seed = read('scripts/fake-seed/seed-zzfake153.sql');
const cleanup = read('scripts/fake-seed/cleanup-zzfake153.sql');
const verify = read('scripts/fake-seed/verify-zzfake153.sql');
const doc = read('docs/fake-seed-zzfake153.md');
const page = read('src/app/du-lieu-co-ban/don-thuoc-dien-tu/page.tsx');
const ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

describe('dot2853 fake-seed ZZFAKE153 A296/A426 lock', () => {
  it('seed: guard org demo + transaction + counts trước/sau', () => {
    expect(seed).toContain(ORG);
    expect(seed).toContain("Code = 'DY'");
    expect(seed).toContain('BEGIN TRANSACTION');
    expect(seed).toContain('COMMIT TRANSACTION');
    expect(seed).toContain('SET XACT_ABORT ON');
    expect(seed).toContain("'BEFORE'");
    expect(seed).toContain("'AFTER'");
  });

  it('seed: DDL chỉ khi vắng + dấu ZZFAKE153 bảng/cột', () => {
    expect(seed).toContain(
      "OBJECT_ID('NewtouchHIS_Base.dbo.xt_accessregistor') IS NULL",
    );
    expect(seed).toContain(
      'CREATE TABLE NewtouchHIS_Base.dbo.xt_accessregistor',
    );
    expect(seed).toContain(
      'ALTER TABLE NewtouchHIS_Sett.dbo.Dzcf_CFYP_output ADD zt',
    );
    expect(seed.match(/sp_addextendedproperty/g)).toHaveLength(2);
    expect(seed).toContain("@name = N'ZZFAKE153'");
    expect(seed).toContain("@level2name = N'zt'");
  });

  it('seed: đúng 2 UPDATE sửa miền, chỉ dòng ZZFAKE% đúng phạm vi', () => {
    const updates = seed.match(/^UPDATE [^;]+;/gms) ?? [];
    expect(updates).toHaveLength(2);
    expect(updates[0]).toContain("RegCode LIKE 'ZZFAKE%'");
    expect(updates[0]).toContain('OrganizeId = @org');
    expect(updates[0]).toContain("CreatorCode LIKE 'ZZFAKE%'");
    expect(updates[0]).toContain('AuthorizedLev IN (0, 1, 2)');
    expect(updates[0]).toContain('AuthorizedPeriod IN (0, 1, 2, 3)');
    expect(updates[1]).toContain("medListCodg LIKE 'ZZFAKE%'");
    expect(updates[1]).toContain("listType IN ('101', '102')");
    expect(updates[1]).toContain("ELSE '101' END");
  });

  it('seed: đúng 2 INSERT, chỉ khi chưa có dòng ZZFAKE% (không nhân đôi)', () => {
    expect(seed.match(/INSERT INTO/g)).toHaveLength(2);
    expect(seed).toContain(
      "WHERE RegCode LIKE 'ZZFAKE%' AND OrganizeId = @org)",
    );
    expect(seed).toContain("WHERE medListCodg LIKE 'ZZFAKE%')");
    // Giá trị fake đúng miền gốc ngay từ đầu, không lặp defect 139.
    expect(seed).toContain("'101',\n            'ZZFAKE153 Thuoc Tay y (demo)'");
    expect(seed).not.toMatch(/listType[^)]*'ZZFAKE153',\s*\n\s*'ZZFAKE153 Danh/);
    expect(seed).toContain('15300000-0000-4000-8000-000000000001');
  });

  it('seed/cleanup: không tài khoản/mật khẩu/dòng thật/accesskey thật', () => {
    for (const sql of [seed, cleanup]) {
      expect(sql).not.toMatch(/Sys_User\b/);
      expect(sql).not.toMatch(/UserPassword|UserSecretkey|Locked/);
      expect(sql).not.toMatch(/TRUNCATE/i);
    }
    expect(seed).toContain("'',\n            @now, @mark, '1', 9999");
    const deletes = cleanup.match(/DELETE FROM[^;]+;/gs) ?? [];
    expect(deletes).toHaveLength(2);
    for (const d of deletes) expect(d).toContain('@mark');
    expect(cleanup).not.toMatch(/^\s*UPDATE\s/im);
  });

  it('cleanup: chỉ drop đối tượng dấu ZZFAKE153 và hết dòng', () => {
    expect(cleanup).toContain(
      'DROP TABLE NewtouchHIS_Base.dbo.xt_accessregistor',
    );
    expect(cleanup).toContain('KEEP xt_accessregistor');
    expect(cleanup).toContain('DROP COLUMN zt');
    expect(cleanup).toContain('KEEP Dzcf zt');
    expect(cleanup.match(/extended_properties/g)).toHaveLength(2);
    expect(cleanup).toContain('BEGIN TRANSACTION');
    expect(cleanup).toContain('COMMIT TRANSACTION');
  });

  it('verify: chỉ đọc, mô phỏng query gốc A426 + A296 101/zt1', () => {
    expect(verify).not.toMatch(
      /^\s*(INSERT|UPDATE|DELETE|DROP|CREATE|ALTER)\b/im,
    );
    expect(verify).toContain('A426 Registor grid');
    expect(verify).toContain('A296 Dzcf grid 101/zt1');
    expect(verify).toContain("listType LIKE '%101%' AND zt LIKE '%1%'");
    expect(verify).toContain('lev/period OK');
    expect(verify).toContain('listType/zt OK');
    expect(verify).not.toContain('accesskey');
  });

  it('giá trị seed qua validator + schema lưới thật', () => {
    const dzcfPayload: Record<string, unknown> = {
      genname: 'ZZFAKE',
      medListCodg: 'ZZFAKE',
      listType: '101',
      zt: '1',
      page: 1,
      rows: 20,
    };
    expect(validateSysMedicineElectronicPrescriptionRead(dzcfPayload)).toBeNull();
    expect(
      SysMedicineElectronicPrescriptionGridRowSchema.safeParse({
        medListCodg: 'ZZFAKE153',
        natDrugNo: 'ZZFAKE153',
        genname: 'ZZFAKE153 Thuoc gia (demo)',
        prodname: 'ZZFAKE153 Thuoc gia (demo)',
        regName: 'ZZFAKE153',
        listType: '101',
        listTypeName: 'ZZFAKE153 Thuoc Tay y (demo)',
        specName: 'ZZFAKE153',
        prdrName: 'ZZFAKE153 NSX gia',
        aprvno: 'ZZFAKE153',
        dosformName: 'ZZFAKE153',
        minPacunt: 'ZZFAKE153',
        minPacCnt: '1',
        minPrepunt: 'ZZFAKE153',
        poolareaNo: 'ZZFAKE153',
        poolareaName: 'ZZFAKE153 Khu vuc gia',
        dualchnlFlag: '0',
        oppoolFlag: '0',
        begntime: '2026-01-01',
        endtime: '2027-01-01',
        zt: '1',
      }).success,
    ).toBe(true);

    const listPayload: Record<string, unknown> = {
      keyword: 'ZZFAKE',
      page: 1,
      rows: 20,
    };
    expect(validateRegistorRead('Registor_GetRegistorList', listPayload, ORG)).toBeNull();
    expect(
      validateRegistorSubmit({
        keyValue: '15300000-0000-4000-8000-000000000001',
        entity: {
          Id: '15300000-0000-4000-8000-000000000001',
          RegName: 'ZZFAKE153 Dang ky truy cap gia (demo)',
          RegCode: 'ZZFAKE153',
          py: 'ZZFAKE153',
          AuthorizedLev: 1,
          AuthorizedPeriod: 3,
          Memo: 'ZZFAKE153 seed vong153 demo, production khong dung',
          px: 9999,
          zt: '1',
        },
      }),
    ).toBeNull();
    expect(
      RegistorFormSchema.safeParse({
        Id: '15300000-0000-4000-8000-000000000001',
        OrganizeId: ORG,
        RegCode: 'ZZFAKE153',
        RegName: 'ZZFAKE153 Dang ky truy cap gia (demo)',
        py: 'ZZFAKE153',
        AuthorizedLev: 1,
        AuthorizedPeriod: 3,
        Memo: 'ZZFAKE153 seed vong153 demo, production khong dung',
        CreatorCode: 'ZZFAKE153',
        CreateTime: '2026-12-27T00:00:00',
        LastModifierCode: null,
        LastModifyTime: null,
        zt: '1',
        px: 9999,
      }).success,
    ).toBe(true);
  });

  it('trang A296 bỏ note stale zt, residual YiBao/BHYT ghi thật', () => {
    expect(page).not.toContain('thiếu cột zt');
    expect(page).not.toContain('chọn Tất cả để tra cứu');
    expect(page).toContain('Đồng bộ');
    expect(page).toContain('quy trình BHYT');
    expect(page).toContain('chỉ đọc');
  });

  it('docs: A403 loại, không tự promote, đếm ZZFAKE về 0 go-live', () => {
    expect(doc).toContain('A403');
    expect(doc).toContain('chưa tự promote');
    expect(doc).toContain('ZZFAKE153 = 0');
    expect(doc).toContain('YiBao');
  });
});
