import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-154 Sett parity phần 1 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký khám ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách đăng ký thật từ dữ liệu gốc qua Sett.API; đăng ký mới ghi trạng thái chưa thu phí, hủy đăng ký chuyển trạng thái đã hủy như gốc.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách đăng ký khám', action: 'OutpatientReg_SelectRegisterlist', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mzh/blh/kh)'}, { name: 'kssj', label: 'Từ ngày', type: 'date'}, { name: 'jssj', label: 'Đến ngày', type: 'date'}],
          columns: [
          { key: 'mzh', label: 'Số khám' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Số bệnh án' },
          { key: 'ks', label: 'Khoa' }, { key: 'ys', label: 'Bác sĩ' }, // dot-1378: bỏ cột Số thẻ (kh) — rowAction/hideWhen dùng mzh/ghzt, payload strip kh/csny
          { key: 'ghf', label: 'Phí khám' }, { key: 'zlf', label: 'Phí điều trị' },
          { key: 'ghzt', label: 'Trạng thái' }, { key: 'ghrq', label: 'Ngày đăng ký' },
        ],
          rowAction: { label: 'Hủy đăng ký', action: 'CancelOutpatientReg_SaveCancelRegister', paramKey: 'mzh', rowKey: 'mzh', confirm: 'Hủy đăng ký khám này?', hideWhen: { key: 'ghzt', values: ['2'] } } },
        { title: 'Tra cứu bệnh nhân', action: 'OutpatientReg_PatSearchInfo', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/blh/giấy tờ)' }],
          columns: [{ key: 'patid', label: 'Mã bệnh nhân' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Số bệnh án' }, { key: 'xb', label: 'Giới tính' }, { key: 'csny', label: 'Ngày sinh' }, { key: 'phone', label: 'Điện thoại' }] },
        { title: 'Đăng ký khám mới', action: 'OutpatientReg_Save', submitLabel: 'Đăng ký khám',
          confirm: 'Tạo đăng ký khám mới (chưa thu phí)?',
          fields: [{ name: 'patid', label: 'Mã bệnh nhân', type: 'number', step: '1' , required: true}, { name: 'ks', label: 'Khám' , required: true}, { name: 'ys', label: 'Bác sĩ' , required: true}, { name: 'kh', label: 'Số thẻ' , required: true}, { name: 'mjzbz', label: 'Loại khám ngoại trú', type: 'select', defaultValue: '1', required: true, options: [
            { value: '1', label: 'Khám ngoại trú thông thường' }, { value: '2', label: 'Cấp cứu' },
            { value: '3', label: 'Khám chuyên gia' }, { value: '4', label: 'Khám bệnh đặc biệt' },
            { value: '5', label: 'Khám bệnh nặng' }, { value: '6', label: 'Khám bệnh mạn tính' },
            { value: '7', label: 'Hai bệnh của dân cư' }, { value: '8', label: 'Thương tích ngoài ý muốn' },
            { value: '9', label: 'Khám sinh sản' }, { value: '10', label: 'Lao đa kháng thuốc' },
            { value: '11', label: 'Hai bệnh trẻ em' }, { value: '12', label: 'Khám đơn giản' },
          ] }, { name: 'brxz', label: 'Tính chất chi phí', required: true }],
          columns: [{ key: 'ghnm', label: 'Mã đăng ký' }, { key: 'mzh', label: 'Số khám' }, { key: 'ghzt', label: 'Trạng thái' }] },
        { title: 'Lịch trực đăng ký', action: 'OutpatientReg_GetRegScheduleList',
          fields: [{ name: 'keyword', label: 'Từ khóa (bác sĩ/khoa)' }],
          columns: [{ key: 'OutDate', label: 'Ngày trực' }, { key: 'ysxm', label: 'Bác sĩ' }, { key: 'czksmc', label: 'Khoa' }, { key: 'PeriodDesc', label: 'Buổi' }, { key: 'TotalNum', label: 'Tổng số' }, { key: 'YYNum', label: 'Đã đặt' }, { key: 'RegFee', label: 'Phí đăng ký' }] },
      ]} />
    </Shell>
  );
}
