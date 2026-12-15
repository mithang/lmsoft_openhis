import { Shell } from '@/components/Shell';
import { ActionForm, LookupPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký đơn mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Gửi đơn xin mổ thật (OpApply/SubmitForm1 gốc). Mã phẫu thuật/gây mê tra ở danh mục tương ứng.</p>
      <ActionForm title="Gửi đơn xin mổ (SubmitForm1)" endpoint="/api/OpApply/SubmitForm1" submitLabel="Gửi đơn"
        confirmText="Gửi đơn xin mổ này vào dữ liệu thật?"
        fields={[
          {name:'sq_zyh',label:'Số nhập viện (sq_zyh)',required:true},
          {name:'ssdm',label:'Mã phẫu thuật (ssdm)',required:true},
          {name:'ssmcn',label:'Tên phẫu thuật (ssmcn)',required:true},
          {name:'sssj',label:'Thời gian mổ dự kiến',type:'datetime-local'},
          {name:'ssbw',label:'Vị trí mổ (ssbw)'},
          {name:'AnesCode',label:'Mã gây mê (AnesCode)'},
          {name:'ysgh',label:'Mã bác sĩ mổ (ysgh)'},
          {name:'ysxm',label:'Tên bác sĩ mổ (ysxm)'},
          {name:'mzys',label:'Mã bác sĩ gây mê (mzys)'},
          {name:'isgl',label:'Cách ly (isgl)'},
          {name:'keyValue',label:'Số đơn khi sửa (để trống khi tạo mới)'},
        ]}
        buildParams={(v) => ({ keyValue: v.keyValue || null, datas: null, entity: {
          sq_zyh: v.sq_zyh, ssdm: v.ssdm, ssmcn: v.ssmcn,
          sssj: v.sssj ? v.sssj.replace('T',' ') + ':00' : null,
          ssbw: v.ssbw || null, AnesCode: v.AnesCode || null,
          ysgh: v.ysgh || null, ysxm: v.ysxm || null, mzys: v.mzys || null, isgl: v.isgl || null,
        } })} />
      <LookupPanel title="Tra bệnh nhân (OpApply/GetPatInfo)" endpoint="/api/OpApply/GetPatInfo"
        fields={[{name:'zyh',label:'Số nhập viện',required:true}]}
        buildParams={(v) => ({ zyh: v.zyh })} />
      <LookupPanel title="Tra phẫu thuật (Common/GetOperations)" endpoint="/api/Common/GetOperations"
        fields={[{name:'code',label:'Mã/tên phẫu thuật'}]}
        buildParams={(v) => ({ ssdmData: v.code ? [v.code] : [] })}
        columns={[{key:'ssdm',label:'Mã'},{key:'ssmc',label:'Tên phẫu thuật'}]} />
    </Shell>
  );
}
