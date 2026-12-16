'use client';

import { GridPanel, ActionForm } from '@/components/OrParity';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function SapXepClient() {
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Sắp xếp ca mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Lịch sắp xếp thật (OpArrangement) — xếp phòng/thứ tự/ekip và hủy xếp qua OR.API.</p>
      <GridPanel title="Lịch sắp xếp (OpArrangement/GetGridList)" endpoint="/api/OpArrangement/GetGridList"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'oproom',label:'Phòng mổ'},{key:'oporder',label:'Thứ tự'},{key:'sqzt',label:'Trạng thái'},{key:'Id',label:'Id lịch'},{key:'ApplyId',label:'Id đơn'}]}
        filters={[{name:'keyword',label:'Từ khóa'},{name:'bq',label:'Khu bệnh'},{name:'room',label:'Phòng mổ'},{name:'sszt',label:'Trạng thái phẫu thuật',type:'select',options:[
          {value:'',label:'Tất cả'},{value:'1',label:'Chờ xếp lịch'},{value:'2',label:'Đã xếp lịch'},
          {value:'3',label:'Đã hủy bỏ'},{value:'4',label:'Đã đăng ký'}]}]}
        buildParams={(v,p) => ({ page:p, rows:20, queryParams:{ keyword:v.keyword||null, bq:v.bq||null, room:v.room||null, sszt:v.sszt||null } })} />
      <ActionForm title="Xếp lịch cho đơn (submitForm)" endpoint="/api/OpArrangement/submitForm" submitLabel="Lưu xếp lịch"
        confirmText="Lưu xếp lịch này vào dữ liệu thật?"
        fields={[
          {name:'keyValue',label:'Id đơn (ApplyId)',required:true},
          {name:'oproom',label:'Phòng mổ (tối đa 20 ký tự)',required:true},
          {name:'oporder',label:'Thứ tự mổ (tối đa 2 ký tự)'},
          {name:'sssj',label:'Thời gian mổ',type:'datetime-local',required:true},
          {name:'zlys1',label:'Mã phụ mổ 1'},{name:'zlys2',label:'Mã phụ mổ 2'},
          {name:'xhhs',label:'Mã y tá lưu động'},{name:'xshs',label:'Mã y tá rửa tay'},
          {name:'AnesCode',label:'Mã gây mê',required:true},
          {name:'ysgh',label:'Mã bác sĩ mổ chính',required:true},{name:'isgl',label:'Cách ly',type:'select',required:true,options:[
          {value:'',label:'Vui lòng chọn'},{value:'0',label:'Không'},{value:'1',label:'Có'}]},
        ]}
        buildParams={(v) => ({ keyValue: v.keyValue, entity: {
          oproom: v.oproom || null, oporder: v.oporder || null,
          sssj: v.sssj ? v.sssj.replace('T',' ') + ':00' : null,
          zlys1: v.zlys1 || null, zlys2: v.zlys2 || null, xhhs: v.xhhs || null, xshs: v.xshs || null,
          AnesCode: v.AnesCode || null, ysgh: v.ysgh || null, isgl: v.isgl || null,
        } })} />
      <ActionForm title="Hủy xếp lịch (DeleteForm)" endpoint="/api/OpArrangement/DeleteForm" submitLabel="Hủy xếp lịch"
        confirmText="Hủy xếp lịch của đơn này?"
        fields={[{name:'keyValue',label:'Id đơn (ApplyId)',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
    </>
  );
}
