import { Shell } from '@/components/Shell';
import { GridPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn xin mổ / Lịch mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Bệnh nhân nội trú chờ đơn mổ và đơn theo bệnh nhân — dữ liệu thật OpApply qua OR.API.</p>
      <GridPanel title="Bệnh nhân nội trú (OpApply/GetPatGridList)" endpoint="/api/OpApply/GetPatGridList"
        columns={[{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'WardName',label:'Khu bệnh'},{key:'ch',label:'Giường'},{key:'zdmc',label:'Chẩn đoán'},{key:'ryrq',label:'Ngày nhập viện'}]}
        filters={[{name:'keyword',label:'Từ khóa'},{name:'bq',label:'Mã khu bệnh (bq)'}]} />
      <GridPanel title="Đơn mổ theo bệnh nhân (OpApply/GetGridListOP)" endpoint="/api/OpApply/GetGridListOP"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'ssmcn',label:'Phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'sqzt',label:'Trạng thái'},{key:'Id',label:'Id'}]}
        filters={[{name:'zyh',label:'Số nhập viện (zyh)'},{name:'sqlx',label:'Trạng thái đơn',type:'select',options:[
          {value:'',label:'Tất cả'},{value:'1',label:'Đã gửi đơn'},
          {value:'2',label:'Đã duyệt'},{value:'3',label:'Đã hủy'}]}]} />
      <GridPanel title="Đăng ký mổ của bệnh nhân (ORPatient/ORPatList)" endpoint="/api/ORPatient/ORPatList"
        columns={[{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'ssxh',label:'Số đăng ký'},{key:'sqzt',label:'Trạng thái'}]}
        filters={[{name:'zyh',label:'Số nhập viện'},{name:'ksrq',label:'Từ ngày',type:'date'},{name:'jsrq',label:'Đến ngày',type:'date'},{name:'djzt',label:'Trạng thái đăng ký',type:'select',options:[
          {value:'',label:'Tất cả trạng thái'},{value:'1',label:'Chờ đăng ký'},
          {value:'2',label:'Đã đăng ký'},{value:'3',label:'Hủy đăng ký'}]}]} />
    </Shell>
  );
}
