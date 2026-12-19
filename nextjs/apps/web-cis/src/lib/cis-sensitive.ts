/**
 * dot-1336 — strip cột nhạy cảm/kỹ thuật khỏi dữ liệu CIS trả browser.
 *
 * Bối cảnh (preferred-scan-other-portals.md §2, kiểm độc lập VO):
 * `CisWorkspace` render `Object.keys(rows[0]).slice(0, 10)` không lọc và
 * BFF `/api/cis/invoke` trả nguyên `data`, nên 12 workspace lộ cột nhạy
 * cảm/kỹ thuật ngay trong 10 cột đầu (vd `he-thong` SysStaffEntity:
 * OrganizeId/TopOrganizeId/zjh nhân viên; `don-thuoc-dien-tu`
 * ElectronicPrescriptionVO: zjh bệnh nhân; `bao-cao` ReportConfigVO:
 * OrganizeId/AppId/RptHost/RptUrl). Serializer CIS.API (Newtonsoft,
 * không ContractResolver) giữ PascalCase + thứ tự khai báo VO nên các
 * cột trên chắc chắn nằm trong slice, và toàn bộ payload (kể cả ngoài
 * slice: MobilePhone/Email/WeChat, zjh ở ClinicApplyInfoVO prop 12)
 * đều về browser.
 *
 * Sửa ở cơ chế, 2 tầng dùng chung 1 denylist (file thuần, client-safe):
 * - BFF: `invokeCis` (cis-api.ts) strip đệ quy response trước khi trả —
 *   phủ invoke/encounter/patients/write (kể cả JSON kết quả ghi mà
 *   CisWriteForm in nguyên văn).
 * - FE: `cisWorkspaceColumns` lọc denylist trước `slice(0, 10)` —
 *   phòng thủ chiều sâu nếu payload còn sót, đồng thời cột nghiệp vụ
 *   kế tiếp được lấp vào thay cột đã bỏ.
 *
 * KHÔNG strip cột nghiệp vụ hiển thị có chủ đích: `kh` (số thẻ trong
 * danh sách lượt khám — scan §2.2 ghi nhận đúng; riêng treatment-info
 * vẫn strip kh qua publicTreatmentInfo), `account` (danh-muc bác sĩ ra
 * khám), `birth/csrq` (dữ liệu lâm sàng thường quy §2.2). Cột tường
 * minh `organizeId` ở khoa-phong và `organizeId/topOrganizeId` ở
 * nguoi-dung đi đường manage-api/users riêng, không qua invokeCis/
 * CisWorkspace nên không bị ảnh hưởng. Strip chỉ ở response — field
 * nhập `zjh` của form ghi (cis-write.ts) giữ nguyên.
 */
export const CIS_SENSITIVE_FIELDS: ReadonlySet<string> = new Set([
  // Kỹ thuật/tổ chức/cấu hình report server (scan §2.1, §10.1)
  'organizeid',
  'toporganizeid',
  'orgid',
  'appid',
  'rpthost',
  'rpturl',
  // Số giấy tờ/thẻ định danh (mẫu MRMS stripSensitive + certno ở
  // examSearchDTO cùng file ElectronicPrescriptionVO.cs)
  'zjh',
  'sfzh',
  'sfz',
  'sfzhm',
  'cardno',
  'certno',
  'jkkh',
  'healthcardno',
  // Liên hệ cá nhân trong payload ngoài slice (SysStaffEntity:
  // MobilePhone/Email/WeChat; lxrdh theo đề xuất scan §10.1)
  'lxrdh',
  'mobilephone',
  'email',
  'wechat',
  // Khóa kỹ thuật không bao giờ là cột nghiệp vụ (như dot-531 phía request)
  '__proto__',
]);

/** Tên cột có thuộc denylist không — không phân biệt hoa/thường. */
export function isCisSensitiveField(name: string): boolean {
  return CIS_SENSITIVE_FIELDS.has(name.toLowerCase());
}

/**
 * Bỏ đệ quy mọi khóa denylist (mọi cấp object + mảng, không phân biệt
 * hoa/thường) khỏi dữ liệu response. Không mutate input; giá trị
 * nguyên thủy/null giữ nguyên; thứ tự khóa còn lại giữ nguyên.
 */
export function stripCisSensitive<T>(data: T): T {
  if (Array.isArray(data)) return data.map((d) => stripCisSensitive(d)) as T;
  if (data && typeof data === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (isCisSensitiveField(k)) continue;
      out[k] = stripCisSensitive(v);
    }
    return out as T;
  }
  return data;
}

/**
 * Cột hiển thị của CisWorkspace: khóa của dòng đầu, bỏ denylist rồi mới
 * lấy tối đa `max` cột (trước dot-1336 là slice(0, 10) không lọc).
 */
export function cisWorkspaceColumns(
  rows: readonly Record<string, unknown>[] | null | undefined,
  max = 10,
): string[] {
  if (!rows || rows.length === 0) return [];
  return Object.keys(rows[0])
    .filter((c) => !isCisSensitiveField(c))
    .slice(0, max);
}
