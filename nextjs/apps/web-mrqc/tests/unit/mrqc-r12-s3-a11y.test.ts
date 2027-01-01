import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 12 — S3 tiếp cận (a11y), chỉ src/components
 * (ChamDiemClient/DonXinClient/HangMucClient/SysConfigClient/
 * TinNhanClient — tránh src/app của S2), không lib/globals/docs
 * (nền b9040e037). Khuyết thật còn sót sau vòng 11: nút Thử lại
 * (chấm điểm/đơn xin/hạng mục/cấu hình/tin chờ xử lý/tin đã gửi),
 * nút Truy vấn/Lưu cấu hình và nút Xóa hạng mục bị `disabled`
 * ngay sau khi bấm — nút đang focus bị khóa làm focus rơi về
 * body, người dùng bàn phím/trình đọc màn hình mất vị trí.
 * Sửa một họ: aria-disabled + chặn handler khi đang tải/xử lý
 * (giữ focus, không gửi trùng), trạng thái mờ/con trỏ giữ nguyên
 * bằng lớp điều kiện. Giữ nguyên nghiệp vụ/payload/testid, mẫu 3
 * một xanh #003087, tiếng Việt có dấu, đích chạm 44px giữ nguyên.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test chỉ khóa cấu trúc ARIA/focus/44px, không
 * chứng minh trải nghiệm đọc màn hình thật.
 * Residual cho parent khi merge (ngoài phạm vi slice, test cũ khóa
 * nguyên văn onClick Thử lại): cập nhật 7 assertion ở
 * dot1550/dot1562/dot1616/dot1624 sang dạng có chặn
 * `if (!loading) void load(...)` / `if (!loadingLists) ...` —
 * nghiệp vụ thử lại đúng lần yêu cầu lỗi giữ nguyên.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const chamDiem = comp('ChamDiemClient.tsx');
const donXin = comp('DonXinClient.tsx');
const hangMuc = comp('HangMucClient.tsx');
const sysConfig = comp('SysConfigClient.tsx');
const tinNhan = comp('TinNhanClient.tsx');

describe('MRQC r12 S3 a11y — nút Thử lại giữ focus khi đang tải', () => {
  it('chấm điểm/đơn xin/hạng mục/cấu hình: aria-disabled + chặn onClick, không disabled', () => {
    expect(chamDiem).toContain('aria-label="Thử lại tải bảng chấm điểm"');
    expect(chamDiem).toContain('aria-disabled={loading || undefined}');
    expect(chamDiem).toContain('onClick={() => { if (!loading) void load(requestedFor ?? undefined); }}');
    expect(chamDiem).not.toContain('disabled={loading}');

    expect(donXin).toContain('aria-label="Thử lại tải danh sách đơn xin"');
    expect(donXin).toContain('aria-disabled={loading || undefined}');
    expect(donXin).toContain('onClick={() => { if (!loading) void load(requestedStatus); }}');
    expect(donXin).not.toContain('disabled={loading}');

    expect(hangMuc).toContain('aria-label="Thử lại tải danh sách hạng mục"');
    expect(hangMuc).toContain('aria-disabled={loading || undefined}');
    expect(hangMuc).toContain('onClick={() => { if (!loading) void load(requestedFor ?? blmbId); }}');
    expect(hangMuc).not.toContain('disabled={loading}');

    expect(sysConfig).toContain('aria-label="Thử lại tải danh sách cấu hình"');
    expect(sysConfig).toContain('aria-disabled={loading || undefined}');
    expect(sysConfig).toContain('onClick={() => { if (!loading) void load(requestedKeyword); }}');
    expect(sysConfig).not.toContain('disabled={loading}');
  });

  it('tin chờ xử lý/tin đã gửi: cả hai nút Thử lại aria-disabled + chặn, không disabled', () => {
    expect(tinNhan).toContain('aria-label="Thử lại tải tin chờ xử lý"');
    expect(tinNhan).toContain('aria-label="Thử lại tải tin đã gửi"');
    expect(tinNhan.match(/aria-disabled=\{loadingLists \|\| undefined\}/g)).toHaveLength(2);
    expect(
      tinNhan.match(/onClick=\{\(\) => \{ if \(!loadingLists\) void loadSent\(requestedStatus\); \}\}/g),
    ).toHaveLength(2);
    expect(tinNhan).not.toContain('disabled={loadingLists}');
  });

  it('trạng thái khóa vẫn thấy bằng mắt: mờ + con trỏ cấm, đích chạm 44px giữ nguyên', () => {
    for (const src of [chamDiem, donXin, hangMuc, sysConfig, tinNhan]) {
      expect(src).toContain('min-h-[44px]');
      expect(src).toContain("cursor-not-allowed opacity-50");
    }
  });
});

describe('MRQC r12 S3 a11y — nút gửi/xóa giữ focus khi đang xử lý', () => {
  it('Truy vấn/Lưu cấu hình: aria-disabled theo loading/busy + chặn gửi trùng trong onSubmit', () => {
    expect(sysConfig).toContain('aria-disabled={busy || undefined}');
    expect(sysConfig).not.toContain('disabled={busy}');
    // Chặn cả đường Enter trong ô nhập, không chỉ bấm nút.
    expect(sysConfig).toContain('onSubmit={(e) => { e.preventDefault(); if (loading) return; void load(keyword); }}');
    expect(sysConfig).toContain('if (busy) return;');
    // Trạng thái khóa thấy bằng mắt qua lớp điều kiện trên nút gửi.
    expect(sysConfig).toContain("${loading ? ' cursor-not-allowed opacity-50' : ''}");
    expect(sysConfig).toContain("${busy ? ' cursor-not-allowed opacity-50' : ''}");
  });

  it('Xóa hạng mục: aria-disabled khi đang xóa dòng khác, guard sẵn có chặn gọi trùng', () => {
    expect(hangMuc).toContain('aria-disabled={removingId !== null || undefined}');
    expect(hangMuc).not.toContain('disabled={removingId !== null}');
    expect(hangMuc).not.toContain('disabled:opacity-50');
    // Guard nghiệp vụ giữ nguyên: đang xóa thì remove() không gọi API nữa.
    expect(hangMuc).toContain('if (removingId !== null) return;');
    // Tên truy cập theo dòng giữ nguyên.
    expect(hangMuc).toContain('aria-label={`Xóa hạng mục ${fmt(r.Name)}, mã ${fmt(r.Code)}`}');
  });
});
