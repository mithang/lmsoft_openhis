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
      <p className="mt-1 text-sm text-slate-600">Hồ sơ BHYT đọc/thêm/xóa mềm thật. Tích hợp BHYT gốc chưa triển khai — không giả lập, không tải lên.</p>
      <SettParityPanel sections={[
        { title: 'Hồ sơ BHYT', action: 'MedicalInsurance_SelectFilingList', autoLoad: true,
          // dot-1505: ô keyword gốc Index.cshtml:26 placeholder 'số hồ
          // sơ bệnh án' (blh); backend FilingList nay khớp thêm blh
          // đúng, ngoài xm chứa/mã bệnh nhân đúng như trước.
          fields: [{ name: 'keyword', label: 'Từ khóa (số hồ sơ bệnh án/tên/mã bệnh nhân)'}],
          // dot-1468: nhãn blh đúng gốc MedicalInsurance/Index.cshtml:61
          // 'Số hồ sơ bệnh án' (Form.cshtml:16 cùng nhãn), không phải
          // 'Mã hồ sơ'; chỉ đổi nhãn, key/payload blh giữ nguyên.
          // dot-1471: cột hiện đúng gốc Index.cshtml:61-79 — blh đầu,
          // xm, nlshow 'Tuổi' (gốc formatter getAgeFromBirthTime từ
          // csny), zjh 'Số giấy tờ', ksrq 'Ngày bắt đầu', jsrq 'Ngày
          // kết thúc', zcs 'Tổng số lần', sycs chuẩn hóa 'Số lần còn
          // lại' (dot-1438); patId gốc hidden (Index:69) nên bỏ cột
          // hiện (payload/id xóa giữ nguyên). Backend dot-1478 đã
          // select br.csny/br.zjh + tính nlshow từ csny nên cột
          // Tuổi/Số giấy tờ có dữ liệu thật (khóa ở dot1471 test).
          columns: [{ key: 'blh', label: 'Số hồ sơ bệnh án' }, { key: 'xm', label: 'Họ tên' }, { key: 'nlshow', label: 'Tuổi' }, { key: 'zjh', label: 'Số giấy tờ' }, { key: 'ksrq', label: 'Ngày bắt đầu' }, { key: 'jsrq', label: 'Ngày kết thúc' }, { key: 'zcs', label: 'Tổng số lần' }, { key: 'sycs', label: 'Số lần còn lại' }], rowAction: { label: 'Xóa hồ sơ', action: 'MedicalInsurance_DeleteForm', paramKey: 'id', rowKey: 'id', confirm: 'Xóa hồ sơ BHYT này?' } },
        // dot-1438: sycs gốc 'còn lại Số lần' readonly tự =zcs (Form.cshtml
        // newtouch_Readonly + zcs change -> sycs), không phải 'Đã dùng';
        // payload sycs giữ nguyên tên/giá trị =zcs như gốc.
        // dot-1412: không field blh ở submit hồ sơ — blh gốc chỉ là ô tra cứu bệnh nhân
        // (Form.cshtml GetPatSerarchView/ajaxLoadDataResult -> patId), backend FilingSubmit
        // insert xt_ybbab/xt_sbbab không có cột blh; blh ở danh sách là join xt_brjbxx.
        // dot-1481: nhãn form đúng gốc MedicalInsurance/Form.cshtml —
        // patId 'mã nội bộ bệnh nhân' (22, chuẩn hóa viết hoa đầu; gốc
        // readonly tự điền qua tra cứu blh), ksrq 'Ngày bắt đầu'
        // (38), jsrq 'Ngày kết thúc' (42), zcs 'Tổng số lần' (48),
        // sycs chuẩn hóa 'Số lần còn lại' (52, dot-1438). Thứ tự/name
        // field giữ nguyên khóa payload dot-1412/dot-1471.
        // dot-1505: selector tra bệnh nhân đúng gốc Form.cshtml:16-22
        // (nhập blh -> chọn -> patId tự điền): action sẵn
        // OutpatientReg_PatSearchInfo (xt_brjbxx, keyword khớp blh/zjh
        // đúng hoặc xm chứa), hiện blh/xm/zjh/csny để nhận diện, chọn
        // ghi khóa patid của dòng vào field patId — không gửi blh,
        // payload submit giữ nguyên. dot-1754: patId readonly như gốc,
        // chỉ chọn dòng tra cứu thật mới điền (không gõ tay mã lạ).
        { title: 'Đăng ký hồ sơ BHYT', action: 'MedicalInsurance_SubmitForm',
          fields: [{ name: 'patId', label: 'Mã nội bộ bệnh nhân' , required: true}, { name: 'ksrq', label: 'Ngày bắt đầu', type: 'date' , required: true}, { name: 'jsrq', label: 'Ngày kết thúc', type: 'date' , required: true}, { name: 'zcs', label: 'Tổng số lần', type: 'number', step: '1', required: true }, { name: 'sycs', label: 'Số lần còn lại', type: 'number', step: '1', required: true, derivedFrom: 'zcs' }],
          columns: [{ key: 'patId', label: 'Mã nội bộ bệnh nhân' }],
          selectors: [{ targetField: 'patId', label: 'Tra cứu bệnh nhân (số hồ sơ bệnh án / họ tên / số giấy tờ)', action: 'OutpatientReg_PatSearchInfo', valueKey: 'patid', requireKeyword: true, displayColumns: [{ key: 'blh', label: 'Số hồ sơ bệnh án' }, { key: 'xm', label: 'Họ tên' }, { key: 'zjh', label: 'Số giấy tờ' }, { key: 'csny', label: 'Ngày sinh' }], pickedKeys: ['blh', 'xm'], hint: 'Số hồ sơ bệnh án và số giấy tờ khớp đúng, họ tên khớp một phần. Chọn dòng để tự điền mã nội bộ bệnh nhân.' }],
          submitLabel: 'Đăng ký', confirm: 'Đăng ký hồ sơ BHYT?' },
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
