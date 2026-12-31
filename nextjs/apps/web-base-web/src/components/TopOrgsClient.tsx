import { BaseCrudClient } from '@/components/BaseCrudClient';

/**
 * Lưới cơ sở cấp cao nhất chỉ-đọc — dot-3350 (mục 32 ma trận
 * dot-3343 Organize/GetGridJson). Cột/tìm kiếm Tên-Mã đúng
 * Views/Organize/Index.cshtml gốc Base Web; không khai
 * submit/delete nên không có nút ghi giả trên phạm vi cấp cao nhất
 * (Organize_SubmitForm qua API bắt buộc cơ sở cấp trên — thêm/sửa/
 * xóa làm ở cây quản trị trên trang /co-so).
 * Vòng 35 S4 mẫu 3: file này không tự khai màu/bo góc/bóng, toàn
 * bộ trình bày thừa hưởng lưới dùng chung (slice khác phụ trách).
 * Vòng 67 S2 rà lại: không nền xám tĩnh, không căn giữa, không đa
 * màu tự khai; lưới dùng chung trắng trải hết chiều ngang, vạch
 * trái một xanh cho hộp trạng thái — giữ nguyên, không thêm lớp
 * trình bày riêng để tránh hai khung lồng nhau.
 * Vòng 69 S2 rà lại cùng OrgsClient/SystemAppsClient: vẫn
 * không nền xám tĩnh, không căn giữa, không đa màu tự khai;
 * giữ nguyên thừa hưởng lưới dùng chung trắng hết ngang.
 * Vòng 71 S2 rà lại cùng Mau3Alert/Mau3States: vẫn không tự
 * khai màu/lớp trình bày, không viền đứt, không đỏ trang
 * trí; giữ nguyên, không thêm khung riêng.
 */
export function TopOrgsClient() {
  return (
    <BaseCrudClient config={{ title: "Cơ sở cấp cao nhất", description: "Danh sách cơ sở cấp cao nhất đúng màn hình gốc: tìm theo tên/mã, phân trang, chỉ đọc. Thêm/sửa/xóa cơ sở cấp dưới ở cây quản trị bên dưới.", listAction: 'Organize_GetGridJson', idField: 'Id', keywordPlaceholder: 'Tên/Mã', fields: [{ name: 'Name', label: 'Tên' }, { name: 'Code', label: 'Mã' }, { name: 'ShortName', label: 'Tên viết tắt' }, { name: 'CategoryCode', label: 'Phân loại cơ sở', type: 'select', codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'OrganizeType' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'TelePhone', label: 'Điện thoại' }, { name: 'WeChat', label: 'WeChat' }, { name: 'Fax', label: 'Fax' }, { name: 'Email', label: 'Email' }, { name: 'Address', label: 'Địa chỉ' }, { name: 'Description', label: 'Ghi chú' }, { name: 'px', label: 'Thứ tự' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }] }} />
  );
}
