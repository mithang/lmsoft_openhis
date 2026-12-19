import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảo hiểm y tế — hồ sơ đăng ký</h1>
      <p className="mt-1 text-sm text-slate-600">Hồ sơ BHYT đọc/thêm/xóa mềm thật. Tích hợp BHYT BHYT gốc chưa triển khai — không giả lập, không tải lên.</p>
      <SettParityPanel sections={[
        { title: 'Hồ sơ BHYT', action: 'MedicalInsurance_SelectFilingList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mã bệnh nhân)'}],
          // dot-1468: nhãn blh đúng gốc MedicalInsurance/Index.cshtml:61
          // 'Số hồ sơ bệnh án' (Form.cshtml:16 cùng nhãn), không phải
          // 'Mã hồ sơ'; chỉ đổi nhãn, key/payload blh giữ nguyên.
          // dot-1471: cột hiện đúng gốc Index.cshtml:61-79 — blh đầu,
          // xm, nlshow 'Tuổi' (gốc formatter getAgeFromBirthTime từ
          // csny), zjh 'Số giấy tờ', ksrq 'Ngày bắt đầu', jsrq 'Ngày
          // kết thúc', zcs 'Tổng số lần', sycs chuẩn hóa 'Số lần còn
          // lại' (dot-1438); patId gốc hidden (Index:69) nên bỏ cột
          // hiện (payload/id xóa giữ nguyên). Residual backend:
          // ParityService.FilingList (medical) chưa select
          // nlshow/zjh/csny nên 2 cột mới trống tới khi backend bổ
          // sung br.zjh + tuổi — không bịa dữ liệu ở FE.
          columns: [{ key: 'blh', label: 'Số hồ sơ bệnh án' }, { key: 'xm', label: 'Họ tên' }, { key: 'nlshow', label: 'Tuổi' }, { key: 'zjh', label: 'Số giấy tờ' }, { key: 'ksrq', label: 'Ngày bắt đầu' }, { key: 'jsrq', label: 'Ngày kết thúc' }, { key: 'zcs', label: 'Tổng số lần' }, { key: 'sycs', label: 'Số lần còn lại' }], rowAction: { label: 'Xóa hồ sơ', action: 'MedicalInsurance_DeleteForm', paramKey: 'id', rowKey: 'id', confirm: 'Xóa hồ sơ BHYT này?' } },
        // dot-1438: sycs gốc 'còn lại Số lần' readonly tự =zcs (Form.cshtml
        // newtouch_Readonly + zcs change -> sycs), không phải 'Đã dùng';
        // payload sycs giữ nguyên tên/giá trị =zcs như gốc.
        // dot-1412: không field blh ở submit hồ sơ — blh gốc chỉ là ô tra cứu bệnh nhân
        // (Form.cshtml GetPatSerarchView/ajaxLoadDataResult -> patId), backend FilingSubmit
        // insert xt_ybbab/xt_sbbab không có cột blh; blh ở danh sách là join xt_brjbxx.
        { title: 'Đăng ký hồ sơ BHYT', action: 'MedicalInsurance_SubmitForm',
          fields: [{ name: 'patId', label: 'Mã bệnh nhân' , required: true}, { name: 'ksrq', label: 'Từ ngày', type: 'date' , required: true}, { name: 'jsrq', label: 'Đến ngày', type: 'date' , required: true}, { name: 'zcs', label: 'Tổng lần', type: 'number', required: true }, { name: 'sycs', label: 'Số lần còn lại', type: 'number', required: true, derivedFrom: 'zcs' }],
          columns: [{ key: 'patId', label: 'Mã bệnh nhân' }], submitLabel: 'Đăng ký', confirm: 'Đăng ký hồ sơ BHYT?' },
        { title: 'Loại bệnh nhân theo loại BHYT', action: 'HospiterRes_GetBrxzbyxzlx', autoLoad: true,
          fields: [{ name: 'insutype', label: 'Loại BHYT' }],
          columns: [{ key: 'brxz', label: 'Mã loại bệnh nhân' }, { key: 'brxzmc', label: 'Tên loại' }, { key: 'insutype', label: 'Loại BHYT' }] },
        { title: 'Danh mục BHYT đã lưu', action: 'HospiterRes_CatalogueData',
          fields: [{ name: 'catalog', label: 'Danh mục', defaultValue: 'dic_sfdl' }],
          columns: [{ key: 'dlmc', label: 'Loại phí' }, { key: 'ybmc', label: 'Tên BHYT' }], catalogColumns: 'yb' },
      ]} />
    </Shell>
  );
}
