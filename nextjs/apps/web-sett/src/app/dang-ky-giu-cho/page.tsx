import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-157: trang thật thay BlockedPanel, dữ liệu gốc qua Sett.API parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký giữ chỗ chưa xác nhận</h1>
      <p className="mt-1 text-sm text-slate-600">DealGuiAnNotConfirm gốc: tra mã xác thực giao dịch BHYT GuiAn đã lưu (Gzyb_OutRYBL_21) + danh mục BHYT đọc. Cổng GuiAn S03–S06 gốc stub — lỗi rõ.</p>
      <SettParityPanel sections={[
        { title: 'Mã xác thực giao dịch BHYT', action: 'DealGuiAnNotConfirm_GetJyyzmByJylsh',
          fields: [{ name: 'jylsh', label: 'Số giao dịch (jylsh)' }],
          columns: [{ key: 'jylsh', label: 'Số giao dịch' }, { key: 'jyyzm', label: 'Mã xác thực' }, { key: 'prm_ykc010', label: 'Mã đăng ký' }] },
        { title: 'Danh mục BHYT đã lưu', action: 'HospiterRes_CatalogueData', autoLoad: true,
          fields: [{ name: 'catalog', label: 'Danh mục (rybl21/zdinfo/dic_sfdl/dic_jx)', defaultValue: 'rybl21' }],
          columns: [{ key: 'prm_ykc010', label: 'Mã đăng ký' }, { key: 'prm_aac003', label: 'Họ tên' }, { key: 'jylsh', label: 'Số giao dịch' }] },
        { title: 'Đăng ký BHYT S04 (gốc stub cổng)', action: 'HospiterRes_S04submit',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'zyh', label: 'Số nội trú' }], submitLabel: 'Gửi S04' },
      ]} />
    </Shell>
  );
}
