'use client';

import { GridPanel } from '@/components/OrParity';
import { ssztLabel } from '@/lib/or-enum-labels';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function BaoCaoClient() {
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo đăng ký / Thông báo mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách đăng ký và lịch mổ thật làm nền báo cáo/thông báo. Mẫu in Report Server gốc chưa cấu hình — hiển thị dữ liệu gốc, không bịa mẫu in.</p>
      <GridPanel title="Đăng ký phẫu thuật" endpoint="/api/OpRegister/GetPagintionListForRegistration"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'ssxh',label:'Số đăng ký'},{key:'oproom',label:'Phòng mổ'},{key:'sqzt',label:'Trạng thái',format:ssztLabel}]}
        filters={[{name:'keyword',label:'Từ khóa'},{name:'djzt',label:'Trạng thái đăng ký',type:'select',options:[
          {value:'',label:'Tất cả trạng thái'},{value:'1',label:'Chờ đăng ký'},
          {value:'2',label:'Đã đăng ký'},{value:'3',label:'Hủy đăng ký'}]}]} />
      <GridPanel title="Lịch sắp xếp" endpoint="/api/OpArrangement/GetGridList"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'oproom',label:'Phòng mổ'},{key:'oporder',label:'Thứ tự'}]}
        filters={[{name:'keyword',label:'Từ khóa'}]}
        buildParams={(v,p) => ({ page:p, rows:20, queryParams:{ keyword:v.keyword||null } })} />
    </>
  );
}
