import { Shell } from '@/components/Shell';
import { GridPanel, ActionForm } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Sắp xếp ca mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Lịch sắp xếp thật (OpArrangement) — xếp phòng/thứ tự/ekip và hủy xếp qua OR.API.</p>
      <GridPanel title="Lịch sắp xếp (OpArrangement/GetGridList)" endpoint="/api/OpArrangement/GetGridList"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'oproom',label:'Phòng mổ'},{key:'oporder',label:'Thứ tự'},{key:'sqzt',label:'Trạng thái'},{key:'Id',label:'Id lịch'},{key:'ApplyId',label:'Id đơn'}]}
        filters={[{name:'keyword',label:'Từ khóa'},{name:'bq',label:'Khu bệnh'},{name:'room',label:'Phòng mổ'},{name:'sszt',label:'Trạng thái'}]}
        buildParams={(v,p) => ({ page:p, rows:20, queryParams:{ keyword:v.keyword||null, bq:v.bq||null, room:v.room||null, sszt:v.sszt||null } })} />
      <ActionForm title="Xếp lịch cho đơn (submitForm)" endpoint="/api/OpArrangement/submitForm" submitLabel="Lưu xếp lịch"
        confirmText="Lưu xếp lịch này vào dữ liệu thật?"
        fields={[
          {name:'keyValue',label:'Id đơn (ApplyId)',required:true},
          {name:'oproom',label:'Phòng mổ (tối đa 20 ký tự)'},
          {name:'oporder',label:'Thứ tự mổ (tối đa 2 ký tự)'},
          {name:'sssj',label:'Thời gian mổ',type:'datetime-local'},
          {name:'zlys1',label:'Mã phụ mổ 1'},{name:'zlys2',label:'Mã phụ mổ 2'},
          {name:'xhhs',label:'Mã y tá lưu động'},{name:'xshs',label:'Mã y tá rửa tay'},
          {name:'AnesCode',label:'Mã gây mê'},
        ]}
        buildParams={(v) => ({ keyValue: v.keyValue, entity: {
          oproom: v.oproom || null, oporder: v.oporder || null,
          sssj: v.sssj ? v.sssj.replace('T',' ') + ':00' : null,
          zlys1: v.zlys1 || null, zlys2: v.zlys2 || null, xhhs: v.xhhs || null, xshs: v.xshs || null,
          AnesCode: v.AnesCode || null,
        } })} />
      <ActionForm title="Hủy xếp lịch (DeleteForm)" endpoint="/api/OpArrangement/DeleteForm" submitLabel="Hủy xếp lịch"
        confirmText="Hủy xếp lịch của đơn này?"
        fields={[{name:'keyValue',label:'Id đơn (ApplyId)',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
    </Shell>
  );
}
