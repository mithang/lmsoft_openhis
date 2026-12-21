import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveAdoptTarget } from '@/lib/redirect-target';

/**
 * dot-1608 (residual MRQC chắc chắn, stacked dot-1599 afad69f46): (1)
 * ManageBrowse phản hồi về muộn ghi đè lần tìm mới, đếm lọc client-side
 * trình bày số đã lọc như tổng, chi tiết dòng cũ còn sau khi lọc; (2)
 * SysConfig thử lại theo từ khóa đang sửa thay vì lần yêu cầu lỗi, đếm
 * không gắn từ khóa đã tìm, kết quả lưu cũ còn khi sửa mã/giá trị, tải lại
 * sau lưu nhảy theo từ khóa chưa tìm; (3) lưới nhật ký/vai trò rỗng ở
 * trang vượt tổng kết luận chưa có dữ liệu, tìm lại đúng điều kiện không
 * tải lại; (4) LoginForm dùng thẳng ?next= (open-redirect) trong khi route
 * adopt đã chặn, lỗi cũ còn khi sửa tài khoản/mật khẩu; (5) intro 9 trang
 * khẳng định tĩnh tổ chức mẫu + ví dụ dữ liệu demo chẩn đoán/y lệnh.
 * Giữ apiPath/payload/mặc định, không đụng Sfzh policy (parent quyết)/
 * TinNhanClient/Shell/HO71.
 * DEPENDENCY: merge chuỗi MRQC …1599-1608 và dot-1137 + dot-1242
 * trước khi lên live.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const browse = read('src/components/ManageBrowse.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const sso = read('src/components/SsoAdminGrids.tsx');
const login = read('src/components/LoginForm.tsx');
const adopt = read('src/lib/sso-adopt.ts');

describe('dot-1608 MRQC residual chắc chắn', () => {
  it('ManageBrowse: race guard, đếm khớp/tổng khi lọc, đổi lọc đóng chi tiết cũ', () => {
    expect(browse).toContain('const seqRef = useRef(0);');
    expect(browse).toContain('const seq = ++seqRef.current;');
    expect(browse).toContain('if (seq !== seqRef.current) return;');
    expect(browse).toContain('if (seq === seqRef.current) setLoading(false);');
    expect(browse).toContain(
      'Khớp bộ lọc trong danh sách đã tải: ${filteredRows.length}/${rows?.length ?? filteredRows.length} dòng dữ liệu thật.',
    );
    expect(browse).toContain('setSelected(null);');
    // Nguồn dữ liệu giữ nguyên.
    expect(browse).toContain('const res = await fetch(`${apiPath}?${qs.toString()}`);');
  });

  it('SysConfig: thử lại đúng lần yêu cầu lỗi, đếm gắn từ khóa, kết quả lưu gắn mã', () => {
    expect(sysConfig).toContain('const [requestedKeyword, setRequestedKeyword] = useState(\'\');');
    expect(sysConfig).toContain('onClick={() => void load(requestedKeyword)}>Thử lại</button>');
    expect(sysConfig).not.toContain('onClick={() => void load(keyword)}>Thử lại</button>');
    expect(sysConfig).toContain('Số dòng khớp từ khóa đã tìm “${loadedKeyword.trim()}”: ${rows.length}');
    expect(sysConfig).toContain('Từ khóa trên biểu mẫu đã thay đổi nhưng chưa được tìm');
    expect(sysConfig).toContain('Đang tải lại… Bảng bên dưới là kết quả của lần tải trước');
    expect(sysConfig).toContain('const seqRef = useRef(0);');
    expect(sysConfig).toContain('if (seq !== seqRef.current) return;');
    expect(sysConfig).toContain('Lưu cấu hình cho mã “${code.trim()}”?');
    expect(sysConfig).toContain('setSavedCode(code);');
    expect(sysConfig).toContain('(mã đã lưu: ${savedCode})');
    expect(sysConfig).toContain('await load(loadedKeyword ?? keyword);');
    // Payload ghi giữ nguyên.
    expect(sysConfig).toContain('body: JSON.stringify({ code, value }),');
  });

  it('lưới nhật ký/vai trò: trang vượt tổng phân biệt, tìm lại đúng điều kiện vẫn tải', () => {
    expect(sso).toContain('function emptyProps(grid: SsoAdminGrid<unknown> | null, loadedApplied: string, noun: string)');
    expect(sso).toContain('grid.records > 0 && grid.rows.length === 0');
    expect(sso).toContain('Trang này không có ${noun} nào');
    expect(sso).toContain('Điều kiện đã tìm có tổng ${grid.records} dòng nhưng trang ${grid.page} không có dòng nào.');
    // dot-1629 (verify dot-1624 FAIL): emptyProps nhận loadedApplied.
    expect(sso).toContain("{...emptyProps(state.grid, state.loadedApplied, 'dòng nhật ký')}");
    expect(sso).toContain("{...emptyProps(state.grid, state.loadedApplied, 'vai trò')}");
    expect(sso).not.toContain('state.applied');
    expect(sso).toContain('if (kw === applied && page === 1) void load();');
    expect(sso).toContain('{keywordChanged ? (');
    expect(sso).not.toContain('{keywordChanged && !loading ? (');
    // Payload giữ nguyên.
    expect(sso).toContain('body: JSON.stringify({ action, keyword: applied, page, rows: PAGE_ROWS }),');
  });

  it('LoginForm: ?next= qua cùng luật chống open-redirect, lỗi cũ xóa khi sửa', () => {
    expect(login).toContain("import { resolveAdoptTarget } from '@/lib/redirect-target';");
    expect(login).toContain("router.push(resolveAdoptTarget(searchParams.get('next')));");
    expect(login).not.toContain("router.push(searchParams.get('next') ?? '/');");
    expect(login).toContain('if (!res.ok || json?.ok !== true) {');
    expect(login).toContain('setError(null);');
    // Route adopt dùng chung module thuần, re-export giữ tương thích test cũ.
    expect(adopt).toContain("export { resolveAdoptTarget } from './redirect-target';");
    expect(adopt).toContain("import { resolveAdoptTarget } from './redirect-target';");
    // Payload đăng nhập giữ nguyên.
    expect(login).toContain('body: JSON.stringify({ username, password }),');
  });

  it('resolveAdoptTarget: chỉ path cùng origin', () => {
    expect(resolveAdoptTarget('/ho-so')).toBe('/ho-so');
    expect(resolveAdoptTarget('/ho-so/xem-truoc?zyh=1')).toBe('/ho-so/xem-truoc?zyh=1');
    expect(resolveAdoptTarget('https://evil.example/')).toBe('/');
    expect(resolveAdoptTarget('//evil.example/')).toBe('/');
    expect(resolveAdoptTarget('/\\evil')).toBe('/');
    expect(resolveAdoptTarget('')).toBe('/');
    expect(resolveAdoptTarget(null)).toBe('/');
    expect(resolveAdoptTarget(undefined)).toBe('/');
    // dot-1616 (verify dot-1608 FAIL): WHATWG parser loại bỏ tab/LF/CR nên
    // '/<TAB>/evil.example' từng qua guard rồi thành http://evil.example/.
    // Mọi ký tự điều khiển U+0000–U+001F/U+007F ở mọi vị trí đều bị từ chối.
    expect(resolveAdoptTarget('/\t/evil.example')).toBe('/');
    expect(resolveAdoptTarget('/\n/evil.example')).toBe('/');
    expect(resolveAdoptTarget('/\r/evil.example')).toBe('/');
    expect(resolveAdoptTarget('/\r\n/evil.example')).toBe('/');
    expect(resolveAdoptTarget('/ho-so\t')).toBe('/');
    expect(resolveAdoptTarget('/\u0000/evil.example')).toBe('/');
    expect(resolveAdoptTarget('/\u000b/evil.example')).toBe('/');
    expect(resolveAdoptTarget('/\u001f/evil.example')).toBe('/');
    expect(resolveAdoptTarget('/\u007f/evil.example')).toBe('/');
    expect(resolveAdoptTarget('\t/evil.example')).toBe('/');
  });

  it('intro 9 trang bỏ khẳng định tĩnh tổ chức mẫu/ví dụ demo, giữ chỉ đọc', () => {
    const pages = [
      'src/app/benh-nhan-trung-tam/page.tsx',
      'src/app/cay-benh-an/page.tsx',
      'src/app/cay-loai-mau-benh-an/page.tsx',
      'src/app/chan-doan/page.tsx',
      'src/app/ho-so/xem-truoc/page.tsx',
      'src/app/loai-benh-an/page.tsx',
      'src/app/mau-benh-an/page.tsx',
      'src/app/thong-bao-chua-doc/page.tsx',
      'src/app/y-lenh/page.tsx',
    ];
    for (const rel of pages) {
      const displayed = read(rel)
        .split('\n')
        .filter((line) => !/^\s*(\/\*|\*|\/\/)/.test(line))
        .join('\n');
      expect(displayed, rel).not.toContain('tổ chức mẫu');
      expect(displayed, rel).not.toMatch(/tổ\s+chức mẫu/);
      expect(displayed, rel).toContain('chỉ đọc');
    }
    const chanDoan = read('src/app/chan-doan/page.tsx');
    expect(chanDoan).not.toContain('&quot;Cho xac dinh&quot; không dấu');
    expect(chanDoan).toContain('có thể không dấu — hiển thị đúng như hệ thống gốc trả');
    const yLenh = read('src/app/y-lenh/page.tsx');
    expect(yLenh).toContain('nếu loại y lệnh hiển thị &quot;Dài h?n&quot; thì đó là lỗi mã hóa ký tự từ hệ thống gốc');
    // Sfzh policy không đụng (parent quyết).
    expect(read('src/app/benh-nhan-trung-tam/page.tsx')).toContain("field: 'Sfzh'");
  });
});
