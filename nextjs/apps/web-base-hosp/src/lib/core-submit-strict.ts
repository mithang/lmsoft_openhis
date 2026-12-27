/**
 * dot-2630 review111 slice1 (X-22/X-23 PARTIAL): đóng bulk tầng
 * strict cho 21 SubmitForm còn lại trong mẫu số con dot-2626
 * (strict 54/100, SubmitForm 27/48): tổ chức/khoa/nhân viên/
 * vai trò/người dùng/menu/nút/ứng dụng/mục từ điển/đăng ký
 * truy cập/thuốc/nhà cung cấp/khoa dược + danh sách mở/loại
 * kháng sinh/nhóm thu phí lớn/hạng mục thu phí/ủy quyền thuốc/
 * phục hồi chức năng (3). Sau slice này SubmitForm strict
 * 48/48, còn 25 action ghi (3 DeleteForm + 22 khác). Trước đây
 * mỗi họ chỉ có validator tầng một (required/enum riêng từng
 * họ, một số họ đã cắt một phần field lạ); gọi thẳng /api/base
 * vẫn gửi được audit/identity/top-level thừa, entity field
 * ngoài form (Ent overlay bind mọi prop entity không phân biệt
 * hoa/thường, alias trùng lấy khóa cuối lặng lẽ), khóa sửa
 * alias lệch nhau, entity-id tự chọn khi tạo mới hoặc lệch
 * khóa sửa, sửa chỉ kèm audit/field lạ thành ghi chạm audit
 * thành công giả.
 *
 * Đối chiếu gốc/UI/tier1: allowlist trường = field form thật
 * của BaseCrudClient/custom client từng trang (hideInForm
 * audit/VO không gửi, submitExclude kháng sinh không vào
 * entity thuốc, submitDerived ủy quyền suy rel_value/
 * rel_lxywcode/rel_lxywdesc) cộng trường tier1 đã khóa là
 * field entity thật (trường tùy chọn nhà cung cấp/thuốc/hạng
 * mục, LanguageType, memo/rel_qxId, kssId); khóa sửa +
 * entity-id đúng từng họ (chuỗi keyValue/id, nguyên dương
 * ypId/gysId/yfbmId/dlId/sfxmId, sfflId/sfxmId/sfxmdzId +
 * keyValue phục hồi, chỉ keyValue ủy quyền). Top-level nghiệp
 * vụ gốc giữ nguyên cho tier1 quyết định: permissionIds (vai
 * trò, rỗng = xóa quyền chủ đích), dutyList/asLoginUser (nhân
 * viên), ypCode/p/yfbmList (thuốc, tier1 kiểm khớp/trùng),
 * logOnEntity.UserPassword (người dùng, không trim mật khẩu,
 * container alias có mật khẩu chặn/rỗng bỏ, field lạ cắt
 * như tier1). Field tier1 chặn tường minh giữ nguyên chặn:
 * accesskey/AuthToken đăng ký, tên VO danh sách mở, field
 * non-entity ủy quyền, mật khẩu lạc ngoài logOnEntity (rỗng
 * cắt, có giá trị chặn, không echo), loại kháng sinh chặn
 * field lạ top/entity như tier1 dot-2594. Chuẩn app HIS/EMR
 * tương tự (OpenMRS/Bahmni: creator/dateCreated/changedBy hệ
 * thống đóng, validate phía server) — giữ nguyên flow/nhãn
 * gốc, chỉ vá sanitize.
 *
 * Validator chạy TRƯỚC validator tầng một từng họ trong
 * dispatch (1 import + 1 khối if ở base-bff): chỉ giữ
 * {khóa sửa?, entity:{allowlist}, top-level nghiệp vụ gốc,
 * orgScope="*" BFF cấp cho thư viện chung}; cắt audit/
 * identity/organize/top-level/entity field lạ. Alias mọi
 * hoa/thường vẫn nhận như API gốc nhưng mọi khóa cùng trường
 * phải khớp giá trị đã chuẩn hóa, lệch/rỗng-cạnh-giá-trị-thật
 * = mơ hồ chặn; entity vắng/list/phẳng không thay entity
 * được; entity-id chỉ đi kèm sửa và phải khớp khóa sửa; sửa
 * sau prune không còn trường form/top-level thật bị chặn.
 * Required/enum/độ dài vẫn do tier1 từng họ kiểm phía sau
 * (phòng thủ 2 lớp, không đổi thông điệp required gốc).
 * Payload hợp lệ UI qua nguyên dạng (một alias giữ spelling,
 * nhiều alias gộp canonical); lỗi tiếng Việt chỉ nêu tên
 * trường, không echo giá trị client.
 */

type FieldKind =
  | 'text'
  | 'code'
  | 'int'
  | 'clearableInt'
  | 'flag'
  | 'decimal'
  | 'boolcode'
  | 'langcode'
  | 'idText'
  | 'fk'
  | 'posInt'
  | 'decimalRequired';
type FieldSpec = readonly [name: string, kind: FieldKind, label: string];
type TopKind = 'csv' | 'csvText' | 'flagStrict' | 'text' | 'fk' | 'codeList';
type TopSpec = readonly [name: string, kind: TopKind, label: string];

interface ActionSpec {
  /** Tên bản ghi cho thông điệp khóa không hợp lệ. */
  record: string;
  /** Khóa sửa cấp cao nhất gốc (đủ để xác định sửa). */
  keyNames: readonly string[];
  /** Khóa sửa là số nguyên dương int32 (KeyInt) hay chuỗi (Key). */
  intKey: boolean;
  /** Field khóa chính trong entity UI gửi khi sửa (idField). */
  idField: string;
  fields: readonly FieldSpec[];
  /** Top-level nghiệp vụ gốc giữ nguyên cho tier1. */
  topFields?: readonly TopSpec[];
  /** User_SubmitForm: logOnEntity.UserPassword lồng nhau. */
  nestedLogOn?: boolean;
  /** Tier1 họ này chặn field lạ (không chỉ cắt): giữ nguyên
   * ngữ nghĩa chặt hơn đó thay vì cắt/gộp lặng lẽ. */
  strictUnknown?: boolean;
  /** Tier1 chặn container Entity khác case (vai trò dot-2593). */
  exactEntityKey?: boolean;
  /** Field tier1 chặn tường minh ở entity/top-level. */
  blockFields?: readonly string[];
  blockMessage?: string;
  /** Mật khẩu lạc ngoài logOnEntity: rỗng cắt, có giá trị chặn. */
  blockSecretFields?: readonly string[];
  /** Trường cha cây không được tự trỏ chính bản ghi đang sửa
   * (dot-2637 Module; dot-2647 review116 mở rộng mọi họ tree
   * core: Organize/Department tier1 chỉ đọc khóa đúng
   * hoa/thường nên KEYVALUE/ID tự-làm-cha qua BFF, còn
   * ItemsData/AntibioticType/ChargeCategory khóa lại ở strict
   * cho đồng nhất bất kể alias/kiểu khóa). */
  selfParentField?: string;
}

const zt: FieldSpec = ['zt', 'flag', 'Hiệu lực'];
const px: FieldSpec = ['px', 'int', 'Thứ tự'];

const SPECS: Record<string, ActionSpec> = {
  Organize_SubmitForm: {
    record: 'tổ chức',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    selfParentField: 'ParentId',
    fields: [
      ['ParentId', 'fk', 'Cơ sở cấp trên'],
      ['Name', 'text', 'Tên cơ sở'],
      ['ShortName', 'text', 'Tên viết tắt'],
      ['Code', 'fk', 'Mã cơ sở'],
      ['gjjgdm', 'fk', 'Mã quốc gia'],
      ['CategoryCode', 'fk', 'Phân loại cơ sở'],
      ['ybxzqhCode', 'fk', 'Mã vùng BHYT'],
      ['ybxzqhName', 'text', 'Tên vùng BHYT'],
      ['Email', 'text', 'Email'],
      ['TelePhone', 'text', 'Điện thoại'],
      ['Fax', 'text', 'Fax'],
      ['WeChat', 'text', 'WeChat'],
      ['Address', 'text', 'Địa chỉ'],
      ['Description', 'text', 'Giới thiệu'],
      px,
      zt,
    ],
  },
  Department_SubmitForm: {
    record: 'khoa/phòng',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    selfParentField: 'ParentId',
    fields: [
      ['Name', 'text', 'Tên khoa/phòng'],
      ['Code', 'fk', 'Mã khoa'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['ParentId', 'fk', 'Khoa cha'],
      ['ybksbm', 'fk', 'Mã khoa quốc gia'],
      ['mzzybz', 'code', 'Cờ ngoại trú/nội trú'],
      px,
      ['yjbz', 'flag', 'Cờ kỹ thuật y tế'],
      ['zxks', 'flag', 'Khoa thực hiện'],
      ['zlks', 'flag', 'Khoa chẩn trị'],
      zt,
    ],
  },
  Staff_SubmitForm: {
    record: 'nhân viên',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    fields: [
      ['Name', 'text', 'Họ tên'],
      ['gh', 'fk', 'Mã nhân viên'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['DepartmentCode', 'fk', 'Khoa'],
      ['zc', 'fk', 'Chức danh'], // dot-2824 dict DoctorTitle
      ['kflb', 'fk', 'Loại phục hồi chức năng'], // dot-2824 dict RehabTreatmentMethod
      ['zjlx', 'code', 'Loại giấy tờ'],
      ['zjh', 'fk', 'Số giấy tờ'],
      ['HeadIcon', 'text', 'Ảnh đại diện'],
      ['MobilePhone', 'text', 'Điện thoại'],
      ['Birthday', 'text', 'Ngày sinh'],
      ['WeChat', 'text', 'WeChat'],
      ['Email', 'text', 'Email'],
      ['gjybdm', 'fk', 'Mã bác sĩ quốc gia'],
      ['MsEmail', 'text', 'BIEmail'],
      ['yszydm', 'fk', 'Mã chứng chỉ hành nghề bác sĩ'],
      ['Description', 'text', 'Ghi chú'],
      ['mbqx', 'code', 'Quyền mẫu'],
      px,
      ['Gender', 'boolcode', 'Giới tính'],
      zt,
    ],
    topFields: [
      ['asLoginUser', 'flagStrict', 'Làm người dùng đăng nhập'],
      ['dutyList', 'csv', 'Danh sách vị trí nhân viên'],
    ],
  },
  Role_SubmitForm: {
    record: 'vai trò',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    strictUnknown: true,
    exactEntityKey: true,
    fields: [
      ['Name', 'text', 'Tên'],
      ['Code', 'fk', 'Mã'],
      ['Description', 'text', 'Mô tả'],
      px,
      zt,
    ],
    topFields: [['permissionIds', 'csvText', 'Danh sách quyền']],
  },
  User_SubmitForm: {
    record: 'người dùng',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    fields: [
      ['Account', 'fk', 'Tài khoản'],
      ['LanguageType', 'langcode', 'Ngôn ngữ'],
      px,
      zt,
    ],
    nestedLogOn: true,
    blockSecretFields: [
      'userpassword',
      'newpwd',
      'renewpwd',
      'userpwdplaintext',
      'usersecretkey',
    ],
    blockMessage:
      'Mật khẩu ban đầu chỉ gửi khi tạo mới qua logOnEntity; sửa người dùng không đổi mật khẩu',
  },
  Module_SubmitForm: {
    record: 'menu',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    selfParentField: 'ParentId',
    fields: [
      ['Name', 'text', 'Tên'],
      ['Target', 'text', 'Mục tiêu'],
      ['ParentId', 'fk', 'Menu cha'],
      ['EnName', 'text', 'Menu tiếng Anh'],
      ['UrlAddress', 'text', 'Kết nối'],
      ['Icon', 'text', 'Biểu tượng'],
      ['Description', 'text', 'Mô tả'],
      px,
      zt,
    ],
  },
  ModuleButton_SubmitForm: {
    record: 'nút chức năng',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    fields: [
      ['ModuleId', 'fk', 'Menu'],
      ['Name', 'text', 'Tên'],
      ['Code', 'fk', 'Mã'],
      ['UrlAddress', 'text', 'Kết nối'],
      ['Description', 'text', 'Mô tả'],
      // dot-2864 (review155 A403): px nút xóa được tường minh
      // (null/rỗng -> null giữ trong entity, Ent overlay xóa
      // px cũ như Form.cshtml post rỗng) thay vì prune vắng mặt.
      ['px', 'clearableInt', 'Thứ tự'],
      zt,
    ],
  },
  Application_SubmitForm: {
    record: 'ứng dụng',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    fields: [
      ['Name', 'text', 'Tên'],
      ['Host', 'text', 'Url'],
      zt,
    ],
  },
  ItemsData_SubmitForm: {
    record: 'mục từ điển',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    selfParentField: 'ParentId',
    fields: [
      ['Name', 'text', 'Tên'],
      ['Code', 'fk', 'Mã'],
      ['ItemId', 'fk', 'Loại từ điển (ItemId)'],
      ['ParentId', 'fk', 'Mục cha'],
      ['Description', 'text', 'Ghi chú'],
      px,
      zt,
    ],
  },
  Registor_SubmitForm: {
    record: 'đăng ký truy cập',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    fields: [
      ['RegName', 'text', 'Tên đăng ký'],
      ['RegCode', 'fk', 'Mã'],
      ['AuthorizedLev', 'code', 'Cấp quyền'],
      ['AuthorizedPeriod', 'code', 'Thời hạn ủy quyền'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['Memo', 'text', 'Ghi chú'],
      px,
      zt,
    ],
    blockFields: ['accesskey', 'authtoken'],
    blockMessage: 'Không nhận khóa truy cập qua cổng này',
  },
  SysMedicine_SubmitForm: {
    record: 'thuốc/vật tư',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'ypId',
    fields: [
      ['ypmc', 'text', 'Tên thuốc'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['dlCode', 'fk', 'Nhóm lớn'],
      ['ypCode', 'fk', 'Mã thuốc'],
      ['ypgg', 'text', 'Quy cách'],
      ['jldw', 'text', 'Đơn vị liều'],
      ['jl', 'decimalRequired', 'Hệ số chuyển đổi liều'],
      ['ybbz', 'code', 'Cờ BHYT'],
      ['zfxz', 'code', 'Tính chất tự trả'],
      ['lsj', 'decimalRequired', 'Giá bán'],
      ['zycldw', 'text', 'Đơn vị nội trú'],
      ['mzcldw', 'text', 'Đơn vị ngoại trú'],
      ['bzdw', 'text', 'Đơn vị đóng gói'],
      ['jzlx', 'code', 'Loại ghi sổ khu bệnh'],
      ['jybz', 'code', 'Cờ thuốc cơ bản'],
      ['jx', 'fk', 'Dạng bào chế'], // dot-2829 optionsAction jxCode
      ['jxmc', 'text', 'Dạng bào chế'],
      ['isKss', 'code', 'Kháng sinh'],
      ['pfj', 'decimal', 'Giá bán buôn'],
      ['mrjl', 'decimal', 'Liều dùng mặc định'],
      ['zycls', 'posInt', 'Hệ số chuyển đổi nội trú'],
      ['mzcls', 'posInt', 'Hệ số chuyển đổi ngoại trú'],
      ['bzs', 'posInt', 'Hệ số chuyển đổi kho thuốc'],
      ['dcxl', 'decimal', 'Giới hạn một lần'],
      ['mbxl', 'decimal', 'Giới hạn bệnh mạn tính'],
      ['cxjje', 'decimal', 'Giá trần BHYT'],
      ['zfbl', 'decimal', 'Tỷ lệ tự trả'],
      ['ycmc', 'code', 'Tên nhà sản xuất'],
      ['spm', 'code', 'Tên thương mại'],
      ['pzwh', 'fk', 'Số đăng ký'],
      ['gjybdm', 'fk', 'Mã BHYT quốc gia'],
      ['gjybmc', 'code', 'Tên BHYT quốc gia'],
      ['ybdm', 'fk', 'Mã BHYT'],
      ['ybgg', 'code', 'Quy cách BHYT'],
      ['bz', 'code', 'Ghi chú'],
      ['zxdw', 'code', 'Đơn vị nhỏ nhất'],
      ['ypflCode', 'fk', 'Phân loại thuốc'],
      ['mrpc', 'fk', 'Tần suất mặc định'],
      ['mryf', 'fk', 'Cách dùng mặc định'],
      ['zbbz', 'fk', 'Hình thức đấu thầu'],
      ['yptssx', 'fk', 'Thuộc tính thuốc'],
      ['tsypbz', 'fk', 'Cờ thuốc đặc biệt'],
      ['xnhybdm', 'fk', 'Mã BHYT nông thôn mới'],
      ['djdw', 'code', 'Đơn vị định giá'],
      ['ypbzdm', 'fk', 'Mã đóng gói thuốc'],
      ['ypzsm', 'fk', 'Số chuẩn thuốc quốc gia'],
      ['kcyjz', 'int', 'Giá trị cảnh báo tồn kho'],
      ['mzzybz', 'code', 'Cờ ngoại trú/nội trú'],
      zt,
      px,
      // kssId='' explicit là xóa liên kết kháng sinh như UI/gốc,
      // không được prune thành vắng mặt (overlay giữ liên kết cũ).
      ['kssId', 'idText', 'Kháng sinh'],
    ],
    topFields: [
      ['ypCode', 'fk', 'Mã thuốc'],
      ['p', 'codeList', 'Danh sách khoa dược được ủy quyền'],
      ['yfbmList', 'codeList', 'Danh sách khoa dược được ủy quyền'],
    ],
  },
  MedicineSupplier_SubmitForm: {
    record: 'nhà cung cấp thuốc',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'gysId',
    fields: [
      ['gysmc', 'text', 'Tên'],
      ['gysCode', 'fk', 'Mã'],
      ['Dz', 'text', 'Địa chỉ'],
      ['Lxdh', 'text', 'Số điện thoại liên hệ'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['Bz', 'text', 'Ghi chú'],
      ['Mcsx', 'text', 'Mcsx'],
      ['Srm1', 'text', 'Srm1'],
      ['Srm2', 'text', 'Srm2'],
      ['Khyh', 'text', 'Ngân hàng mở tài khoản'],
      ['Yhzh', 'fk', 'Số tài khoản ngân hàng'],
      ['Yzbm', 'fk', 'Mã bưu chính'],
      ['Lxr', 'text', 'Người liên hệ'],
      ['Email', 'text', 'Email'],
      px,
      zt,
    ],
  },
  PharmacyDepartment_OpenMedicineSubmitForm: {
    record: 'khoa dược mở',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    fields: [
      ['yfbmCode', 'fk', 'Mã khoa dược'],
      ['dlCode', 'fk', 'Mã nhóm thu phí lớn'],
      px,
      zt,
    ],
    blockFields: ['yfbmmc', 'dlmc'],
  },
  PharmacyDepartment_SubmitForm: {
    record: 'khoa dược',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'yfbmId',
    fields: [
      ['yfbmmc', 'text', 'Tên'],
      ['yfbmCode', 'fk', 'Mã'],
      ['ksCode', 'fk', 'Mã khoa tương ứng'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['yjbmjb', 'code', 'Cấp khoa dược'],
      ['mzzybz', 'code', 'Cờ ngoại trú/nội trú'],
      ['ynwbz', 'flag', 'Cờ trong/ngoài viện'],
      ['fybz', 'flag', 'Cờ phát thuốc'],
      zt,
      px,
    ],
  },
  AntibioticType_SubmitForm_AntibioticType: {
    record: 'loại kháng sinh',
    keyNames: ['keyValue', 'id'],
    intKey: false,
    idField: 'Id',
    selfParentField: 'parentId',
    strictUnknown: true,
    fields: [
      ['typeName', 'text', 'Tên phân loại'],
      ['typelevel', 'code', 'Cấp phân loại'],
      ['qxjb', 'code', 'Cấp quyền'],
      ['qxjbmc', 'text', 'Tên cấp quyền'],
      ['parentId', 'fk', 'Nhóm lớn'],
      zt,
    ],
  },
  ChargeCategory_SubmitForm: {
    record: 'nhóm thu phí lớn',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'dlId',
    selfParentField: 'ParentId',
    fields: [
      ['dlmc', 'text', 'Tên'],
      ['dlCode', 'fk', 'Mã'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['dllb', 'code', 'Loại nhóm lớn'],
      ['fjCode', 'code', 'Phân loại sở thuộc'],
      ['mzzybz', 'code', 'Cờ ngoại trú/nội trú'],
      ['sn', 'decimal', 'Thuế suất'],
      ['mzprintreportcode', 'fk', 'Nhóm lớn báo cáo ngoại trú'],
      ['mzprintbillcode', 'fk', 'Nhóm lớn quyết toán ngoại trú'],
      ['reportdlcode', 'fk', 'Nhóm lớn báo cáo chung'],
      ['ParentId', 'int', 'Nhóm lớn cấp trên'],
      zt,
      px,
    ],
  },
  SysChargeItem_SubmitForm: {
    record: 'hạng mục thu phí',
    keyNames: ['keyValue', 'id'],
    intKey: true,
    idField: 'sfxmId',
    fields: [
      ['sfxmmc', 'text', 'Tên'],
      ['sfxmCode', 'fk', 'Mã'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['zfxz', 'code', 'Tính chất tự trả'],
      ['jjcl', 'code', 'Chiến lược tính giá'],
      ['dj', 'decimalRequired', 'Đơn giá'],
      ['dw', 'text', 'Đơn vị'],
      ['sfdlCode', 'fk', 'Nhóm thu phí lớn'],
      ['ybbz', 'code', 'Cờ BHYT'],
      ['mzzybz', 'code', 'Cờ ngoại trú/nội trú'],
      ['ssdj', 'code', 'Cấp phẫu thuật'],
      ['ssbz', 'flag', 'Cờ thực hiện'],
      ['tsbz', 'flag', 'Cờ đặc biệt'],
      ['sfbz', 'flag', 'Cờ thu phí'],
      ['cxjje', 'decimal', 'Số tiền vượt giá trần'],
      ['zfbl', 'decimal', 'Tỷ lệ tự trả'],
      ['duration', 'int', 'Thời lượng (phút)'],
      ['dwjls', 'int', 'Số lượng đơn vị tính'],
      ['gg', 'code', 'Quy cách'],
      ['sccj', 'code', 'Nhà sản xuất'],
      ['pzwh', 'fk', 'Số đăng ký'],
      ['gjybdm', 'fk', 'Mã BHYT quốc gia'],
      ['ybdm', 'fk', 'Mã BHYT tỉnh'],
      ['gjybmc', 'code', 'Tên BHYT quốc gia'],
      ['wjdm', 'fk', 'Mã giá'],
      ['bz', 'code', 'Ghi chú'],
      ['badlCode', 'fk', 'Nhóm thu phí lớn của bệnh án'],
      ['zxks', 'fk', 'Khoa thực hiện mặc định'],
      ['sqlx', 'fk', 'Loại đăng ký'],
      ['nbdlCode', 'fk', 'Nhóm thu phí lớn bảo hiểm nông nghiệp'],
      ['xnhybdm', 'fk', 'Mã BHYT nông thôn mới'],
      zt,
      px,
    ],
  },
  SysMedicineAuthority_SubmitForm: {
    record: 'quyền thuốc',
    keyNames: ['keyValue'],
    intKey: false,
    idField: 'qxId',
    fields: [
      ['qxCode', 'fk', 'Mã quyền'],
      ['qxmc', 'text', 'Tên quyền'],
      ['rel_lxcode', 'code', 'Loại'],
      ['rel_value', 'text', 'Giá trị liên hệ'],
      ['rel_lxywcode', 'text', 'Mã nghiệp vụ liên hệ'],
      ['rel_lxywdesc', 'text', 'Nội dung quyền'],
      ['memo', 'text', 'Ghi chú'],
      ['rel_qxId', 'fk', 'Quyền liên hệ'],
      zt,
    ],
    blockFields: ['ypsxcode', 'sfdlcode', 'ksscode', 'rel_lxname', 'rel_name'],
  },
  RehabChargeClassification_SubmitForm: {
    record: 'phân loại phí phục hồi',
    keyNames: ['sfflId', 'keyValue'],
    intKey: false,
    idField: 'sfflId',
    fields: [
      ['Name', 'text', 'Tên'],
      ['Code', 'fk', 'Mã'],
      ['py', 'fk', 'Mã đầu chữ'],
      px,
      zt,
    ],
  },
  RehabChargeItem_SubmitForm: {
    record: 'hạng mục phí phục hồi',
    keyNames: ['sfxmId', 'keyValue'],
    intKey: false,
    idField: 'sfxmId',
    fields: [
      ['Name', 'text', 'Tên'],
      ['Code', 'fk', 'Mã'],
      ['py', 'fk', 'Mã đầu chữ'],
      ['sfflCode', 'fk', 'Phân loại'],
      ['CollectionMethod', 'code', 'Phương thức tính phí'],
      px,
      zt,
    ],
  },
  RehabChargeItemComparison_SubmitForm: {
    record: 'đối chiếu hạng mục phục hồi',
    keyNames: ['sfxmdzId', 'keyValue'],
    intKey: false,
    idField: 'sfxmdzId',
    fields: [
      ['kfsfxmCode', 'fk', 'Mã hạng mục phục hồi chức năng'],
      ['xtsfxmCode', 'fk', 'HIS Mã hạng mục'],
      zt,
    ],
  },
};

export const CORE_STRICT_ACTIONS = Object.keys(SPECS);

const FLAG_ON = new Set(['1', 'true', 'on']);
const FLAG_OFF = new Set(['0', 'false', 'off']);
const CUT_FIELDS = new Set([
  'creatorcode', 'createtime', 'lastmodifiercode', 'lastmodifytime',
  'organizeid', 'toporganizeid', 'userid', 'staffid', 'usercode',
  'rygh', 'username', 'appid', 'token', 'isroot', 'isadministrator',
  'ishospadministrator', 'deptcode', 'deptname', 'departmentname',
  'orgscope', 'scopeorganizeid',
]);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/**
 * dot-2656 review119: alias khóa padded/fullwidth/zero-width
 * (' keyValue', 'ｋeyValue', 'key\u200bValue', ' zt',
 * ' CreatorCode') không khớp matchingKeys nên bị cắt lặng lẽ
 * khi rebuild allowlist — sửa thành tạo mới, zt/parent/FK ý
 * định mất, audit/identity alias biến mất. Khóa mà dạng gấp
 * (NFKC + bỏ zero-width + trim + lower) trùng tên đã biết
 * nhưng bản thân không phải alias hoa/thường thật là mơ hồ
 * đích, fail-closed. Khóa lạ không trùng tên đã biết giữ
 * hành vi cắt cũ.
 */
// dot-2713 review130: gấp tên khóa gỡ đủ tập ẩn/control/
// lone-surrogate/noncharacter như alias-guard (trước chỉ
// 200B-200D/FEFF nên 'key\u2060Value' bị cắt lặng lẽ).
function hasAliasKey(
  record: Record<string, unknown>,
  knownLowers: ReadonlySet<string>,
): boolean {
  return Object.keys(record).some((key) => {
    const folded = key
      .normalize('NFKC')
      .replace(
        // eslint-disable-next-line no-control-regex, no-misleading-character-class
        /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\ud800-\udfff\ufdd0-\ufdef\ufffe\uffff\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/gu,
        '',
      )
      .trim()
      .toLowerCase();
    return knownLowers.has(folded) && key.toLowerCase() !== folded;
  });
}

/**
 * Khóa/FK chuỗi chứa whitespace nội bộ/phẩy/control/
 * zero-width hoặc placeholder cây '&nbsp;' là identity/FK
 * không thể tồn tại (tiền lệ relation/delete-form dot-2601,
 * Organize tier1 chặn nbsp dot-2530).
 * dot-2706 review129: + ký tự ẩn/bidi/fullwidth như
 * alias-guard (audit-display dot-2702).
 * dot-2713 review130: + FFFD/noncharacter/lone surrogate.
 */
function isBadKeyText(value: string): boolean {
  return (
    value.length > 256 ||
    value.toLowerCase() === '&nbsp;' ||
    // eslint-disable-next-line no-control-regex, no-misleading-character-class
    /[\s,\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uff01-\uff65\uffa0\uffe0-\uffef\ufff9-\ufffb\ufffd\ufdd0-\ufdef\ufffe\uffff\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}\u{1fffe}\u{1ffff}\u{2fffe}\u{2ffff}\u{3fffe}\u{3ffff}\u{4fffe}\u{4ffff}\u{5fffe}\u{5ffff}\u{6fffe}\u{6ffff}\u{7fffe}\u{7ffff}\u{8fffe}\u{8ffff}\u{9fffe}\u{9ffff}\u{afffe}\u{affff}\u{bfffe}\u{bffff}\u{cfffe}\u{cffff}\u{dfffe}\u{dffff}\u{efffe}\u{effff}\u{ffffe}\u{fffff}\u{10fffe}\u{10ffff}]/u.test(value) ||
    // dot-2886 review157: đồng bộ 6 họ auditCodeDisplay
    // (dot-2733/2739/2745/2751) — default-ignorable còn sót,
    // dạng gấp NFKC (so NFKC với NFC để tiếng Việt tổ hợp qua),
    // \p{C} + braille blank, homoglyph 7 script, dấu phân cách
    // giả mạo, combining mark đứng đầu. Ghi tạo identity mà
    // audit đọc coi giả mạo là lệch lớp.
    value.normalize('NFKC') !== value.normalize('NFC') ||
    /[\u180b-\u180d\ufff0-\ufff8\ufffc\u{1bca0}-\u{1bca3}\u{1d173}-\u{1d182}\u2800\u2010\u2012-\u2015\u2212\u3002\u00b7\u0387\u2027\u22c5\u2044\u2215\u29f5\u02cd]/u.test(value) ||
    /\p{C}/u.test(value) ||
    /[\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Armenian}\p{Script=Cherokee}\p{Script=Coptic}\p{Script=Lisu}\p{Script=Canadian_Aboriginal}]/u.test(value) ||
    /^\p{M}/u.test(value) ||
    // dot-2713 review130: lone surrogate la ky tu hong (notice dot-2686).
    /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(value)
  );
}

/** Khóa sửa chuẩn hóa thành chuỗi so sánh; null = rỗng/vắng. */
function normalizeKey(
  value: unknown,
  intKey: boolean,
): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  if (intKey) {
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^\+?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
      return undefined;
    }
    return String(parsed);
  }
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  // dot-2656 review119: khóa chuỗi whitespace/phẩy/control
  // nội bộ là identity không thể tồn tại, chặn như relation.
  if (isBadKeyText(trimmed)) return undefined;
  return trimmed;
}

type Normalized =
  | { comparable: string; output: unknown }
  | 'absent'
  | null;

/**
 * dot-2683 review125 X-22: decimal .NET tối đa 29 chữ số ý
 * nghĩa (tiền lệ project-submit isDecimalText); chuỗi dài hơn
 * qua Number() mất chính xác/String() ra '1e+30', số JSON dạng
 * mũ (1e21/1e-7) cũng vậy — fail-closed như tier1.
 */
function isDecimalText29(text: string): boolean {
  if (/[eE]/.test(text)) return false;
  const digits = text
    .replace(/^[+-]/, '')
    .replace('.', '')
    .replace(/^0+/, '');
  return digits.length <= 29;
}

/** dot-2688 review126: dạng decimal chuẩn giữ nguyên chữ số
 * (bỏ +/0 đầu/0 cuối phần lẻ, -0 -> 0) — comparable/output
 * không qua Number() nên không làm tròn double/không dạng mũ. */
function canonicalDecimalText(text: string): string {
  const neg = text.startsWith('-');
  const body = text.replace(/^[+-]/, '');
  const dot = body.indexOf('.');
  const intPart = (dot === -1 ? body : body.slice(0, dot)).replace(/^0+/, '');
  const fracPart = (dot === -1 ? '' : body.slice(dot + 1)).replace(/0+$/, '');
  const int = intPart === '' ? '0' : intPart;
  if (int === '0' && fracPart === '') return '0';
  return `${neg ? '-' : ''}${int}${fracPart ? `.${fracPart}` : ''}`;
}

function normalizeField(kind: FieldKind, value: unknown): Normalized {
  if (kind === 'text' || kind === 'code' || kind === 'idText' || kind === 'fk') {
    // Chuỗi rỗng giữ nguyên: required/xóa-chủ-đích do tier1
    // từng họ quyết. Text chỉ nhận chuỗi như tier1 (số/bool
    // là lệch dạng, không ép chuỗi lặng lẽ); code là select
    // enum/clearableText tier1 vẫn nhận số JSON rồi ép chuỗi;
    // idText (kssId) nhận số nguyên dương rồi ép chuỗi như
    // tier1, rỗng explicit giữ để xóa liên kết. dot-2653
    // review118: chuỗi FK không thể tồn tại ('-5'/'abc'/
    // '5.5'/'0'/vượt int32, tier1 parseIntValue chặn) phải
    // fail-closed ngay strict như FK cha dot-2650, và chuẩn
    // hóa '07' -> '7' để alias cùng FK gộp được như tier1.
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (kind === 'idText' && trimmed !== '') {
        if (!/^-?\d+$/.test(trimmed)) return null;
        const parsed = Number(trimmed);
        if (parsed <= 0 || parsed > 2147483647) return null;
        return { comparable: String(parsed), output: String(parsed) };
      }
      // dot-2665 review122: FK selector (khoa/menu/loại/
      // nhóm/khoa dược/khoa thực hiện/phân loại...) mã
      // whitespace/phẩy/control/zero-width/'&nbsp;' là FK
      // không thể tồn tại như khóa/parent dot-2656; rỗng
      // explicit giữ cho tier1 quyết required/xóa liên kết.
      // dot-2675 review124: mã gốc của chính bản ghi
      // (own-code Code/gh/Account/ypCode/dlCode/...) cũng
      // kind fk — mã rác tạo bản ghi không selector nào
      // tham chiếu nổi vì phía FK đã chặn mã dạng đó.
      // dot-2806 review145: ParentId/parentId FK cây (5 spec
      // core) + zjh/yszydm mã định danh/chứng chỉ nhân viên
      // cũng fk (trước 'text' 7/7 spec core họ này; ParentId
      // rác vốn đã bị guard selfParent chặn, zjh/yszydm rác
      // qua cả hai lớp).
      // dot-2800 review144: py mã đầu chữ tra cứu cũng fk
      // (trước 'text' cả 10 spec core, tier1 6 họ còn sót
      // Department/Staff/Registor/ChargeItem/ChargeCategory/
      // Medicine chưa key-check nên py rác qua cả hai lớp).
      // dot-2812 review146: mã ngoài BHYT/đăng ký/giá/đóng
      // gói/chuẩn quốc gia thuốc+hạng mục cũng fk (trước
      // 'code' 11/11 spec nên rác qua strict + số JSON ép
      // chuỗi, tier1 clearableText không key-check).
      // dot-2818 review147: dict-code sqlx/zbbz/yptssx/
      // tsypbz (select ItemsData Code, Code mục từ điển đã
      // fk) cũng fk (trước 'code' 4/4 spec nên rác qua
      // strict + số JSON ép chuỗi, tier1 clearableText
      // không key-check; fjCode enum tier1 đã phủ giữ code).
      // dot-2835 review150: Yhzh số tài khoản ngân hàng +
      // Yzbm mã bưu chính nhà cung cấp cũng fk (trước
      // 'text' 2/2 spec, tier1 tùy chọn không key-check;
      // Khyh tên ngân hàng khoảng trắng hợp lệ giữ text).
      if (kind === 'fk' && trimmed !== '' && isBadKeyText(trimmed)) {
        return null;
      }
      return { comparable: trimmed, output: trimmed };
    }
    if (
      kind === 'code' &&
      typeof value === 'number' &&
      // dot-2656 review119: enum/mã số thập phân/mũ (0.5,
      // 1e21 -> '1e+21') ép chuỗi là mã không thể hợp lệ.
      Number.isSafeInteger(value)
    ) {
      return { comparable: String(value), output: String(value) };
    }
    if (
      kind === 'idText' &&
      typeof value === 'number' &&
      Number.isInteger(value) &&
      value > 0 &&
      value <= 2147483647
    ) {
      return { comparable: String(value), output: String(value) };
    }
    return null;
  }
  if (kind === 'boolcode' || kind === 'langcode') {
    // Gender: bool hoặc chuỗi true/false; LanguageType thêm
    // 'en' (tier1 staff/user-submit). Rỗng giữ nguyên cho
    // tier1 (Gender chặn, LanguageType bỏ). dot-2656
    // review119: chuỗi lạ ('yes'/'2', Gender cả 'en') trước
    // đây qua strict, chỉ tier1 chặn — fail-closed tại đây.
    if (typeof value === 'boolean') {
      return { comparable: String(value), output: value };
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      const lower = trimmed.toLowerCase();
      const allowed =
        lower === '' ||
        lower === 'true' ||
        lower === 'false' ||
        (kind === 'langcode' && lower === 'en');
      if (!allowed) return null;
      return { comparable: lower, output: trimmed };
    }
    return null;
  }
  if (kind === 'clearableInt' && (value === null || (typeof value === 'string' && value.trim() === ''))) {
    return { comparable: '', output: null };
  }
  if (typeof value === 'string' && value.trim() === '') {
    // Số bắt buộc explicit rỗng tier1 chặn cả khi sửa, không
    // prune thành vắng mặt giữ overlay cũ.
    return kind === 'posInt' || kind === 'decimalRequired'
      ? null
      : 'absent';
  }
  if (kind === 'int' || kind === 'posInt' || kind === 'clearableInt') {
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (
      !Number.isInteger(parsed) ||
      parsed < -2147483648 ||
      parsed > 2147483647 ||
      // dot-2653 review118: posInt (hệ số chuyển đổi thuốc,
      // tier1 posInt required) 0/âm là rule không thể hợp lệ,
      // fail-closed ngay strict thay vì chờ tier1.
      (kind === 'posInt' && parsed <= 0)
    ) {
      return null;
    }
    return { comparable: String(parsed), output: parsed };
  }
  if (kind === 'decimal' || kind === 'decimalRequired') {
    const text =
      typeof value === 'number'
        ? String(value)
        : typeof value === 'string'
          ? value.trim()
          : '';
    const parsed =
      typeof value === 'number'
        ? value
        : /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(text)
          ? Number(text)
          : Number.NaN;
    if (!Number.isFinite(parsed) || !isDecimalText29(text)) return null;
    const canonical = canonicalDecimalText(text);
    return { comparable: canonical, output: canonical };
  }
  // flag: một alias giữ nguyên dạng UI, so nghĩa bật/tắt.
  const on =
    typeof value === 'boolean'
      ? value
      : value === 1
        ? true
        : value === 0
          ? false
          : typeof value === 'string' &&
              FLAG_ON.has(value.trim().toLowerCase())
            ? true
            : typeof value === 'string' &&
                FLAG_OFF.has(value.trim().toLowerCase())
              ? false
              : null;
  if (on === null) return null;
  return {
    comparable: on ? '1' : '0',
    output: typeof value === 'string' ? value.trim() : value,
  };
}

function normalizeTop(kind: TopKind, value: unknown): Normalized {
  if (kind === 'text' || kind === 'fk') return normalizeField(kind, value);
  if (kind === 'flagStrict') {
    // asLoginUser rỗng tier1 chặn (không phải vắng mặt).
    if (typeof value === 'string' && value.trim() === '') return null;
    return normalizeField('flag', value);
  }
  if (kind === 'csv' || kind === 'csvText') {
    // permissionIds/dutyList: csv hoặc mảng chuỗi/số -> csv
    // trim/bỏ rỗng/trùng giữ thứ tự như tier1; '' giữ ''
    // (xóa hết liên kết/quyền chủ đích như UI gốc).
    const parts: string[] = [];
    if (typeof value === 'string') {
      parts.push(...value.split(','));
    } else if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === 'string') parts.push(item);
        else if (
          kind === 'csv' &&
          typeof item === 'number' &&
          // dot-2665 review122: id số thập phân/mũ (1.5/1e21)
          // ép chuỗi là FK không thể tồn tại như code dot-2656.
          Number.isSafeInteger(item)
        ) {
          parts.push(String(item));
        } else return null;
      }
    } else {
      return null;
    }
    const out: string[] = [];
    const seenLower = new Set<string>();
    for (const raw of parts) {
      const code = raw.trim();
      // dot-2665 review122: phần tử permissionIds/dutyList
      // trắng nội bộ/zero-width/'&nbsp;' là FK rác (tier1
      // role/staff chỉ trim/dedupe, không kiểm dạng mã).
      if (code && isBadKeyText(code)) return null;
      // dot-2675 review124: trùng khác hoa/thường là cùng
      // một FK dưới SQL collation CI, dedupe giữ đầu như
      // trùng đúng tên cũ thay vì gửi hai phần tử.
      if (code && !seenLower.has(code.toLowerCase())) {
        seenLower.add(code.toLowerCase());
        out.push(code);
      }
    }
    const csv = out.join(',');
    return { comparable: csv, output: csv };
  }
  // codeList p/yfbmList: mảng mã không trắng/trùng như tier1,
  // false gốc = không ủy quyền giữ cho tier1 bỏ.
  if (value === false) return { comparable: 'false', output: false };
  if (!Array.isArray(value) || value.length > 500) return null;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of value) {
    if (typeof raw !== 'string' || raw.trim() === '') return null;
    const code = raw.trim();
    // dot-2665 review122: mã khoa dược chứa phẩy/trắng/
    // zero-width/'&nbsp;' là FK không thể tồn tại.
    if (isBadKeyText(code)) return null;
    // dot-2675 review124: trùng khác hoa/thường chặn như
    // trùng đúng tên (đồng bộ pharmacy p dot-2668, SQL CI
    // coi là một khoa dược).
    if (seen.has(code.toLowerCase())) return null;
    seen.add(code.toLowerCase());
    out.push(code);
  }
  return { comparable: out.join(','), output: out };
}

function hasSecretValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  return typeof value !== 'string' || value.trim() !== '';
}

/** Chuẩn hóa entity về allowlist; lỗi tiếng Việt khi lệch. */
function normalizeEntity(
  spec: ActionSpec,
  entity: Record<string, unknown>,
  editKey: string | null,
  hasTopReal: boolean,
): Record<string, unknown> | string {
  const recordError = `Bản ghi ${spec.record} không hợp lệ`;
  const out: Record<string, unknown> = {};
  let realFields = 0;

  // dot-2656 review119: alias padded/fullwidth của field/
  // id/audit/identity trong entity chặn thay vì cắt lặng.
  if (
    hasAliasKey(
      entity,
      new Set([
        ...spec.fields.map(([name]) => name.toLowerCase()),
        spec.idField.toLowerCase(),
        'id',
        ...CUT_FIELDS,
        ...(spec.blockFields ?? []),
        ...(spec.blockSecretFields ?? []),
      ]),
    )
  ) {
    return recordError;
  }

  for (const key of Object.keys(entity)) {
    const lower = key.toLowerCase();
    if (spec.blockFields?.includes(lower)) {
      return spec.blockMessage ?? `Trường dữ liệu ${spec.record} không hợp lệ`;
    }
    if (
      spec.blockSecretFields?.includes(lower) &&
      hasSecretValue(entity[key])
    ) {
      return spec.blockMessage ?? recordError;
    }
  }

  if (spec.strictUnknown) {
    const allowed = new Set([
      ...spec.fields.map(([name]) => name.toLowerCase()),
      spec.idField.toLowerCase(),
      'id',
    ]);
    for (const key of Object.keys(entity)) {
      const lower = key.toLowerCase();
      if (!allowed.has(lower) && !CUT_FIELDS.has(lower)) {
        return `Trường dữ liệu ${spec.record} không hợp lệ`;
      }
    }
  }

  for (const [name, kind, label] of spec.fields) {
    const keys = matchingKeys(entity, name.toLowerCase());
    if (keys.length === 0) continue;
    let merged: { comparable: string; output: unknown } | null = null;
    let absent = false;
    for (const key of keys) {
      const normalized = normalizeField(kind, entity[key]);
      if (normalized === null) return `Trường ${label} không hợp lệ`;
      if (normalized === 'absent') {
        absent = true;
        continue;
      }
      // Text rỗng cạnh giá trị thật cũng là mơ hồ thứ tự khóa
      // ở Ent (comparable '' lệch giá trị thật) nên chặn ở
      // nhánh lệch dưới; rỗng toàn bộ giữ '' cho tier1.
      if (merged !== null && merged.comparable !== normalized.comparable) {
        return `Trường ${label} không hợp lệ`;
      }
      if (merged === null) merged = normalized;
    }
    if (absent && merged !== null) return `Trường ${label} không hợp lệ`;
    if (
      merged !== null &&
      spec.selfParentField?.toLowerCase() === name.toLowerCase() &&
      merged.comparable !== ''
    ) {
      // dot-2650 review117: tự-làm-cha khác hoa/thường vẫn là
      // chính bản ghi dưới SQL collation CI (tiền lệ Project
      // sjkmdm dot-2505) nên so không phân biệt hoa/thường;
      // họ intKey (ChargeCategory dlId nguyên dương) ParentId
      // âm/không phải nguyên dương int32 là FK không thể tồn
      // tại, fail-closed ngay strict thay vì chờ tier1.
      const impossibleIntFk =
        spec.intKey &&
        !(
          /^\+?\d+$/.test(merged.comparable) &&
          Number(merged.comparable) <= 2147483647
        );
      if (
        impossibleIntFk ||
        // dot-2656 review119: ParentId whitespace/phẩy/
        // control/zero-width/'&nbsp;' là FK rác mọi họ cây.
        isBadKeyText(merged.comparable) ||
        (editKey !== null &&
          merged.comparable.toLowerCase() === editKey.toLowerCase())
      ) {
        return `Trường ${label} không hợp lệ`;
      }
    }
    if (merged !== null) {
      // Nhiều alias gộp về tên chuẩn, giữ dạng giá trị đầu
      // như mergeAliases tier1 đã khóa (zt true + ZT '1' -> true).
      out[keys.length === 1 ? keys[0] : name] = merged.output;
      realFields += 1;
    }
  }

  // entity-id (idField + Id/id generic) chỉ đi kèm sửa và phải
  // khớp khóa sửa; tạo mới kèm id là client tự chọn khóa chính.
  const idLowers = new Set([spec.idField.toLowerCase(), 'id']);
  let entityId: string | null = null;
  let entityIdKey = spec.idField;
  let entityIdCount = 0;
  for (const lower of idLowers) {
    for (const key of matchingKeys(entity, lower)) {
      const normalized = normalizeKey(entity[key], spec.intKey);
      if (
        normalized === null ||
        normalized === undefined ||
        editKey === null ||
        normalized !== editKey
      ) {
        return recordError;
      }
      entityId = normalized;
      entityIdKey = key;
      entityIdCount += 1;
    }
  }
  if (entityId !== null) {
    out[entityIdCount === 1 ? entityIdKey : spec.idField] = spec.intKey
      ? Number(entityId)
      : entityId;
  }

  // Sửa chỉ kèm audit/identity/field lạ (bị cắt hết) là ghi
  // chạm audit thành công giả nên chặn; sửa chỉ entity-id/
  // rỗng giữ overlay cũ là hành vi tier1 đã khóa từng họ, và
  // sửa kèm top-level thật (permissionIds rỗng xóa quyền,
  // dutyList) là ghi thật dù entity không field form.
  const allowedLowers = new Set([
    ...spec.fields.map(([name]) => name.toLowerCase()),
    spec.idField.toLowerCase(),
    'id',
  ]);
  const hadCutField = Object.keys(entity).some(
    (k) => !allowedLowers.has(k.toLowerCase()),
  );
  if (editKey !== null && realFields === 0 && hadCutField && !hasTopReal) {
    return 'Vui lòng nhập ít nhất một trường trước khi lưu';
  }
  return out;
}

export function validateCoreSubmitStrict(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const spec = SPECS[action];
  if (!spec) return null;
  const recordError = `Bản ghi ${spec.record} không hợp lệ`;

  // dot-2656 review119: alias padded/fullwidth của khóa sửa/
  // entity/top-field/audit/identity chặn thay vì cắt lặng
  // (sửa thành tạo mới).
  if (
    hasAliasKey(
      payload,
      new Set([
        ...spec.keyNames.map((k) => k.toLowerCase()),
        'id',
        'entity',
        ...(spec.topFields ?? []).map(([name]) => name.toLowerCase()),
        ...CUT_FIELDS,
        ...(spec.blockFields ?? []),
        ...(spec.blockSecretFields ?? []),
        'logonentity',
        'userlogonentity',
      ]),
    )
  ) {
    return recordError;
  }

  for (const key of Object.keys(payload)) {
    const lower = key.toLowerCase();
    if (spec.blockFields?.includes(lower)) {
      return spec.blockMessage ?? `Trường dữ liệu ${spec.record} không hợp lệ`;
    }
    if (
      spec.blockSecretFields?.includes(lower) &&
      hasSecretValue(payload[key])
    ) {
      return spec.blockMessage ?? recordError;
    }
  }

  // Khóa sửa mọi hoa/thường phải cùng một giá trị; khóa rỗng
  // cạnh khóa thật là mơ hồ ưu tiên lặng lẽ nên chặn, rỗng toàn
  // bộ = tạo mới như tier1. 'id' ngoài keyNames gốc chỉ được
  // khớp khóa sửa, không tự nó thành khóa sửa (ủy quyền/phục
  // hồi API không nhận id đơn độc).
  let editKey: string | null = null;
  let editKeyName = 'keyValue';
  let editKeyCount = 0;
  let editKeyEmpty = false;
  let editKeyOutput: unknown = null;
  let emptyKeyName: string | null = null;
  for (const keyName of spec.keyNames) {
    for (const key of matchingKeys(payload, keyName.toLowerCase())) {
      const normalized = normalizeKey(payload[key], spec.intKey);
      if (normalized === undefined) return recordError;
      if (normalized === null) {
        editKeyEmpty = true;
        emptyKeyName = key;
        continue;
      }
      if (editKey !== null && editKey !== normalized) return recordError;
      editKey = normalized;
      editKeyName = key;
      editKeyOutput =
        typeof payload[key] === 'string'
          ? (payload[key] as string).trim()
          : payload[key];
      editKeyCount += 1;
    }
  }
  if (editKeyEmpty && editKey !== null) return recordError;
  if (!spec.keyNames.some((k) => k.toLowerCase() === 'id')) {
    for (const key of matchingKeys(payload, 'id')) {
      const normalized = normalizeKey(payload[key], spec.intKey);
      if (
        normalized === undefined ||
        (normalized !== null && normalized !== editKey)
      ) {
        return recordError;
      }
    }
  }
  if (editKeyCount > 1) editKeyName = 'keyValue';

  // Top-level nghiệp vụ gốc: alias mọi hoa/thường phải khớp
  // giá trị đã chuẩn hóa, gộp về tên chuẩn như UI gửi.
  const topOut: Record<string, unknown> = {};
  for (const [name, kind, label] of spec.topFields ?? []) {
    const keys = matchingKeys(payload, name.toLowerCase());
    if (keys.length === 0) continue;
    let merged: { comparable: string; output: unknown } | null = null;
    for (const key of keys) {
      const normalized = normalizeTop(kind, payload[key]);
      if (normalized === null || normalized === 'absent') {
        return `Trường ${label} không hợp lệ`;
      }
      if (merged !== null && merged.comparable !== normalized.comparable) {
        return `Trường ${label} không hợp lệ`;
      }
      if (merged === null) merged = normalized;
    }
    if (merged !== null) topOut[name] = merged.output;
  }
  const hasTopReal = Object.keys(topOut).length > 0;

  // logOnEntity hiệu lực ưu tiên userLogOnEntity như API/tier1:
  // container alias trùng có mật khẩu chặn, rỗng bỏ; chỉ giữ
  // UserPassword nguyên văn không trim, field lạ trong
  // container cắt như tier1, tier1 quyết tạo/sửa phía sau.
  let logOnOut: Record<string, unknown> | null = null;
  if (spec.nestedLogOn) {
    const containers: string[] = [];
    for (const name of ['logonentity', 'userlogonentity']) {
      containers.push(...matchingKeys(payload, name));
    }
    for (const [index, containerKey] of containers.entries()) {
      const raw = payload[containerKey];
      if (!isPlainRecord(raw)) return 'Vui lòng nhập mật khẩu ban đầu';
      // dot-2656 review119: ' UserPassword' padded bị cắt
      // lặng thành không mật khẩu — chặn như alias khóa.
      if (
        hasAliasKey(
          raw,
          new Set(['userpassword', ...(spec.blockSecretFields ?? [])]),
        )
      ) {
        return recordError;
      }
      if (index > 0) {
        const aliasHasPassword = Object.keys(raw).some(
          (inner) =>
            spec.blockSecretFields?.includes(inner.toLowerCase()) &&
            hasSecretValue(raw[inner]),
        );
        if (aliasHasPassword) return spec.blockMessage ?? recordError;
        continue;
      }
      logOnOut = {};
      let password: string | null = null;
      for (const key of matchingKeys(raw, 'userpassword')) {
        const value = raw[key];
        if (typeof value !== 'string') {
          return 'Vui lòng nhập mật khẩu ban đầu';
        }
        if (password !== null && password !== value) return recordError;
        password = value;
      }
      if (password !== null) logOnOut.UserPassword = password;
    }
  }

  if (spec.strictUnknown) {
    const allowedTop = new Set([
      ...spec.keyNames.map((k) => k.toLowerCase()),
      'id',
      'entity',
      ...(spec.topFields ?? []).map(([name]) => name.toLowerCase()),
    ]);
    for (const key of Object.keys(payload)) {
      const lower = key.toLowerCase();
      if (!allowedTop.has(lower) && !CUT_FIELDS.has(lower)) {
        return `Trường dữ liệu ${spec.record} không hợp lệ`;
      }
    }
  }

  // entity mọi hoa/thường phải là object và khớp nhau sau
  // chuẩn hóa; vắng/list/phẳng không thay entity được.
  const entityKeys = matchingKeys(payload, 'entity');
  if (spec.strictUnknown && entityKeys.length > 1) return recordError;
  if (spec.exactEntityKey && entityKeys.some((k) => k !== 'entity')) {
    return recordError;
  }
  if (entityKeys.length === 0) {
    return `Vui lòng nhập ${spec.fields[0][2]}`;
  }
  const flagLowers = new Set(
    spec.fields
      .filter(([, kind]) => kind === 'flag')
      .map(([name]) => name.toLowerCase()),
  );
  const boolcodeLowers = new Set(
    spec.fields
      .filter(([, kind]) => kind === 'boolcode' || kind === 'langcode')
      .map(([name]) => name.toLowerCase()),
  );
  let entity: Record<string, unknown> | null = null;
  for (const key of entityKeys) {
    const raw = payload[key];
    if (!isPlainRecord(raw)) return recordError;
    const normalized = normalizeEntity(
      spec,
      raw,
      editKey,
      hasTopReal || logOnOut !== null,
    );
    if (typeof normalized === 'string') return normalized;
    if (entity !== null) {
      const semantic = (e: Record<string, unknown>) => {
        const copy: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(e)) {
          const lower = k.toLowerCase();
          copy[lower] = flagLowers.has(lower)
            ? v === true ||
              v === 1 ||
              (typeof v === 'string' &&
                FLAG_ON.has(v.trim().toLowerCase()))
              ? '1'
              : '0'
            : boolcodeLowers.has(lower)
              ? String(v).toLowerCase()
              : String(v);
        }
        return copy;
      };
      if (
        JSON.stringify(semantic(entity)) !==
        JSON.stringify(semantic(normalized))
      ) {
        return recordError;
      }
    } else {
      entity = normalized;
    }
  }
  if (entity === null) return `Vui lòng nhập ${spec.fields[0][2]}`;

  const orgScope = payload.orgScope === '*' ? '*' : undefined;
  for (const key of Object.keys(payload)) delete payload[key];
  if (editKey !== null) {
    payload[editKeyName] =
      editKeyCount > 1
        ? spec.intKey
          ? Number(editKey)
          : editKey
        : editKeyOutput;
  } else if (emptyKeyName !== null) {
    payload[emptyKeyName] = '';
  }
  Object.assign(payload, topOut);
  if (logOnOut !== null) payload.logOnEntity = logOnOut;
  payload.entity = entity;
  if (orgScope) payload.orgScope = orgScope;
  return null;
}
