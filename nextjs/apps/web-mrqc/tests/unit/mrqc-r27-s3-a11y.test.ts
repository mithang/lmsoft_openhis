import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 27 — S3 tiếp cận (a11y), nền V2.2 0f42d2bfb, phạm vi
 * NoticeGroups/NoticeTabs/TinNhanClient/SysConfigClient/
 * SsoAdminGrids. Mẫu 3: một xanh #003087, trắng, menu ngang.
 *
 * Khuyết thật còn sót:
 * 1) SsoAdminGrids (residual vòng 26): hàm tải xóa lỗi đồng bộ
 *    ngay khi bắt đầu nên khối ErrorState kèm nút Thử lại đang
 *    focus tháo khỏi DOM — focus rơi về body; thử lại thành công
 *    cũng không chuyển focus tới kết quả; tải lại lỗi trong lúc
 *    focus ở nút Trước/Sau (hoặc trong lưới) thì cả lưới + phân
 *    trang tháo khỏi DOM, focus cũng rơi về body; nút Thử lại
 *    của ErrorState không có aria-disabled nên bấm đúp gửi trùng.
 * 2) Ô rỗng hiện '—' trần ở TinNhanClient/SsoAdminGrids/
 *    SysConfigClient bị trình đọc màn hình đọc "gạch ngang" hoặc
 *    bỏ qua (ManageBrowse đã sửa từ vòng 4: gạch aria-hidden +
 *    chữ sr-only "Không có dữ liệu" — NoticeGroups/NoticeTabs đi
 *    qua ManageBrowse nên đã có, ba màn này thì chưa).
 * 3) Nút tải lại của NoticeGroups chỉ ghi "Tải lại", NoticeTabs
 *    ghi "Tải lại danh sách" cho cả hai tab — tên truy cập không
 *    nói rõ tải lại danh sách nào (trang tin nhắn có nhiều nút
 *    tải lại/thử lại cùng lúc).
 * 4) Kiểm tra tại chỗ ở TinNhanClient/SysConfigClient chỉ gắn
 *    aria-invalid + role="alert", focus vẫn ở nút gửi/lưu xa
 *    trường sai — người dùng bàn phím phải tự tìm trường phải
 *    sửa thay vì được chuyển thẳng tới đó.
 *
 * Sửa tối thiểu: SsoAdminGrids không xóa lỗi lúc bắt đầu tải
 * (khối lỗi + nút đang focus còn mounted suốt lúc thử lại, chỉ
 * xóa khi thành công), khóa tải trùng bằng ref, dòng role=
 * "status" khi đang tải lại trong khối lỗi, thử lại thành công
 * mà focus trong khối lỗi thì chuyển tới dòng đếm (tabIndex -1),
 * tải lỗi mà focus trong lưới thì chuyển tới khối lỗi
 * (tabIndex -1) thay vì rơi về body. Ô '—' thành gạch
 * aria-hidden + sr-only "Không có dữ liệu" như ManageBrowse.
 * Nhãn tải lại kèm ngữ cảnh danh sách (chữ nhìn thấy = tên truy
 * cập, Label-in-Name). Trường sai khi kiểm tra tại chỗ được
 * nhận focus ngay. Giữ nguyên nghiệp vụ/payload/testid/onClick,
 * đích chạm 44px, tiếng Việt có dấu.
 *
 * Residual: nút Thử lại trong ErrorState và vùng cuộn ngang của
 * AppTable thuộc @his-next/ui-web (ngoài phạm vi vòng này) —
 * nút vẫn tên chung "Thử lại" chưa aria-disabled/aria-busy
 * (đã khóa gửi trùng + có dòng status bù ở phía lưới), bảng
 * AppTable vẫn chưa cuộn ngang bằng bàn phím được. Trình đọc
 * màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong VM — không
 * nhận đã kiểm; test chỉ khóa cấu trúc ARIA/focus/trạng thái.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const noticeGroups = comp('NoticeGroups.tsx');
const noticeTabs = comp('NoticeTabs.tsx');
const tinNhan = comp('TinNhanClient.tsx');
const sysConfig = comp('SysConfigClient.tsx');
const sso = comp('SsoAdminGrids.tsx');

describe('MRQC r27 S3 a11y — SsoAdminGrids giữ focus khi thử lại / lỗi phân trang', () => {
  it('không xóa lỗi lúc bắt đầu tải, khóa gửi trùng, status khi đang tải lại trong khối lỗi', () => {
    expect(sso).not.toMatch(/setLoading\(true\);\s*setError\(null\);/);
    expect(sso).toContain('if (loadingRef.current) return;');
    expect(sso).toContain('loadingRef.current = true;');
    expect(sso).toContain('Đang tải lại {gridLabel}…');
    expect(sso).toMatch(/\{loading \? \(\s*<p role="status"/);
  });

  it('thử lại thành công: focus trong khối lỗi chuyển tới dòng đếm; lỗi khi focus trong lưới chuyển tới khối lỗi', () => {
    expect(sso).toContain('const focusInError = errorRef.current?.contains(document.activeElement) ?? false;');
    expect(sso).toContain('if (focusInError) requestAnimationFrame(() => countRef.current?.focus());');
    expect(sso).toContain('const focusInGrid = gridRef.current?.contains(document.activeElement) ?? false;');
    expect(sso).toContain('if (focusInGrid) requestAnimationFrame(() => errorRef.current?.focus());');
    expect(sso).toContain('ref={errorRef}');
    expect(sso).toContain('ref={countRef}');
    expect(sso).toContain('ref={gridRef}');
    // Đích focus không vào thứ tự Tab, có viền focus mẫu 3.
    expect(sso).toMatch(/ref=\{errorRef\} tabIndex=\{-1\}[^>]*focus-visible:outline-\[#003087\]/);
    expect(sso).toMatch(/ref=\{countRef\} tabIndex=\{-1\}[^>]*focus-visible:outline-\[#003087\]/);
  });

  it('regression: onRetry/phân trang/tìm kiếm giữ nguyên, không disabled thật', () => {
    expect(sso).toContain('onRetry={() => void load()}');
    expect(sso).toContain('aria-label={`Tìm kiếm ${gridLabel}`}');
    expect(sso).toContain('aria-disabled={loading || page <= 1 || undefined}');
    expect(sso).toContain('aria-disabled={loading || page >= Math.max(1, grid.total) || undefined}');
    expect(sso).not.toContain('disabled={loading}');
  });
});

describe('MRQC r27 S3 a11y — ô rỗng có chữ cho trình đọc màn hình', () => {
  it('cả ba màn dùng gạch aria-hidden + sr-only "Không có dữ liệu" như ManageBrowse', () => {
    for (const src of [tinNhan, sso, sysConfig]) {
      expect(src).toContain('function cellValueNode(s: string)');
      expect(src).toContain('<span aria-hidden="true">—</span>');
      expect(src).toContain('<span className="sr-only">Không có dữ liệu</span>');
    }
  });

  it('tin nhắn: mọi cột hai bảng bọc cellValueNode, bệnh nhân rỗng cả hai không lặp chữ', () => {
    expect(tinNhan).toContain('render: (r: Row) => cellValueNode(fmt(r.Title))');
    expect(tinNhan).toContain('render: (r: Row) => cellValueNode(fmt(firstNonBlank(r.GroupName, r.GroupTag)))');
    expect(tinNhan).toContain('render: (r: Row) => cellValueNode(formatCellValue(r.CreateTime, \'CreateTime\'))');
    expect(tinNhan).toContain("if (fmt(p.xm) === '—' && fmt(p.jzh) === '—') return cellValueNode('—');");
    expect(tinNhan).not.toContain('render: (r: Row) => fmt(r.Title)');
  });

  it('SSO + cấu hình: cột bọc cellValueNode, nút chọn cấu hình giữ tên cũ', () => {
    expect(sso).toContain('render: (r: SysLogRow) => cellValueNode(text(r.account))');
    expect(sso).toContain('render: (r: RoleRow) => cellValueNode(text(r.name))');
    expect(sso).not.toContain('render: (r: SysLogRow) => text(r.account)');
    expect(sysConfig).toContain('<td className="break-words px-3 py-2">{cellValueNode(text(row.Name))}</td>');
    expect(sysConfig).toContain("{cellValueNode(formatCellValue(row.LastModifyTime ?? '', 'lastModifyTime'))}");
    expect(sysConfig).toContain('aria-label={`Chọn cấu hình ${text(row.Code)} để sửa`}');
  });
});

describe('MRQC r27 S3 a11y — nhãn tải lại kèm ngữ cảnh, trường sai nhận focus', () => {
  it('NoticeGroups/NoticeTabs: chữ nhìn thấy nói rõ danh sách nào', () => {
    expect(noticeGroups).toContain('searchLabel="Tải lại danh sách nhóm thông báo"');
    expect(noticeGroups).not.toContain('searchLabel="Tải lại"');
    expect(noticeTabs).toContain('searchLabel="Tải lại danh sách tin chưa đọc"');
    expect(noticeTabs).toContain('searchLabel="Tải lại danh sách tin chờ xử lý"');
    expect(noticeTabs).not.toContain('searchLabel="Tải lại danh sách"');
    // Regression: tab/tabpanel vòng 15 giữ nguyên.
    expect(noticeTabs).toContain('role="tablist"');
    expect(noticeTabs).toContain('aria-controls={tab === \'chua-doc\' ? \'notice-panel-chua-doc\' : undefined}');
  });

  it('tin nhắn: kiểm tra tại chỗ chuyển focus tới trường sai (id khớp)', () => {
    expect(tinNhan).toContain('id="mrqc-tin-nhan-zyysgh"');
    expect(tinNhan).toContain('id={`mrqc-tin-nhan-${f.name}`}');
    for (const field of ['zyysgh', 'zyys', 'fknr', 'zkrq', 'qxclsj']) {
      expect(tinNhan).toContain(`document.getElementById('mrqc-tin-nhan-${field}')?.focus();`);
    }
    // Lỗi máy chủ vẫn không đánh dấu trường (mẫu vòng 7).
    expect(tinNhan).toContain('aria-describedby={fieldError === f.name ? \'mrqc-tin-nhan-error\' : undefined}');
  });

  it('cấu hình: kiểm tra tại chỗ chuyển focus tới ô Mã / Giá trị mới', () => {
    expect(sysConfig).toContain('const codeRef = useRef<HTMLInputElement | null>(null);');
    expect(sysConfig).toContain('ref={codeRef}');
    expect(sysConfig).toMatch(/if \(!code\.trim\(\)\) \{ setFieldError\('code'\);[^}]*codeRef\.current\?\.focus\(\); return; \}/);
    expect(sysConfig).toMatch(/if \(!value\.trim\(\)\) \{ setFieldError\('value'\);[^}]*valueRef\.current\?\.focus\(\); return; \}/);
  });
});
