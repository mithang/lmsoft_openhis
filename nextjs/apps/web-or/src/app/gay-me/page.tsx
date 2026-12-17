import { Shell } from '@/components/Shell';
import { CatalogPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Gây mê</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục phương pháp gây mê gốc (OPAnesthesia) — đọc/ghi thật qua OR.API. Tra cứu cách dùng thuốc ở menu riêng.</p>
      <CatalogPanel title="Danh mục gây mê" base="/api/OPAnesthesia"
        columns={[{key:'AnesCode',label:'Mã gây mê'},{key:'AnesName',label:'Tên phương pháp'},{key:'Aneszjm',label:'Mã tra nhanh'},{key:'Id',label:'Mã'}]}
        formFields={[{name:'AnesCode',label:'Mã gây mê',required:true},{name:'AnesName',label:'Tên phương pháp',required:true},{name:'Aneszjm',label:'Mã tra nhanh'}]} />
    </Shell>
  );
}
