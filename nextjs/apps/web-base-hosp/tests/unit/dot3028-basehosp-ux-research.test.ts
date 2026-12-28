import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3028 slice8 nghien cuu app HIS/EMR tuong tu + thiet ke
 * UI/UX web-base-hosp, base V2.2 3345d69db. Quy trinh 6 buoc:
 * Planning (benchmark Epic/Oracle Health/OpenMRS/Bahmni +
 * FPT eHospital/VNPT HIS/Viettel HIS tu nguon cong khai,
 * doi chieu hien trang 69 trang/Shell/tokens that) -> Review
 * (senior tu approve: ban lam viec quan tri, khong mat ngu
 * canh, mot mau cho mot viec, tieng Viet co dau, du lieu
 * trung thuc) -> Development (docs/ux-redesign-senior-
 * approve.md + lock nay, khong sua code nghiep vu) ->
 * Testing (lock nay FAIL tren base vi docs chua co, targeted
 * PASS sau khi co docs) -> Review (khong sao chep giao dien
 * hang khac, khong bia so lieu, khong nut gia) -> Publishing
 * (commit local cho parent; khong merge/push, HO71 khong
 * dung).
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs', 'ux-redesign-senior-approve.md'),
  'utf8',
);

describe('dot3028 thiet ke UI/UX web-base-hosp: ho so senior approve', () => {
  it('ghi ro base, nhanh, ngay va senior tu approve', () => {
    expect(doc).toContain('3345d69db');
    expect(doc).toContain('dot-3028-basehosp-ux-research');
    expect(doc).toContain('29/12/2026');
    expect(doc).toContain('senior tự approve');
    expect(doc).toContain('ĐÃ PHÊ DUYỆT, đủ điều kiện triển khai theo pha');
    expect(doc).toContain('Tiếng Việt có dấu đầy đủ');
  });

  it('benchmark du he thong quoc te, ma nguon mo va Viet Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health (Cerner)',
      'OpenMRS',
      'Bahmni',
      'FPT eHospital',
      'VNPT HIS',
      'Viettel HIS',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('https://talk.openmrs.org/t/bahmni-ux-redesign/47122');
    expect(doc).toContain('https://fpt-is.com/goc-nhin-so/phan-mem-quan-ly-benh-vien/');
    expect(doc).toContain('Không phê duyệt việc sao chép giao diện của hãng khác');
    expect(doc).toContain('chỉ rút ra mẫu thiết kế phổ quát');
  });

  it('hien trang that va diem yeu so sai duoc chi ro', () => {
    expect(doc).toContain('69 trang');
    expect(doc).toContain('Shell.tsx');
    expect(doc).toContain('design-tokens');
    expect(doc).toContain('giới hạn chiều rộng tối đa 6xl');
    expect(doc).toContain('không có thanh trên cùng');
    expect(doc).toContain('nghiệp vụ và độ tin cậy đã đi trước giao diện');
  });

  it('design system tokens va thanh phan bat buoc day du', () => {
    expect(doc).toContain('Hệ thống thiết kế (design system): mã thiết kế (tokens)');
    expect(doc).toContain('tương phản chữ tối thiểu 4.5:1');
    expect(doc).toContain('vùng bấm tối thiểu 44 điểm ảnh');
    for (const part of [
      'Thanh trên cùng',
      'Thanh bên nâng cấp',
      'Thẻ chỉ số',
      'Thanh công cụ bảng',
      'Ngăn kéo chi tiết',
      'Biểu mẫu chia mục',
      'Nhãn trạng thái',
      'Tìm kiếm toàn cục',
    ]) {
      expect(doc).toContain(part);
    }
  });

  it('flow chinh, ke hoach bon pha va tieu chi nghiem thu do duoc', () => {
    for (const flow of [
      'Thiết lập cơ sở mới',
      'Thêm nhân viên và cấp quyền',
      'Bảo trì danh mục dùng chung',
      'Cập nhật hạng mục phí',
      'Tìm nhanh một bản ghi',
    ]) {
      expect(doc).toContain(flow);
    }
    expect(doc).toContain('### Pha 1');
    expect(doc).toContain('### Pha 4');
    expect(doc).toContain('## 9. Tiêu chí nghiệm thu đo được');
    expect(doc).toContain('100% nhãn, nút, thông báo, trạng thái');
    expect(doc).toContain('tối đa ba thao tác');
    expect(doc).toContain('kiểm tra trực tiếp trên web thật');
  });

  it('tieng Viet co dau, khong CJK, khong bia so lieu hay nut gia', () => {
    expect(doc).not.toMatch(/[一-鿿]/);
    expect(doc).toContain('không bịa số liệu, không thêm nút giả');
    expect(doc).toContain('chưa phải giao diện đã triển khai');
    expect(doc).toContain('Không được báo cáo là “đã nâng cấp giao diện”');
    const headings = doc.split('\n').filter((l) => l.startsWith('## '));
    expect(headings.length).toBeGreaterThanOrEqual(11);
  });
});
