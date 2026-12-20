'use client';

import { GridPanel, useCatalogOptions } from '@/components/OrParity';
import { catalogNameLabel, parseRoomList } from '@/lib/or-catalog-options';
import { arrangeListSsztLabel, registrationListDjztLabel } from '@/lib/or-enum-labels';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function PhiMoClient() {
  // dot-1574: oproom là OR_Room.Code -> cột join Name thật qua GetRoomlist
  // (allowlist sẵn có); chưa tải/lỗi hiện mã gốc.
  const roomOptions = useCatalogOptions('/api/Common/GetRoomlist', parseRoomList);
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo phí mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Dữ liệu ca mổ thật làm nền báo cáo phí (lịch xếp + đăng ký). Mẫu in Report Server gốc chưa cấu hình — không bịa số phí; mẫu phí gốc ở trang Mẫu phí mổ.</p>
      <GridPanel title="Ca mổ đã xếp lịch" endpoint="/api/OpArrangement/GetGridList"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'oproom',label:'Phòng mổ',format:(v)=>catalogNameLabel(v,roomOptions)},{key:'sqzt',label:'Trạng thái',format:arrangeListSsztLabel,formatEmpty:true}]}
        filters={[{name:'keyword',label:'Từ khóa'}]}
        buildParams={(v,p) => ({ page:p, rows:20, queryParams:{ keyword:v.keyword||null } })} />
      <GridPanel title="Ca mổ đã đăng ký" endpoint="/api/OpRegister/GetPagintionListForRegistration"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'ssxh',label:'Số đăng ký'},{key:'djzt',label:'Trạng thái đăng ký',format:registrationListDjztLabel,formatEmpty:true}]}
        filters={[{name:'keyword',label:'Từ khóa'}]} />
    </>
  );
}
