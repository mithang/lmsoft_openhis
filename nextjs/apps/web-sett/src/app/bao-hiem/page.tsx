import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảo hiểm thương mại</h1>
      <p className="mt-1 text-sm text-slate-600">Gốc: danh mục bảo hiểm thương mại và hồ sơ đăng ký — thêm/xóa mềm thật.</p>
      <SettParityPanel sections={[
        // dot-1547: cột danh mục đúng gốc CommercialInsurance/
        // Index.cshtml:60-65 — bxCode 'Mã', Name 'Tên công ty',
        // EnglishName 'Tiếng Anh', bxbl 'Tỷ lệ thanh toán', remark
        // 'Ghi chú' (backend SybxList đã select remark mà FE chưa
        // hiện; nhãn cũ Tên/Tên tiếng Anh/Tỷ lệ lệch gốc). Cột gốc
        // kbxmmc 'có thể báo Khoản mục' (Index:64) KHÔNG thêm:
        // SybxList không select kbxmmc, schema không chắc chắn —
        // không bịa cột luôn rỗng. Selector chọn công ty ở form hồ
        // sơ dưới giữ nhãn cột riêng của nó (dot-1505), không đổi.
        { title: 'Danh mục bảo hiểm thương mại', action: 'CommercialInsurance_GetListJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (mã/tên)'}],
          columns: [{ key: 'bxCode', label: 'Mã' }, { key: 'Name', label: 'Tên công ty' }, { key: 'EnglishName', label: 'Tiếng Anh' }, { key: 'bxbl', label: 'Tỷ lệ thanh toán' }, { key: 'remark', label: 'Ghi chú' }], rowAction: { label: 'Xóa', action: 'CommercialInsurance_DeleteForm', paramKey: 'Id', rowKey: 'Id', confirm: 'Xóa bảo hiểm này?' } },
        // dot-1486: nhãn form danh mục đúng gốc CommercialInsurance/
        // Form.cshtml — Name 'Tên công ty' (98, required 100),
        // EnglishName 'Tiếng Anh' (102, required 104), bxbl 'Tỷ lệ
        // thanh toán' (108, required 110); thứ tự gốc Name ->
        // EnglishName -> bxbl giữ nguyên. bxCode không có trong form
        // gốc nhưng backend SybxSubmit bắt buộc bxCode/Name nên vẫn
        // hiện nhập tay đầu form, nhãn 'Mã' đúng cột Index.cshtml:60 —
        // không ẩn field bắt buộc của payload.
        // dot-1547: thêm remark 'Ghi chú' tùy chọn đúng gốc Form:112
        // (không required), sau bxbl như thứ tự gốc; backend
        // SybxSubmit đã đọc remark tùy chọn (insert mặc định rỗng,
        // action đã allowlist sẵn — không mở allowlist mới), để
        // trống thì sanitize BFF bỏ chuỗi rỗng nên payload cũ giữ
        // nguyên. Residual còn lại không bịa: selector sfxmList 'có
        // thể báo Khoản mục' (118-119, payload kbxm backend không
        // đọc/ghi), zt 'Hiệu lực' checkbox (120-123, backend ghi
        // cứng zt='1'), CreatorCode/CreateTime readonly (127-133,
        // backend tự ghi).
        { title: 'Thêm bảo hiểm thương mại', action: 'CommercialInsurance_SubmitForm',
          fields: [{ name: 'bxCode', label: 'Mã' , required: true}, { name: 'Name', label: 'Tên công ty' , required: true}, { name: 'EnglishName', label: 'Tiếng Anh' , required: true}, { name: 'bxbl', label: 'Tỷ lệ thanh toán', type: 'number', step: 'any' , required: true}, { name: 'remark', label: 'Ghi chú'}],
          columns: [{ key: 'bxCode', label: 'Mã' }], submitLabel: 'Thêm', confirm: 'Thêm bảo hiểm thương mại?' },
        { title: 'Hồ sơ bảo hiểm thương mại', action: 'CommercialInsuranceFiling_SelectList', autoLoad: true,
          // dot-1505: ô keyword gốc Index.cshtml:26 placeholder 'Số hồ
          // sơ bệnh án' (blh); backend FilingList nay khớp thêm blh
          // đúng, ngoài xm chứa/mã bệnh nhân/mã bảo hiểm đúng như trước.
          fields: [{ name: 'keyword', label: 'Từ khóa (số hồ sơ bệnh án/tên/mã bệnh nhân/mã bảo hiểm)'}],
          // dot-1438: cột blh backend FilingList trả (join xt_brjbxx) mà FE chưa hiện;
          // gốc Index.cshtml blh 'Số hồ sơ bệnh án' là cột hiện đầu tiên, trước xm.
          // dot-1447: cột zcs/sycs backend FilingList đã select f.zcs,f.sycs mà FE
          // chưa hiện; gốc Index.cshtml:89-90 zcs 'Số lần', sycs 'còn lại Số lần'
          // là 2 cột hiện cuối, sau jsrq — nhãn sycs chuẩn hóa 'Số lần còn lại'
          // như cột BHYT/form (dot-1438), thứ tự giữ nguyên gốc.
          // dot-1479: cột hiện đúng gốc CommercialInsuranceFiling/Index.cshtml:
          // 62-90 — blh, xm, nlshow 'Tuổi' (65-68, formatter
          // getAgeFromBirthTime từ csny, backend dot-1479 tính nlshow),
          // zjh 'Số giấy tờ' (69), bxName 'Công ty bảo hiểm' (70), ksrq
          // 'Ngày bắt đầu' (74), jsrq 'Ngày kết thúc' (82), zcs/sycs;
          // bxCode (71) + patId (72) gốc hidden nên bỏ cột hiện
          // (payload/keyword/xóa theo id giữ nguyên).
          columns: [{ key: 'blh', label: 'Số hồ sơ bệnh án' }, { key: 'xm', label: 'Họ tên' }, { key: 'nlshow', label: 'Tuổi' }, { key: 'zjh', label: 'Số giấy tờ' }, { key: 'bxName', label: 'Công ty bảo hiểm' }, { key: 'ksrq', label: 'Ngày bắt đầu' }, { key: 'jsrq', label: 'Ngày kết thúc' }, { key: 'zcs', label: 'Số lần' }, { key: 'sycs', label: 'Số lần còn lại' }], rowAction: { label: 'Xóa hồ sơ', action: 'CommercialInsuranceFiling_DeleteForm', paramKey: 'id', rowKey: 'id', confirm: 'Xóa hồ sơ này?' } },
        // dot-1438: sycs gốc 'còn lại Số lần' readonly tự =zcs (Form.cshtml
        // newtouch_Readonly + zcs keyup/blur/keyup -> sycs), không phải 'Đã dùng';
        // payload sycs giữ nguyên tên/giá trị =zcs như gốc.
        // dot-1412: không field blh ở submit hồ sơ — blh gốc chỉ là ô tra cứu bệnh nhân
        // (Form.cshtml GetPatSerarchView/ajaxLoadDataResult -> patId), backend FilingSubmit
        // insert xt_ybbab/xt_sbbab không có cột blh; blh ở danh sách là join xt_brjbxx.
        // dot-1481: nhãn form đúng gốc CommercialInsuranceFiling/Form.cshtml
        // — patId 'mã nội bộ bệnh nhân' (27, chuẩn hóa viết hoa đầu; gốc
        // readonly tự điền qua tra cứu blh), bxCode 'Mã công ty bảo hiểm'
        // (gốc hiện bxName 'Công ty bảo hiểm':20, bxCode ẩn ở data-label
        // :97/:180, selector cột bxCode 'Mã':155), ksrq 'Ngày bắt đầu'
        // (51), jsrq 'Ngày kết thúc' (55), zcs 'Tổng số lần' (61), sycs
        // chuẩn hóa 'Số lần còn lại' (65, dot-1438). Thứ tự/name field giữ
        // nguyên khóa payload dot-1412/dot-1479.
        // dot-1505: hai selector đúng gốc Form.cshtml — tra bệnh nhân
        // theo blh (SysPatEntitiesblhView -> patid) qua action sẵn
        // OutpatientReg_PatSearchInfo (xt_brjbxx, hiện blh/xm/zjh/csny,
        // chọn ghi patid vào patId, không gửi blh) và chọn công ty bảo
        // hiểm (selector bxName: cột bxCode 'Mã'/Name 'Tên'/EnglishName
        // 'Tiếng Anh', chọn hiện Name và ghi bxCode vào field bxCode,
        // không gửi tên công ty) qua action sẵn
        // CommercialInsurance_GetListJson tải danh mục rồi lọc chứa
        // trong mã/tên/tiếng Anh (gốc chỉ lọc chứa trong bxCode).
        // Payload submit giữ nguyên; dot-1754: hai field khóa readonly
        // như gốc, chỉ chọn dòng tra cứu thật mới điền.
        { title: 'Đăng ký hồ sơ', action: 'CommercialInsuranceFiling_SubmitForm',
          fields: [{ name: 'patId', label: 'Mã nội bộ bệnh nhân' , required: true}, { name: 'bxCode', label: 'Mã công ty bảo hiểm' , required: true}, { name: 'ksrq', label: 'Ngày bắt đầu', type: 'date' , required: true}, { name: 'jsrq', label: 'Ngày kết thúc', type: 'date' , required: true}, { name: 'zcs', label: 'Tổng số lần', type: 'number', step: '1', required: true }, { name: 'sycs', label: 'Số lần còn lại', type: 'number', step: '1', required: true, derivedFrom: 'zcs' }],
          columns: [{ key: 'patId', label: 'Mã nội bộ bệnh nhân' }],
          selectors: [
            { targetField: 'patId', label: 'Tra cứu bệnh nhân (số hồ sơ bệnh án / họ tên / số giấy tờ)', action: 'OutpatientReg_PatSearchInfo', valueKey: 'patid', requireKeyword: true, displayColumns: [{ key: 'blh', label: 'Số hồ sơ bệnh án' }, { key: 'xm', label: 'Họ tên' }, { key: 'zjh', label: 'Số giấy tờ' }, { key: 'csny', label: 'Ngày sinh' }], pickedKeys: ['blh', 'xm'], hint: 'Số hồ sơ bệnh án và số giấy tờ khớp đúng, họ tên khớp một phần. Chọn dòng để tự điền mã nội bộ bệnh nhân.' },
            { targetField: 'bxCode', label: 'Chọn công ty bảo hiểm (mã / tên / tiếng Anh)', action: 'CommercialInsurance_GetListJson', valueKey: 'bxCode', loadAll: true, clientFilter: 'commercialInsurance', displayColumns: [{ key: 'bxCode', label: 'Mã' }, { key: 'Name', label: 'Tên' }, { key: 'EnglishName', label: 'Tiếng Anh' }], pickedKeys: ['Name', 'bxCode'], hint: 'Để trống từ khóa để tải toàn bộ danh mục (tối đa 100 công ty hiệu lực). Chọn dòng để tự điền mã công ty bảo hiểm.' },
          ],
          submitLabel: 'Đăng ký', confirm: 'Đăng ký hồ sơ bảo hiểm?' },
      ]} />
    </Shell>
  );
}
