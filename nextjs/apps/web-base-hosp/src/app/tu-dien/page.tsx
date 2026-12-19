import { BaseCrudClient } from '@/components/BaseCrudClient';
import { Shell } from '@/components/Shell';
import { SysDictionary } from '@/components/SysDictionary';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-dien — Quản lý từ điển (dot-127 #140, lấp stub ItemsData DB Base HOSP
 * nội bộ). Bảng loại/mục chỉ-đọc qua BFF /api/tu-dien ← BaseAPI
 * `POST api/system/GetItemDetailsList` (app-token His.NextJS, probe-gate
 * 2026-12-14: code 10000, 72 loại / 388 mục, OrganizeType 7, XT_YP_TSSX 5,
 * DoctorTitle 9). Deep-link `?type=XT_YP_TSSX` mở thẳng mục của loại đó.
 * Giới hạn trung thực: tên loại là mã hệ thống (OrganizeType, XT_YP_TSSX…)
 * hiển thị nguyên văn, không tự dịch; vài loại 0 mục hoặc loại test
 * (test1803151207…) hiện đúng dữ liệu gốc, không lọc giả; tên mục hiển thị
 * đúng như hệ thống gốc trả về. 
 */
export default async function DictionaryPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const operator = await requireOperator();
  const { type } = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý từ điển</h1>
      <p className="mt-1 text-sm text-slate-600">
        Từ điển dùng chung phục vụ các biểu mẫu nghiệp vụ: tra cứu theo loại từ điển (mã hệ
        thống hiển thị nguyên văn, ví dụ XT_YP_TSSX) rồi xem các mục con gồm tên, mã và trạng thái.
        Dữ liệu thật từ BaseAPI qua máy chủ, phần ghi ở mục quản trị bên dưới. Vài loại hiện 0 mục
        hoặc là loại test của hệ thống gốc, hiển thị đúng dữ liệu, không lọc bỏ.
      </p>
      <SysDictionary initialType={type ?? null} />
      <BaseCrudClient config={{ title: "Quản trị mục từ điển", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ItemsData_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên mục' , required: true}, { name: 'Code', label: 'Mã mục' , required: true}, { name: 'ItemId', label: 'Loại từ điển (ItemId)', required: true, placeholder: 'Mã loại từ điển (ItemId)' }, { name: 'ParentId', label: 'Mục cha' }, { name: 'Description', label: 'Mô tả', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'ItemsData_GetFormJson', submitAction: 'ItemsData_SubmitForm', note: "Danh sách này là toàn bộ mục từ điển dùng chung, không lọc theo loại từ điển (chưa có cây chọn loại như trang gốc). Khi thêm mới phải nhập ItemId là mã loại từ điển (xem cột Loại từ điển)." }} />
    </Shell>
  );
}
