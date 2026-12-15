import { Shell } from '@/components/Shell';
import { GridPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo đăng ký / Thông báo mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách đăng ký và lịch mổ thật làm nền báo cáo/thông báo. Mẫu in Report Server gốc chưa cấu hình — hiển thị dữ liệu gốc, không bịa mẫu in.</p>
      <GridPanel title="Đăng ký phẫu thuật (OpRegister)" endpoint="/api/OpRegister/GetPagintionListForRegistration"
        columns={[{key:'applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'ssxh',label:'Số đăng ký'},{key:'oproom',label:'Phòng mổ'},{key:'sqzt',label:'Trạng thái'}]}
        filters={[{name:'keyword',label:'Từ khóa'},{name:'djzt',label:'Trạng thái'}]} />
      <GridPanel title="Lịch sắp xếp (OpArrangement)" endpoint="/api/OpArrangement/GetGridList"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'oproom',label:'Phòng mổ'},{key:'oporder',label:'Thứ tự'}]}
        filters={[{name:'keyword',label:'Từ khóa'}]}
        buildParams={(v,p) => ({ page:p, rows:20, queryParams:{ keyword:v.keyword||null } })} />
    </Shell>
  );
}
