import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// dot-1313: idField phải là PK thật của row list (HOSP.API Newtonsoft giữ
// nguyên case property entity/VO; TreeRow/Node chỉ có `id` thường).
// Trước đây 19 config khai idField:'Id' trong khi row không có `Id`:
// sửa đi nhánh tạo mới, xóa gửi keyValue rỗng, rowAction gửi '—'.
const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src/app');
const page = (rel: string) => readFileSync(join(appDir, rel, 'page.tsx'), 'utf8');

const EXPECTED: Record<string, string> = {
  // TreeRow (entity + id) / Node (id) — sai case 'Id'
  'thanh-toan/phan-loai-phi': 'dlId', // SysChargeCategoryBaseEntity.dlId
  'thanh-toan/danh-muc-phan-loai-phi': 'flId', // SysChargeClassificationEntity.flId
  'to-chuc/du-an': 'id', // Node.id (=kmdm)
  // dot-2414: phan-quyen dung PermissionTreeClient (Node.id trong lib/role-permission), khong con config idField generic.
  // PK entity/VO thật thay 'Id'
  'du-lieu-co-ban/chung-hau-dong-y': 'zhId', // SysTCMSyndromeEntity
  'du-lieu-co-ban/cua-so-phat-thuoc': 'yfckId', // PharmacyWindowVO/SysPharmacyWindowEntity
  'du-lieu-co-ban/don-vi-thuoc': 'ypdwId', // SysMedicineUnitEntity
  'du-lieu-co-ban/khoa-duoc': 'yfbmId', // SysPharmacyDepartment(V)Entity
  'du-lieu-co-ban/phan-loai-thuoc': 'ypflId', // SysMedicineClassificationEntity
  'du-lieu-co-ban/phuong-thuc-nhap-xuat': 'crkfsId', // SysMedicineStorageIOModeEntity
  'phuc-hoi/doi-chieu-hang-muc': 'sfxmdzId', // RehabChargeItemComparisonVO/Entity
  'phuc-hoi/hang-muc-phi': 'sfxmId', // RehabChargeItemVO : RehabChargeItemEntity
  'phuc-hoi/phan-loai-phi': 'sfflId', // RehabChargeClassificationEntity
  'thanh-toan/phan-loai-bao-hiem-nong-nghiep': 'dlId', // SysAgriInsuranceChargeCategoryEntity
  'thanh-toan/phan-loai-phi-benh-an': 'dlId', // SysMedicalRecordChargeCategoryEntity
  'thanh-toan/phong-benh': 'bfId', // SysWardRoomEntity
  'thanh-toan/tan-suat-y-lenh': 'yzpcId', // SysMedicalOrderFrequencyEntity
  'thanh-toan/uy-quyen-thuoc': 'qxId', // SysMedicineAuthorityVO : SysMedicineAuthorityEntity
  'he-thong/thu-vien-chung': 'ypId', // SysMedicineVO
};

describe('dot-1313 BaseHosp idField/param-src', () => {
  it.each(Object.entries(EXPECTED))('%s dùng idField %s (không phải Id)', (rel, pk) => {
    const src = page(rel);
    expect(src).toContain(`idField: '${pk}'`);
    expect(src).not.toContain("idField: 'Id'");
  });

  it('phan-loai-phi rowAction Bật/Tắt hiệu lực đọc keyValue từ dlId (dot-1541)', () => {
    const src = page('thanh-toan/phan-loai-phi');
    expect(src).toContain("params: { keyValue: 'dlId', zt: '=1' }");
    expect(src).toContain("params: { keyValue: 'dlId', zt: '=0' }");
    expect(src).not.toContain("keyValue: 'Id'");
  });
});
