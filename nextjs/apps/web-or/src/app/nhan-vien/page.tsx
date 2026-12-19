import { Shell } from '@/components/Shell';
import { operatorShellText } from '@/lib/or-lookup';
import { CatalogPanel, GridPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-152 parity: dữ liệu/ghi thật qua OR.API bọc controller gốc OR Web.
 * dot-1667: cột audit CreateTime/CreatorCode như grid gốc Index.cshtml
 * (entity select * nên payload có sẵn; Id gốc hidden, Next giữ Mã bản ghi cuối). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operatorShellText(operator.userCode, operator.userName)}>
      <h1 className="text-2xl font-bold text-slate-900">Nhân viên phòng mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục nhân viên phẫu thuật gốc — đọc/ghi thật từ hệ thống gốc, đúng nguồn gốc thay cho danh sách bác sĩ chung trước đây.</p>
      <CatalogPanel title="Nhân viên phẫu thuật" base="/api/OPStaff"
        columns={[{key:'Code',label:'Mã nhân viên'},{key:'Name',label:'Họ tên'},{key:'zjm',label:'Mã gợi nhớ'},{key:'CreateTime',label:'Thời gian tạo'},{key:'CreatorCode',label:'Người tạo'},{key:'Id',label:'Mã bản ghi'}]}
        formFields={[{name:'Code',label:'Mã nhân viên',required:true},{name:'Name',label:'Họ tên',required:true},{name:'zjm',label:'Mã gợi nhớ'}]} />
      <GridPanel title="Nhân viên khung nổi" endpoint="/api/BaseData/GetFloatStaffList"
        columns={[{key:'Code',label:'Mã'},{key:'Name',label:'Họ tên'}]}
        filters={[{name:'keyword',label:'Từ khóa'}]} />
    </Shell>
  );
}
