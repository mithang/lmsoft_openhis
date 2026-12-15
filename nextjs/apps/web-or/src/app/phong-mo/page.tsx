import { Shell } from '@/components/Shell';
import { CatalogPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phòng mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục phòng mổ gốc (OpRoom) — đọc/ghi thật qua OR.API.</p>
      <CatalogPanel title="Danh mục phòng mổ" base="/api/OpRoom"
        columns={[{key:'Code',label:'Mã phòng'},{key:'Name',label:'Tên phòng'},{key:'Addr',label:'Địa điểm'},{key:'Id',label:'Id'}]}
        formFields={[{name:'Code',label:'Mã phòng',required:true},{name:'Name',label:'Tên phòng',required:true},{name:'Addr',label:'Địa điểm'}]} />
    </Shell>
  );
}
