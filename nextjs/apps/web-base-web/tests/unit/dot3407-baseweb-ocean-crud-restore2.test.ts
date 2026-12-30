import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-3407 sửa defect vòng 10 web-base-web (workflow 6 bước:
 * Planning — test dot3397 đỏ sẵn trên base 6596f506d, 6/8 fail;
 * đối chiếu commit gốc 82ed13367 cho thấy CatalogClient/
 * FormulationUsageLink/ServerPagedBrowse còn nguyên, còn
 * OrgsClient/SystemAppsClient/AppOrgAuthClient bị bản dot-3398
 * (nhánh từ trước dot-3397, hợp nhất sau) ghi đè mất phần premium
 * ocean; Review senior tự approve: khôi phục đúng 3 component đó
 * từ bản dot-3397, giữ lại cải tiến dot-3398 là aria-label chi
 * tiết cơ sở/ứng dụng và placeholder ChargeFeeBrowse có dấu,
 * không đụng Catalog/ServerPaged/ChargeFee vốn đã đúng, không
 * Shell/globals/logic/API/route; Development khôi phục + gắn lại
 * aria-label; Testing targeted dot3397 + test này + dot3398;
 * Review đối chiếu diff chỉ 3 component + test; Publishing để
 * parent hợp nhất, không tự merge/push).
 * Canh hồi quy: merge sau không được làm mất lại retry/spinner/
 * aria-busy/nav phân trang, nút thử lại ≥44px, tiếng Việt có dấu.
 */
const read = (path: string) => readFileSync(path, 'utf8');
const orgs = read('src/components/OrgsClient.tsx');
const apps = read('src/components/SystemAppsClient.tsx');
const appOrgAuth = read('src/components/AppOrgAuthClient.tsx');
const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const serverPaged = read('src/components/ServerPagedBrowse.tsx');
const chargeFee = read('src/components/ChargeFeeBrowse.tsx');

describe('dot-3407 khôi phục premium ocean bị mất khi merge', () => {
  it('ba component bị ghi đè có lại thử tải lại, spinner và aria-live', () => {
    expect(orgs).toContain('data-testid="orgs-retry"');
    expect(apps).toContain('data-testid="apps-retry"');
    expect(appOrgAuth).toContain('data-testid="app-org-auth-retry"');
    for (const src of [orgs, apps, appOrgAuth]) {
      expect(src).toContain('Thử tải lại');
      expect(src).toContain('his-crud-spinner');
      expect(src).toContain('aria-live="polite"');
      expect(src).toContain('border-[var(--his-control-border)]');
      expect(src).not.toContain('border-slate-300');
      expect(src).not.toContain('disabled:opacity-50');
    }
    expect(appOrgAuth).toContain('aria-busy={busy || undefined}');
    expect(appOrgAuth).toContain('aria-disabled:text-[var(--his-ocean-text-muted)]'); // vòng 32 S3: aria-disabled thay disabled gốc
  });

  it('giữ cải tiến dot-3398: aria-label chi tiết và placeholder có dấu', () => {
    expect(orgs).toContain('aria-label={`Xem chi tiết cơ sở ${r.name');
    expect(apps).toContain('aria-label={`Xem chi tiết ứng dụng ${r.appName');
    expect(chargeFee).toContain('Ví dụ: 04, Phí xét nghiệm…');
    expect(chargeFee).not.toContain('Phi xet nghiem');
  });

  it('phân trang/aria-busy họ F4–F7 còn nguyên, nút thử lại ≥44px', () => {
    expect(catalog).toContain('<nav aria-label="Phân trang danh mục"');
    expect(serverPaged).toContain('<nav aria-label="Phân trang danh mục"');
    expect(serverPaged).toContain('aria-busy={loading || undefined}');
    expect(chargeFee).toContain('<nav aria-label="Phân trang nhóm thu phí"');
    expect(chargeFee).toContain('aria-busy={loading || undefined}');
    for (const src of [orgs, apps, appOrgAuth]) {
      expect(src).toContain('min-h-[44px] min-w-[44px]');
    }
  });
});
