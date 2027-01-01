import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 32 — S2 UI: khe tràn mobile/đích chạm/giá trị rỗng còn
 * sót sau vòng 30/31, ngoài phạm vi Shell/globals/session/a11y thuần.
 * TinNhanClient: ba span role="alert" không class trong hàng flex
 * (lỗi chứa chuỗi liền dài như URL/mã lỗi đẩy tràn, ép nút Thử lại),
 * khối lỗi/thành công không bẻ chuỗi liền, ba nút Thử lại + nút lọc
 * trạng thái mới có min-height 44px chưa có min-width/max-w-full.
 * DonXinClient: span lỗi itemDetails cùng khe. SysConfigClient: ô
 * bảng chỉ break-words (min-content của chuỗi liền dài như URL/JSON
 * trong Giá trị làm bảng phình ngang), nút Thử lại + btnCls thiếu
 * đích chạm ngang. StaffByDuty: nút Thử lại cùng khe. SsoAdminGrids:
 * từ khóa người dùng nhập được vọng lại trong dòng đếm/ghi chú mà
 * không bẻ chuỗi liền, nhãn tìm kiếm min-w-[220px] cứng tràn màn
 * hình hẹp hơn 220px, inputCls/btnCls/ghostCls thiếu co ngang, hàng
 * phân trang không flex-wrap. DrgGroupForm: ô số hồ sơ w-48 cứng
 * không max-w-full, hai nút gửi thiếu đích chạm ngang, ô đầu vào
 * Giới tính/Khoa/Chẩn đoán rỗng hiện ô trắng thay vì '—' như
 * cellText sẵn có của bảng hàng loạt. HangMucTypes: liên kết cây
 * đầy đủ thiếu min-width/max-w-full/bẻ dòng.
 * Mẫu 3 giữ nguyên: trắng chủ đạo, một xanh #003087, không
 * gradient/nhiều màu, chữ nhập 16px (text-base), tiếng Việt có dấu.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const tinNhan = read('src/components/TinNhanClient.tsx');
const donXin = read('src/components/DonXinClient.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const staff = read('src/components/StaffByDuty.tsx');
const sso = read('src/components/SsoAdminGrids.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const hangMucTypes = read('src/components/HangMucTypes.tsx');
const count = (src: string, needle: string) => src.split(needle).length - 1;
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';
const ALERT = 'className="min-w-0 break-words [overflow-wrap:anywhere]" role="alert"';
const RETRY = `min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 px-3 font-semibold ${FOCUS}`;

describe('MRQC r32 S2 — TinNhanClient hết tràn mobile, đủ đích chạm', () => {
  it('gốc/biểu mẫu/lưới trường co theo bề ngang', () => {
    expect(tinNhan).toContain('<div className="mt-4 min-w-0 max-w-full">');
    expect(tinNhan).toContain(
      'className="flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"',
    );
    expect(tinNhan).toContain('<div className="grid min-w-0 gap-4 md:grid-cols-2">');
  });

  it('ba span lỗi (bác sĩ/chờ xử lý/đã gửi) co và bẻ chuỗi liền như PatientSearch', () => {
    expect(count(tinNhan, ALERT)).toBe(2);
    expect(tinNhan).toContain(
      '<div className="flex min-w-0 flex-wrap items-center gap-2 break-words [overflow-wrap:anywhere] rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">',
    );
    expect(tinNhan).not.toContain('<span role="alert">{dclError}');
    expect(tinNhan).not.toContain('<span role="alert">{sentError}');
  });

  it('khối lỗi/thành công gửi tin bẻ chuỗi liền dài', () => {
    expect(
      count(
        tinNhan,
        '<span className="block min-w-0 break-words [overflow-wrap:anywhere]">',
      ),
    ).toBe(2);
  });

  it('ba nút Thử lại đủ đích chạm 44x44, không vượt khối lỗi', () => {
    expect(count(tinNhan, RETRY)).toBe(3);
  });

  it('nút lọc trạng thái tin đã gửi đủ đích chạm ngang, nhãn dài bẻ dòng', () => {
    expect(tinNhan).toContain(
      `className={\`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-full border px-4 text-sm font-medium ${FOCUS} \${`,
    );
  });
});

describe('MRQC r32 S2 — DonXinClient lỗi itemDetails bẻ chuỗi liền', () => {
  it('span lỗi chi tiết hạng mục co và bẻ mọi ký tự', () => {
    expect(donXin).toContain(ALERT);
    expect(donXin).not.toContain('<span role="alert">\n              Không tải được chi tiết');
  });
});

describe('MRQC r32 S2 — SysConfigClient ô bảng chuỗi liền + đích chạm', () => {
  it('ô Mã/Giá trị/Ghi chú/Người sửa/Sửa cuối bẻ mọi ký tự, bảng không phình ngang', () => {
    expect(sysConfig).toContain('<td className="break-words [overflow-wrap:anywhere] px-3 py-2">');
    expect(sysConfig).toContain(
      '<td className="max-w-[240px] break-words [overflow-wrap:anywhere] px-3 py-2">{cellValueNode(text(row.Value))}</td>',
    );
    expect(
      count(sysConfig, 'className="break-words [overflow-wrap:anywhere] px-3 py-2">{cellValueNode('),
    ).toBe(3);
    expect(sysConfig).toContain(
      'className="min-w-0 max-w-full overflow-x-auto rounded-md border border-slate-200 bg-white',
    );
  });

  it('nút Thử lại + nút Truy vấn/Lưu đủ đích chạm 44x44', () => {
    expect(sysConfig).toContain(RETRY);
    expect(sysConfig).toContain(
      `const btnCls = 'min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md bg-[#003087] px-4 py-2 text-sm font-semibold text-white ${FOCUS}';`,
    );
  });
});

describe('MRQC r32 S2 — StaffByDuty nút Thử lại + khối bảng co ngang', () => {
  it('nút Thử lại đủ đích chạm 44x44 như anh em vòng 31', () => {
    expect(staff).toContain(RETRY);
    expect(staff).toContain('<div className="grid min-w-0 gap-4 md:grid-cols-2">');
    expect(staff).toContain('<div className="mt-4 min-w-0 max-w-full" aria-busy={loading}>');
  });
});

describe('MRQC r32 S2 — SsoAdminGrids từ khóa vọng lại + nhãn tìm kiếm hẹp', () => {
  it('ghi chú đổi từ khóa và dòng đếm bẻ chuỗi liền của từ khóa đã nhập', () => {
    expect(sso).toContain(
      '<p className="mb-2 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600" role="status">',
    );
    expect(sso).toContain(
      'className="mb-2 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2',
    );
  });

  it('nhãn tìm kiếm không cứng 220px, ô nhập co ngang, chữ nhập vẫn 16px', () => {
    expect(sso).not.toContain('min-w-[220px]');
    expect(sso).toContain(
      '<label className="flex min-w-0 grow basis-56 flex-col gap-1 text-sm font-medium text-slate-800">',
    );
    expect(sso).toContain(
      `'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 py-2 text-base ${FOCUS}';`,
    );
  });

  it('nút Tìm kiếm/Trước/Sau đủ đích chạm ngang, hàng phân trang xuống dòng được', () => {
    expect(sso).toContain(
      `'inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md bg-[#003087] px-4 py-2 text-sm font-medium text-white ${FOCUS} aria-disabled:cursor-not-allowed aria-disabled:opacity-50';`,
    );
    expect(sso).toContain(
      `'inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 ${FOCUS} aria-disabled:cursor-not-allowed aria-disabled:opacity-50';`,
    );
    expect(sso).toContain(
      'className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700"',
    );
    expect(sso).toContain(
      '<span className="min-w-0 break-words [overflow-wrap:anywhere]">Trang {grid.page} trên {Math.max(1, grid.total)}</span>',
    );
  });
});

describe('MRQC r32 S2 — DrgGroupForm ô nhập/nút/ô rỗng', () => {
  it('ô số hồ sơ không vượt màn hình hẹp, chữ nhập vẫn 16px', () => {
    expect(drg).toContain('<div className="mt-4 min-w-0 max-w-full space-y-6">');
    expect(drg).toContain('<label className="block min-w-0 max-w-full">');
    expect(drg).toContain(
      `className="mt-1 block min-h-[44px] w-48 max-w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-base ${FOCUS}"`,
    );
  });

  it('nút Nhóm DRG + nút hàng loạt đủ đích chạm ngang, nhãn dài bẻ dòng', () => {
    expect(
      count(
        drg,
        `min-h-[44px] rounded-md bg-[#003087] px-4 py-2 text-sm font-medium text-white min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] ${FOCUS}`,
      ),
    ).toBe(2);
  });

  it('ô đầu vào rỗng hiện — thay ô trắng, chẩn đoán trống không hiện dấu phẩy thừa', () => {
    expect(drg).toContain('{cellText(single.input.gender)}');
    expect(drg).toContain('{cellText(single.input.dept)}');
    expect(drg).toContain(
      "{cellText(single.input.zdList.filter((z) => z.trim() !== '').join(', '))}",
    );
    expect(drg).not.toContain('{single.input.gender}');
    expect(drg).not.toContain('{single.input.dept}');
    expect(drg).not.toContain("{single.input.zdList.join(', ')}");
  });
});

describe('MRQC r32 S2 — HangMucTypes liên kết cây đầy đủ', () => {
  it('liên kết đủ đích chạm ngang, nhãn dài bẻ dòng, dòng đếm co ngang', () => {
    expect(hangMucTypes).toContain(
      '<p className="mb-2 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600" data-testid="hang-muc-count">',
    );
    expect(hangMucTypes).toContain(
      `className="inline-flex min-h-[44px] items-center min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-sm font-medium text-[#003087] underline underline-offset-2 ${FOCUS}"`,
    );
  });

  it('mẫu 3 giữ nguyên: không gradient, một xanh #003087', () => {
    for (const src of [tinNhan, donXin, sysConfig, staff, sso, drg, hangMucTypes]) {
      expect(src).not.toMatch(/gradient/);
    }
  });
});
