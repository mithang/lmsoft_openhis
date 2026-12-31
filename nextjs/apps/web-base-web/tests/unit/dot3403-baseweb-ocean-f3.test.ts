import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3403 (vòng 10 web-base-web, slice 5/6 — họ F3 Cơ sở/Ứng dụng
 * /co-so, /ung-dung, /ung-dung/co-so, chuẩn bị L2). Quy trình 6 bước:
 * Planning (rà tương phản/bảng/form/mobile 390px/rỗng-lỗi tiếng Việt
 * có dấu/nút ≥44px, chỉ chạm component F3 + test) -> Review (senior
 * tự approve: dùng token ocean + .his-input sẵn có thay slate-300
 * tương phản viền 1,48:1; lỗi phải có nút tải lại thật; rỗng thật
 * khác rỗng do lọc) -> Development (SystemAppsClient +
 * AppOrgAuthClient: hộp lỗi/rỗng/đang tải ocean, nút tải lại/xóa từ
 * khóa ≥44px, min-w-0/basis/break-words chống tràn 390px, vùng bảng
 * cuộn ngang focus được, checkbox accent + focus ring) -> Testing
 * (targeted vitest này) -> Review (diff chỉ 2 component F3 + test,
 * không đổi API/route/logic nghiệp vụ) -> Publishing (commit local
 * cho parent; không merge/push, HO71 không đụng).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const systemApps = read('src/components/SystemAppsClient.tsx');
const appOrgAuth = read('src/components/AppOrgAuthClient.tsx');
const globals = read('src/app/globals.css');
const f3 = [systemApps, appOrgAuth];

function token(name: string, seen = new Set<string>()): string {
  if (seen.has(name)) throw new Error(`token vòng lặp ${name}`);
  seen.add(name);
  const matches = [
    ...globals.matchAll(
      new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6}|var\\((--[\\w-]+)\\))`, 'g'),
    ),
  ];
  const m = matches.at(-1);
  if (!m) throw new Error(`thiếu token ${name}`);
  return m[2] ? token(m[2], seen) : m[1].toLowerCase();
}

function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3403 F3 — tương phản mẫu 3', () => {
  it('chữ chính/mờ/nút chính đạt AA ≥4,5:1 trên trắng và nền xám nhạt', () => {
    expect(token('--his-ocean-primary')).toBe('#003087');
    expect(token('--his-ocean-bg')).toBe('#f0f4f5');
    expect(contrast(token('--his-ocean-text'), '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('--his-ocean-text-muted'), '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('--his-ocean-text-muted'), token('--his-ocean-bg'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', token('--his-ocean-primary'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('--his-ocean-header'), token('--his-ocean-tint'))).toBeGreaterThanOrEqual(4.5);
    // red-700 trên red-50 (hộp lỗi) và amber-800 (chưa lưu) trên trắng.
    expect(contrast('#b91c1c', '#fef2f2')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#92400e', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('viền điều khiển đạt ≥3:1 (không còn slate-300/red-300 1,48–1,9:1)', () => {
    expect(contrast(token('--his-control-border'), '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#b91c1c', '#ffffff')).toBeGreaterThanOrEqual(3);
    for (const src of f3) {
      expect(src).not.toContain('border-slate-300');
      expect(src).not.toContain('border-red-300');
      expect(src).not.toMatch(/text-slate-/);
    }
  });
});

describe('dot-3403 F3 — nút/ô nhập ≥44px, focus nhìn thấy', () => {
  it('mọi <button> trong 2 component F3 đều min-h-[44px] + focus-visible ring #003087', () => {
    for (const src of f3) {
      const buttons = src.match(/<button[\s\S]*?className="[^"]*"/g) ?? [];
      expect(buttons.length).toBeGreaterThanOrEqual(3);
      for (const b of buttons) {
        expect(b).toContain('min-h-[44px]');
        expect(b).toContain('focus-visible:ring-[#003087]');
      }
    }
  });

  it('ô nhập/select dùng .his-input (min-height 44px, viền control) + text-base chống zoom', () => {
    for (const src of f3) {
      expect(src).toContain('his-input min-h-[44px]');
      expect(src).toContain('text-base');
    }
    expect(globals).toMatch(/:where\(\.his-input\) \{[^}]*min-height: 44px/);
    // Checkbox nằm trong nhãn min-h-[44px], có accent + focus ring riêng.
    expect(appOrgAuth).toContain('accent-[#003087]');
    expect(appOrgAuth).toMatch(/<label className="flex min-h-\[44px\][^"]*focus-within:/);
  });
});

describe('dot-3403 F3 — mobile 390px không tràn', () => {
  it('gốc/bảng/danh sách min-w-0 hết ngang, nhãn form basis + min-w-0 thay min-w-64 cứng', () => { // vòng 69 S2: gốc/bảng bỏ max-w-full
    expect(systemApps).toContain('<div className="w-full min-w-0 max-w-none bg-white text-left">'); // vòng 69 S2: trắng hết ngang căn trái
    expect(systemApps).toMatch(/data-testid="apps-table"[^>]*his-crud-scroll min-w-0 max-w-none overflow-x-auto/); // vòng 69 S2: bỏ max-w-full mâu thuẫn w-full
    expect(appOrgAuth).not.toContain('min-w-64');
    expect(appOrgAuth).toContain('w-full min-w-0 grow basis-64');
    expect(appOrgAuth).toContain('w-full min-w-0 grow basis-56');
    expect(systemApps).toContain('min-w-0 flex-1 basis-64');
    expect(appOrgAuth).toMatch(/overflow-y-auto overflow-x-hidden/);
  });

  it('tên/mã/tên miền dài tự ngắt, vùng bảng cuộn ngang focus được bằng bàn phím', () => {
    expect(systemApps).toContain('[overflow-wrap:anywhere]');
    expect(systemApps).toMatch(/key: 'domain'[\s\S]*?break-all/);
    expect(systemApps).toMatch(/data-testid="apps-table" tabIndex=\{0\}/);
    expect(appOrgAuth).toContain('min-w-0 break-words [overflow-wrap:anywhere]');
  });
});

describe('dot-3403 F3 — trạng thái rỗng/lỗi/đang tải tiếng Việt có dấu', () => {
  it('lỗi có câu chữ role=alert trong hộp lỗi + nút tải lại thật ở cả 2 component', () => {
    expect(systemApps).toContain('data-testid="apps-retry"');
    expect(systemApps).toContain('Thử tải lại danh sách');
    // Vòng 52 S1: vòng 51 S3 chuyển role="alert" vào thẻ p chỉ
    // bọc câu chữ lỗi, nút thử tải lại nằm ngoài vùng live
    // assertive; khóa cũ đòi role ngay trên hộp apps-error.
    expect(systemApps).toContain('data-testid="apps-error"');
    expect(systemApps).toContain('<p role="alert">{error}</p>');
    expect(systemApps).not.toMatch(/data-testid="apps-error"[^>]*role="alert"/);
    expect(appOrgAuth).toContain('data-testid="app-org-auth-retry"');
    // Cùng mẫu vòng 51 S3: role="alert" ở thẻ p câu chữ lỗi,
    // hộp giữ tabIndex -1 nhận tiêu điểm, nút ngoài vùng live.
    expect(appOrgAuth).toContain('data-testid="app-org-auth-error"');
    expect(appOrgAuth).toContain('<p role="alert">{error}</p>');
    expect(appOrgAuth).not.toMatch(/data-testid="app-org-auth-error"\s+role="alert"/);
  });

  it('rỗng thật khác rỗng do lọc; có nút xóa từ khóa khi đang lọc', () => {
    expect(systemApps).toContain('Chưa có ứng dụng nào đang hoạt động');
    expect(systemApps).toContain('Không tìm thấy ứng dụng nào');
    expect(systemApps).toContain('data-testid="apps-clear-search"');
    expect(appOrgAuth).toContain('Chưa có cơ sở nào đang hoạt động để ủy quyền.');
    expect(appOrgAuth).toContain('Không tìm thấy cơ sở nào khớp từ khóa hiện tại.');
    expect(appOrgAuth).toContain('Chưa có ứng dụng hệ thống nào để ủy quyền cơ sở.');
  });

  it('đang tải role=status, đếm aria-live, không ký tự hỏng/CJK trong 2 component', () => {
    expect(systemApps).toMatch(/data-testid="apps-loading"\s+role="status"/);
    expect(appOrgAuth).toMatch(/data-testid="app-org-auth-loading"\s+role="status"/);
    expect(appOrgAuth).toMatch(/data-testid="app-org-auth-orgs-loading" role="status"/);
    for (const src of f3) {
      expect(src).toContain('aria-live="polite"');
      expect(src).not.toContain('\uFFFD');
      expect(src).not.toMatch(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
    }
  });
});
