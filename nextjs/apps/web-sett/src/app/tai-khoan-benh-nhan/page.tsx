import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-154 Sett parity phần 1 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tài khoản bệnh nhân / Tạm ứng</h1>
      <p className="mt-1 text-sm text-slate-600">Tài khoản tạm ứng thật; nạp/rút chạy transaction, chặn rút quá số dư. Số tiền nhập dạng 100000 hoặc 100000.50.</p>
      <SettParityPanel sections={[
        { title: 'Số dư tạm ứng theo bệnh nhân', action: 'AccountManage_GetZhyeByPatid',
          fields: [{ name: 'patid', label: 'Mã bệnh nhân', type: 'number', step: '1' }],
          columns: [{ key: 'zhCode', label: 'Mã tài khoản' }, { key: 'patid', label: 'Mã bệnh nhân' }, { key: 'zhye', label: 'Số dư' }, { key: 'zhxz', label: 'Tính chất' }, { key: 'CreateTime', label: 'Ngày tạo' }] },
        { title: 'Tạo tài khoản tạm ứng', action: 'AccountManage_AddReserveAccount', submitLabel: 'Tạo tài khoản',
          confirm: 'Tạo tài khoản tạm ứng cho bệnh nhân này?',
          fields: [{ name: 'patid', label: 'Mã bệnh nhân', type: 'number', step: '1' , required: true}],
          columns: [{ key: 'zhCode', label: 'Mã tài khoản' }, { key: 'patid', label: 'Mã bệnh nhân' }, { key: 'zhye', label: 'Số dư' }] },
        { title: 'Nạp tạm ứng', action: 'AccountManage_PayDepositPost', submitLabel: 'Nạp tiền',
          confirm: 'Nạp tạm ứng số tiền này?',
          fields: [{ name: 'patid', label: 'Mã bệnh nhân', type: 'number', step: '1' , required: true}, { name: 'zfje', label: 'Số tiền nạp', type: 'number', step: 'any' , required: true}, { name: 'pzh', label: 'Số chứng từ' , required: true}, { name: 'zffsmc', label: 'Phương thức thanh toán' , required: true}],
          columns: [{ key: 'zhCode', label: 'Mã tài khoản' }, { key: 'zhye', label: 'Số dư sau nạp' }, { key: 'szId', label: 'Mã giao dịch' }] },
        { title: 'Rút / hoàn tạm ứng', action: 'AccountManage_ExitDepositPost', submitLabel: 'Rút tiền',
          confirm: 'Rút/hoàn tạm ứng số tiền này?',
          fields: [{ name: 'patid', label: 'Mã bệnh nhân', type: 'number', step: '1' , required: true}, { name: 'zfje', label: 'Số tiền rút', type: 'number', step: 'any' , required: true}, { name: 'pzh', label: 'Số chứng từ' , required: true}, { name: 'zffsmc', label: 'Phương thức thanh toán' , required: true}],
          columns: [{ key: 'zhCode', label: 'Mã tài khoản' }, { key: 'zhye', label: 'Số dư sau rút' }, { key: 'szId', label: 'Mã giao dịch' }] },
        { title: 'Lịch sử thu chi tài khoản', action: 'AccountManage_GetBasicZhInfoJson',
          fields: [{ name: 'zh', label: 'Mã tài khoản', type: 'number', step: '1' }],
          columns: [{ key: 'szje', label: 'Số tiền (+ nạp / − rút)' }, { key: 'zhye', label: 'Số dư sau giao dịch' }, { key: 'pzh', label: 'Chứng từ' }, { key: 'szxz', label: 'Loại thu chi' }, { key: 'xjzffs', label: 'Phương thức' }, { key: 'CreateTime', label: 'Thời gian' }] },
      ]} />
    </Shell>
  );
}
