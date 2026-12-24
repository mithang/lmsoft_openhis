/**
 * dot-2482 review vòng 61 slice 3 (A207 Staff/ExcelExportChooseColumns
 * + X-13): Views/Staff/Index.cshtml gridDrugsInfoData colModel xuất
 * 16 cột dưới đây (nhãn/Name/width gốc, sj1/sj2 là CreateTime/
 * LastModifyTime đổi tên trong StaffExport), ExcelExportChooseColumns
 * .cshtml checkbox chưa tích + Chọn tất cả + Bao gồm điều kiện lọc,
 * chưa chọn -> "Vui lòng chọn cột xuất"; Export() gửi keyword
 * txt_keyword, isContainFilter, colStanWidth=70, cols JSON cookie.
 * StaffController.OutpatientExport + HOSP.API Staff_OutpatientExport
 * chỉ chặn cols rỗng: cột Name lạ thành cột trống trong .xls, Heading/
 * Width tùy ý, trùng cột, colStanWidth<=0 tự về 70, isContainFilter/
 * keyword lệch dạng ToString lặng lẽ. UI Next cũ chỉ 9 cột sai nhãn/
 * width/thứ tự + tích sẵn hết. BFF ép đúng tập cột gốc phía server:
 * cols mảng không rỗng, mỗi phần tử đúng {Heading,Name,Width} khớp
 * canonical, không trùng; keyword nếu có là chuỗi (trim tại chỗ),
 * colStanWidth nếu có đúng 70 như Export() gốc, isContainFilter nếu
 * có là bool. Khóa trùng khác hoa/thường giá trị lệch chặn mơ hồ
 * (ExtraToken API không phân biệt hoa/thường), chuẩn hóa về khóa
 * canonical. Hàm sửa payload đã sanitize, trả lỗi Việt hoặc null.
 */
export const STAFF_EXPORT_COLS = [
  { Heading: 'Mã nhân viên', Name: 'gh', Width: 80 },
  { Heading: 'Họ tên', Name: 'Name', Width: 60 },
  { Heading: 'Giới tính', Name: 'Gender', Width: 60 },
  { Heading: 'Chức danh', Name: 'zc', Width: 75 },
  { Heading: 'Loại phục hồi chức năng', Name: 'kflb', Width: 155 },
  { Heading: 'Điện thoại', Name: 'MobilePhone', Width: 80 },
  { Heading: 'Mã bác sĩ quốc gia', Name: 'gjybdm', Width: 150 },
  { Heading: 'Vị trí nhân viên', Name: 'staffNames', Width: 100 },
  { Heading: 'Tên cơ sở', Name: 'OrganizeName', Width: 150 },
  { Heading: 'Tên khoa', Name: 'DepartmentName', Width: 150 },
  { Heading: 'Ghi chú', Name: 'Description', Width: 200 },
  { Heading: 'Hiệu lực', Name: 'zt', Width: 60 },
  { Heading: 'Người tạo', Name: 'CreatorCode', Width: 60 },
  { Heading: 'Thời gian tạo', Name: 'sj1', Width: 80 },
  { Heading: 'Sửa cuối', Name: 'LastModifierCode', Width: 60 },
  { Heading: 'Thời gian sửa cuối', Name: 'sj2', Width: 120 },
] as const;

const COL_BY_NAME: ReadonlyMap<string, (typeof STAFF_EXPORT_COLS)[number]> =
  new Map(STAFF_EXPORT_COLS.map((c) => [c.Name, c]));

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Gom khóa trùng khác hoa/thường về canonical; lệch giá trị -> false. */
function canonicalizeKey(
  payload: Record<string, unknown>,
  canonical: string,
): boolean {
  const keys = Object.keys(payload).filter(
    (k) => k.toLowerCase() === canonical.toLowerCase(),
  );
  if (keys.length <= 1) {
    if (keys.length === 1 && keys[0] !== canonical) {
      payload[canonical] = payload[keys[0]];
      delete payload[keys[0]];
    }
    return true;
  }
  const first = JSON.stringify(payload[keys[0]]);
  if (keys.some((k) => JSON.stringify(payload[k]) !== first)) return false;
  payload[canonical] = payload[keys[0]];
  for (const k of keys) if (k !== canonical) delete payload[k];
  return true;
}

export function validateStaffExport(
  payload: Record<string, unknown>,
): string | null {
  for (const key of ['cols', 'keyword', 'colStanWidth', 'isContainFilter']) {
    if (!canonicalizeKey(payload, key)) {
      return 'Cột xuất nhân viên không hợp lệ';
    }
  }

  if ('keyword' in payload) {
    if (typeof payload.keyword !== 'string') {
      return 'Từ khóa xuất nhân viên không hợp lệ';
    }
    payload.keyword = payload.keyword.trim();
  }
  if ('colStanWidth' in payload && payload.colStanWidth !== 70) {
    return 'Chiều rộng cột chuẩn xuất nhân viên không hợp lệ';
  }
  if (
    'isContainFilter' in payload &&
    typeof payload.isContainFilter !== 'boolean'
  ) {
    return 'Cờ bao gồm điều kiện lọc không hợp lệ';
  }

  const cols = payload.cols;
  if (!Array.isArray(cols) || cols.length === 0) {
    return 'Vui lòng chọn cột xuất';
  }
  const seen = new Set<string>();
  for (const col of cols) {
    if (!isPlainRecord(col)) return 'Cột xuất nhân viên không hợp lệ';
    const keys = Object.keys(col).sort();
    if (keys.join(',') !== 'Heading,Name,Width') {
      return 'Cột xuất nhân viên không hợp lệ';
    }
    const canonical =
      typeof col.Name === 'string' ? COL_BY_NAME.get(col.Name) : undefined;
    if (
      !canonical ||
      col.Heading !== canonical.Heading ||
      col.Width !== canonical.Width ||
      seen.has(canonical.Name)
    ) {
      return 'Cột xuất nhân viên không hợp lệ';
    }
    seen.add(canonical.Name);
  }
  return null;
}
