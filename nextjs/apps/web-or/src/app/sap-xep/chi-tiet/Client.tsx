'use client';

import { LookupPanel } from '@/components/OrParity';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function SapXepChiTietClient() {
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết sắp xếp</h1>
      <p className="mt-1 text-sm text-slate-600">Chi tiết lịch xếp và đơn gốc theo Id đơn — thật qua OR.API.</p>
      <LookupPanel title="Lịch xếp theo đơn (GetArrangeObjByApplyId)" endpoint="/api/OpArrangement/GetArrangeObjByApplyId"
        fields={[{name:'ApplyId',label:'Id đơn (ApplyId)',required:true}]}
        buildParams={(v) => ({ ApplyId: v.ApplyId })} />
      <LookupPanel title="Đơn gốc theo khóa (GetApplyInfoByKey)" endpoint="/api/OpArrangement/GetApplyInfoByKey"
        fields={[{name:'keyValue',label:'Id đơn',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
      <LookupPanel title="Id lịch theo đơn (getArrangeIdByApplyId)" endpoint="/api/OpArrangement/getArrangeIdByApplyId"
        fields={[{name:'ApplyId',label:'Id đơn (ApplyId)',required:true}]}
        buildParams={(v) => ({ ApplyId: v.ApplyId })} />
    </>
  );
}
