import { Shell } from '@/components/Shell';
import { CatalogPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý ca mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Từ điển phẫu thuật gốc (OpOperation) — đọc/ghi thật qua OR.API. Đăng ký sau mổ ở trang con.</p>
      <CatalogPanel title="Từ điển phẫu thuật" base="/api/OpOperation"
        columns={[{key:'ssdm',label:'Mã phẫu thuật'},{key:'ssmc',label:'Tên phẫu thuật'},{key:'zjm',label:'Mã tra nhanh'},{key:'ssjb',label:'Cấp phẫu thuật'},{key:'Id',label:'Id'}]}
        formFields={[{name:'ssdm',label:'Mã phẫu thuật',required:true},{name:'ssmc',label:'Tên phẫu thuật',required:true},{name:'zjm',label:'Mã tra nhanh'},{name:'ssjb',label:'Cấp phẫu thuật',type:'select',options:[
          {value:'',label:'Chưa chọn'},{value:'1',label:'Cấp I'},{value:'2',label:'Cấp II'},
          {value:'3',label:'Cấp III'},{value:'4',label:'Cấp IV'}]}]} />
    </Shell>
  );
}
