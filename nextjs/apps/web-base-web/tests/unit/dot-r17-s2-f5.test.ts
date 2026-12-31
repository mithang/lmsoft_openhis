import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * Vòng 17 slice S2 — họ F5 chức vụ/chẩn đoán/quốc tịch/dân tộc, rà soát
 * sẵn sàng live L5 (kế thừa vòng 15 S3):
 * - Chức vụ không ghi cứng “10 chức vụ” trên giao diện (cùng lớp lỗi
 *   262/71 quốc tịch/dân tộc vòng 15).
 * - Quản trị chức vụ placeholder “Tên/Mã” đúng Index gốc Duty, không rơi
 *   về mặc định BaseCrud “Tìm theo mã / tên”.
 * - BFF bác sĩ theo chức vụ chặn dutyCode quá 200 ký tự fail-closed.
 * - Tra cứu chẩn đoán chặn từ khóa quá 200 ký tự ngay tại trình duyệt,
 *   báo rõ giới hạn tiếng Việt có dấu thay vì lỗi 400 chung chung.
 * - Tiêu đề bác sĩ theo chức vụ không hiện ““” ()” khi thiếu tên/mã.
 */
describe('dot-r17-s2 F5: chức vụ không số dòng cứng, placeholder đúng gốc', () => {
  it('Index gốc Duty placeholder Tên/Mã', () => {
    expect(
      readRepo(
        'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/Duty/Index.cshtml',
      ),
    ).toContain('placeholder="Tên/Mã"');
  });

  it('trang chức vụ: bỏ 10 ghi cứng, tổng theo dữ liệu, placeholder Tên/Mã', () => {
    const page = read('src/app/du-lieu-co-ban/chuc-vu/page.tsx');
    expect(page).not.toContain('Danh sách 10 chức vụ');
    expect(page).not.toContain('10 dòng thật');
    expect(page).toContain('tổng số dòng hiển thị theo dữ liệu tải về');
    expect(page).toContain("keywordPlaceholder: 'Tên/Mã'");
    expect(page).toContain("listAction: 'Duty_GetGridJson'");
    expect(page).toContain("submitAction: 'Duty_SubmitForm'");
  });
});

describe('dot-r17-s2 F5: chặn tham số quá dài fail-closed', () => {
  it('BFF bác sĩ theo chức vụ: dutyCode > 200 ký tự trả 400 tiếng Việt có dấu', () => {
    const route = read('src/app/api/danh-muc/bac-si-theo-chuc-vu/route.ts');
    expect(route).toContain('dutyCode.length > 200');
    expect(route).toContain("error: 'Tham số truy vấn không hợp lệ'");
    expect(route).toContain('status: 400');
    // Ghi chú trung thực vendor trả rỗng giữ nguyên.
    expect(route).toContain('Hệ thống gốc bỏ qua mã chức vụ nên danh sách luôn trống');
  });

  it('DiagnoseLookup: từ khóa > 200 ký tự báo rõ giới hạn, không gọi BFF', () => {
    const lookup = read('src/components/DiagnoseLookup.tsx');
    expect(lookup).toContain('if (q.length > 200)');
    expect(lookup).toContain(
      'Từ khóa tìm kiếm tối đa 200 ký tự, vui lòng rút ngắn rồi tìm lại',
    );
    // Tìm lại cùng từ khóa vẫn tải lại (vòng 15) không hồi quy.
    expect(lookup).toContain('if (q === appliedQ && page === 1)');
  });
});

describe('dot-r17-s2 F5: tiêu đề bác sĩ theo chức vụ khi thiếu tên/mã', () => {
  it('DutyDoctors: tên dự phòng có dấu, mã chỉ hiện khi có thật', () => {
    const duty = read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
    expect(duty).toContain("dutyName || 'chưa rõ tên chức vụ'");
    expect(duty).toContain("dutyCode ? ` (${dutyCode})` : ''");
    expect(duty).not.toContain('“{dutyName}” ({dutyCode})');
  });

  it('bốn trang F5 giữ action quản trị gốc, không chuỗi không dấu mới', () => {
    const actions: Record<string, string> = {
      'src/app/du-lieu-co-ban/chuc-vu/page.tsx': 'Duty_SubmitForm',
      'src/app/du-lieu-co-ban/chan-doan/page.tsx': 'SysDiagnosis_SubmitForm',
      'src/app/du-lieu-co-ban/quoc-tich/page.tsx': 'SysNationality_SubmitForm',
      'src/app/du-lieu-co-ban/dan-toc/page.tsx': 'SysNation_SubmitForm',
    };
    for (const [p, action] of Object.entries(actions)) {
      const page = read(p);
      expect(page, p).toContain(action);
      expect(page, p).not.toMatch(/Danh sach|Tim kiem|Quan tri|Trang thai/);
    }
  });
});
