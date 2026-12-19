/**
 * dot-1681: query BFF trước đây chỉ `sp.get(...)` từng khóa đã biết —
 * khóa trùng bị lấy giá trị đầu (nguoi-dung qua Object.fromEntries lại
 * lấy giá trị cuối) và khóa lạ/gõ sai (vd `brbzz=2`, `ksrqq=...`,
 * `organizeId=...`) bị bỏ qua im lặng rồi rơi về mặc định như đã lọc
 * đúng điều kiện người gọi chọn; DELETE hang-muc `?id=9&id=100` xóa
 * hạng mục 9. Client thật chỉ gửi đúng các khóa trong schema từng
 * route (ManageBrowse/client dựng URLSearchParams từ field đã khai);
 * nay khóa trùng hoặc ngoài allowlist là 400, payload hợp lệ và mặc
 * định khi vắng param giữ nguyên.
 */
export function hasInvalidQueryParams(
  sp: URLSearchParams,
  allowed: readonly string[],
): boolean {
  const seen = new Set<string>();
  for (const key of sp.keys()) {
    if (!allowed.includes(key) || seen.has(key)) return true;
    seen.add(key);
  }
  return false;
}
