'use client';

import { CatalogPanel } from '@/components/OrParity';
import { ssjbLabel } from '@/lib/or-enum-labels';

/** dot-1482: tách client để cột ssjb dùng format nhãn enum (function không
 * truyền từ Server Component được, mẫu dot-178); nhãn zjm/Id theo gốc
 * OpOperation Index/Form (Mã gợi nhớ; Id hidden ở gốc nhưng form sửa/xóa
 * CatalogPanel nhập keyValue tay nên giữ cột Mã bản ghi).
 * dot-1667: thêm cột audit CreateTime/CreatorCode như grid gốc
 * OpOperation Index.cshtml (entity select * nên payload có sẵn). */
export function CaMoClient() {
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý ca mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Từ điển phẫu thuật gốc — đọc/ghi thật từ hệ thống gốc. Đăng ký sau mổ ở trang con.</p>
      <CatalogPanel title="Từ điển phẫu thuật" base="/api/OpOperation"
        columns={[{key:'ssdm',label:'Mã phẫu thuật'},{key:'ssmc',label:'Tên phẫu thuật'},{key:'zjm',label:'Mã gợi nhớ'},{key:'ssjb',label:'Cấp phẫu thuật',format:ssjbLabel},{key:'CreateTime',label:'Thời gian tạo'},{key:'CreatorCode',label:'Người tạo'},{key:'Id',label:'Mã bản ghi'}]}
        formFields={[{name:'ssdm',label:'Mã phẫu thuật',required:true},{name:'ssmc',label:'Tên phẫu thuật',required:true},{name:'zjm',label:'Mã gợi nhớ'},{name:'ssjb',label:'Cấp phẫu thuật',type:'select',options:[
          {value:'',label:'Chưa chọn'},{value:'1',label:'Cấp I'},{value:'2',label:'Cấp II'},
          {value:'3',label:'Cấp III'},{value:'4',label:'Cấp IV'}]}]} />
    </>
  );
}
