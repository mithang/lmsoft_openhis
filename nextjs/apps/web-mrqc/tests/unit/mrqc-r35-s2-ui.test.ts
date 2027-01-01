import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 35 — S2 UI mẫu 3, chỉ src/components (trừ Shell.tsx).
 * Rà lại tại nền 999410596: đích chạm đã đủ min-h 44px và chữ nhập
 * text-base (16px) ở mọi ô, nhưng còn khe thật:
 * - OrgSwitchList: danh sách cơ sở rỗng hiện khung trống không chữ;
 *   tên cơ sở rỗng/toàn khoảng trắng hiện dòng trống, mã toàn
 *   khoảng trắng vẫn hiện "Mã cơ sở:" kèm trắng.
 * - BlockedPanel: endpoint rỗng/toàn khoảng trắng hiện ô trống sau
 *   nhãn "Nguồn dữ liệu gốc:"; unlock toàn khoảng trắng vẫn hiện
 *   dòng "Mở khóa bằng:" trống.
 * - HangMucTypes: tên/mã loại rỗng hiện dấu gạch trần, trình đọc
 *   màn hình đọc "gạch ngang" hoặc bỏ qua (các bảng anh em đã có
 *   chữ ẩn "Không có dữ liệu" từ vòng 4/27, thẻ này chưa).
 * - Nút/liên kết/summary ở DonXinClient, HangMucClient,
 *   PatientSearch, ManageBrowse, BllxTree, ToanVanHoSo mới có
 *   min-h 44px, chưa max-w-full/bẻ nhãn nên nhãn dài hoặc khối
 *   chứa hẹp ép tràn ngang mobile; ô số lỗi ChamDiemClient w-24
 *   cứng chưa max-w-full/min-w-0 như ô tìm BllxTree vòng 34.
 * - ToanVanHoSo: HTML văn bản gốc có thể chứa ảnh rộng hơn màn
 *   hình và thẻ pre/chuỗi liền dài không khoảng trắng — vùng cuộn
 *   ngang có sẵn nhưng ảnh/pre không co/bẻ theo bề ngang.
 * Mẫu 3 giữ nguyên: trắng chủ đạo, một xanh #003087, không
 * gradient/đa màu trang trí, tiếng Việt có dấu.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const org = read('src/components/OrgSwitchList.tsx');
const blocked = read('src/components/BlockedPanel.tsx');
const hangMucTypes = read('src/components/HangMucTypes.tsx');
const donXin = read('src/components/DonXinClient.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');
const patient = read('src/components/PatientSearch.tsx');
const browse = read('src/components/ManageBrowse.tsx');
const bllx = read('src/components/BllxTree.tsx');
const toanVan = read('src/components/ToanVanHoSo.tsx');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const ANYWHERE = 'break-words [overflow-wrap:anywhere]';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

describe('MRQC r35 S2 — OrgSwitchList giá trị rỗng có chữ tiếng Việt', () => {
  it('danh sách cơ sở rỗng hiện thông báo rõ, không khung trống', () => {
    expect(org).toContain('{orgs.length === 0 ? (');
    expect(org).toContain('Chưa có cơ sở nào tài khoản được chuyển tới.');
  });

  it('tên cơ sở rỗng/toàn khoảng trắng hiện nhãn thay thế', () => {
    expect(org).toContain('{org.name.trim() ? null : (');
    expect(org).toContain('Chưa có tên cơ sở');
  });

  it('mã cơ sở toàn khoảng trắng không hiện dòng "Mã cơ sở:" trống', () => {
    expect(org).toContain('{org.code?.trim() ? (');
    expect(org).not.toContain('{org.code ? <span');
  });
});

describe('MRQC r35 S2 — BlockedPanel ô rỗng có chữ tiếng Việt', () => {
  it('endpoint rỗng/toàn khoảng trắng hiện nhãn thay thế', () => {
    expect(blocked).toContain("{endpoint.trim() ? endpoint : 'Chưa có nguồn dữ liệu gốc'}");
  });

  it('unlock toàn khoảng trắng không hiện dòng mở khóa trống', () => {
    expect(blocked).toContain('{unlock?.trim() ? (');
    expect(blocked).not.toContain('{unlock ? (');
  });
});

describe('MRQC r35 S2 — HangMucTypes dấu gạch rỗng có chữ cho trình đọc', () => {
  it('tên loại rỗng: gạch trang trí + chữ ẩn "Không có dữ liệu"', () => {
    expect(hangMucTypes).toContain('<span aria-hidden="true">—</span>');
    expect(hangMucTypes).toContain('<span className="sr-only">Không có dữ liệu</span>');
    expect(hangMucTypes).not.toContain("{t.name.trim() ? t.name : '—'}");
    expect(hangMucTypes).not.toContain("Mã loại {t.code.trim() ? t.code : '—'}");
  });
});

describe('MRQC r35 S2 — đích chạm 44px không vượt khối chứa, nhãn bẻ dòng', () => {
  it('DonXinClient: nút lọc, nút thử lại chi tiết, summary co ngang', () => {
    expect(donXin).toContain(`rounded-full border px-4 text-sm font-medium ${FOCUS} max-w-full`);
    expect(donXin).toContain(`min-w-[44px] max-w-full break-words [overflow-wrap:anywhere]\${itemDetailsLoading`);
    expect(donXin).toContain(`${FOCUS} max-w-full`);
  });

  it('HangMucClient: nút sửa/xóa/hủy co ngang, nhãn bẻ dòng', () => {
    expect(hangMuc).toContain(`border-slate-300 px-3 text-sm ${FOCUS} max-w-full ${ANYWHERE}`);
    expect(hangMuc).toContain(`border-red-300 px-3 text-sm text-red-800 ${FOCUS} max-w-full ${ANYWHERE}`);
    expect(hangMuc).toContain(`border-slate-300 px-4 text-sm ${FOCUS} max-w-full ${ANYWHERE}`);
  });

  it('PatientSearch nút thử lại, ManageBrowse liên kết chi tiết, BllxTree nút mở/thu, ToanVanHoSo nút in co ngang', () => {
    expect(patient).toContain(`border-red-300 px-3 font-semibold ${FOCUS} min-w-[44px] max-w-full ${ANYWHERE}`);
    expect(browse).toContain(`hover:text-[#00215C] ${FOCUS} max-w-full ${ANYWHERE}`);
    expect(bllx).toContain(`${FOCUS} max-w-full`);
    expect(toanVan).toContain('print:hidden max-w-full');
  });

  it('ô số lỗi ChamDiemClient w-24 co được, giữ đích 44px/chữ 16px', () => {
    expect(chamDiem).toContain(
      `className="min-h-[44px] w-24 rounded-md border border-slate-300 px-2 text-base ${FOCUS} max-w-full min-w-0"`,
    );
  });
});

describe('MRQC r35 S2 — ToanVanHoSo ảnh/pre/chuỗi liền không tràn mobile', () => {
  it('ảnh trong văn bản co theo bề ngang, pre bẻ dòng, chuỗi liền bẻ mọi ký tự', () => {
    expect(toanVan).toContain('[&_img]:max-w-full');
    expect(toanVan).toContain('[&_img]:h-auto');
    expect(toanVan).toContain('[&_pre]:whitespace-pre-wrap');
    expect(toanVan).toContain('[&_pre]:break-words');
    expect(toanVan).toContain('[overflow-wrap:anywhere]');
  });
});

describe('MRQC r35 S2 — mẫu 3 giữ nguyên', () => {
  it('không gradient/đa màu trang trí, xanh duy nhất #003087', () => {
    for (const src of [org, blocked, hangMucTypes, donXin, hangMuc, patient, browse, bllx, toanVan, chamDiem]) {
      expect(src).not.toMatch(/linear-gradient|radial-gradient|bg-gradient/);
      expect(src).not.toMatch(/\b(teal|emerald|violet|indigo|cyan|pink|fuchsia)-/);
    }
    expect(org).toContain('bg-[#003087]');
    expect(browse).toContain('text-[#003087]');
  });
});
