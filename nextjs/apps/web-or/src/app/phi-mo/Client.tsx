'use client';

import { GridPanel } from '@/components/OrParity';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function PhiMoClient() {
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo phí mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Dữ liệu ca mổ thật làm nền báo cáo phí (lịch xếp + đăng ký). Mẫu in Report Server gốc chưa cấu hình — không bịa số phí; mẫu phí gốc ở trang Mẫu phí mổ.</p>
      <GridPanel title="Ca mổ đã xếp lịch (OpArrangement/GetGridList)" endpoint="/api/OpArrangement/GetGridList"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'oproom',label:'Phòng mổ'},{key:'sqzt',label:'Trạng thái'}]}
        filters={[{name:'keyword',label:'Từ khóa'}]}
        buildParams={(v,p) => ({ page:p, rows:20, queryParams:{ keyword:v.keyword||null } })} />
      <GridPanel title="Ca mổ đã đăng ký (OpRegister)" endpoint="/api/OpRegister/GetPagintionListForRegistration"
        columns={[{key:'applyno',label:'Số đơn'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'ssxh',label:'Số đăng ký'},{key:'sqzt',label:'Trạng thái'}]}
        filters={[{name:'keyword',label:'Từ khóa'}]} />
    </>
  );
}
