import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { applyAutoInitials, pyInitials } from '../../src/lib/py-initials';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1722 — tự sinh mã đầu chữ `py` từ tên (residual sau dot-1717
 * placeholder; verify-1717 CONDITIONAL code PASS, không fix-forward
 * code/test). Cả 14 trang BaseCrud có field `py` đều có Form gốc
 * bind keyup tên -> `$('#py').val($(this).toShouPin())`
 * (jQuery.Hz2Py), FE trước đây bắt nhập tay `py` required. Nay khai
 * `autoFrom: '<field tên gốc>'` trên object `py`, client onChange
 * (textarea/select/input) qua applyAutoInitials. Hz2Py chỉ map Hán
 * tự + giữ [a-zA-Z0-9- ] nên tên Việt có dấu bị rơi ký tự; helper
 * thích ứng cùng ý nghĩa: bỏ dấu, chữ đầu mỗi từ, viết hoa. Gõ tên
 * ghi đè py như gốc, sửa tay py sau đó vẫn được, payload không đổi.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId.
 */
const B = 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views';
const H = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views';
const CASES: Array<[string, string, string]> = [
  ['danh-muc-thu-phi', `${H}/SysChargeItem/Form.cshtml`, 'sfxmmc'],
  ['danh-muc-thuoc', `${H}/SysMedicine/SysMedicineAdd.cshtml`, 'ypmc'],
  ['du-lieu-co-ban/cach-dung-thuoc', `${B}/SysMedicineUsage/Form.cshtml`, 'yfmc'],
  ['du-lieu-co-ban/chan-doan', `${B}/SysDiagnosis/Form.cshtml`, 'zdmc'],
  ['du-lieu-co-ban/chung-hau-dong-y', `${B}/SysTCMSyndrome/Form.cshtml`, 'zhmc'],
  ['du-lieu-co-ban/dan-toc', `${B}/SysNation/Form.cshtml`, 'mzmc'],
  ['du-lieu-co-ban/dang-bao-che', `${B}/SysMedicineFormulation/Form.cshtml`, 'jxmc'],
  ['du-lieu-co-ban/khoa', `${H}/Department/Form.cshtml`, 'Name'],
  ['du-lieu-co-ban/khu-benh', `${H}/Ward/Form.cshtml`, 'bqmc'],
  ['du-lieu-co-ban/nhom-thu-phi', `${H}/ChargeCategory/Form.cshtml`, 'dlmc'],
  ['du-lieu-co-ban/phan-loai-thuoc', `${B}/SysMedicineClassification/Form.cshtml`, 'ypflmc'],
  ['du-lieu-co-ban/quoc-tich', `${B}/SysNationality/Form.cshtml`, 'gjmc'],
  ['phuc-hoi/khoan-thu', `${B}/RehabChargeItem/Form.cshtml`, 'Name'],
  ['phuc-hoi/phan-loai-phi', `${B}/RehabChargeClassification/Form.cshtml`, 'Name'],
];

describe('dot-1722 tự sinh py từ tên như Form gốc', () => {
  it('provenance: Form gốc bind keyup tên -> py toShouPin', () => {
    for (const [, form, src] of CASES) {
      expect(readRepo(form), form).toMatch(
        new RegExp(
          `\\$\\('#${src}'\\)\\.keyup\\(function \\(\\) \\{\\s*\\$\\('#py'\\)\\.val\\(\\$\\(this\\)\\.toShouPin\\(\\)\\);`,
        ),
      );
    }
  });

  it('FE: py khai autoFrom đúng field tên gốc 1 lần, blocked vắng mặt', () => {
    for (const [page, , src] of CASES) {
      const fe = read(`src/app/${page}/page.tsx`);
      const m = fe.match(/\{ name: 'py'[^}]*\}/);
      expect(m, page).not.toBeNull();
      expect(m![0]).toContain(`autoFrom: '${src}'`);
      expect(m![0].match(/autoFrom:/g)).toHaveLength(1);
      expect(fe, page).toContain(`name: '${src}'`);
      for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
        expect(fe, page).not.toContain(`name: '${blocked}'`);
      }
    }
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('autoFrom?: string');
    // 3 ô nhập (select/textarea/text); text bọc digitsOnly/decimalOnly dot-1773/1793.
    expect(client.match(/applyAutoInitials\(config\.fields, form, f\.name,/g)).toHaveLength(3);
  });

  it('helper: chữ đầu mỗi từ bỏ dấu viết hoa; đổi tên ghi đè py, sửa tay py giữ nguyên', () => {
    expect(pyInitials('Khoa Nội tổng hợp')).toBe('KNTH');
    expect(pyInitials('Đông y')).toBe('DY');
    expect(pyInitials('Vitamin B12')).toBe('VB');
    expect(pyInitials('X-quang')).toBe('XQ');
    expect(pyInitials('')).toBe('');
    expect(pyInitials('  ')).toBe('');
    const fields = [{ name: 'zdmc' }, { name: 'py', autoFrom: 'zdmc' }, { name: 'wb' }];
    expect(applyAutoInitials(fields, { zdmc: '', py: 'CU', wb: 'x' }, 'zdmc', 'Viêm phổi')).toEqual({
      zdmc: 'Viêm phổi',
      py: 'VP',
      wb: 'x',
    });
    expect(applyAutoInitials(fields, { zdmc: 'Viêm phổi', py: 'VP', wb: '' }, 'py', 'VP2').py).toBe('VP2');
  });

  it('guard: trang không có py không khai autoFrom', () => {
    for (const page of ['cau-hinh-toan-cuc', 'co-so', 'tu-dien', 'ung-dung', 'quan-tri/nguoi-dung']) {
      expect(read(`src/app/${page}/page.tsx`), page).not.toContain('autoFrom');
    }
  });
});
