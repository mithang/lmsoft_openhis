'use client';

import { ActionForm, LookupPanel } from '@/components/OrParity';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function LichMoChiTietClient() {
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết đơn mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Chi tiết đơn theo số đơn (OpApply/GetFormJson), hủy đơn và xóa phẫu thuật phụ trợ — thật qua OR.API.</p>
      <LookupPanel title="Chi tiết đơn (GetFormJson)" endpoint="/api/OpApply/GetFormJson"
        fields={[{name:'keyValue',label:'Số đơn (Applyno)',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
      <ActionForm title="Hủy đơn mổ (DeleteApply)" endpoint="/api/OpApply/DeleteApply" submitLabel="Hủy đơn"
        confirmText="Hủy đơn mổ này trong dữ liệu thật?"
        fields={[{name:'keyValue',label:'Số đơn (Applyno)',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
      <ActionForm title="Xóa phẫu thuật phụ trợ (DeleteApplyExtend)" endpoint="/api/OpApply/DeleteApplyExtend" submitLabel="Xóa phụ trợ"
        confirmText="Xóa phẫu thuật phụ trợ của đơn này?"
        fields={[{name:'keyValue',label:'Số đơn (Applyno)',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
    </>
  );
}
