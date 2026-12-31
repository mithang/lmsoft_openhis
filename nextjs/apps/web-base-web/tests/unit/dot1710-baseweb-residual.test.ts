import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const base = 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/';
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';

/**
 * dot-1710 — audit placeholder keyword các trang BaseCrud còn lại
 * (residual dot-1699). Chỉ khai keywordPlaceholder ở 9 trang Index
 * gốc hứa hơn mặc định chung 'Tìm theo mã / tên': 8 trang gốc ghi
 * 'Tên/Mã/Mã đầu chữ' (mặc định giấu mất tìm theo mã đầu chữ) và
 * User gốc ghi 'Họ tên/Tài khoản/Mã nhân viên/Điện thoại'. Trang
 * gốc 'Tên/Mã' (SysGlobalConfig, Department, ItemsData, ItemsType,
 * Duty, Organize, SysMedicineUnit, SysMedicineStorageIOMode,
 * SysMedicineUsage/SysMedicineFormulation bản Base.Web) giữ mặc
 * định đúng nghĩa mã/tên, không khai thừa. Application gốc không
 * có ô txt_keyword (chỉ handler btn_search chết) nên không bịa
 * placeholder cho các trang ứng dụng. Không mở
 * flCode/badlCode/nbdlCode/isKss/kssId.
 */
const CASES: Array<{ page: string; index: string; placeholder: string }> = [
  { page: 'src/app/du-lieu-co-ban/chan-doan/page.tsx', index: `${base}SysDiagnosis/Index.cshtml`, placeholder: 'Tên/Mã/Mã đầu chữ' },
  { page: 'src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx', index: `${base}SysTCMSyndrome/Index.cshtml`, placeholder: 'Tên/Mã/Mã đầu chữ' },
  { page: 'src/app/du-lieu-co-ban/dan-toc/page.tsx', index: `${base}SysNation/Index.cshtml`, placeholder: 'Tên/Mã/Mã đầu chữ' },
  { page: 'src/app/du-lieu-co-ban/quoc-tich/page.tsx', index: `${base}SysNationality/Index.cshtml`, placeholder: 'Tên/Mã/Mã đầu chữ' },
  { page: 'src/app/du-lieu-co-ban/phan-loai-thuoc/page.tsx', index: `${base}SysMedicineClassification/Index.cshtml`, placeholder: 'Tên/Mã/Mã đầu chữ' },
  { page: 'src/app/du-lieu-co-ban/khu-benh/page.tsx', index: `${hosp}Ward/Index.cshtml`, placeholder: 'Tên/Mã/Mã đầu chữ' },
  { page: 'src/app/phuc-hoi/khoan-thu/page.tsx', index: `${base}RehabChargeItem/Index.cshtml`, placeholder: 'Tên/Mã/Mã đầu chữ' },
  { page: 'src/app/phuc-hoi/phan-loai-phi/page.tsx', index: `${base}RehabChargeClassification/Index.cshtml`, placeholder: 'Tên/Mã/Mã đầu chữ' },
  { page: 'src/app/quan-tri/nguoi-dung/page.tsx', index: `${hosp}User/Index.cshtml`, placeholder: 'Họ tên/Tài khoản/Mã nhân viên/Điện thoại' },
];

describe('dot-1710 keyword placeholder đúng Index gốc (audit còn lại)', () => {
  it('provenance: placeholder gốc 9 trang', () => {
    for (const c of CASES) {
      expect(readRepo(c.index)).toContain(`placeholder="${c.placeholder}"`);
    }
  });

  it('FE: mỗi trang khai đúng 1 keywordPlaceholder gốc, blocked vắng mặt', () => {
    for (const c of CASES) {
      const page = read(c.page);
      expect(page.match(/keywordPlaceholder:/g)).toHaveLength(1);
      expect(page).toContain(`keywordPlaceholder: '${c.placeholder}',`);
      for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
        expect(page).not.toContain(`name: '${blocked}'`);
      }
    }
    expect(read('src/components/BaseCrudClient.tsx')).toContain(
      "placeholder={config.keywordPlaceholder ?? 'Tìm theo mã / tên'}",
    );
  });

  it('trang gốc Tên/Mã + Application không ô keyword: giữ mặc định, không khai thừa', () => {
    // Vòng 16 S3 (tu-dien) và vòng 17 S3 (cau-hinh-toan-cuc) đã
    // khai keywordPlaceholder 'Tên/Mã' tường minh đúng Index gốc
    // nên hai trang đó rời danh sách giữ mặc định này.
    for (const p of [
      'src/app/du-lieu-co-ban/khoa/page.tsx',
      'src/app/ung-dung/page.tsx',
    ]) {
      expect(read(p)).not.toContain('keywordPlaceholder:');
    }
    expect(readRepo(`${base}Application/Index.cshtml`)).not.toContain(
      'id="txt_keyword"',
    );
  });
});
