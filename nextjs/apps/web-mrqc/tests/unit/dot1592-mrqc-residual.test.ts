import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1592 (residual MRQC, stacked dot-1584): bốn bề mặt còn kết luận vượt
 * dữ kiện đã tải — (1) lưới nhật ký/vai trò trình bày lưới cũ như điều kiện
 * hiện tại khi đang tải lại, rỗng có từ khóa vẫn nói "chưa có", biểu mẫu
 * biến mất khi lỗi; (2) danh sách người dùng mất biểu mẫu khi tải/lỗi, danh
 * sách khoa tải lỗi/thiếu bị im lặng, rỗng ở trang vượt tổng nói "chưa có
 * người dùng", nhãn thô "Account:"; (3) chọn cơ sở nuốt lỗi tải thành rỗng
 * rồi khẳng định chỉ có một cơ sở, lấy cơ sở đầu danh sách làm cơ sở hiện
 * tại khi không khớp phiên; (4) trang chủ lọc thuốc tây vẫn hiện thẻ đông y
 * bằng 0, trang vượt tổng hiện bảng rỗng "chưa có dữ liệu", banner nguồn
 * lỗi khẳng định mọi mô-đun QC chưa có dữ liệu thật. Nay mỗi trạng thái chỉ
 * kết luận đúng điều kiện đã tải thành công. Không đổi apiPath/payload/
 * mặc định, không đụng Sfzh/HealthCardNo (parent quyết)/TinNhanClient/Shell.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const sso = read('src/components/SsoAdminGrids.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');
const org = read('src/app/chon-co-so/page.tsx');
const home = read('src/app/page.tsx');

describe('dot-1592 MRQC residual chắc chắn', () => {
  it('lưới nhật ký/vai trò: tải lại ghi rõ lưới cũ, rỗng đúng từ khóa đã tìm, biểu mẫu luôn hiện', () => {
    expect(sso).toContain('const seqRef = useRef(0);');
    expect(sso).toContain('if (seq !== seqRef.current) return;');
    expect(sso).toContain('const keywordChanged = keyword.trim() !== applied;');
    expect(sso).toContain('Từ khóa trên biểu mẫu đã thay đổi nhưng chưa được tìm');
    expect(sso).toContain(
      'Đang tải lại… Bảng bên dưới là kết quả của lần tải trước, chưa phải điều kiện đang yêu cầu.',
    );
    expect(sso).toContain(
      'Danh sách trống ở đây không có nghĩa là chưa có dữ liệu; thử lại sẽ tải đúng từ khóa và trang của lần yêu cầu trước.',
    );
    // dot-1608: empty qua emptyProps (thêm phân biệt trang vượt tổng),
    // wording rỗng thật/không khớp giữ nguyên.
    // dot-1629 (verify dot-1624 FAIL): emptyProps nhận loadedApplied
    // (từ khóa đã tải thành công), không còn state.applied.
    expect(sso).toContain("{...emptyProps(state.grid, state.loadedApplied, 'dòng nhật ký')}");
    expect(sso).toContain("{...emptyProps(state.grid, state.loadedApplied, 'vai trò')}");
    expect(sso).not.toContain('state.applied');
    expect(sso).toContain('`Không tìm thấy ${noun} nào`');
    expect(sso).toContain('`Chưa có ${noun} nào`');
    expect(sso).toContain('khớp từ khóa đã tải “${loadedApplied}” trong dữ liệu trả về');
    expect(sso).not.toContain('hiện đang trống hoặc không khớp từ khóa');
    // Payload giữ nguyên.
    expect(sso).toContain(
      'body: JSON.stringify({ action, keyword: applied, page, rows: PAGE_ROWS }),',
    );
  });

  it('người dùng: biểu mẫu luôn hiện, khoa lỗi/thiếu hiện rõ, rỗng phân biệt trang vượt tổng', () => {
    expect(users).toContain('const seqRef = useRef(0);');
    expect(users).toContain('if (seq !== seqRef.current) return;');
    expect(users).toContain('data-testid="nguoi-dung-dept-error"');
    expect(users).toContain('không có nghĩa là tổ chức');
    expect(users).toContain('Danh sách khoa để lọc chỉ lấy từ 1000 người dùng đầu tiên nên có thể còn thiếu khoa');
    expect(users).toContain('setDeptTruncated(lastTotal !== null && lastTotal > 1000);');
    expect(users).toContain('const pageBeyondTotal = rows !== null && rows.length === 0 && total > 0;');
    expect(users).toContain("'Trang này không có người dùng nào'");
    expect(users).toContain('Không có người dùng nào khớp từ khóa và khoa đã tìm trong dữ liệu trả về.');
    expect(users).toContain('Chưa có người dùng nào trong dữ liệu trả về của tổ chức này.');
    expect(users).not.toContain('Danh sách người dùng hiện đang trống.');
    expect(users).toContain("Tài khoản: {order === 'asc' ? 'A → Z' : 'Z → A'}");
    expect(users).not.toContain("Account: {order");
    // Điều kiện truy vấn giữ nguyên.
    expect(users).toContain("`/api/nguoi-dung?offset=${offset}&limit=100&sort=Account&order=asc`");
    expect(users).toContain("if (appliedKeyword.trim()) params.set('keyword', appliedKeyword.trim());");
    expect(users).toContain("if (dept) params.set('departmentCode', dept);");
  });

  it('chọn cơ sở: lỗi/rỗng/nhiều/không khớp không bị khẳng định thành một cơ sở hiện tại', () => {
    expect(org).toContain('loadError: true');
    // vòng 18 S3: khớp cơ sở hiện tại theo phạm vi phiên
    // (sameOrg/isCurrent), danh sách theo liên kết nhân viên
    expect(org).toContain('isCurrent: sameOrg(organizeId)');
    expect(org).toContain('getUserOrgList(operator)');
    expect(org).not.toContain('?? orgs[0]');
    expect(org).not.toContain('.catch(() => [])');
    expect(org).toContain('Không tải được danh sách cơ sở tài khoản được chuyển tới từ hệ thống gốc');
    expect(org).toContain('Hệ thống gốc không trả cơ sở nào theo liên kết nhân viên của tài khoản này');
    expect(org).toContain('Hệ thống chỉ trả một cơ sở cho tài khoản này nên không có lựa chọn khác');
    // vòng 18 S3: đã hỗ trợ chuyển cơ sở thật (mục 45)
    expect(org).not.toContain('chưa hỗ trợ chuyển sang cơ sở khác');
    expect(org).toContain('<OrgSwitchList orgs={switchable} />');
    expect(org).toContain("orgName ?? '— (chưa xác định được từ dữ liệu trả về)'");
    expect(org).not.toContain('Chỉ có một cơ sở nên không có lựa chọn khác để chuyển đổi.');
    expect(org).not.toContain('đơn cơ sở — chỉ có một cơ sở trong triển khai này');
  });

  it('trang chủ: thẻ loại thuốc đúng bộ lọc, trang kẹp về cuối, banner đúng phạm vi', () => {
    expect(home).toContain('const effectivePage = Math.min(page, totalPages);');
    expect(home).toContain('filtered.slice((effectivePage - 1) * rowsPerPage, effectivePage * rowsPerPage)');
    expect(home).toContain("yplx === 1 ? '—' : formatNumber(drugs.filter((d) => d.yplx === '2').length)");
    expect(home).toContain('Bảng dưới đang lọc thuốc tây nên số đông y không áp dụng ở lần tải này');
    expect(home).toContain('theo bộ lọc loại thuốc ở bảng dưới');
    expect(home).toContain('Không có cách dùng thuốc nào khớp');
    expect(home).toContain('Chưa có cách dùng thuốc nào trong dữ liệu trả về.');
    expect(home).not.toContain("'Chưa có dữ liệu.'");
    expect(home).toContain('Chỉ các nguồn');
    expect(home).not.toContain('Các mô-đun QC bên dưới vì vậy');
    expect(home).toContain('defaultValue={yplx ? String(yplx) : \'\'}');
    // Nguồn dữ liệu giữ nguyên.
    expect(home).toContain('getMediUsageList(undefined, yplx)');
  });

  it('e2e người dùng hết kỳ vọng wording cũ', () => {
    const e2e = read('tests/e2e/dot111-nguoi-dung.spec.ts');
    expect(e2e).toContain("'Tổng số: 5 / 6 người dùng'");
    expect(e2e).toContain("'Tổng số: 1 / 1 người dùng'");
    expect(e2e).not.toContain('/ 6 user');
    expect(e2e).not.toContain('chờ quyết #1');
    expect(e2e).not.toContain('Không có endpoint nào trả session');
  });
});
