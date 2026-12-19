/**
 * dot-1403: nhãn enum cho cột Pat panel (GetPatInfo -> zy_brxxk) thay mã thô.
 * Chỉ map giá trị có bằng chứng gốc .NET; giá trị lạ giữ mã thô kèm ghi chú
 * chưa xác minh (mẫu mzzybzLabel), không bịa nhãn.
 *
 * - zybz: EnumZYBZ mọi bản sao trùng giá trị (OR EnumDB.cs, CIS EnumDBzy.cs,
 *   Sett Enums.cs, Base ClientEnum.cs): Xry=0/Bqz=1/Djz=2/Ycy=3/Zq=7/Wry=9.
 *   Nhãn theo Description ClientEnum (Sett InPatientQuery colModel gốc dùng
 *   $.enum.getDescByValue("EnumZYBZ", cellvalue)); EMR PatInfo formatter thô
 *   hơn (2|3='Ra viện', 1='Đang nằm viện', 7='Chuyển khu', 9='Hủy nhập
 *   viện', còn lại 'Khác') — cùng hệ mã, nhãn enum chi tiết hơn nên dùng enum.
 * - ryfs: hệ mã loại y tế/med_type EnumRYTJ của Sett (Enums.cs) và Base
 *   ClientEnum.cs trùng giá trị: mz=21/jz=24/qtyljg=9925/zwzzzy=23/dbry=9902/
 *   syzy=52/etlb=9904/ndyzy=9907/xsesmzy=9921/jj120=9922 (implicit)/Else=9;
 *   select Sett InPatientQuery sel_ryfs 'Hình thức nhập viện' 21/9925 là
 *   nguồn nhãn cột dot-1365. Nhãn theo Description ClientEnum (bản Sett
 *   dịch thô hơn, cùng nghĩa). KHÔNG map hệ EnumRYTJ EMR/MRMS (1/2/3/4/9,
 *   đường nhập viện trang đầu bệnh án RYTJ) vì chưa chứng minh cột
 *   zy_brxxk.ryfs chứa hệ đó — giá trị 1/2/3/4 hiện mã chưa xác minh.
 *   Provenance còn hở: ryfs vào zy_brxxk qua CIS SavePatInfo từ
 *   InPatientDetailQueryDto.ryfs (Sett API /api/patient/InPatientDetailQuery,
 *   implementation không có trong repo) nên chỉ map tập mã med_type không
 *   trùng hệ nào khác trong repo.
 * - cardtype: EnumCardType Sett (Enums.cs, controller HospiterRes dùng
 *   Newtouch.Sett.Domain): CTK=0/XNK=1/YBJYK=2/ybdzpz=3/sfz=4/XNHJYK=5/
 *   YBfACE=6; colModel gốc CardManagement formatter
 *   $.enum.getDescByValue("EnumCardType", cellvalue). Bản ClientEnum trùng
 *   mã 0-5 (2='Thẻ bảo hiểm xã hội', 4='CMND(BHYT)', không có 6).
 * - cyfs: dot-1418 đã nối dictionary thật (spec residual dot-1403 đóng ở
 *   code, còn residual verify live). Giá trị lấy từ dictionary DB SysItem
 *   Type='cqfs' (CIS OutAreaForm sel_cqfs, từ 20190313 'sửa thành từ điển
 *   có thể bảo trì'; mặc định chọn '2') qua BFF GET /api/dictionary/cqfs ->
 *   BaseAPI GetItemDetailsList theo org session, join Code -> Name ở
 *   `@/lib/cyfs-dictionary`. Option cứng cũ bị comment 1='khỏi bệnh'/
 *   2='tốt chuyển'/3='chuyển viện'/4='Tử vong' KHÔNG hardcode lại (không
 *   seed chứng minh DB hiện hành), EnumCYQK (cyqk, trường khác) không mượn.
 *   Lạ giữ mã chưa xác minh; lỗi tải hiện mã gốc.
 */

function codeOf(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function labelFrom(map: Record<string, string>, value: unknown): string {
  const code = codeOf(value);
  // dot-1424: ô rỗng nhất quán '—' như cột không format (formatCellValue),
  // không 'Chưa có dữ liệu' (chữ đó dành cho trạng thái bảng/panel rỗng).
  if (!code) return '—';
  return map[code] ?? `Mã ${code} (chưa xác minh ý nghĩa)`;
}

const ZYBZ_LABELS: Record<string, string> = {
  '0': 'Nhập viện mới',
  '1': 'Đang ở khu bệnh',
  '2': 'Chờ quyết toán',
  '3': 'Đã xuất viện',
  '7': 'Đang chuyển khu',
  '9': 'Hồ sơ hủy',
};

/** zybz (EnumZYBZ): 0/1/2/3/7/9 -> nhãn enum; khác -> mã gốc chưa xác minh. */
export function zybzLabel(value: unknown): string {
  return labelFrom(ZYBZ_LABELS, value);
}

const RYFS_LABELS: Record<string, string> = {
  '21': 'Nội trú thông thường',
  '24': 'Cấp cứu chuyển nội trú',
  '9925': 'Chuyển vào nội trú',
  '23': 'Chuyển ra ngoài điều trị nội trú',
  '9902': 'Nội trú bệnh hiểm nghèo',
  '52': 'Nội trú sinh sản',
  '9904': 'Nội trú hai bệnh trẻ em',
  '9907': 'Nội trú lao kháng đa thuốc',
  '9921': 'Trẻ sơ sinh nội trú theo mẹ',
  '9922': '120',
  '9': 'Khác',
};

/** ryfs (EnumRYTJ med_type Sett/Base): chỉ tập mã trên; 1/2/3/4 hệ EMR giữ mã. */
export function ryfsLabel(value: unknown): string {
  return labelFrom(RYFS_LABELS, value);
}

const CARDTYPE_LABELS: Record<string, string> = {
  '0': 'Thẻ từ BHYT',
  '1': 'Thẻ ảo',
  '2': 'Thẻ BHXH',
  '3': 'Chứng từ điện tử BHYT',
  '4': 'CMND/CCCD(BHYT)',
  '5': 'Mã sức khỏe',
  '6': 'Quét khuôn mặt',
};

/** cardtype (EnumCardType Sett): 0-6 -> nhãn enum; khác -> mã gốc chưa xác minh. */
export function cardtypeLabel(value: unknown): string {
  return labelFrom(CARDTYPE_LABELS, value);
}
