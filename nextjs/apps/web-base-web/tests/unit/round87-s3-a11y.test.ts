import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 87 slice S3 web-base-web — ô trống dấu gạch trần/chuỗi
 * rỗng còn sót ngoài bốn component vòng 85.
 *
 * Quy trình 6 bước: Planning (rà src/app + src/components theo
 * lớp khuyết focus/forced-colors/aria/đích chạm/trả tiêu điểm;
 * các lớp đó đã phủ rộng vòng 51–86 — còn sót cụm ô trống:
 * lưới CRUD dùng chung BaseCrudClient mọi cột dữ liệu,
 * CatalogClient mọi cột danh mục, DutyDoctors bốn cột,
 * UsersClient tên nhân viên/mã khoa, SystemAppsClient tên
 * miền + chi tiết tên miền/máy chủ, bảng cách dùng thuốc
 * trang chủ ba cột còn render chuỗi rỗng hẳn) → Review (mẫu
 * đã chốt vòng 45/46/71/85 S3: dấu gạch aria-hidden kèm
 * sr-only "Chưa có…" vì trình đọc màn hình thường bỏ qua dấu
 * câu, ô trống nghe như ô rỗng không phân biệt được thiếu dữ
 * liệu với lỗi hiển thị; hàm format giữ nguyên trả "—" làm
 * mốc thiếu cho lọc/mã, chỉ lớp hiển thị đổi) → Development
 * (test đỏ trước) → Testing (targeted heap nhỏ theo RAM +
 * hồi quy liên quan + tsc nếu RAM đủ) → Review (diff chỉ 6
 * tệp hiển thị + test + 1 guard cũ ghim nguyên dòng render
 * DutyDoctors cập nhật đúng dòng mới, không nới lỏng; không
 * Shell.tsx/globals.css, giữ nguyên dữ liệu/mã lọc/
 * data-testid/đích chạm) → Publishing (1 commit branch
 * slice, không merge/push).
 *
 * Khuyết thật: người dùng trình đọc màn hình duyệt các bảng
 * trên nghe ô trống trơn ở mọi trường thiếu dữ liệu — lưới
 * CRUD dùng chung là bề mặt lớn nhất của cổng (mọi trang
 * danh mục/cơ sở/cấu hình), CatalogClient phủ các trang danh
 * mục cơ bản, bảng cách dùng trang chủ còn không có cả dấu
 * gạch cho mắt.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const crud = read('src/components/BaseCrudClient.tsx');
const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const duty = read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
const apps = read('src/components/SystemAppsClient.tsx');
const home = read('src/app/page.tsx');

const dash = (srText: string) =>
  `<span aria-hidden="true">—</span><span className="sr-only">${srText}</span>`;

describe('vòng 87 S3 — ô trống còn sót có chữ cho trình đọc màn hình', () => {
  it('mọi tệp có helper EmptyCellText: gạch aria-hidden + sr-only, chữ thật giữ nguyên', () => {
    for (const src of [crud, catalog, duty, users, apps, home]) {
      expect(src).toContain('function EmptyCellText({ text, srText }');
      expect(src).toContain("text === '—' || text === ''");
      expect(src).toContain('<span aria-hidden="true">—</span>');
      expect(src).toContain('<span className="sr-only">{srText}</span>');
    }
  });

  it('BaseCrudClient: mọi ô dữ liệu qua EmptyCellText nêu tên cột, biểu thức format cũ giữ nguyên', () => {
    expect(crud).toContain('srText={`Chưa có dữ liệu: ${c.label}`}');
    expect(crud).toContain(
      'cellDisplayValue({ name: c.key, valueLabels: c.valueLabels, displayDecimals: c.displayDecimals }, row[c.key])',
    );
  });

  it('CatalogClient: cả hai nhánh mono/thường qua EmptyCellText nêu tên cột', () => {
    const call = 'catalogCellText(r[c.field ?? c.key], c.format, c.valueLabels, c.field ?? c.key)';
    expect(catalog.split(call).length - 1).toBe(2);
    expect(catalog.split('srText={`Chưa có dữ liệu: ${c.header}`}').length - 1).toBe(2);
  });

  it('DutyDoctors: bốn cột nêu rõ thiếu gì', () => {
    expect(duty).toContain('text={cellText(r.staffName)} srText="Chưa có tên bác sĩ"');
    expect(duty).toContain('text={cellText(r.staffGh)} srText="Chưa có mã nhân viên"');
    expect(duty).toContain('text={cellText(r.staffPY)} srText="Chưa có mã vần"');
    expect(duty).toContain('text={cellText(r.dutyCode)} srText="Chưa có mã chức vụ"');
  });

  it('UsersClient: tên nhân viên và mã khoa trống có chữ, ô tổ chức vòng 46 giữ nguyên', () => {
    expect(users).toContain('text={text(r.name)} srText="Chưa có tên nhân viên"');
    expect(users.split('text={text(r.departmentCode)} srText="Chưa có mã khoa"').length - 1).toBe(2);
    expect(users).toContain(dash('Chưa có tên tổ chức'));
  });

  it('SystemAppsClient: tên miền/máy chủ trống không còn dấu gạch trần', () => {
    expect(apps).toContain('text={r.domain || \'—\'} srText="Chưa có tên miền"');
    expect(apps).toContain('text={selected.domain || \'—\'} srText="Chưa có tên miền"');
    expect(apps).toContain('text={selected.host || \'—\'} srText="Chưa có địa chỉ máy chủ"');
    expect(apps).not.toContain("render: (r: RegApp) => r.domain || '—'");
    expect(apps).not.toContain(">{selected.domain || '—'}</dd>");
    expect(apps).not.toContain(">{selected.host || '—'}</dd>");
  });

  it('trang chủ: ba cột cách dùng thuốc trống hiện gạch + chữ, không còn chuỗi rỗng', () => {
    expect(home).toContain('text={r.yfmc?.trim() ?? \'\'} srText="Chưa có tên cách dùng"');
    expect(home).toContain('text={r.yfCode?.trim() ?? \'\'} srText="Chưa có mã cách dùng"');
    expect(home).toContain('text={r.py?.trim() ?? \'\'} srText="Chưa có mã vần"');
    expect(home).not.toContain("render: (r) => r.yfmc ?? ''");
    expect(home).not.toContain("render: (r) => r.yfCode ?? ''");
    expect(home).not.toContain("render: (r) => r.py ?? ''");
  });
});
