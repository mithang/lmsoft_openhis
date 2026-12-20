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
 * nguoi-dung được giữ qua tham số `keep` khi strip (dot-1376 mở strip
 * sang LIS/PACS, danh mục, census, đăng ký khám, menu node, users). Strip chỉ ở response — field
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
  'yljgdm',
  // dot-1465: cặp tên/mã cơ sở backend điền từ cấu hình server
  // (yljgmc + YBJBJG_BM/YBJBJG_MC trong DRGDIPDTO, dot-1458) — cùng
  // nhóm kỹ thuật/tổ chức với yljgdm, không cột hiển thị nào dùng.
  // Không strip tên bệnh viện dạng generic: nội dung hiển thị hợp lệ
  // khi phiếu nhiệt độ gốc (header tên bệnh viện) được chuyển đổi.
  'yljgmc',
  'ybjbjg_bm',
  'ybjbjg_mc',
  // creatorCode/lastModifierCode KHÔNG strip: cột hiển thị workspace
  // tu-van-dinh-duong (dot-1336 expectedCols) — consumer tường minh.
  // Bí mật/token không bao giờ là cột nghiệp vụ (users passthrough chỉ
  // xóa đúng-case userPassword/userSecretkey trước dot-1376)
  'token',
  'access_token',
  'accesstoken',
  'password',
  'userpassword',
  'pwd',
  'secretkey',
  'usersecretkey',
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
  // Biến thể có tiền tố BN/BHYT trong VO LIS + hồ sơ trung tâm (dot-1376:
  // HisPatientInfo.BRSFZH lọt payload /api/lis-pacs/his-patient-info)
  'brsfzh',
  'sbkh',
  'ylzh',
  // Liên hệ cá nhân trong payload ngoài slice (SysStaffEntity:
  // MobilePhone/Email/WeChat; lxrdh theo đề xuất scan §10.1)
  'lxrdh',
  'mobilephone',
  'email',
  'wechat',
  // Liên hệ/địa chỉ biến thể tiền tố (dot-1376: BRLXDH/BRTXDZ bệnh nhân,
  // RYLXDH nhân viên, KSLXDH khoa, mobile LIS — không cột hiển thị nào dùng)
  'brlxdh',
  'rylxdh',
  'kslxdh',
  'mobile',
  'brtxdz',
  'lxrdz',
  'gzdwjdz',
  'address',
  // ID nội bộ không consumer FE thật (dot-1392 rà từng trường payload):
  // BRID his-patient-info (cột/rowKey là BRBH), patid/ScheduId dang-ky-kham
  // + workspace hàng đợi/hội chẩn (chỉ hiện generic, không rowKey/edit/link;
  // rowKey đăng ký là ghnm), pbId hàng đợi, parentId khoa/dinh dưỡng
  // (menu giữ qua keep — groupMenuByWorkspace), staffId chức vụ (rowKey
  // staffGh+dutyCode), mzId dân tộc (rowKey mzCode), yfId cách dùng thuốc
  // (rowKey/copy yfCode). Strip chỉ response: field ghi brId/cfId/yzId/
  // gmxxId/yyId/jzId trong cis-write + tìm keyword server-side giữ nguyên.
  // KHÔNG strip ID có consumer: id/Id (rowKey khoa/menu/users, Mã bệnh
  // nhân nội trú, Mã người dùng), jzId (hiện + key 360), cfId/yzId/gmxxId/
  // yyId (mã nhập form ghi), gjId/bqId/ghnm (rowKey/key), userId (danh
  // tính phiên của chính người dùng ở auth login/session).
  'brid',
  'patid',
  'scheduid',
  'pbid',
  'parentid',
  'staffid',
  'mzid',
  'yfid',
  // Khóa kỹ thuật không bao giờ là cột nghiệp vụ (như dot-531 phía request)
  '__proto__',
]);

/**
 * dot-1465 — param cấu hình server backend tự điền (Bind CIS.API
 * dot-1416/1421 ghi đè giá trị client): mã/tên bệnh viện từ cấu hình
 * + cờ liên kết OR. BFF không forward các khóa này từ client xuống
 * backend (write đã pick allowlist dot-1406; invoke strip tại đây).
 * Tên khóa lowercase, so khớp không phân biệt hoa/thường.
 */
export const CIS_SERVER_CONFIG_ARG_FIELDS: ReadonlySet<string> = new Set([
  'hospitalcode',
  'hospitalname',
  'organizecodesd',
  'conflinktoor',
]);

/** Bỏ param cấu hình server khỏi args client; không mutate input.
 * dot-1690: strip đệ quy mọi cấp object/mảng — trước đây chỉ
 * top-level nên {pagination:{hospitalCode}} / {items:[{confLinkToOr}]}
 * vẫn lọt xuống binder DTO lồng của backend; khóa nguy hiểm
 * __proto__/constructor/prototype cũng bỏ (gán out['__proto__']
 * từng đổi prototype object args thay vì thành khóa dữ liệu). */
export function stripServerConfigArgs(
  args: Record<string, unknown>,
): Record<string, unknown> {
  const stripValue = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(stripValue);
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        // dot-1607: khóa đệm ' hospitalname ' cũng là param cấu hình server.
        const key = k.trim().toLowerCase();
        if (CIS_SERVER_CONFIG_ARG_FIELDS.has(key)) continue;
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        out[k] = stripValue(v);
      }
      return out;
    }
    return value;
  };
  return stripValue(args) as Record<string, unknown>;
}

/** Tên cột có thuộc denylist không — không phân biệt hoa/thường. */
export function isCisSensitiveField(name: string): boolean {
  // dot-1607: tên cột đệm ' zjh ' vẫn thuộc denylist.
  return CIS_SENSITIVE_FIELDS.has(name.trim().toLowerCase());
}

/**
 * Bỏ đệ quy mọi khóa denylist (mọi cấp object + mảng, không phân biệt
 * hoa/thường) khỏi dữ liệu response. Không mutate input; giá trị
 * nguyên thủy/null giữ nguyên; thứ tự khóa còn lại giữ nguyên.
 */
export function stripCisSensitive<T>(data: T, keep?: ReadonlySet<string>): T {
  if (Array.isArray(data)) return data.map((d) => stripCisSensitive(d, keep)) as T;
  if (data && typeof data === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      // `keep` (lowercase) = consumer nghiệp vụ tường minh, vd cột Tổ chức
      // khoa-phong / organizeId+topOrganizeId nguoi-dung (dot-1376).
      if (isCisSensitiveField(k) && !keep?.has(k.trim().toLowerCase())) continue;
      out[k] = stripCisSensitive(v, keep);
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
  // dot-1662: cột chỉ xuất hiện ở dòng sau từng bị ẩn im lặng;
  // dòng null/sai kiểu và max âm/NaN từng vỡ/cắt sai cột.
  const limit = Number.isFinite(max)
    ? Math.min(Math.max(0, Math.trunc(max)), 100)
    : 10;
  if (limit === 0) return [];
  const columns: string[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    for (const key of Object.keys(row)) {
      if (isCisSensitiveField(key) || columns.includes(key)) continue;
      columns.push(key);
      if (columns.length >= limit) return columns;
    }
  }
  return columns;
}
