import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 19 slice S2 web-base-web — a11y đợt 2 cho components/pages
 * (vòng 18 đã phủ components; vòng này phủ trang danh mục/người dùng/
 * hồ sơ/trang chủ + liên hệ cách dùng) và cập nhật khóa ring dot-3363.
 * Quy trình sáu bước: (1) Planning: rà soát theo WCAG 2.2 AA + mẫu
 * HIS/EMR (vùng bảng cuộn ngang tới được bằng bàn phím, nhãn ngữ cảnh
 * cho nút/liên kết lặp theo dòng, phân trang có aria-current và đích
 * trang, trạng thái tải/lỗi/rỗng qua role status/alert), senior tự
 * duyệt phạm vi chỉ trình bày/aria; (2) Review kế hoạch: chỉ
 * nextjs/apps/web-base-web (src/app + ClientsDataPanel) + khóa
 * dot-3363 + test này, không globals.css/Shell/logic/API/route;
 * (3) Development: các sửa dưới đây; (4) Testing: test khóa này +
 * dot-3363 + round18-s2 + tsc, không next build (RAM);
 * (5) Review kết quả: đối chiếu từng vùng cuộn/phân trang/hồ sơ;
 * (6) Publishing: parent merge/push, worker chỉ commit trên nhánh.
 *
 * Khóa ring dot-3363 đỏ sẵn trên nền 9d8bb916c (2/8 test đỏ): khóa cũ
 * đòi `focus-visible:ring-[rgb(18_131_195/0.55)]` trong khi mã hiện
 * hành dùng token `focus-visible:ring-[var(--his-ocean-accent)]`
 * (--his-ocean-accent: #1283c3 = rgb(18 131 195), cùng màu, vòng đặc
 * rõ hơn bản mờ 0.55). Cập nhật khóa theo token, không hạ mã về rgb
 * cứng; test dưới đây giữ hai phía khớp nhau để không đỏ lại.
 * Vòng 52 S1: đoạn trên là lịch sử vòng 19; hiện hành mẫu 3 đã
 * chốt ring/outline đặc #003087 (khóa ở describe đầu). Siết
 * fail-soft cũ `outlines.length >= 3` thành đúng 3 ô lọc người
 * dùng, để một ô mất outline riêng mà ô khác thêm outline bù
 * không còn qua mặt được.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
const detail = read('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx');
const home = read('src/app/page.tsx');
const usage = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
const tabs = read('src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');
const globals = read('src/app/globals.css');
const dot3363 = read('tests/unit/dot3363-baseweb-premium-coso.test.ts');

describe('vòng 19 S2: khóa ring dot-3363 khớp mẫu 3 hiện hành', () => {
  it('bí danh accent trỏ về #003087 và mã người dùng/hồ sơ dùng ring #003087', () => {
    expect(globals).toContain('--his-mau3-blue: #003087;');
    expect(globals).toContain('--his-ocean-accent: var(--his-mau3-blue);');
    expect(globals.toLowerCase()).not.toContain('#1283c3');
    expect(users).toContain('focus-visible:ring-2 focus-visible:ring-[#003087]');
    expect(detail).toContain('focus-visible:ring-2 focus-visible:ring-[#003087]');
    expect(users).not.toContain('ring-[rgb(18_131_195/0.55)]');
    expect(detail).not.toContain('ring-[rgb(18_131_195/0.55)]');
  });
  it('khóa dot-3363 không còn đòi chuỗi rgb/token ocean cũ', () => {
    expect(dot3363).not.toContain('focus-visible:ring-[rgb(18_131_195/0.55)]');
    expect(dot3363).not.toContain('focus-visible:ring-[var(--his-ocean-accent)]');
    expect((dot3363.match(/focus-visible:ring-2 focus-visible:ring-\[#003087\]/g) ?? []).length).toBe(2);
  });
});

describe('vòng 19 S2: bảng danh mục/người dùng cuộn ngang bằng bàn phím', () => {
  it('vùng bảng là region có nhãn tiếng Việt, tabIndex 0, focus mẫu 3', () => {
    expect(catalog).toContain(
      'role="region" aria-label={`Bảng dữ liệu: ${caption}, cuộn ngang để xem thêm cột`} tabIndex={0}',
    );
    expect(users).toContain(
      'role="region" aria-label="Danh sách người dùng, cuộn ngang để xem thêm cột" tabIndex={0}',
    );
    for (const s of [catalog, users]) {
      expect(s).toContain('focus-visible:outline-[#003087]');
      expect(s).not.toContain('var(--his-ocean-');
    }
  });
  it('cột thao tác có tiêu đề thật, không còn header rỗng', () => {
    expect(catalog).toContain("header: 'Thao tác'");
    expect(users).toContain("header: 'Thao tác'");
    expect(catalog).not.toContain("header: ''");
    expect(users).not.toContain("header: ''");
  });
});

describe('vòng 19 S2: nút/liên kết theo dòng có ngữ cảnh riêng', () => {
  it('nút chọn dòng danh mục nêu nhãn chọn + danh mục + mã dòng', () => {
    expect(catalog).toContain(
      'aria-label={`${selectLabel} ${caption}${identity ? ` ${identity}` : \'\'}`}',
    );
  });
  it('liên kết tài khoản và xem chi tiết nêu tên + tài khoản người dùng', () => {
    // Vòng 59 S3: tên liên kết mã tài khoản mở đầu bằng mã nhìn
    // thấy (nhãn trong tên WCAG 2.5.3), vẫn nêu tên nhân viên.
    expect(users).toContain('aria-label={`${text(r.account)} — xem hồ sơ người dùng ${text(r.name)}`}');
    expect(users).toContain('aria-label={`Xem chi tiết người dùng ${text(r.name)} (${text(r.account)})`}');
  });
  it('nút sắp xếp nêu chiều hiện tại và hành động đổi chiều', () => {
    expect(users).toContain('sắp xếp danh sách người dùng, bấm để đổi chiều sắp xếp');
    expect(users).toContain("order === 'asc' ? 'A → Z' : 'Z → A'");
  });
});

describe('vòng 19 S2: phân trang và tổng số được đọc rõ', () => {
  it('danh mục/người dùng/trang chủ không aria-current trên nhãn chữ, có đích trang đích (vòng 47 S2)', () => {
    for (const s of [catalog, users]) expect(s).not.toContain('aria-current="page"');
    // Vòng 43 S1: trang chủ bỏ aria-current trên nhãn chữ (không
    // phải liên kết), trạng thái trang đọc qua chữ Trang x/y.
    expect(home).not.toContain('aria-current="page"');
    expect(home).toContain('Trang {formatNumber(currentPage)}/{formatNumber(totalPages)}');
    expect(catalog).toContain('`Trang trước, tới trang ${safePage - 1} — ${caption}`'); // vòng 33 S2
    expect(catalog).toContain('`Trang sau, tới trang ${safePage + 1} — ${caption}`'); // vòng 33 S2
    expect(users).toContain('<nav aria-label="Phân trang danh sách người dùng"');
    expect(users).toContain('`Trang trước, tới trang ${page - 1} — danh sách người dùng`'); // vòng 33 S2
    expect(users).toContain('`Trang sau, tới trang ${page + 1} — danh sách người dùng`'); // vòng 33 S2
    expect(home).toContain('của danh sách cách dùng thuốc');
  });
  it('tổng số người dùng qua vùng trạng thái lịch sự', () => {
    expect(users).toContain('<p ref={countRef} tabIndex={-1} role="status" aria-live="polite"');
    expect(users).toContain('data-testid="nguoi-dung-count"');
  });
});

describe('vòng 19 S2: biểu mẫu tìm kiếm và focus ô nhập người dùng', () => {
  it('ô tìm kiếm người dùng/trang chủ đúng type và gợi ý bàn phím', () => {
    for (const s of [users, home]) {
      expect(s).toContain('type="search"');
      expect(s).toContain('autoComplete="off"');
      expect(s).toContain('enterKeyHint="search"');
    }
  });
  it('đúng ba ô lọc người dùng có outline focus-visible #003087 ngoài ring', () => {
    const outlines =
      users.match(/focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-\[#003087\]/g) ?? [];
    expect(outlines).toHaveLength(3);
  });
});

describe('vòng 19 S2: hồ sơ, liên hệ cách dùng, tab, dữ liệu khởi tạo', () => {
  it('tên người dùng là tiêu đề h2; vai trò lỗi/tải/rỗng có role riêng', () => {
    expect(detail).toContain(
      '<h2 className="break-words text-xl font-bold tracking-tight text-[#1F2A33]">{text(row.name)}</h2>',
    );
    expect(detail).toContain('role="alert"');
    expect(detail).toContain('Chưa tải được vai trò: {rolesError}');
    expect(detail).toContain('Đang tải vai trò…');
    expect(detail).toContain('Người dùng này chưa được gán vai trò nào trong tổ chức hiện tại.');
    // Mũi tên trang trí không bị đọc thành nội dung liên kết quay lại.
    expect((detail.match(/<span aria-hidden="true">← <\/span>Quay lại danh sách người dùng/g) ?? []).length).toBe(2);
  });
  it('danh sách cách dùng có nhãn theo dạng bào chế đang chọn', () => {
    expect(usage).toContain(
      'aria-label={`Danh sách cách dùng liên hệ với dạng bào chế ${selectedLabel}`}',
    );
  });
  it('tablist khai hướng ngang; nút tải lại dữ liệu khởi tạo có nhãn/bận', () => {
    expect(tabs).toContain('role="tablist" aria-label="Dạng bào chế" aria-orientation="horizontal"');
    expect(clients).toContain('aria-label="Tải lại dữ liệu khởi tạo phía máy khách"');
    expect(clients).toContain('aria-busy={loading || undefined}');
  });
});
