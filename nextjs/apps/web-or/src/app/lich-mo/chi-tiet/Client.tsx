'use client';

import { ActionForm, LookupPanel } from '@/components/OrParity';
import { sqztLabel, yesNoLabel } from '@/lib/or-enum-labels';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function LichMoChiTietClient() {
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết đơn mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Chi tiết đơn theo số đơn, hủy đơn và xóa phẫu thuật phụ trợ — dữ liệu thật từ hệ thống gốc.</p>
      <LookupPanel title="Chi tiết đơn" endpoint="/api/OpApply/GetFormJson"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'bqmc',label:'Khu bệnh'},{key:'bedcode',label:'Giường'},{key:'zdmc',label:'Chẩn đoán'},{key:'ssmcn',label:'Tên phẫu thuật'},{key:'ssdm',label:'Mã phẫu thuật'},{key:'sssj',label:'Thời gian mổ dự kiến'},{key:'ssbw',label:'Vị trí mổ'},{key:'AnesCode',label:'Mã gây mê'},{key:'ysgh',label:'Mã bác sĩ mổ'},{key:'ysxm',label:'Tên bác sĩ mổ'},{key:'mzys',label:'Mã bác sĩ gây mê'},{key:'mzysxm',label:'Tên bác sĩ gây mê'},{key:'isgl',label:'Cách ly',format:yesNoLabel},{key:'sqzt',label:'Trạng thái đơn',format:sqztLabel}]}
        fields={[{name:'keyValue',label:'Số đơn',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
      <ActionForm title="Hủy đơn mổ" endpoint="/api/OpApply/DeleteApply" submitLabel="Hủy đơn"
        confirmText="Hủy đơn mổ này trong dữ liệu thật?"
        fields={[{name:'keyValue',label:'Số đơn',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
      <ActionForm title="Xóa phẫu thuật phụ trợ" endpoint="/api/OpApply/DeleteApplyExtend" submitLabel="Xóa phụ trợ"
        confirmText="Xóa phẫu thuật phụ trợ của đơn này?"
        fields={[{name:'keyValue',label:'Số đơn',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
    </>
  );
}
