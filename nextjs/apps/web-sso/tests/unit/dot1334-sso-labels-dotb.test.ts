import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1334 (Dot B, sso-headers-scan.md mục 2): nhãn hỏng "bản gốc" do sweep
 * dot-261 thay identifier — appId/authId dùng chung một nhãn vô nghĩa.
 * Khóa cặp nhãn↔field (đổi chéo Mã ứng dụng/Mã ủy quyền là đỏ), option
 * WebApi (2) khớp authTypeLabel, bỏ ngoặc raw (ShowSync). Host giữ nguyên
 * (không xác định thuật ngữ, scan mục 2.2).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const apps = read('src/app/quan-tri/ung-dung/AppsClient.tsx');
const detail = read('src/app/quan-tri/ung-dung/[appId]/page.tsx');
const sync = read('src/app/quan-tri/menu/dong-bo/MenuSyncClient.tsx');
const dt = '<dt className="font-medium text-slate-600">';

describe('dot-1334 nhãn SSO Dot B', () => {
  it('header cột appId là Mã ứng dụng, không còn nhãn bản gốc ở 2 file ứng dụng', () => {
    expect(apps).toContain("{ key: 'appId', header: 'Mã ứng dụng'");
    expect(apps).not.toContain('bản gốc');
    expect(detail).not.toContain('bản gốc');
  });

  it('dt cặp đúng field: appId→Mã ứng dụng, authId→Mã ủy quyền (cả danh sách lẫn chi tiết)', () => {
    expect(apps).toContain(`${dt}Mã ứng dụng</dt>`);
    expect(apps).toContain('{selected.appId}</dd>');
    expect(apps).toContain(`${dt}Mã ủy quyền</dt>`);
    expect(apps).toContain("{selected.authId || '—'}</dd>");
    expect(detail).toContain(`${dt}Mã ứng dụng</dt>`);
    expect(detail).toContain('data-testid="app-detail-appid"');
    expect(detail).toContain(`${dt}Mã ủy quyền</dt>`);
    expect(detail).toContain("{app.authId || '—'}</dd>");
    // Adjacency dt→dd: nhãn phải nằm ngay trước dd của đúng field (đổi chéo là đỏ)
    const dd = '<dd className="break-all font-mono text-[13px] text-slate-900">';
    expect(apps).toContain(`${dt}Mã ứng dụng</dt>\n              ${dd}{selected.appId}</dd>`);
    expect(apps).toContain(`${dt}Mã ủy quyền</dt>\n              ${dd}{selected.authId || '—'}</dd>`);
    expect(detail).toContain(`${dt}Mã ủy quyền</dt>\n              ${dd}{app.authId || '—'}</dd>`);
    expect(detail).toMatch(/Mã ứng dụng<\/dt>\s+<dd[^>]*data-testid="app-detail-appid">\s+\{app\.appId\}/);
  });

  it('option loại cấp quyền đủ tên khớp authTypeLabel: Web (1) / WebApi (2)', () => {
    expect(apps).toContain('<option value={1}>Web (1)</option>');
    expect(apps).toContain('<option value={2}>WebApi (2)</option>');
    expect(apps).not.toContain('<option value={2}>(2)</option>');
  });

  it('bỏ ngoặc raw (ShowSync), giữ nguyên nhãn Host chưa xác định', () => {
    expect(sync).toContain('Chỉ hiện menu đã đồng bộ\n');
    expect(sync).not.toContain('(ShowSync)');
    expect(apps).toContain(`${dt}Host</dt>`);
    expect(detail).toContain(`${dt}Host</dt>`);
  });
});
