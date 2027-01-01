import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 64 — S2 UI mẫu 3 (trắng/xám, một xanh #003087, menu
 * ngang, không sidebar, không gradient/màu mè), nền 51a830738.
 * Residual họ fmt()/nameLabel ở các màn chưa phủ vòng 57–63
 * (BllxTree/TinNhan/StaffByDuty/SsoAdminGrids/ChamDiem/HangMuc/
 * DonXin/PatientSearch/ManageBrowse/SysConfig/Drg/Shell/ToanVan):
 * - BlockedPanel: title/endpoint chỉ kiểm trim rồi hiện nguyên văn
 *   đệm khoảng trắng (aria-label + tiêu đề alert dính đệm), unlock
 *   hiện nguyên văn; title/endpoint gạch trần "—"/"-" hiện gạch
 *   trần thay fallback tiếng Việt có dấu.
 * - OrgSwitchList: tên cơ sở nhìn thấy hiện nguyên văn đệm, tên
 *   gạch trần hiện "—" trong khi aria-label đã lùi về "Chưa có tên
 *   cơ sở" (r56 S3) — nhãn nhìn thấy lệch tên truy cập; mã cơ sở
 *   gạch trần hiện "Mã cơ sở: —" kèm aria "mã cơ sở —"; thông điệp
 *   lỗi máy chủ đệm khoảng trắng lọt nguyên văn vào role="alert".
 * - HangMucTypes: tên/mã loại đã trim + fallback khi rỗng (r47)
 *   nhưng gạch trần "—"/"-" vẫn hiện nguyên gạch thay fallback
 *   "(không rõ …)" như mọi ô nameLabel vòng 57–62.
 * Nay cả ba qua nameLabel()/orgDisplayName(): trim đệm, rỗng/gạch
 * trần thành fallback tiếng Việt có dấu, chữ thật giữ nguyên đã
 * trim, không đổi API/dữ liệu thật.
 * Assertion cũ cần parent cập nhật: mrqc-r52-s3-a11y ghim
 * "const displayTitle = title.trim() ? title : …" của BlockedPanel;
 * mrqc-r35-s2-ui ghim "{endpoint.trim() ? endpoint : …}", nhánh
 * unlock?.trim(), hai nhánh tên/mã OrgSwitchList và fallback
 * HangMucTypes dạng cũ; mrqc-r30-s2-ui + mrqc-r49-s2-ui ghim span
 * {org.name} nguyên văn (kể cả nhánh hai dòng r49) và mã
 * org.code?.trim() của OrgSwitchList; mrqc-r47-s2-ui ghim
 * "{t.name.trim() ? t.name.trim() : …}" + "Mã loại {t.code.trim()
 * ? t.code.trim() : …}" của HangMucTypes.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const blocked = read('src/components/BlockedPanel.tsx');
const org = read('src/components/OrgSwitchList.tsx');
const hangMucTypes = read('src/components/HangMucTypes.tsx');

describe('MRQC r64 S2 — BlockedPanel/OrgSwitchList/HangMucTypes hết đệm + gạch trần', () => {
  it('BlockedPanel: title/endpoint/unlock trim đệm, gạch trần thành fallback có dấu', () => {
    expect(blocked).toContain(
      "function nameLabel(v: string, fallback: string): string {\n  const text = v.trim();\n  return text === '' || text === '—' || text === '-' ? fallback : text;\n}",
    );
    expect(blocked).toContain(
      "const displayTitle = nameLabel(title, 'Chức năng chưa khả dụng');",
    );
    expect(blocked).toContain(
      "{nameLabel(endpoint, 'Chưa có nguồn dữ liệu gốc')}",
    );
    expect(blocked).toContain("const displayUnlock = unlock ? nameLabel(unlock, '') : '';");
    expect(blocked).toContain('{displayUnlock ? (');
    expect(blocked).toContain('>{displayUnlock}</dd>');
    expect(blocked).not.toContain('title.trim() ? title');
    expect(blocked).not.toContain('endpoint.trim() ? endpoint');
    expect(blocked).not.toContain('>{unlock}</dd>');
  });

  it('OrgSwitchList: tên nhìn thấy khớp aria-label, mã gạch trần bị bỏ, lỗi trim đệm', () => {
    expect(org).toContain(
      '>{orgDisplayName(org)}</span>',
    );
    expect(org).not.toContain('>{org.name}</span>');
    expect(org).toContain(
      "function orgDisplayCode(org: SwitchableOrg): string {\n  const code = org.code?.trim() ?? '';\n  return code === '—' || code === '-' ? '' : code;\n}",
    );
    // Mã hiện ở dòng nhìn thấy + 2 aria-label nút + dòng status đang chuyển.
    expect(org.split('orgDisplayCode(org)').length - 1).toBeGreaterThanOrEqual(3);
    expect(org).toContain('orgDisplayCode(busyOrg)');
    expect(org).not.toContain('${org.code');
    expect(org).not.toContain('${busyOrg.code');
    expect(org).not.toContain('{org.code');
    expect(org).toContain(
      "throw new Error(json?.error?.trim() ? json.error.trim() : 'Không chuyển được cơ sở y tế');",
    );
    expect(org).not.toContain('json.error :');
  });

  it('HangMucTypes: tên/mã loại gạch trần thành fallback có dấu, chữ thật đã trim', () => {
    expect(hangMucTypes).toContain(
      "function nameLabel(v: string, fallback: string): string {\n  const text = v.trim();\n  return text === '' || text === '—' || text === '-' ? fallback : text;\n}",
    );
    expect(hangMucTypes).toContain(
      "{nameLabel(t.name, '(không rõ tên loại bệnh án)')}",
    );
    expect(hangMucTypes).toContain(
      "Mã loại {nameLabel(t.code, '(không rõ mã loại)')} · {t.templateCount} mẫu",
    );
    expect(hangMucTypes).not.toContain('t.name.trim() ?');
    expect(hangMucTypes).not.toContain('t.code.trim() ?');
  });

  it('mẫu 3: không gradient/màu mè, xanh #003087 giữ ở nút chuyển cơ sở', () => {
    for (const src of [blocked, org, hangMucTypes]) {
      expect(src).not.toMatch(/gradient|from-|via-|to-(pink|purple|orange|amber|emerald|teal)-/);
    }
    expect(org).toContain('bg-[#003087]');
    expect(hangMucTypes).toContain('text-[#003087]');
  });
});
