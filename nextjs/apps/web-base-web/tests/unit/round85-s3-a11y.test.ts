import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 85 slice S3 web-base-web — ô trống trong bảng chỉ hiện
 * dấu gạch "—" trần ở bốn component còn sót.
 *
 * Quy trình 6 bước: Planning (rà src/components theo lớp khuyết
 * forced-colors Highlight/GrayText, focus, aria, đích chạm
 * 44px; các lớp đó đã phủ rộng vòng 51–84 — còn sót cụm ô
 * trống dấu gạch trần) → Review (mẫu đã chốt vòng 45 S3
 * ClientsDataPanel và vòng 71 S3 DetailGroups: dấu gạch
 * aria-hidden kèm sr-only "Chưa có…" vì trình đọc màn hình
 * thường bỏ qua dấu câu, ô trống nghe như ô rỗng không phân
 * biệt được thiếu dữ liệu với lỗi hiển thị) → Development
 * (test đỏ trước) → Testing (targeted heap768 + hồi quy liên
 * quan + tsc) → Review (diff chỉ 4 tệp src/components + test,
 * không Shell.tsx/globals.css, giữ nguyên dữ liệu, mã lọc,
 * data-testid, đích chạm) → Publishing (1 commit branch
 * slice, không merge/push).
 *
 * Khuyết thật: ChargeFeeBrowse (mã nhóm/mã phiên âm/phạm vi
 * ngoại-nội trú/hạng mục), DiagnoseLookup (mã chẩn đoán/tên/
 * mã ICD-10), ServerPagedBrowse (mọi cột dữ liệu + cột chi
 * tiết) và BaseDot160Tools (tên tính chất + nhãn ô tỉ lệ khi
 * thiếu tên) render thẳng chuỗi "—" cho giá trị thiếu. Người
 * dùng trình đọc màn hình duyệt bảng nghe ô trống trơn, không
 * biết trường đó chưa có dữ liệu; nhãn ô tỉ lệ BHYT còn đọc
 * nguyên dấu gạch khi dòng thiếu tên tính chất.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const charge = read('src/components/ChargeFeeBrowse.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const serverPaged = read('src/components/ServerPagedBrowse.tsx');
const dot160 = read('src/components/BaseDot160Tools.tsx');

const dash = (srText: string) =>
  `<span aria-hidden="true">—</span><span className="sr-only">${srText}</span>`;

describe('vòng 85 S3 — ô trống dấu gạch có chữ cho trình đọc màn hình', () => {
  it('ChargeFeeBrowse: bốn ô trống nêu rõ thiếu gì, không còn dấu gạch trần', () => {
    expect(charge).toContain(dash('Chưa có mã nhóm'));
    expect(charge).toContain(dash('Chưa có tên nhóm'));
    expect(charge).toContain(dash('Chưa có mã phiên âm'));
    expect(charge).toContain(dash('Chưa rõ ngoại trú / nội trú'));
    expect(charge).toContain(dash('Chưa có mã nhóm nên không xem được hạng mục'));
    expect(charge).not.toContain("fmt(r.dlCode) === '—' ? '—'");
    expect(charge).not.toContain("fmt(r.py) === '—' ? '—'");
    expect(charge).not.toContain("if (!code || code === '—') return '—';");
  });

  it('DiagnoseLookup: mã/tên/mã ICD-10 trống đều có chữ sr-only', () => {
    expect(diagnose).toContain(dash('Chưa có mã chẩn đoán'));
    expect(diagnose).toContain(dash('Chưa có tên chẩn đoán'));
    expect(diagnose).toContain(dash('Chưa có mã ICD-10 gốc'));
    expect(diagnose).not.toContain("cell(row.ZDDM_ICD10) === '—' ? '—'");
  });

  it('ServerPagedBrowse: cột dữ liệu và cột chi tiết trống có chữ sr-only', () => {
    expect(serverPaged).toContain(dash('Chưa có dữ liệu'));
    expect(serverPaged).toContain(dash('Chưa có mã chi tiết'));
    expect(serverPaged).not.toContain("return !code || code === '—' ? (\n                      '—'");
  });

  it('BaseDot160Tools: tên tính chất trống có chữ, nhãn ô tỉ lệ không đọc dấu gạch', () => {
    expect(dot160).toContain(dash('Chưa có tên tính chất'));
    expect(dot160).toContain("'chưa có tên tính chất'");
    expect(dot160).not.toContain("identityText(r.xzId) || '—'}");
  });

  it('giữ nguyên tiền đề dữ liệu: hàm format vẫn trả dấu gạch làm mốc thiếu', () => {
    expect(charge).toContain("return identityText(v) || '—';");
    expect(diagnose).toContain("return identityText(v) || '—';");
    expect(serverPaged).toContain("return identityText(v) || '—';");
  });
});
