import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 28 S2 (UI, chỉ src/components) — họ tràn mobile/chuỗi
 * liền còn sót ở ba màn anh em chưa được vòng 27 chạm tới (vòng 27
 * đã sửa ChamDiem/HangMuc/DonXin/HangMucTypes):
 * - PatientSearch + StaffByDuty: ô nhập/chọn thiếu chốt bề rộng
 *   w-full/min-w-0/max-w-full như mọi ô nhập anh em (nhãn lưới
 *   min-width auto nên ô ngày/tìm kiếm ép tràn màn hẹp), khối lỗi
 *   máy chủ + dòng đếm chưa ngắt chuỗi liền, ô bảng hiện chuỗi thô
 *   (tên/số nhập viện/khoa/mã nhân viên liền dài ép bảng cuộn rất
 *   xa), khối hồ sơ đang chọn (tên/số nhập viện/khoa/giường/bác sĩ)
 *   chưa ngắt chuỗi.
 * - SysConfigClient: ô nhập duy nhất còn text-sm (14px) — iOS tự
 *   phóng to trang khi chạm vào ô nhập dưới 16px, lệch chuẩn
 *   text-base của portal; lỗi/thông báo/dòng đếm chứa từ khóa và
 *   mã cấu hình người dùng gõ (chuỗi liền) chưa ngắt được; nút mã
 *   cấu hình trong bảng chưa ngắt chuỗi liền.
 * Lưu ý phạm vi: nút "Bỏ chọn" 32px/hàng lá 36px nằm ở
 * src/app/nguoi-dung/chon/UserSelectorClient.tsx (ngoài
 * src/components của vòng này) nên để residual, không chạm.
 * Giữ mẫu 3: trắng chủ đạo, một xanh #003087, không gradient,
 * đích chạm 44px, tiếng Việt có dấu.
 */
const root = resolve(__dirname, '../..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');
const patient = read('src/components/PatientSearch.tsx');
const staff = read('src/components/StaffByDuty.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');

const WRAP = 'break-words [overflow-wrap:anywhere]';
const CELL = `<span className="${WRAP}">`;
const count = (src: string, needle: string) => src.split(needle).length - 1;

/** Dòng mã nguồn đầu tiên chứa needle (khẳng định class cùng dòng). */
function lineWith(src: string, needle: string): string {
  const line = src.split('\n').find((l) => l.includes(needle));
  expect(line, `không tìm thấy dòng chứa: ${needle}`).toBeDefined();
  return line as string;
}

describe('mrqc r28 s2 ui: ô nhập chốt bề rộng, chữ 16px', () => {
  it('PatientSearch: 4 ô nhập/chọn đủ w-full/min-w-0/max-w-full + 44px + text-base', () => {
    expect(
      count(
        patient,
        'className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
      ),
    ).toBe(4);
    expect(count(patient, 'className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800"')).toBe(4);
  });

  it('StaffByDuty: inputCls đủ chốt bề rộng như màn anh em', () => {
    expect(staff).toContain(
      "'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'",
    );
    expect(count(staff, 'className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800"')).toBe(2);
  });

  it('SysConfigClient: ô nhập lên text-base (hết phóng to iOS), đủ chốt bề rộng', () => {
    expect(sysConfig).toContain(
      "const inputCls = 'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';",
    );
    expect(sysConfig).not.toContain('px-3 py-2 text-sm focus-visible');
    expect(count(sysConfig, 'className="min-w-0 text-sm text-slate-700"')).toBe(3);
  });
});

describe('mrqc r28 s2 ui: ngắt chuỗi liền ở lỗi/đếm/ô bảng', () => {
  it('PatientSearch: gốc co được, lỗi + đếm + ô bảng ngắt chuỗi liền', () => {
    expect(patient).toContain('<div className="mt-4 min-w-0 max-w-full">');
    expect(lineWith(patient, '<span role="alert"')).toContain(`min-w-0 ${WRAP}`);
    expect(lineWith(patient, 'ref={resultCountRef}')).toContain(WRAP);
    expect(count(patient, CELL)).toBeGreaterThanOrEqual(5);
    expect(patient).not.toContain("render: (r: Row) => fmt(r.Xm)");
    expect(patient).not.toContain("render: (r: Row) => fmt(r.Zyh)");
  });

  it('PatientSearch: hồ sơ đang chọn ngắt được tên/số nhập viện/khoa liền dài', () => {
    expect(lineWith(patient, 'aria-label="Hồ sơ đang chọn"')).toContain('min-w-0 max-w-full');
    expect(patient).toContain(`<h2 className="${WRAP} text-base font-semibold text-slate-900">`);
    expect(patient).toContain(`<p className="mt-1 ${WRAP} text-sm text-slate-600">`);
    expect(lineWith(patient, 'className="inline-flex min-h-[44px] max-w-full items-center')).toContain(
      'max-w-full',
    );
  });

  it('StaffByDuty: gốc co được, lỗi + đếm + ô bảng ngắt chuỗi liền', () => {
    expect(staff).toContain('<section className="mt-6 min-w-0 max-w-full" aria-label="Nhân viên theo chức vụ">');
    expect(lineWith(staff, '<span role="alert"')).toContain(`min-w-0 ${WRAP}`);
    expect(lineWith(staff, 'ref={resultCountRef}')).toContain(WRAP);
    expect(count(staff, CELL)).toBeGreaterThanOrEqual(3);
    expect(staff).not.toContain('render: (r: Row) => fmt(r.StaffName)');
    expect(staff).not.toContain('render: (r: Row) => fmt(r.StaffGh)');
  });

  it('SysConfigClient: lỗi/thông báo/đếm chứa từ khóa + mã liền dài ngắt được', () => {
    expect(sysConfig).toContain('<section className="mt-4 min-w-0 max-w-full" data-testid="sys-config">');
    expect(lineWith(sysConfig, '<span role="alert"')).toContain(`min-w-0 ${WRAP}`);
    expect(lineWith(sysConfig, 'id="mrqc-sysconfig-error"')).toContain(WRAP);
    expect(lineWith(sysConfig, 'ref={resultCountRef}')).toContain(WRAP);
    expect(sysConfig).toContain(`<p className="mb-2 ${WRAP} text-sm text-slate-600" role="status">`);
    expect(lineWith(sysConfig, '(mã đã lưu:')).toContain(WRAP);
    expect(lineWith(sysConfig, 'colSpan={6}')).toContain(WRAP);
    // Nút mã cấu hình: mã liền dài ngắt trong nút, không ép bảng.
    expect(lineWith(sysConfig, 'max-w-full items-center break-words')).toContain(
      'max-w-full items-center break-words [overflow-wrap:anywhere]',
    );
  });

  it('giữ mẫu 3: không gradient, xanh #003087 còn nguyên', () => {
    for (const src of [patient, staff, sysConfig]) {
      expect(src).not.toContain('gradient');
      expect(src).toContain('#003087');
    }
  });
});
