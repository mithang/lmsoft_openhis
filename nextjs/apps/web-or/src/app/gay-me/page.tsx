import { Shell } from '@/components/Shell';
import { operatorShellText } from '@/lib/or-lookup';
import { CatalogPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operatorShellText(operator.userCode, operator.userName)}>
      <h1 className="text-2xl font-bold text-slate-900">Gây mê</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục phương pháp gây mê gốc — đọc/ghi thật từ hệ thống gốc. Tra cứu cách dùng thuốc ở menu riêng.</p>
      <CatalogPanel title="Danh mục gây mê" base="/api/OPAnesthesia"
        columns={[{key:'AnesCode',label:'Mã gây mê'},{key:'AnesName',label:'Tên gây mê'},{key:'Aneszjm',label:'Mã gợi nhớ'},{key:'Id',label:'Mã bản ghi'}]}
        formFields={[{name:'AnesCode',label:'Mã gây mê',required:true},{name:'AnesName',label:'Tên gây mê',required:true},{name:'Aneszjm',label:'Mã gợi nhớ'}]} />
    </Shell>
  );
}
