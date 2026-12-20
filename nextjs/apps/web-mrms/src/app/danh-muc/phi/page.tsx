import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục loại phí trang đầu</h1>
      <p className="mt-1 text-sm text-slate-600">Loại phí trang đầu thật; thêm/sửa/xóa loại phí.</p>
      <ParityGrid prefillIdChannel="mrms-phi" prefillRowKeys={['id3', 'id2', 'id1']} endpoint="/api/MrFee/GetPagintionList" columns={[{key:'code1',label:'Mã nhóm cấp 1'},{key:'name1',label:'Tên nhóm cấp 1'},{key:'code2',label:'Mã nhóm cấp 2'},{key:'name2',label:'Tên nhóm cấp 2'},{key:'code3',label:'Mã nhóm cấp 3'},{key:'name3',label:'Tên nhóm cấp 3'}]} filters={[{"name": "keyword", "label": "Từ khóa"}]} prefillContextKeys={['id3', 'code2']} note="" />
      <ParityGrid endpoint="/api/MrFee/GetFeeOne" columns={[{key:'code',label:'Mã loại phí cấp 1'},{key:'name',label:'Tên loại phí cấp 1'}]} filters={[]} note="" />
      <ParityWriteForm prefillIdChannel="mrms-phi" prefillIdField="keyValue" title="Thêm/sửa loại phí" endpoint="/api/MrFee/submitForm"
        submitLabel="Lưu loại phí"
        fields={[{name:'keyValue',label:'Mã bản ghi (Id, để trống khi thêm)'},{name:'code1',label:'Nhóm thu phí cấp 1'},{name:'code2',label:'Nhóm thu phí cấp 2'},{name:'Name',label:'Tên',required:true},{name:'ShortCode',label:'Mã viết tắt'}]}
        wrapKind="mrfee"
        note="Nhóm thu phí cấp 2 chỉ nhập khi đã nhập Nhóm thu phí cấp 1 (để trống cấp 1 mà có cấp 2 sẽ bị chặn, tránh thành nhóm cấp 1 và bỏ qua mã cấp 2). Khi sửa (có Mã bản ghi): điền lại Nhóm thu phí cấp 1/2 của nhóm cha hiện tại — để trống cả hai sẽ chuyển loại phí thành nhóm cấp 1 và tính lại mã. Mã bản ghi là Id (id1/id2/id3 trong chi tiết dòng), không phải mã loại phí. Sửa bản ghi cấp 3 đã chọn từ lưới mà còn Nhóm thu phí cấp 1 nhưng để trống Nhóm thu phí cấp 2 sẽ được cảnh báo hạ xuống cấp 2 trước khi lưu; gõ tay Mã bản ghi mà không chọn dòng thì hệ thống không biết cấp cũ, hãy chọn dòng ở lưới trước khi sửa." />
      <ParityWriteForm title="Xóa loại phí" prefillIdChannel="mrms-phi" prefillIdField="keyValue" endpoint="/api/MrFee/DeleteData"
        submitLabel="Xóa loại phí" fields={[{name:'keyValue',label:'Mã bản ghi loại phí (Id)',required:true}]} />
    </Shell>
  );
}
