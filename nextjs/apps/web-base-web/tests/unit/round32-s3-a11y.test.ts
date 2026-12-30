import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 32 slice S3 web-base-web — a11y/biểu mẫu, họ disjoint:
 * AppOrgAuthClient (ủy quyền cơ sở cho ứng dụng). Vòng 22 S4 đã
 * làm nhãn ô tích/nút + cuộn bàn phím, vòng 27 S3 đã đưa tiêu
 * điểm tới kết quả SAU ghi/tải lại, nhưng chưa chạm thuộc tính
 * vô hiệu gốc của chính các điều khiển trong tệp. Tránh trùng
 * vòng 21–31 (lưới CRUD, phân trang, tab, hộp thoại, panel
 * chọn/cây chọn, nút tải lại/đăng xuất/đăng nhập, đổi mật
 * khẩu, trang hệ thống, tỉ lệ BHYT/xuất Excel) và tránh
 * Shell.tsx + file premium S2 có thể chạm.
 * Quy trình sáu bước: (1) Planning: rà WCAG 2.2 AA — 2.4.3
 * thứ tự tiêu điểm, 2.4.7 tiêu điểm nhìn thấy, 3.3.1 nhận
 * diện lỗi, 4.1.2 tên/vai trò/trạng thái, 4.1.3 thông báo
 * trạng thái, 1.4.3 tương phản, 2.5.8 đích chạm. Lỗi thật
 * tìm được: (a) nút Lưu/Ủy quyền tất cả/Hủy tất cả, ô chọn
 * ứng dụng, ô tích cơ sở và hai nút tải lại đều dùng
 * disabled gốc — bấm Lưu bằng Enter thì nút đang giữ tiêu
 * điểm tự vô hiệu, tiêu điểm rơi về body suốt lúc ghi (vòng
 * 27 chỉ cứu tiêu điểm sau khi ghi xong); thay đổi bên ngoài
 * đặt staleAuth trong lúc ô tích đang giữ tiêu điểm cũng gỡ
 * tiêu điểm khỏi ô tích; điều khiển disabled gốc còn bị
 * trình đọc màn hình bỏ qua nên trạng thái khóa không đọc
 * được tại chỗ; (b) lỗi nhóm "chưa chọn cơ sở" chỉ gắn
 * aria-describedby lên thẻ ul, ô tích đầu tiên được đưa tiêu
 * điểm tới không mang mô tả lỗi nên người dùng nghe tên cơ
 * sở mà không nghe lý do bị đưa tới đó; (c) vùng ủy quyền
 * chưa có aria-busy cấp vùng khi đang ghi. Senior tự duyệt:
 * mọi điều khiển chuyển sang aria-disabled đúng điều kiện
 * khóa cũ + guard ở đầu handler (mẫu vòng 25 S4b/28/31),
 * tiêu điểm ở lại điều khiển trong lúc busy/stale, kết quả
 * vẫn được đưa tiêu điểm tới như vòng 27; ô tích mang
 * aria-describedby trỏ lỗi nhóm khi có lỗi; section có
 * aria-busy khi đang ghi; Enter trong ô tìm cơ sở giữ
 * nguyên không gửi (lọc trực tiếp, tuyệt đối không kích
 * hoạt Lưu gây ghi ngoài ý định). Không đổi API/nghiệp
 * vụ/nhãn/data-testid, đích chạm ≥44px, tương phản AA,
 * focus-visible xanh nước biển giữ nguyên. DOD: test đỏ
 * trước, targeted xanh, tsc phạm vi xanh, tiếng Việt có dấu.
 * (2) Review kế hoạch: 1 file mã + test này + tài liệu vòng
 * + cập nhật tương đương ba khóa cũ (dot-r22-s3-premium,
 * round14-s3, round16-s1 khóa chuỗi disabled của nút hành
 * động), không nới điều kiện chặn. (3) Development như trên.
 * (4) Testing: test này + round14-s3 + round16-s1 +
 * round27-s3 + dot3359, tsc phạm vi app, không
 * build/login/POST thật. (5) Review kết quả: đối chiếu điều
 * kiện khóa bằng đúng điều kiện cũ, guard chặn ghi/tải/đổi
 * ứng dụng khi aria-disabled, tiêu điểm không rơi khi
 * busy/stale. (6) Publishing: parent merge/push, worker chỉ
 * commit trên nhánh dot-r32-baseweb-s3-a11y.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình
 * thật (NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm
 * live trong slice này; web-checker live của vòng cần xác
 * nhận bằng bàn phím thật: Enter ở nút Lưu giữ tiêu điểm ở
 * nút trong lúc ghi rồi tới thông báo, ô tích giữ tiêu điểm
 * khi trạng thái cũ khóa danh sách, lỗi nhóm được đọc kèm
 * ô tích đầu tiên.
 */

const appRoot = join(__dirname, '..', '..');
const src = readFileSync(
  join(appRoot, 'src/components/AppOrgAuthClient.tsx'),
  'utf8',
);

function tagAround(testId: string, span = 1800): string {
  const i = src.indexOf(testId);
  expect(i, `thiếu data-testid ${testId}`).toBeGreaterThan(-1);
  return src.slice(Math.max(0, i - 200), i + span);
}

function luminance(hex: string): number {
  const channels = [0, 2, 4].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 32 S3 — không còn disabled gốc gỡ tiêu điểm', () => {
  it('toàn tệp không còn thuộc tính disabled gốc trên điều khiển', () => {
    expect(src).not.toContain(' disabled=');
    expect(src).not.toMatch(/(?<!aria-)disabled:cursor-not-allowed/);
  });

  it('nút Lưu: aria-disabled đúng điều kiện cũ + guard chặn ghi', () => {
    const save = tagAround('app-org-auth-save');
    expect(save).toContain('aria-disabled={busy || !dirty || staleAuth}');
    expect(save).toContain('aria-busy={busy || undefined}');
    expect(save).toContain('aria-disabled:cursor-not-allowed');
    expect(src).toContain(
      'onClick={() => { if (busy || !dirty || staleAuth) return; save(); }}',
    );
  });

  it('Ủy quyền tất cả/Hủy tất cả: aria-disabled + guard trước hộp xác nhận', () => {
    for (const id of ['app-org-auth-all', 'app-org-auth-cancel-all']) {
      const tag = tagAround(id);
      expect(tag).toContain('aria-disabled={busy || staleAuth}');
      expect(tag).toContain('aria-disabled:cursor-not-allowed');
    }
    expect(src).toContain(
      "onClick={() => { if (busy || staleAuth) return; setConfirmAction('all'); }}",
    );
    expect(src).toContain(
      "onClick={() => { if (busy || staleAuth) return; setConfirmAction('cancel-all'); }}",
    );
  });

  it('ô tích cơ sở: aria-disabled khi busy/stale + guard onChange giữ tiêu điểm', () => {
    const check = tagAround('app-org-auth-check-${org.id}');
    expect(check).toContain('aria-disabled={busy || staleAuth}');
    expect(check).toContain('aria-disabled:cursor-not-allowed');
    const onChange = src.slice(src.indexOf('data-testid={`app-org-auth-check-'));
    expect(onChange.slice(0, 800)).toContain(
      'if (busy || staleAuth) return;',
    );
  });

  it('ô chọn ứng dụng: aria-disabled khi busy + guard khôi phục giá trị', () => {
    const select = tagAround('app-org-auth-app');
    expect(select).toContain('aria-disabled={busy}');
    expect(select).toContain('aria-disabled:cursor-not-allowed');
    const onChange = src.slice(src.indexOf('data-testid="app-org-auth-app"'));
    expect(onChange.slice(0, 500)).toContain('if (busy) {');
    expect(onChange.slice(0, 500)).toContain('e.currentTarget.value = appId;');
  });

  it('hai nút tải lại: aria-disabled khi busy + guard, không tự gỡ tiêu điểm', () => {
    for (const id of ['app-org-auth-orgs-retry', 'app-org-auth-stale-reload']) {
      const tag = tagAround(id);
      expect(tag).toContain('aria-disabled={busy}');
      expect(tag).toContain('aria-disabled:cursor-not-allowed');
      expect(tag).toContain('if (busy) return;');
    }
  });

  it('ghi hai lần liên tiếp bị chặn ngay tại runWrite', () => {
    const runWrite = src.slice(src.indexOf('async function runWrite'));
    expect(runWrite.slice(0, 400)).toContain('if (busyRef.current) return;');
    expect(runWrite.slice(0, 400)).toContain('busyRef.current = true;');
  });
});

describe('vòng 32 S3 — lỗi nhóm và trạng thái bận tới được', () => {
  it('ô tích mang mô tả lỗi nhóm khi chưa chọn cơ sở nào', () => {
    const check = tagAround('app-org-auth-check-${org.id}');
    expect(check).toContain(
      'aria-describedby={groupError ? groupErrorId : undefined}',
    );
    // Lỗi nhóm vẫn là role=alert và ul vẫn trỏ mô tả như cũ.
    expect(src).toContain('data-testid="app-org-auth-group-error"');
    expect(src).toContain(
      'aria-describedby={groupError ? groupErrorId : undefined}',
    );
  });

  it('vùng ủy quyền báo aria-busy khi đang ghi', () => {
    const section = src.slice(src.indexOf('<section aria-label="Ủy quyền'));
    expect(section.slice(0, 300)).toContain('aria-busy={busy || undefined}');
  });

  it('Enter trong ô tìm cơ sở không kích hoạt Lưu/ghi ngoài ý định', () => {
    const search = tagAround('app-org-auth-search');
    expect(search).not.toContain('onKeyDown');
    expect(src).not.toContain('<form');
  });
});

describe('vòng 32 S3 — đích chạm, focus-visible, tương phản AA', () => {
  it('mọi nút/ô nhập giữ đích chạm tối thiểu 44px và viền ocean', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(10);
    expect((src.match(/min-w-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(6);
    expect(src).toContain(
      'focus-visible:outline-[var(--his-ocean-primary)]',
    );
    expect(src).not.toMatch(/tabIndex=\{[1-9]/);
  });

  it('tương phản AA cho chữ trạng thái khóa/lỗi trên nền trắng', () => {
    // --his-ocean-text-muted, red-700, --his-ocean-header,
    // --his-ocean-primary (chữ trắng trên nút Lưu).
    expect(contrast('476274', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('b91c1c', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0a4d73', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('ffffff', '0a5c8c')).toBeGreaterThanOrEqual(4.5);
  });

  it('không đổi API ghi: đúng ba action ghi cũ', () => {
    const posts = [...src.matchAll(/runWrite\('([A-Za-z_]+)'/g)].map(
      (m) => m[1],
    );
    expect(posts.sort()).toEqual([
      'Application_AuthAllOrganize',
      'Application_AuthCancelAllOrganize',
      'Application_UpdateAuthOrganizeList',
    ]);
  });
});
