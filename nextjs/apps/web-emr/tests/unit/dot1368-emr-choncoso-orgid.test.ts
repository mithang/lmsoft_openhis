import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isDeniedAutoColumn } from '@/lib/emr-ui-helpers';

/**
 * dot-1368 (residual dot-1363, chồng 48e3bc4a9): /chon-co-so bỏ hiển thị
 * Mã tổ chức (operator.topOrganizeId) — chỉ hiện Tên cơ sở + Tài khoản,
 * khớp denylist dot-1344/1356/1360/1363. Trang đơn cơ sở, không có thao
 * tác chọn/chuyển cơ sở (không form/button/select/fetch); topOrganizeId
 * vẫn giữ ở logic tra org hiện tại từ OrgList và payload/state không đổi.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('dot-1368 — chon-co-so ẩn mã tổ chức', () => {
  it('topOrganizeId nằm trong denylist dot-1344/1356', () => {
    expect(isDeniedAutoColumn('TopOrganizeId')).toBe(true);
    expect(isDeniedAutoColumn('topOrganizeId')).toBe(true);
  });

  it('page không còn hiển thị Mã tổ chức, giữ Tên cơ sở + Tài khoản', () => {
    const src = read('src/app/chon-co-so/page.tsx');
    expect(src).not.toContain('<dt className="font-semibold">Mã tổ chức:</dt>');
    expect(src).not.toContain("<dd>{operator.topOrganizeId ?? '—'}</dd>");
    expect(src).toContain('<dt className="font-semibold">Tên cơ sở:</dt>');
    expect(src).toContain("<dd>{org?.name ?? '—'}</dd>");
    expect(src).toContain('<dt className="font-semibold">Tài khoản:</dt>');
    expect(src).toContain('data-testid="current-org"');
    expect(src).toContain('chỉ tên cơ sở — bỏ Mã tổ chức');
  });

  it('logic tra cơ sở giữ nguyên id, không có thao tác chọn để đổi payload/state', () => {
    const src = read('src/app/chon-co-so/page.tsx');
    expect(src).toContain('const orgs = await getOrgList(operator)');
    expect(src).toContain(
      'orgs.find((o) => o.organizeId === operator.topOrganizeId || o.topOrganizeId === operator.topOrganizeId) ?? orgs[0]',
    );
    expect(src).not.toMatch(/<form|<button|<select|onClick|fetch\(/);
  });
});
