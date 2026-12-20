import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-154 Sett parity phần 1 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hủy đăng ký khám</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách đăng ký thật; hủy chuyển trạng thái đã hủy như gốc, bản ghi đã hủy không hủy lại được.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách đăng ký', action: 'OutpatientReg_SelectRegisterlist', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mzh/blh)'}, { name: 'kssj', label: 'Từ ngày', type: 'date'}, { name: 'jssj', label: 'Đến ngày', type: 'date'}],
          columns: [
          { key: 'mzh', label: 'Số khám' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Số bệnh án' },
          { key: 'ks', label: 'Khoa' }, { key: 'ys', label: 'Bác sĩ' }, // dot-1378: bỏ cột Số thẻ (kh) — rowAction/hideWhen dùng mzh/ghzt, payload strip kh/csny
          { key: 'ghf', label: 'Phí khám' }, { key: 'zlf', label: 'Phí điều trị' },
          { key: 'ghzt', label: 'Trạng thái' }, { key: 'ghrq', label: 'Ngày đăng ký' },
        ],
          rowAction: { label: 'Hủy đăng ký', action: 'CancelOutpatientReg_SaveCancelRegister', paramKey: 'mzh', rowKey: 'mzh', confirm: 'Hủy đăng ký khám này?' } },
      ]} />
    </Shell>
  );
}
