import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';
import { ProjectMxClient } from './ProjectMxClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Dự án / gói mẫu | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Dự án / gói mẫu (Project) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2404 (review vòng 11): panel ProjectMxClient phía dưới nối
 * A150/A151/A152/A158/A160 (Mx/ứng viên/thêm/xóa dự án/gốc lọc);
 * A157 xóa chi tiết Mx giữ chặn vì SQL gốc thiếu điều kiện kmdm.
 * dot-2505 (review 69 slice 2, A153/A154/A155): sjkmdm chọn gốc
 * getsjdm live thay gõ tay (gõ sai mã cha -> nút mồ côi không
 * hiện trên cây); rỗng = dự án gốc ProjectTypeForm, chọn gốc =
 * mục con ProjectTypeChildForm, giá trị cũ ngoài danh sách vẫn
 * hiện option mã gốc (dictSelectOptions).
 * dot-2584 (review95 slice3, A153/A154/A155): xmlx select đúng
 * miền gốc 1 hạng mục phí/2 thuốc thay gõ số tự do (xmlx khác
 * làm GetXmandYp hợp cả hai nguồn trộn phí+thuốc), placeholder
 * sl/gmlbz; BFF ép miền xmlx/zt/sl phía server.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="du-an"
        description="Cây dự án / gói mẫu và chi tiết mẫu gộp thuốc, vật tư. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc; chi tiết gói mẫu quản lý ở panel phía dưới."
        chips={['Cây dự án', 'Chi tiết gói mẫu', 'Dữ liệu thật từ hệ thống gốc']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Dự án / gói mẫu</h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <BaseCrudClient config={{ title: "Dự án / gói mẫu", description: "Dự án gói mẫu: cây dự án + chi tiết mẫu gộp thuốc/vật tư. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Project_TreeViewdata', idField: 'id', fields: [{ name: 'text', label: 'Tên mục/dự án', hideInForm: true }, { name: 'value', label: 'Mã mục', hideInForm: true }, { name: 'parentId', label: 'Mã mục cấp trên', hideInForm: true }, { name: 'Ex1', label: 'Loại nút', type: 'select', hideInForm: true, options: [{ value: 'p', label: 'Nút cha' }, { value: 'c', label: 'Nút con' }] }, { name: 'kmmc', label: 'Tên mục/dự án', required: true, hideInTable: true }, { name: 'kmdm', label: 'Mã mục', required: true, hideInTable: true }, { name: 'sjkmdm', label: 'Mã mục cấp trên (để trống = dự án gốc)', type: 'select', optionsAction: 'Project_GetSjdm', optionsValueField: 'Id', optionsLabelField: 'Name', hideInTable: true }, { name: 'xmlx', label: 'Loại dự án (1: hạng mục phí, 2: thuốc)', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Hạng mục phí (1)' }, { value: '2', label: 'Thuốc (2)' }] }, { name: 'gmlbz', label: 'Cờ gói mẫu (mã số)', type: 'number', step: '1', required: true, hideInTable: true, placeholder: 'VD: 0' }, { name: 'sl', label: 'Số lượng', type: 'number', required: true, hideInTable: true, placeholder: 'VD: 1' }, { name: 'zt', label: 'Trạng thái (1: hiệu lực, 0: ngừng)', type: 'number', step: '1', required: true, hideInTable: true }], formAction: 'Project_GetMlByKmdm', formActionParams: { kmdm: 'id' }, submitAction: 'Project_InsertMl', updateAction: 'Project_UpdateMl', flatSubmit: true, note: "Cây dự án đọc/ghi qua bản gốc; chi tiết gói mẫu (Mx) quản lý ở panel phía dưới.", hideKeyword: true }} />
      <ProjectMxClient />
    </div>
    </Shell>
  );
}
