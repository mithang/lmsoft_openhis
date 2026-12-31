import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { describeOperationalError } from '@/components/VisitNumChart';

/**
 * dot-3387 (slice 6/6 vòng 7 web-base-web): UX lỗi premium ocean cho
 * trang chủ + /co-so khi dữ liệu thật chưa tải được (kể cả
 * IDENTITY_SIG_INVALID): thông báo tiếng Việt có dấu, rõ nguyên nhân
 * vận hành, không hiện số 0/rỗng giả, nút thử lại/điều hướng hợp lệ,
 * a11y role alert/aria, mobile không tràn. Chỉ sửa page.tsx trang
 * chủ, co-so/page.tsx, VisitNumChart.tsx; không đổi logic gọi
 * API/route (khóa danh sách lời gọi + listAction ở cuối).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const home = read('src/app/page.tsx');
const coso = read('src/app/co-so/page.tsx');
const chart = read('src/components/VisitNumChart.tsx');
const scope = `${home}\n${coso}\n${chart}`;

describe('dot-3387 diễn giải lỗi vận hành tiếng Việt có dấu', () => {
  it('IDENTITY_SIG_INVALID: rõ lỗi xác thực/cấu hình máy chủ, giữ mã để tra cứu, không phải số 0', () => {
    const msg = describeOperationalError('IDENTITY_SIG_INVALID');
    expect(msg).toContain('Máy chủ chưa xác thực được danh tính của phiên làm việc');
    expect(msg).toContain('lỗi xác thực/cấu hình phía máy chủ');
    expect(msg).toContain('không có nghĩa là số liệu bằng 0');
    expect(msg).toContain('kiểm tra cấu hình ký danh tính giữa các máy chủ');
    expect(msg).toContain('IDENTITY_SIG_INVALID');
    expect(describeOperationalError('identity sig invalid')).toContain('IDENTITY_SIG_INVALID');
  });

  it('401/403, 502/503/504, mất mạng/quá lâu, lỗi lạ và không chi tiết đều có câu vận hành', () => {
    expect(describeOperationalError('HTTP 401 Unauthorized')).toContain('chưa được hệ thống gốc chấp nhận');
    expect(describeOperationalError('403 Forbidden')).toContain('kiểm tra quyền truy cập');
    expect(describeOperationalError('502 Bad Gateway')).toContain('Hệ thống gốc đang không phản hồi');
    expect(describeOperationalError('503')).toContain('kiểm tra tình trạng máy chủ gốc');
    expect(describeOperationalError('Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại')).toContain(
      'không hiển thị số 0 thay thế',
    );
    expect(describeOperationalError('Máy chủ phản hồi quá lâu, vui lòng thử lại')).toContain('số 0 thay thế');
    expect(describeOperationalError('SOME_RAW_CODE')).toContain('chi tiết kỹ thuật: SOME_RAW_CODE');
    expect(describeOperationalError('')).toContain('máy chủ không trả chi tiết lỗi');
    expect(describeOperationalError(undefined)).toContain('Chưa tải được dữ liệu thật');
    // Câu tiếng Việt có dấu từ hệ thống gốc được giữ nguyên.
    expect(describeOperationalError('Phiên đăng nhập đã hết hạn')).toBe('Phiên đăng nhập đã hết hạn');
  });

  it('mọi thông báo lỗi đều có dấu tiếng Việt, không câu tiếng Anh trần', () => {
    for (const raw of ['IDENTITY_SIG_INVALID', '401', '502', 'XYZ', '']) {
      expect(describeOperationalError(raw)).toMatch(/[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i);
    }
  });
});

describe('dot-3387 trang chủ: không số 0/rỗng giả, thử lại + điều hướng, a11y, mobile', () => {
  it('5 nguồn gated + cách dùng thuốc + dạng bào chế đều qua describeOperationalError', () => {
    expect(home.match(/describeOperationalError\(friendlyErrorMessage\(/g)).toHaveLength(5);
    expect(home).not.toContain("friendlyErrorMessage(orgRes.reason, 'Không rõ lỗi')");
    expect(home).toContain('describeOperationalError(formRes.status');
    expect(home).toContain('describeOperationalError(drugRes.status');
    expect(home).toContain('data-testid="formulations-error"');
    expect(home).toContain('Chưa tải được dạng bào chế liên hệ cách dùng');
    expect(home).toContain('Trang không hiển thị danh sách rỗng hay tổng số 0 thay cho dữ liệu thật.');
    expect(home).toContain('thẻ chỉ số ghi rõ “Chưa kết nối” thay vì hiện số 0 giả');
  });

  it('thẻ chỉ số lỗi: aria-label + sr-only nói rõ chưa tải được, không phải 0', () => {
    // Vòng 59 S3: câu trạng thái trong tên thẻ chỉ số viết hoa
    // đầu câu sau giá trị nhìn thấy (nhãn trong tên WCAG 2.5.3).
    expect(home).toContain('Chưa kết nối được dữ liệu thật, số liệu chưa tải được và không phải bằng 0');
    expect(home).toContain('<span className="sr-only">Số liệu chưa tải được, không phải bằng 0.</span>');
    expect(home).toContain("value: orgRes.status === 'fulfilled' ? formatNumber(orgRes.value.length) : 'Chưa kết nối'");
  });

  it('nút thử lại/điều hướng hợp lệ, neo trạng thái kết nối tồn tại, vùng chạm 44px', () => {
    expect(home).toContain('id="trang-thai-ket-noi"');
    expect(home).toContain('href="/#trang-thai-ket-noi"');
    expect(home).toContain('Thử tải lại trang chủ');
    expect(home).toContain('Xem chi tiết từng nguồn');
    expect(home).toContain('href="/du-lieu-co-ban/dang-bao-che"');
    expect(home).toContain('href="/du-lieu-co-ban/cach-dung-thuoc"');
    expect(home).toContain("href={q ? `/?q=${encodeURIComponent(q)}` : '/'}");
    expect(scope.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(10);
    expect(scope).toContain('focus-visible:ring-2');
  });

  it('mobile không tràn: w-full/min-w-0/break-words/flex-wrap/max-w-none ở khối lỗi (vòng 77 S2)', () => {
    expect(home).toContain('data-testid="jwt-blocked-banner" className="w-full min-w-0 max-w-none"');
    expect(home).toContain('scroll-mt-24');
    expect(scope.match(/break-words/g)?.length).toBeGreaterThanOrEqual(8);
    expect(scope.match(/flex flex-wrap gap-2/g)?.length).toBeGreaterThanOrEqual(5);
    expect(scope).not.toMatch(/teal|emerald|cyan|violet|fuchsia/i);
    for (const hex of ['#003087', '#1F2A33', '#F0F4F5']) expect(scope.toUpperCase()).toContain(hex);
    // Trang chủ + biểu đồ đã mẫu 3; /co-so còn hero gradient ocean
    // chưa chuyển (defect báo vòng 36 S1) nên không gộp vào khóa này.
    expect(`${home}\n${chart}`).not.toMatch(/#(073B5C|0A4D73|0A5C8C)/i);
  });
});

describe('dot-3387 VisitNumChart: lỗi/không số liệu không vẽ 0 giả', () => {
  it('nhánh lỗi dùng AppAlert (role=alert) + thử lại + xem trạng thái kết nối', () => {
    expect(chart).toContain('if (!data || !data.hasData)');
    expect(chart).toContain('<AppAlert');
    expect(chart).toContain('describeOperationalError(error)');
    expect(chart).toContain('Thử tải lại trang chủ');
    expect(chart).toContain('href="/#trang-thai-ket-noi"');
    // Nhánh lỗi đứng trước mọi tổng/biểu đồ/bảng số liệu.
    expect(chart.indexOf('visit-num-error')).toBeLessThan(chart.indexOf('outpatientTotal'));
    expect(chart).not.toContain('đệm 0');
    expect(chart).toContain('không hiển thị biểu đồ hay bảng số 0 thay thế');
  });
});

describe('dot-3387 /co-so: hướng dẫn vận hành khi chưa tải được', () => {
  it('details/summary chạm được, giải thích IDENTITY_SIG_INVALID + không thêm/sửa khi lỗi', () => {
    expect(coso).toContain('data-testid="co-so-load-guidance"');
    expect(coso).toContain('Nếu danh sách cơ sở chưa tải được thì làm gì?');
    expect(coso).toContain('IDENTITY_SIG_INVALID');
    expect(coso).toContain('không có nghĩa là bệnh viện chưa có cơ sở nào');
    expect(coso).toContain('tránh thêm, sửa hoặc xóa cơ sở cho tới khi danh sách tải lại thành công');
    expect(coso).toContain('kiểm tra cấu hình\n              ký danh tính giữa các máy chủ');
    expect(coso).toContain('href="/co-so"');
    expect(coso).toContain('Thử tải lại trang cơ sở');
    expect(coso).toContain('Về trang chủ xem trạng thái kết nối');
    expect(coso).toContain('break-all');
  });
});

describe('dot-3387 không đổi logic gọi API/route', () => {
  it('trang chủ giữ nguyên 8 lời gọi dữ liệu, /co-so giữ nguyên action CRUD', () => {
    for (const call of [
      'getMediUsageList()',
      'getDrugFormulationUsageList()',
      'getOrgList(operator)',
      'getDepartList(operator)',
      'getSysUserPage(1, 1, undefined, operator)',
      'getMenuList(operator)',
      'getRegAppList(operator)',
      'fetchVisitNum(operator)',
    ]) {
      expect(home, call).toContain(call);
    }
    expect(coso).toContain("listAction: 'Organize_GetTreeGridJson'");
    expect(coso).toContain("submitAction: 'Organize_SubmitForm'");
    expect(coso).toContain("deleteAction: 'Organize_DeleteForm'");
    expect(coso).toContain('<TopOrgsClient />');
  });
});
