import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 17 — S3 tiếp cận (a11y), chỉ src/components/** +
 * test này (nền af776faf0). Cụm khuyết thật còn sót sau vòng
 * 13–16 (aria-disabled giữ focus + aria-busy trên nút chính):
 *
 * 1) Nút "Tìm kiếm" của SsoAdminGrids (nhật ký hệ thống + vai
 *    trò) là nút gửi biểu mẫu DUY NHẤT trong components/** chưa
 *    có aria-disabled/aria-busy và onSubmit không chặn khi đang
 *    tải: người dùng bàn phím/trình đọc màn hình bấm lại trong
 *    lúc tải không nghe trạng thái bận/khóa, nhãn không đổi, và
 *    gửi trùng được (mọi biểu mẫu anh em đã chặn từ vòng 14).
 *    btnCls còn lớp chết `disabled:opacity-50` (nút không bao
 *    giờ disabled thật) nên trạng thái khóa cũng không hiện mờ.
 * 2) Bốn nút chính còn lại đã aria-disabled khi đang xử lý
 *    nhưng thiếu aria-busy đi kèm như mọi nút anh em: "Nhóm
 *    DRG" + "Chạy nhóm hàng loạt" (DrgGroupForm), "Truy vấn" +
 *    "Lưu cấu hình" (SysConfigClient) — trình đọc màn hình
 *    nghe nút bị khóa mà không biết hệ thống đang bận xử lý.
 *
 * Sửa đúng mẫu anh em vòng 14: aria-disabled + aria-busy cùng
 * điều kiện, chặn gửi trùng tại handler, nhãn "Đang xử lý…"
 * khi tải, lớp mờ/con trỏ theo aria-disabled. Giữ nguyên
 * nghiệp vụ/payload/testid/aria-label, mẫu 3 một xanh #003087,
 * tiếng Việt có dấu, đích chạm 44px không đổi.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca)
 * BLOCKED — không có trong VM; test chỉ khóa cấu trúc
 * ARIA/focus, không chứng minh trải nghiệm đọc màn hình.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const ssoGrids = read('src/components/SsoAdminGrids.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const manageBrowse = read('src/components/ManageBrowse.tsx');

describe('MRQC r17 S3 a11y — nút Tìm kiếm lưới SSO: aria-disabled + aria-busy, chặn gửi trùng', () => {
  it('tiền đề: mẫu anh em ManageBrowse đã aria-disabled + aria-busy + chặn onSubmit khi tải', () => {
    expect(manageBrowse).toContain(
      '<AppButton type="submit" aria-disabled={loading || undefined} aria-busy={loading || undefined}',
    );
    expect(manageBrowse).toContain('if (loading) return;');
  });

  it('nút Tìm kiếm khai aria-disabled + aria-busy theo loading, tên truy cập giữ nguyên', () => {
    expect(ssoGrids).toContain('aria-disabled={loading || undefined}');
    expect(ssoGrids).toContain('aria-busy={loading || undefined}');
    expect(ssoGrids).toContain('aria-label={`Tìm kiếm ${gridLabel}`}');
    // Không quay lại disabled thật (focus rơi về body) hay lớp chết của nó.
    expect(ssoGrids).not.toContain(' disabled={');
    expect(ssoGrids).not.toContain(' disabled:opacity-50');
  });

  it('onSubmit chặn gửi trùng khi đang tải, nhãn đổi Đang xử lý… như anh em', () => {
    expect(ssoGrids).toContain('if (loading) return;');
    expect(ssoGrids).toContain("{loading ? 'Đang xử lý…' : 'Tìm kiếm'}");
  });

  it('lớp mờ/con trỏ khóa theo aria-disabled, đích chạm 44px giữ nguyên', () => {
    expect(ssoGrids).toContain('aria-disabled:cursor-not-allowed aria-disabled:opacity-50');
    expect(ssoGrids).toContain('min-h-[44px]');
  });
});

describe('MRQC r17 S3 a11y — nút chính DRG/cấu hình: aria-busy đi kèm aria-disabled', () => {
  it('DrgGroupForm: cả hai nút nhóm DRG khai aria-busy cùng điều kiện aria-disabled', () => {
    expect(drg).toContain("aria-disabled={phase === 'loading' || undefined}");
    expect(drg).toContain("aria-busy={phase === 'loading' || undefined}");
    expect(drg).toContain("aria-disabled={batchPhase === 'loading' || undefined}");
    expect(drg).toContain("aria-busy={batchPhase === 'loading' || undefined}");
  });

  it('SysConfigClient: Truy vấn + Lưu cấu hình khai aria-busy cùng điều kiện aria-disabled', () => {
    expect(sysConfig).toContain('aria-disabled={loading || undefined} aria-busy={loading || undefined}');
    expect(sysConfig).toContain('aria-disabled={busy || undefined} aria-busy={busy || undefined}');
  });
});
