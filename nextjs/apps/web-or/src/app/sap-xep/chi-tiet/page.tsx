import { Shell } from '@/components/Shell';
import { LookupPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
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
    </Shell>
  );
}
