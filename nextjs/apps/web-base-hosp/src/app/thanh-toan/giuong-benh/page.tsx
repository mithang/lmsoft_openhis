import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { WardBedClient } from '@/components/WardBedClient';
import { requireOperator } from '@/lib/require-operator';
import { ThanhToanHero } from '../ThanhToanHero';
import { ThanhToanFinanceScope } from '../ThanhToanFinanceScope';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Giường bệnh | Base HOSP',
};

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
 * dot-2420 (review vòng 20, A328/A332) + dot-2506 (review vòng
 * 69 slice 3, A328 Form/Index liên quan): form/lưới đúng
 * Views/SysWardBed/Form.cshtml + Index.cshtml gốc — Form Mã khu
 * bệnh* (select GetWardBindSelect) / Phòng bệnh* (select
 * GetWardRoomValidSelect theo khu) / Mã* / Tên* / Loại giường
 * bệnh* (1 Nam/2 Nữ/3 Hỗn hợp) / Cấp giường bệnh* (dict
 * BedGrade) / Hiệu lực zt checkbox mặc định tích; khối jcbz Cờ
 * thêm giường + 4 phí cwf/djyyjsf/bszlf/yymjkqjhf nằm trong
 * comment Razor @*...*@ của form gốc (không render, không
 * required) nên dot-2506 bỏ khỏi form (dot-2420 từng hiện +
 * required chặn tạo giường hợp lệ gốc; tạo mới jcbz vắng rơi
 * ApplyFlag API mặc định "0" đúng controller gốc ép "0", sửa
 * vắng giữ jcbz/phí cũ qua Ent overlay). dot-2606 (review103
 * X-02): 4 phí là cột lưới Index gốc nên hiện hideInForm (chỉ
 * đọc, không vào form/payload), placeholder cwCode/cwmc rỗng
 * đúng gốc (không thuộc tính). Lưới Mã/Tên/Khu bệnh
 * (bqmc)/Phòng bệnh (bfNo)/Loại giường bệnh/4 phí/Hiệu lực/audit,
 * tìm Mã/Tên, chỉ Tạo mới/Sửa (Index gốc không Xóa — bỏ
 * deleteAction dot-2506, action SysWardBed_DeleteForm vẫn
 * allowlist/API). Fields dùng chung form+lưới xếp bqCode/
 * bfCode (hideInTable) trước cwCode/cwmc, bqmc/bfNo hideInForm
 * sau cwmc, cwdj hideInTable trước zt để cả hai thứ tự đúng
 * gốc. Tổ chức* gốc thay bằng org phiên + cwCode tự sinh
 * GetNewFieldUniqueValue blocked: residual đã ghi.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <ThanhToanHero
        title="Giường bệnh"
        group="Nội trú và giường bệnh"
        accent="emerald"
        iconPaths={["M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8", "M2 17h20", "M6 10V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4"]}
        description="Sơ đồ giường bệnh nội trú theo khu — giường đang có bệnh nhân đếm từ hệ thống thanh toán, kèm quản trị danh mục giường, loại giường, cấp giường và các khoản phí giường. Tổng số giường và giường trống chưa hiện vì chưa có điểm cuối đọc trạng thái giường."
        chips={["Sơ đồ giường theo khu", "Loại và cấp giường", "Phí giường bệnh"]}
        highlights={[
          { value: '17 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' },
          { value: '6 trường bắt buộc', label: 'Thông tin phải nhập khi tạo hoặc sửa' },
          { value: 'Mã/Tên', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' },
        ]}
        flow={["Xem sơ đồ giường đang có bệnh nhân theo khu", "Tìm giường theo mã hoặc tên", "Tạo mới hoặc sửa giường, loại và cấp giường", "Kiểm tra các khoản phí giường trên lưới"]}
      />
      <ThanhToanFinanceScope>
      <WardBedClient />
      <BaseCrudClient config={{ title: "Quản trị giường bệnh", keywordPlaceholder: 'Mã/Tên', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysWardBed_GetGridJson', idField: 'cwId', fields: [{ name: 'bqCode', label: 'Mã khu bệnh', type: 'select', required: true, hideInTable: true, optionsAction: 'SysWardBed_GetWardBindSelect' }, { name: 'bfCode', label: 'Phòng bệnh', type: 'select', required: true, hideInTable: true, optionsAction: 'SysWardRoom_GetWardRoomValidSelect', optionsDependsOn: 'bqCode' }, { name: 'cwCode', label: 'Mã', required: true, placeholder: '' }, { name: 'cwmc', label: 'Tên', required: true, placeholder: '' }, { name: 'bqmc', label: 'Khu bệnh', hideInForm: true }, { name: 'bfNo', label: 'Phòng bệnh', hideInForm: true }, { name: 'cwlx', label: 'Loại giường bệnh', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Nam' }, { value: '2', label: 'Nữ' }, { value: '3', label: 'Hỗn hợp' }] }, { name: 'cwdj', label: 'Cấp giường bệnh', type: 'select', required: true, hideInTable: true, dictCode: 'BedGrade' }, { name: 'cwf', label: 'Phí giường bệnh', hideInForm: true }, { name: 'djyyjsf', label: 'Phụ thu bệnh viện theo hạng', hideInForm: true }, { name: 'bszlf', label: 'Phí điều trị phòng bệnh', hideInForm: true }, { name: 'yymjkqjhf', label: 'Phí lọc không khí tiệt khuẩn y tế', hideInForm: true }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysWardBed_GetFormJson', submitAction: 'SysWardBed_SubmitForm' }} />
      </ThanhToanFinanceScope>
    </Shell>
  );
}
