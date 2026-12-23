import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { WardBedClient } from '@/components/WardBedClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Giường bệnh (SysWardBed) — sơ đồ giường CHỈ ĐỌC, vòng 1 (dot-78).
 *
 * Dữ liệu thật:
 * - Khu bệnh: BaseAPI `POST api/organize/GetsysPatiAreaList` qua BFF
 *   `GET /api/danh-muc/khu-benh` (app-token AuthCenter His.NextJS → HIS.BaseAPI, 3 khu).
 * - Quan hệ khoa–khu: BaseAPI `POST api/organize/GetsysWardDeptRelation` qua BFF
 *   `GET /api/danh-muc/khu-theo-khoa` (4 dòng; endpoint không lọc theo DeptId).
 * - BN nội trú + giường đang dùng: Sett.API `POST api/PatientAnon/InHosPatientQuery`
 *   qua BFF `GET /api/noi-tru/benh-nhan` (tokenless, demo 1 BN: zyh 01000, giường 01).
 *
 * KHÔNG có endpoint đọc trạng thái giường / tổng số giường (HOSP.API WardController
 * chỉ có `UpdateBedOccupy` ghi; BaseAPI không có endpoint đọc giường) — trang chỉ
 * hiện giường đang có BN, không bịa tổng số, không tính % chiếm. Ghi giường
 * (chuyển/đặt/khóa) chờ quyết #1 — xem ROUTE-INVENTORY.md §2.
 *
 * dot-2420 (review vòng 20, A328/A332): form quản trị đúng
 * Views/SysWardBed/Form.cshtml gốc — bổ sung jcbz checkbox
 * Cờ thêm giường mặc định tích (trước thiếu nên tạo mới rơi
 * ApplyFlag API mặc định "0" ngược gốc checked) + 3 phí bắt
 * buộc djyyjsf/bszlf/yymjkqjhf (trước thiếu hẳn, tạo mới ghi
 * null) và cwf thành required number; 4 phí + jcbz + cwdj
 * hideInTable như lưới Index gốc (cột phí comment-out, không
 * cwdj; SQL lưới GetPagintionList cũng không select cwdj nên
 * cột cũ luôn rỗng), bỏ px thừa (form/lưới gốc không có, sửa
 * vẫn giữ px cũ qua Ent merge old ở API), zt nhãn Hiệu lực.
 * Thứ tự fields ưu tiên cột lưới gốc (cwCode/cwmc/bqmc/bfNo/
 * cwlx/zt/audit) nên form mã/tên đứng trước khu/phòng.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Giường bệnh</h1>
      <p className="mt-1 text-sm text-slate-600">
        Sơ đồ giường bệnh nội trú theo khu (SysWardBed) — giường đang có bệnh nhân, đếm từ Sett.API. Tổng số
        giường / giường trống chưa có dữ liệu vì không có điểm cuối đọc trạng thái giường.
      </p>
      <WardBedClient />
      <BaseCrudClient config={{ title: "Quản trị giường bệnh", keywordPlaceholder: 'Mã/Tên', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysWardBed_GetGridJson', idField: 'cwId', fields: [{ name: 'cwCode', label: 'Mã giường' , required: true}, { name: 'cwmc', label: 'Tên giường' , required: true}, { name: 'bqCode', label: 'Mã khu bệnh', type: 'select', required: true, hideInTable: true, optionsAction: 'SysWardBed_GetWardBindSelect' }, { name: 'bqmc', label: 'Khu bệnh', hideInForm: true }, { name: 'bfCode', label: 'Phòng bệnh', type: 'select', required: true, hideInTable: true, optionsAction: 'SysWardRoom_GetWardRoomValidSelect', optionsDependsOn: 'bqCode' }, { name: 'bfNo', label: 'Phòng bệnh', hideInForm: true }, { name: 'cwlx', label: 'Loại giường bệnh', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Nam' }, { value: '2', label: 'Nữ' }, { value: '3', label: 'Hỗn hợp' }] }, { name: 'cwdj', label: 'Cấp giường bệnh', type: 'select', required: true, hideInTable: true, dictCode: 'BedGrade' }, { name: 'jcbz', label: 'Cờ thêm giường', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'cwf', label: 'Phí giường bệnh', type: 'number', step: 'any', required: true, hideInTable: true }, { name: 'djyyjsf', label: 'Phụ thu bệnh viện theo hạng', type: 'number', step: 'any', required: true, hideInTable: true }, { name: 'bszlf', label: 'Phí điều trị phòng bệnh', type: 'number', step: 'any', required: true, hideInTable: true }, { name: 'yymjkqjhf', label: 'Phí lọc không khí tiệt khuẩn y tế', type: 'number', step: 'any', required: true, hideInTable: true }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysWardBed_GetFormJson', submitAction: 'SysWardBed_SubmitForm', deleteAction: 'SysWardBed_DeleteForm' }} />
    </Shell>
  );
}
