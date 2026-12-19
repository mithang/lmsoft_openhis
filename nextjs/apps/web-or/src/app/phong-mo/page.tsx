import { Shell } from '@/components/Shell';
import { operatorShellText } from '@/lib/or-lookup';
import { CatalogPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web.
 * dot-1667: cột audit CreateTime/CreatorCode như grid gốc Index.cshtml
 * (entity select * nên payload có sẵn; Id gốc hidden, Next giữ Mã bản ghi cuối). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operatorShellText(operator.userCode, operator.userName)}>
      <h1 className="text-2xl font-bold text-slate-900">Phòng mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục phòng mổ gốc — đọc/ghi thật từ hệ thống gốc.</p>
      <CatalogPanel title="Danh mục phòng mổ" base="/api/OpRoom"
        columns={[{key:'Code',label:'Mã phòng'},{key:'Name',label:'Tên phòng'},{key:'Addr',label:'Vị trí'},{key:'CreateTime',label:'Thời gian tạo'},{key:'CreatorCode',label:'Người tạo'},{key:'Id',label:'Mã bản ghi'}]}
        formFields={[{name:'Code',label:'Mã phòng',required:true},{name:'Name',label:'Tên phòng',required:true},{name:'Addr',label:'Vị trí'}]} />
    </Shell>
  );
}
