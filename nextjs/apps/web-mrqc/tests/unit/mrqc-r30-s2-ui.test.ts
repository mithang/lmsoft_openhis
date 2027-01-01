import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 30 — S2 UI: chống tràn mobile/chuỗi dài ở các component
 * còn khe hở ngoài phạm vi S3/Shell. BlockedPanel hiện endpoint/mở
 * khóa là chuỗi liền dài (đường dẫn API không dấu cách) trong dd
 * không bẻ dòng; OrgSwitchList tên/mã cơ sở chỉ break-words nên
 * chuỗi liền dài vẫn tràn; LoginForm ô nhập thiếu w-full/min-w-0/
 * max-w-full như các form anh em và lỗi máy chủ dài không bẻ;
 * LogoutButton thông báo lỗi trong thanh trên cùng có thể đẩy tràn
 * ngang; NoticeTabs vùng tabpanel/nút tab chưa co theo bề ngang;
 * UnreadNoticeBadge số đếm rất lớn làm viên thuốc tràn menu ngang.
 * Mẫu 3 giữ nguyên: trắng chủ đạo, một xanh #003087, menu ngang,
 * không sidebar/gradient, chữ nhập >= 16px, tiếng Việt có dấu.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const blocked = read('src/components/BlockedPanel.tsx');
const org = read('src/components/OrgSwitchList.tsx');
const login = read('src/components/LoginForm.tsx');
const logout = read('src/components/LogoutButton.tsx');
const tabs = read('src/components/NoticeTabs.tsx');
const badge = read('src/components/UnreadNoticeBadge.tsx');
const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('MRQC r30 S2 — BlockedPanel bẻ chuỗi liền dài', () => {
  it('section/dl co theo bề ngang, endpoint và cách mở khóa bẻ mọi ký tự', () => {
    expect(blocked).toContain('className="no-print mt-4 min-w-0 max-w-full"');
    expect(blocked).toContain('<dl className="mt-3 min-w-0 text-sm">');
    expect(
      count(blocked, '<dd className="min-w-0 break-words [overflow-wrap:anywhere]">'),
    ).toBe(2);
    expect(blocked).not.toContain('<dd>{endpoint}</dd>');
    expect(blocked).not.toContain('<dd>{unlock}</dd>');
  });

  it('nhãn giải thích dài cũng bẻ dòng, không đẩy tràn', () => {
    expect(blocked).toContain(
      '<p className="min-w-0 break-words [overflow-wrap:anywhere]">{blockKindLabel(kind)}</p>',
    );
    expect(blocked).toContain(
      '<p className="mt-2 min-w-0 break-words [overflow-wrap:anywhere]">{blockKindExplainer(kind)}</p>',
    );
  });
});

describe('MRQC r30 S2 — OrgSwitchList tên/mã cơ sở dài', () => {
  it('tên và mã cơ sở bẻ chuỗi liền, khối tên co được trong hàng flex-wrap', () => {
    expect(org).toContain('<div className="mt-4 min-w-0 max-w-full">');
    expect(org).toContain(
      '<span className="block break-words [overflow-wrap:anywhere] text-sm font-semibold text-slate-900">{org.name}</span>',
    );
    expect(org).toContain(
      '<span className="block break-words [overflow-wrap:anywhere] text-sm text-slate-600">Mã cơ sở: {org.code}</span>',
    );
  });

  it('nhãn cơ sở hiện tại, nút chuyển và thông báo không tràn ngang', () => {
    expect(org).toContain(
      'className="max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-[#003087] px-3 py-2 text-sm font-semibold text-[#003087]"',
    );
    expect(org).toContain('className={`min-h-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md bg-[#003087]');
    expect(org).toContain(
      'className="mt-3 border-l-4 border-l-[#003087] min-w-0 break-words [overflow-wrap:anywhere] bg-white px-4 py-2 text-sm font-medium text-slate-800"',
    );
    expect(org).toContain(
      'className="mt-3 border-l-4 border-l-red-700 min-w-0 break-words [overflow-wrap:anywhere] bg-white px-4 py-2 text-sm font-medium text-red-800"',
    );
  });
});

describe('MRQC r30 S2 — LoginForm/LogoutButton hết tràn mobile', () => {
  it('thẻ đăng nhập co được, tiêu đề và lỗi máy chủ dài bẻ dòng', () => {
    expect(login).toContain(
      'className="w-full min-w-0 max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-md"',
    );
    expect(login).toContain(
      '<h1 className="min-w-0 break-words [overflow-wrap:anywhere] text-xl font-bold text-slate-900">',
    );
    expect(login).toContain(
      '<div id="mrqc-login-error" className="min-w-0 break-words [overflow-wrap:anywhere]">',
    );
  });

  it('hai ô nhập w-full + min-w-0 + max-w-full, chữ 16px, nhãn co được', () => {
    expect(
      count(
        login,
        'className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
      ),
    ).toBe(2);
    expect(count(login, '<label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">')).toBe(2);
    expect(login).not.toMatch(/<input\b[^>]*\btext-(?:xs|sm)\b/);
  });

  it('liên kết đăng nhập chung và ghi chú dài không tràn thẻ', () => {
    expect(login).toContain(
      'className="inline-flex min-h-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
    );
    expect(login).toContain(
      '<p className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-500">',
    );
  });

  it('thông báo lỗi đăng xuất bẻ dòng trong giới hạn bề ngang', () => {
    expect(logout).toContain('<span className="inline-flex max-w-full min-w-0 flex-col items-start gap-1">');
    expect(logout).toContain(
      'className="max-w-full min-w-0 break-words [overflow-wrap:anywhere] rounded-md bg-white px-2 py-1 text-sm font-medium text-red-800"',
    );
  });
});

describe('MRQC r30 S2 — NoticeTabs/UnreadNoticeBadge co theo menu ngang', () => {
  it('vùng tab và hai tabpanel co được, nút tab không vượt bề ngang', () => {
    expect(tabs).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="notice-tabs">');
    expect(count(tabs, 'className="min-w-0 max-w-full focus-visible:outline-offset-2')).toBe(2);
    expect(count(tabs, 'className={`min-h-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md px-4 py-2')).toBe(2);
  });

  it('số tin chưa đọc rất lớn bẻ trong viên thuốc, không đẩy tràn', () => {
    expect(badge).toContain('<span data-testid="unread-notice-badge" className="inline-block max-w-full min-w-0">');
    expect(badge).toContain(
      'className="ml-1 inline-block max-w-full break-all rounded-full bg-[#003087] px-2 py-0.5 text-sm font-bold text-white"',
    );
  });
});

describe('MRQC r30 S2 — mẫu 3 giữ nguyên ở các component đã sửa', () => {
  it('trắng, một xanh #003087, không gradient/sidebar, không chữ <14px', () => {
    for (const src of [blocked, org, login, logout, tabs, badge]) {
      expect(src).not.toContain('gradient');
      expect(src).not.toMatch(/className="[^"]*sidebar/i);
      expect(src).not.toMatch(/\btext-xs\b/);
      expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-3])px\]/);
    }
    expect(org).toContain('bg-white');
    expect(login).toContain('bg-white');
    expect(tabs).toContain('bg-[#003087]');
  });
});
