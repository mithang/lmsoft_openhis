import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3111 residual pilot web-base-hosp, cơ sở V2.2 4f1ae90da:
 * vòng 11 PASS* bảng nhà cung cấp xt_mldz vắng + Sett.API tắt theo
 * lệnh một portal + thông báo thời gian thực chưa chứng minh live,
 * kế hoạch đóng khi production (DDL thật, bật Sett, xác thực hub),
 * khóa sổ pilot 99+1+0 không tuyên bố quá. Quy trình 6 bước:
 * Planning (đối chiếu sổ pilot, dot-3106, mã degrade) → Review
 * (senior tự phê duyệt giữ 99+1+0, ba residual nói thẳng) →
 * Development (chỉ tài liệu + khóa test này) → Testing (khóa này:
 * đếm lại sổ 100 vòng, residual, kế hoạch đóng, tiêu chí đo được;
 * không login, không POST, không dựng bản mới, bảy API portal khác
 * giữ tắt) → Review (chưa bằng chứng trực tiếp thì chưa đóng) →
 * Publishing (commit cục bộ chờ parent; không merge/push, HO71
 * không đụng, không sang portal tiếp theo khi người dùng chưa
 * đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/pilot-residual-production-dot3111.md');
const tracker = read('docs/pilot100-tracker.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// Đếm lại sổ pilot từ bảng từng vòng trong tracker, không tin số
// viết tay trong tài liệu dot-3111.
type Conclusion = 'PASS' | 'PASS*' | 'FAIL' | 'CHƯA CHẠY LIVE';
const rows = new Map<number, { conclusion: Conclusion; line: string }>();
for (const line of tracker.split('\n')) {
  const m = line.match(/^\| (\d+) \|.*\| (PASS\*|PASS|FAIL|CHƯA CHẠY LIVE) \|/);
  if (m) rows.set(Number(m[1]), { conclusion: m[2] as Conclusion, line });
}
const byConclusion = (c: Conclusion) =>
  [...rows.entries()].filter(([, r]) => r.conclusion === c).map(([n]) => n);

describe('dot3111 residual pilot và kế hoạch đóng production', () => {
  it('khóa sổ 99+1+0 đếm lại từ tracker, vòng 11 là PASS* duy nhất', () => {
    expect(rows.size).toBe(100);
    expect([...rows.keys()].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 100 }, (_, i) => i + 1),
    );
    expect(byConclusion('PASS')).toHaveLength(99);
    expect(byConclusion('PASS*')).toEqual([11]);
    expect(byConclusion('FAIL')).toEqual([]);
    expect(byConclusion('CHƯA CHẠY LIVE')).toEqual([]);
    expect(99 + 1 + 0).toBe(100);
    expect(rows.get(11)?.line).toContain('xt_mldz');
    for (const needle of [
      'cơ sở V2.2 `4f1ae90da`',
      'Khóa sổ pilot 99+1+0, không tuyên bố quá',
      '99 vòng PASS sạch, 1 vòng PASS* và 0 vòng FAIL',
      'PASS* không phải PASS sạch và không được nâng khống',
      'Chúng tôi chưa tuyên bố đạt tuyệt đối',
      'Ma trận rà soát 461/461 mục là số mục, không phải số vòng',
      'bảy API của các portal khác giữ tắt',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('tuyên bố bị cấm ghi rõ, không khẳng định quá trong tài liệu', () => {
    for (const needle of [
      'Không nói pilot đạt tuyệt đối hay đạt trọn một trăm vòng dữ liệu thật',
      'Không nói danh mục bảo hiểm y tế đã có dữ liệu thật',
      'Không nói dữ liệu nội trú thật đã nối',
      'Không hứa thông báo đẩy thời gian thực đã chứng minh live trên bản hiện hành',
      'Không trình bày dòng ZZFAKE, lưới rỗng kèm ghi chú hay degrade nội trú là dữ liệu thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const banned of [
      'pilot đã đạt 100/100 dữ liệu thật',
      'danh mục BHYT thật đã nạp xong',
      'Sett.API đang chạy và đã nối thật',
      'thời gian thực đã chứng minh live nên hứa',
      'đã sẵn sàng vận hành thật tại bệnh viện,',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
  });

  it('residual 1: vòng 11 xt_mldz, VENDOR_TABLE_MISSING, chưa retest riêng', () => {
    for (const needle of [
      'Residual 1 — Vòng 11 PASS* vì bảng nhà cung cấp `xt_mldz` vắng',
      'tab mặc định đạt trực tiếp với dữ liệu thật mười một dòng',
      '`Combination_GetMldzxxList` với `type=101` từng trả 502',
      'residual A021',
      'mã phụ `VENDOR_TABLE_MISSING` nêu tên bảng',
      'chỉ map đúng bốn action đọc đối mã',
      'lỗi khác giữ nguyên 502, không nuốt lỗi',
      'vòng 11 chưa được kiểm lại trực tiếp riêng cho `type=101` sau sửa dot-3075',
      'vẫn không phải dữ liệu bảo hiểm y tế thật',
      'Không tự dựng bảng nhà cung cấp theo schema suy từ thực thể',
      'không nạp dòng ZZFAKE vào bảng nhà cung cấp tự dựng',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('residual 2: Sett.API 7002 tắt, degrade trung thực, vòng 61/100', () => {
    for (const needle of [
      'Residual 2 — Sett.API đang tắt theo lệnh tập trung một portal',
      'Sett.API cổng 7002 đang tắt',
      '`/api/noi-tru/benh-nhan` phụ thuộc Sett.API',
      'degrade trung thực 200 rỗng kèm cờ `degraded`',
      'tổng số để trống chưa xác định, không bịa bệnh nhân',
      'lỗi thật từ upstream vẫn trả 502',
      'vòng 61 kiểm lại trực tiếp đạt 8/8 và vòng 100 đạt 68/68',
      'không có nghĩa dữ liệu nội trú thật đã nối',
      'Không bật Sett.API sát giờ giới thiệu chỉ để làm đẹp buổi demo',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('residual 3: realtime chưa chứng minh live, hub chưa xác thực', () => {
    for (const needle of [
      'Residual 3 — Thông báo thời gian thực chưa chứng minh live',
      '`src/lib/notice-realtime.ts`',
      'negotiate đi qua BFF `/api/thong-bao` lấy danh tính từ phiên',
      'bộ chặn ghi đã chặn các POST negotiate',
      'đường đẩy thời gian thực chưa chứng minh live trên bản demo hiện hành',
      'Bằng chứng cũ không thay cho chứng minh trên bản hiện hành',
      'hub gốc chưa có xác thực',
      'không gửi thông báo thật tới người dùng thật và không hứa tin đẩy tức thì',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('kế hoạch đóng production: DDL thật, bật Sett, xác thực hub', () => {
    for (const needle of [
      'Kế hoạch đóng khi production',
      'sửa mã, test targeted hay bản dựng thành công đơn thuần không đóng residual nào',
      'Nhận DDL chính thức của nhà cung cấp cho `xt_mldz`',
      'áp DDL lên môi trường staging trước, nạp danh mục thật',
      'Kiểm lại trực tiếp vòng 11 riêng cho `type=101` cùng các vòng 37, 38 và 91',
      'Chỉ khi parent chấp nhận bằng chứng trên mới đổi vòng 11 từ PASS* thành PASS',
      'Trước thời điểm đó sổ giữ nguyên 99+1+0',
      'quay về trạng thái rỗng kèm ghi chú `VENDOR_TABLE_MISSING` và giữ PASS*',
      'quyết định thời điểm chạy đa portal và cấp đủ bộ nhớ',
      'Bật Sett.API cổng 7002 theo đúng tiến trình đã xác minh',
      'cờ `degraded` tắt, tổng số là số thật khớp đối chiếu với phân hệ thu phí',
      'Backend bổ sung xác thực cho hub thông báo',
      'gửi một thông báo mang dấu ZZFAKE tới chính tài khoản trình diễn',
      'không cần tải lại trang',
      'không thông báo nào gửi tới người dùng thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('tiêu chí đo được từng residual, không bù chéo, quy trình sáu bước', () => {
    for (const needle of [
      'Tiêu chí hoàn thành đo được',
      'Đổi PASS* thành PASS, sổ thành một trăm vòng PASS sạch',
      'Nói dữ liệu nội trú thật đã nối, trình diễn màn nội trú',
      'Hứa thông báo đẩy thời gian thực',
      'không lấy bằng chứng của hàng này bù cho hàng kia',
      'không tuyên bố sẵn sàng vận hành thật tại bệnh viện, dù ma trận đạt 461/461 mục và sổ pilot là 99+1+0',
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'không tự hợp nhất, không tự đẩy, HO71 không đụng',
      'không chuyển sang portal tiếp theo khi người dùng chưa đồng ý',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/demo-gonogo-dot3106.md',
      'src/lib/combination-vendor-missing.ts',
      'src/lib/sett-unavailable.ts',
      'src/lib/notice-realtime.ts',
      'src/app/api/noi-tru/benh-nhan/route.ts',
      'tests/unit/dot3111-pilot-residual-production.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
    }
  });

  it('tiếng Việt có dấu, không ký tự Trung Quốc', () => {
    expect(doc).not.toBe('');
    expect(doc).not.toMatch(/[㐀-鿿]/);
    const diacritics = doc.match(
      /[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi,
    );
    expect((diacritics ?? []).length).toBeGreaterThan(400);
  });
});
