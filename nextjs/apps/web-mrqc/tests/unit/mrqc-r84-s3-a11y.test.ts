import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 84 — S3 tiếp cận (a11y), nền a07f0599e, phạm vi
 * UsersClient + test này (ChamDiemClient/UserSelectorClient/
 * DrgGroupForm/DonXinClient/ManageBrowse chỉ đọc rà, không sửa);
 * không chạm TinNhan/HangMuc/SysConfig/LoginForm/PatientSearch,
 * Shell.tsx/globals.css/docs/lib, không đổi endpoint/payload/
 * logic tải/sắp xếp/phân trang, chữ nhìn thấy giữ nguyên, tiếng
 * Việt đủ dấu, mẫu 3. Ma trận 47/47 hiệu dụng (DCWriter loại
 * trừ), review 84/100.
 *
 * Rà sáu component được giao, trừ các cụm đã đóng vòng 74–83
 * (DonXin Thử lại vòng 74 + lọc vòng 82, ChamDiem bốn nút khóa
 * vòng 76, DrgGroup hai nút khóa vòng 80, Users Tìm kiếm/dòng
 * đếm vòng 69 + danh sách khoa vòng 78 + phân trang vòng 69):
 * ChamDiem/DrgGroup/DonXin/ManageBrowse không còn nút khóa/lọc/
 * chọn dòng nào thiếu describedby trong phạm vi sửa được;
 * liên kết dòng Users/ManageBrowse đi qua ContentLink không
 * forward aria-describedby và ContentLink ngoài phạm vi vòng
 * này nên không chạm. Điểm còn thiếu cùng lớp nút lọc TinNhan
 * vòng 81/DonXin vòng 82/nút chọn dòng SysConfig vòng 83 là
 * hai điều khiển kích hoạt tải lại của UsersClient: nút sắp
 * xếp "Tài khoản: A → Z/Z → A" và ô chọn "Số dòng / trang".
 * Cả hai đổi state là effect tải lại ngay (order/pageSize nằm
 * trong deps của load), bảng/dòng đếm cũ giữ nguyên suốt lúc
 * đang tải, nhưng hai điều khiển không có mô tả nào nói đang
 * tải nên Tab tới chỉ nghe tên/giá trị hiện tại, tưởng danh
 * sách bên dưới đã thuộc chiều sắp xếp/số dòng vừa chọn. Sửa
 * dùng lại đích sẵn có vòng 69: aria-describedby trỏ tới dòng
 * đếm mrqc-nguoi-dung-count role="status" luôn mounted chỉ khi
 * đang tải (đã có câu "Đang tải/Đang tải lại danh sách người
 * dùng…" và "đang tải lại, số này là của lần tải trước"), rảnh
 * thì bỏ; không thêm vùng sống mới. Cố ý KHÔNG khóa hai điều
 * khiển: đổi sắp xếp/số dòng nhanh giữa chừng là hành vi hiện
 * hữu (race guard seqRef) và chúng không bị tháo nên focus
 * không rơi về body; Label-in-Name giữ nguyên (tên truy cập
 * nút sắp xếp bắt đầu bằng đúng nhãn đang hiện, ô số dòng giữ
 * nhãn nhìn thấy, không aria-label ghi đè).
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y, nền chứng minh
 * bằng git archive a07f0599e ra /tmp, không stash): nền 81
 * file, 608 test, 487 PASS, 121 FAIL đỏ sẵn; sau sửa 82 file
 * gồm test này, 613 test, 492 PASS, đúng cùng tập 121 FAIL
 * theo tên test (diff tập FAIL rỗng hai chiều), test mới xanh
 * 5/5, 0 FAIL mới, 0 FAIL hết. Test này đỏ trước sửa (1 FAIL
 * đúng assertion describedby hai điều khiển, 4 PASS), xanh
 * sau sửa.
 * Không assertion cũ nào bị chạm (describedby thêm dòng riêng,
 * chuỗi aria-label/onChange cũ giữ nguyên) nên parent không
 * cần cập nhật assertion khi merge.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả trong mã như các vòng trước.
 */
const users = readFileSync(
  join(process.cwd(), 'src/app/nguoi-dung/UsersClient.tsx'),
  'utf8',
);

describe('MRQC r84 S3 a11y — nút sắp xếp và ô số dòng người dùng nghe được lý do đang tải', () => {
  it('nút sắp xếp + ô số dòng aria-describedby trỏ vùng status dòng đếm chỉ khi đang tải, rảnh thì bỏ', () => {
    expect(users).toContain(
      "aria-label={`Tài khoản: ${order === 'asc' ? 'A → Z' : 'Z → A'}, sắp xếp tài khoản ${order === 'asc' ? 'tăng dần A đến Z' : 'giảm dần Z đến A'}, bấm để đổi chiều sắp xếp`}\n          aria-describedby={loading ? 'mrqc-nguoi-dung-count' : undefined}",
    );
    expect(users).toContain(
      "aria-describedby={loading ? 'mrqc-nguoi-dung-count' : undefined}\n            className=\"min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]\"\n          >\n            {PAGE_SIZES.map",
    );
    // Ba chỗ trỏ cùng đích khi đang tải: nút Tìm kiếm vòng 69 +
    // nút sắp xếp + ô số dòng vòng này.
    expect(
      users.match(/aria-describedby=\{loading \? 'mrqc-nguoi-dung-count' : undefined\}/g)
        ?.length,
    ).toBe(3);
    // Không gán mô tả vô điều kiện — lúc rảnh dòng đếm là kết
    // quả cũ, không phải lý do của hai điều khiển này.
    expect(users).not.toContain('aria-describedby="mrqc-nguoi-dung-count"');
  });

  it('đích describedby luôn mounted và đã có câu đang tải/đang tải lại', () => {
    expect(users).toContain(
      '<p ref={countRef} tabIndex={-1} id="mrqc-nguoi-dung-count"',
    );
    expect(users).toContain("'Đang tải lại danh sách người dùng…'");
    expect(users).toContain("'Đang tải danh sách người dùng…'");
    expect(users).toContain('đang tải lại, số này là của lần tải trước');
    // Không thêm vùng sống mới — chữ điền vào vùng status đã
    // có (6 lần xuất hiện gồm 1 trong comment vòng 69).
    expect(users.match(/role="status"/g)?.length).toBe(6);
  });

  it('Label-in-Name giữ nguyên: tên truy cập bắt đầu bằng nhãn đang hiện', () => {
    expect(users).toContain(
      "aria-label={`Tài khoản: ${order === 'asc' ? 'A → Z' : 'Z → A'}, sắp xếp tài khoản",
    );
    expect(users).toContain(
      "Tài khoản: {order === 'asc' ? 'A → Z' : 'Z → A'}",
    );
    expect(users).toContain('Số dòng / trang');
    const pageSizeStart = users.indexOf('data-testid="nguoi-dung-pagesize"');
    const pageSizeBlock = users.slice(
      pageSizeStart,
      users.indexOf('</select>', pageSizeStart),
    );
    expect(pageSizeBlock).not.toContain('aria-label=');
  });

  it('hai điều khiển không bị khóa/tháo khi đang tải — focus không rơi body, đổi nhanh giữ nguyên', () => {
    const sortStart = users.indexOf('data-testid="nguoi-dung-sort"');
    const sortBlock = users.slice(sortStart, users.indexOf('</button>', sortStart));
    expect(sortBlock).not.toContain('disabled={');
    expect(sortBlock).not.toContain('aria-disabled={');
    expect(sortBlock).toContain("setOrder(order === 'asc' ? 'desc' : 'asc');");
    expect(sortBlock).toContain('setPage(1);');

    const pageSizeStart = users.indexOf('data-testid="nguoi-dung-pagesize"');
    const pageSizeBlock = users.slice(
      pageSizeStart,
      users.indexOf('</select>', pageSizeStart),
    );
    expect(pageSizeBlock).not.toContain('disabled={');
    expect(pageSizeBlock).not.toContain('aria-disabled={');
    expect(pageSizeBlock).toContain('setPageSize(Number(e.target.value));');
    expect(pageSizeBlock).toContain('setPage(1);');
  });

  it('khóa hồi quy: nút khóa thật Users vòng 69/78 vẫn có aria-describedby lý do khóa', () => {
    expect(users).toContain(
      "aria-disabled={loading || undefined}\n          aria-busy={loading || undefined}\n          aria-describedby={loading ? 'mrqc-nguoi-dung-count' : undefined}",
    );
    expect(users).toContain(
      "aria-describedby={deptLoading ? 'mrqc-nguoi-dung-dept-status' : undefined}",
    );
    expect(users).toContain(
      "aria-describedby={loading || page <= 1 ? 'mrqc-nguoi-dung-pagination-hint' : undefined}",
    );
    expect(users).toContain(
      "aria-describedby={loading || page >= totalPages ? 'mrqc-nguoi-dung-pagination-hint' : undefined}",
    );
  });
});
