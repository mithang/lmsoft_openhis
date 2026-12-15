import { Shell } from '@/components/Shell';
import { GridPanel, ActionForm, LookupPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký sau mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Đăng ký phẫu thuật sau mổ thật (OpRegister) — danh sách, ghi đăng ký, hủy đăng ký qua OR.API.</p>
      <GridPanel title="Danh sách đăng ký (GetPagintionListForRegistration)" endpoint="/api/OpRegister/GetPagintionListForRegistration"
        columns={[{key:'applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'ssxh',label:'Số đăng ký'},{key:'oproom',label:'Phòng mổ'},{key:'sqzt',label:'Trạng thái'},{key:'Id',label:'Id đăng ký'},{key:'arrangeId',label:'Id lịch'}]}
        filters={[{name:'keyword',label:'Từ khóa'},{name:'bq',label:'Khu bệnh'},{name:'djzt',label:'Trạng thái'}]} />
      <LookupPanel title="Chi tiết đăng ký theo lịch (getRegistrationInfo)" endpoint="/api/OpRegister/getRegistrationInfo"
        fields={[{name:'arrangeId',label:'Id lịch (ArrangeId)',required:true},{name:'sqzt',label:'Trạng thái (sqzt)'}]}
        buildParams={(v) => ({ arrangeId: v.arrangeId, sqzt: v.sqzt || null })} />
      <ActionForm title="Ghi đăng ký sau mổ (submitForm)" endpoint="/api/OpRegister/submitForm" submitLabel="Lưu đăng ký"
        confirmText="Lưu đăng ký sau mổ này vào dữ liệu thật?"
        fields={[
          {name:'arrangeId',label:'Id lịch đã xếp (arrangeId)',required:true},
          {name:'keyValue',label:'Id đăng ký khi sửa (trống khi tạo mới)'},
          {name:'ysgh',label:'Mã bác sĩ mổ chính'},{name:'zlys1',label:'Mã phụ mổ 1'},{name:'zlys2',label:'Mã phụ mổ 2'},
          {name:'xhhs',label:'Mã y tá lưu động'},{name:'xshs',label:'Mã y tá rửa tay'},{name:'mzys',label:'Mã bác sĩ gây mê'},
          {name:'sszdmc',label:'Chẩn đoán phẫu thuật'},{name:'qkdj',label:'Cấp vết mổ (qkdj)'},
          {name:'sskssj',label:'Giờ bắt đầu mổ',type:'datetime-local'},{name:'ssjssj',label:'Giờ kết thúc mổ',type:'datetime-local'},
        ]}
        buildParams={(v) => ({ keyValue: v.keyValue || null, entity: {
          arrangeId: v.arrangeId, ysgh: v.ysgh || null, zlys1: v.zlys1 || null, zlys2: v.zlys2 || null,
          xhhs: v.xhhs || null, xshs: v.xshs || null, mzys: v.mzys || null,
          sszdmc: v.sszdmc || null, qkdj: v.qkdj || null,
          sskssj: v.sskssj ? v.sskssj.replace('T',' ') + ':00' : null,
          ssjssj: v.ssjssj ? v.ssjssj.replace('T',' ') + ':00' : null,
        } })} />
      <ActionForm title="Hủy đăng ký (DeleteData)" endpoint="/api/OpRegister/DeleteData" submitLabel="Hủy đăng ký"
        confirmText="Hủy đăng ký phẫu thuật này?"
        fields={[{name:'keyValue',label:'Id đăng ký',required:true},{name:'arrangeId',label:'Id lịch',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue, arrangeId: v.arrangeId })} />
    </Shell>
  );
}
