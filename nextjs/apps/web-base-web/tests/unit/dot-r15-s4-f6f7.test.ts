import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 15 slice S4 web-base-web — họ F6 (nhập xuất/chứng hậu/cấu
 * hình toàn cục, LC-085 đến LC-099) + F7 (phục hồi phân loại
 * phí/khoản thu, LC-100 đến LC-112) + danh mục thu phí liên quan.
 * Quy trình sáu bước ghi ở docs/round15-s4-workflow.md.
 *
 * Defect sửa ở slice này:
 * 1. Trang phương thức nhập/xuất có nút xóa gọi
 *    SysMedicineStorageIOMode_DeleteForm — controller gốc chỉ có
 *    Index/Form/GetGridJson/GetFormJson/submitForm và ma trận 112
 *    mục không có mục xóa; xóa cứng phương thức đang được phiếu
 *    kho tham chiếu là ghi phá hủy ngoài gốc. Nay bỏ deleteAction,
 *    ngừng dùng thì tắt Trạng thái như gốc.
 * 2. Số đếm cứng 57 nhóm / 23949 hạng mục trong giao diện danh mục
 *    thu phí là số liệu tổ chức mẫu tại thời điểm thăm dò, hiện
 *    như sự thật hiện tại kể cả khi dữ liệu đã đổi. Nay giao diện
 *    chỉ hiện số đếm thật từ dữ liệu tải về.
 * 3. Hai trang F6 nhập xuất/chứng hậu thiếu thẻ + dải hướng dẫn
 *    như các trang anh em (đầu trang trống, không intro/note); nay
 *    đầu trang/thẻ/dải theo mẫu 3 (vòng 37 S2).
 *
 * Phần đã đúng được chốt chống hồi quy: cấu hình toàn cục bắt
 * buộc mã/tên/giá trị như biểu mẫu gốc và không có nút xóa; khoản
 * thu phục hồi bắt buộc phương thức tính phí 1/2 và phân loại phí;
 * đơn giá hạng mục thu phí bắt buộc, là số và hiện 2 số lẻ; tỷ lệ
 * tự trả âm vẫn hợp lệ (tự trả định mức, dot-1644) nên không
 * "sửa" thành chặn âm.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const ioMode = read('src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx');
const tcm = read('src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx');
const globalConfig = read('src/app/cau-hinh-toan-cuc/page.tsx');
const rehabClass = read('src/app/phuc-hoi/phan-loai-phi/page.tsx');
const rehabItem = read('src/app/phuc-hoi/khoan-thu/page.tsx');
const chargePage = read('src/app/danh-muc-thu-phi/page.tsx');
const chargeBrowse = read('src/components/ChargeFeeBrowse.tsx');

describe('vòng 15 S4 F6 — phương thức nhập/xuất không xóa cứng ngoài gốc', () => {
  it('không còn deleteAction/DeleteForm trong cấu hình trang', () => {
    expect(ioMode).not.toContain('deleteAction:');
    expect(ioMode).not.toContain("deleteAction: 'SysMedicineStorageIOMode_DeleteForm'");
  });

  it('giữ đúng ba action gốc LC-087 đến LC-089 và cờ nhập/xuất bắt buộc', () => {
    expect(ioMode).toContain("listAction: 'SysMedicineStorageIOMode_GetGridJson'");
    expect(ioMode).toContain("formAction: 'SysMedicineStorageIOMode_GetFormJson'");
    expect(ioMode).toContain("submitAction: 'SysMedicineStorageIOMode_SubmitForm'");
    expect(ioMode).toContain("{ value: '0', label: 'Nhập kho' }");
    expect(ioMode).toContain("{ value: '1', label: 'Xuất kho' }");
    expect(ioMode).toContain('ngừng dùng thì tắt Trạng thái');
  });

  it('mẫu 3 như trang anh em: đầu trang + thẻ + dải hướng dẫn + intro/note đủ dấu', () => {
    for (const page of [ioMode, tcm]) {
      expect(page).toContain('<PremiumCatalogHero');
      expect(page).toContain('PremiumCatalogCard');
      expect(page).toContain('PremiumGuideStrip');
      expect(page).toContain('intro=');
      expect(page).toContain('note=');
      expect(page).toContain('emptyHint=');
      expect(page).not.toContain('--his-ocean');
      expect(page).not.toMatch(/bg-gradient|linear-gradient/);
    }
    // Thành phần chung giữ tên export, trình bày mẫu 3 vòng 37 S2:
    // trắng phẳng full màn hình, một xanh #003087, viền xám #D0D7DE.
    const header = read('src/app/du-lieu-co-ban/PremiumCatalogHero.tsx');
    expect(header).toContain('theo mẫu 3 đã chọn');
    expect(header).toContain(
      'w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white',
    );
    expect(header).toContain(
      'w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white',
    );
    expect(header).toContain('shadow-none');
    expect(header).not.toContain('--his-ocean');
    expect(header).not.toMatch(/bg-gradient|linear-gradient/);
    const guide = read('src/app/danh-muc-thuoc/PremiumGuideStrip.tsx');
    expect(guide).toContain('theo mẫu 3');
    expect(guide).toContain('border-l-4 border-l-[#003087] bg-white');
    expect(guide).not.toContain('--his-ocean');
    expect(guide).not.toMatch(/bg-gradient|linear-gradient/);
  });
});

describe('vòng 15 S4 F6 — chứng hậu và cấu hình toàn cục fail-closed', () => {
  it('chứng hậu: không nút xóa, không cột AllowEdit của bản HOSP (vòng 23 S1)', () => {
    expect(tcm).not.toContain('deleteAction');
    expect(tcm).toContain("listAction: 'SysTCMSyndrome_GetGridJson'");
    expect(tcm).toContain("submitAction: 'SysTCMSyndrome_SubmitForm'");
    expect(tcm).not.toContain("name: 'AllowEdit'");
  });

  it('cấu hình toàn cục: mã/tên/giá trị bắt buộc như biểu mẫu gốc, không nút xóa', () => {
    expect(globalConfig).not.toContain('deleteAction');
    expect(globalConfig).toContain("{ name: 'Code', label: 'Mã cấu hình' , required: true");
    expect(globalConfig).toContain("{ name: 'Name', label: 'Tên cấu hình' , required: true");
    expect(globalConfig).toContain("{ name: 'Value', label: 'Giá trị' , required: true");
    expect(globalConfig).toContain("listAction: 'SysGlobalConfig_GetGridJson'");
    expect(globalConfig).toContain("submitAction: 'SysGlobalConfig_SubmitForm'");
    expect(globalConfig).toContain('không đổi mã của cấu hình đang dùng');
    expect(globalConfig).toContain('tuyệt đối không lưu giá trị rỗng');
  });
});

describe('vòng 15 S4 F7 — phục hồi phân loại phí và khoản thu', () => {
  it('phân loại phí: mã/tên/mã vần bắt buộc, xóa đúng gốc LC-105', () => {
    expect(rehabClass).toContain("{ name: 'Code', label: 'Mã phân loại' , required: true}");
    expect(rehabClass).toContain("{ name: 'Name', label: 'Tên phân loại' , required: true}");
    expect(rehabClass).toContain("deleteAction: 'RehabChargeClassification_DeleteForm'");
    expect(rehabClass).toContain("listAction: 'RehabChargeClassification_GetRehabChargeClassificationList'");
  });

  it('khoản thu: phương thức tính phí chỉ 1 số lần/2 thời lượng, phân loại bắt buộc, xóa đúng gốc LC-112', () => {
    expect(rehabItem).toContain("{ value: '1', label: 'Số lần dịch vụ' }");
    expect(rehabItem).toContain("{ value: '2', label: 'Thời lượng' }");
    expect(rehabItem).toContain("name: 'CollectionMethod'");
    expect(rehabItem).toContain("name: 'sfflCode', label: 'Phân loại phí', type: 'select', required: true");
    expect(rehabItem).toContain("codeSelector: { action: 'RehabChargeItem_GetsfflBindSelect'");
    expect(rehabItem).toContain("deleteAction: 'RehabChargeItem_DeleteForm'");
    expect(rehabItem).toContain('không lưu khi danh sách phân loại phí chưa tải được');
  });
});

describe('vòng 15 S4 — danh mục thu phí: tiền/mã và số đếm trung thực', () => {
  it('giao diện không còn số đếm cứng 57/23949 của tổ chức mẫu', () => {
    expect(chargeBrowse).not.toContain('57 nhóm');
    expect(chargeBrowse).not.toContain('23949');
    expect(chargePage).not.toContain('57 nhóm / 23949');
    // Số đếm thật vẫn hiện từ dữ liệu tải về.
    expect(chargeBrowse).toContain('nhóm thu phí thật');
  });

  it('đơn giá bắt buộc, hiện 2 số lẻ; tỷ lệ tự trả âm giữ nguyên hợp lệ', () => {
    expect(chargePage).toContain("{ name: 'dj', label: 'Đơn giá', type: 'number', step: 'any' , required: true, displayDecimals: 2}");
    expect(chargePage).toContain("{ name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', allowNegative: true, hideInTable: true }");
    expect(chargePage).toContain("{ name: 'sfxmCode', label: 'Mã hạng mục' , required: true");
    expect(chargePage).toContain("allowedValues: ['0', '1']");
  });

  it('nội dung hiển thị đủ dấu, không còn cụm không dấu trong các trang họ này', () => {
    for (const page of [ioMode, tcm, globalConfig, rehabClass, rehabItem, chargeBrowse]) {
      expect(page).not.toMatch(/Cau hinh|Phuc hoi|Khoan thu|Chung hau|Nhap xuat|Thu phi/);
    }
  });
});
