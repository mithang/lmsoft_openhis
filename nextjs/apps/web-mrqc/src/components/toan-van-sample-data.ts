/**
 * MRQC vòng 22 S2 — dấu dữ liệu mẫu trong toàn văn hồ sơ.
 *
 * Dữ liệu mẫu seed được phép nhập với dấu ZZFAKE rõ ràng, dữ liệu
 * thật chỉ nhập khi lên production (phép user 2026-12-26). Màn toàn
 * văn vì vậy phải gắn nhãn dữ liệu mẫu mỗi khi nội dung/meta/tham số
 * chứa dấu này, không trình bày dữ liệu mẫu như hồ sơ bệnh nhân thật
 * — trên màn hình lẫn bản in.
 */

export const SAMPLE_DATA_LABEL =
  'Dữ liệu mẫu (ZZFAKE) — hồ sơ này chứa dữ liệu mẫu phục vụ kiểm thử/demo, ' +
  'không phải hồ sơ bệnh nhân thật và không dùng cho khám, chữa bệnh.';

const MARKER = /zzfake/i;

/** Giải mã entity số (thập phân/thập lục phân) để dấu bị mã hóa vẫn bị bắt. */
function decodeNumericEntities(value: string): string {
  return value.replace(/&#(x[0-9a-f]+|\d+);/gi, (whole, body: string) => {
    const code = body[0].toLowerCase() === 'x' ? parseInt(body.slice(1), 16) : parseInt(body, 10);
    return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

/**
 * Có dấu ZZFAKE trong bất kỳ giá trị nào không. Bắt cả khi dấu bị
 * chẻ bởi thẻ HTML (ZZ<b>FAKE</b>), entity số (ZZ&#70;AKE) hoặc ký
 * tự zero-width; giá trị riêng lẻ 'ZZ'/'FAKE' ở hai trường khác nhau
 * không bị ghép oan. Thà gắn nhãn thừa khi dấu nằm trong thuộc tính
 * HTML không hiển thị còn hơn trình bày dữ liệu mẫu như thật.
 */
export function containsSampleDataMarker(
  ...values: Array<string | null | undefined>
): boolean {
  return values.some((value) => {
    if (!value) return false;
    if (MARKER.test(value)) return true;
    const visible = decodeNumericEntities(value)
      .replace(/<[^>]*>/g, '')
      .replace(/[\u200b-\u200d\ufeff]/g, '');
    return MARKER.test(visible);
  });
}
