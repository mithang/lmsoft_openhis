import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  authCheckstateMatches,
  parseAuthOrgNodes,
  savedAuthCount,
  type AuthOrgNode,
} from '@/lib/app-org-auth';

/**
 * Vòng 16 slice S1 web-base-web — defect checkstate ủy quyền cơ sở
 * cho ứng dụng, mục LC-030/036..038. Quy trình sáu bước ghi ở
 * docs/round16-s1-workflow.md.
 *
 * Bốn defect phía hiển thị sau vòng 14 (đường đọc/ghi đã đúng):
 * 1. Số đếm "Đã ủy quyền" lấy từ lựa chọn đang sửa dở nên chưa lưu
 *    đã hiện như đã lưu.
 * 2. Ghi xong chỉ hiện thông báo thành công của backend, không đối
 *    chiếu checkstate đọc lại với thao tác vừa thực hiện.
 * 3. Nút hàng mục 02 ghi cấp/thu quyền mọi cơ sở trong lúc danh
 *    sách tích đang ghi (busy) bị bỏ qua lặng lẽ, checkstate hiện
 *    cũ; trạng thái cũ (stale) vẫn bấm được Ủy quyền/Hủy tất cả.
 * 4. Đọc lại không xóa lựa chọn tích cũ: đổi ứng dụng mà đọc lỗi
 *    thì checked của ứng dụng trước còn nguyên trong bộ nhớ.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const client = read('src/components/AppOrgAuthClient.tsx');

const node = (id: string, checked: boolean): AuthOrgNode => ({
  id,
  name: `Cơ sở ${id}`,
  code: null,
  checked,
});

describe('vòng 16 S1 — số đếm đã ủy quyền từ checkstate đã lưu (LC-030/036)', () => {
  it('savedAuthCount chỉ đếm node checkstate > 0 đã đọc về', () => {
    const nodes = parseAuthOrgNodes(
      [
        { id: 'org-1', text: 'Bệnh viện A', value: 'BV01', parentId: null, showcheck: true, checkstate: 1 },
        { id: 'org-2', text: 'Phòng khám B', value: null, parentId: null, showcheck: true, checkstate: 0 },
        { id: 'org-3', text: 'Cơ sở C', value: 'CS03', parentId: null, showcheck: true, checkstate: 2 },
      ],
      3,
    );
    expect(nodes).not.toBeNull();
    expect(savedAuthCount(nodes ?? [])).toBe(2);
    expect(savedAuthCount([])).toBe(0);
  });

  it('nhãn đếm dùng số đã lưu, lựa chọn sửa dở hiện riêng kèm chữ chưa lưu', () => {
    expect(client).toContain('Đã ủy quyền {savedAuthCount(orgs)} / {orgs.length} cơ sở');
    expect(client).toContain('đang chọn {checked.size} cơ sở, có thay đổi chưa lưu');
    expect(client).not.toContain('Đã ủy quyền {checked.size}');
    // Đang tìm kiếm thì nói rõ số cơ sở đang hiển thị, tránh đọc
    // nhầm số đếm tổng thành số khớp từ khóa.
    expect(client).toContain('đang hiển thị {filtered.length} cơ sở khớp từ khóa');
  });
});

describe('vòng 16 S1 — đối chiếu checkstate đọc lại sau ghi (LC-037/038)', () => {
  it('lưu từng cơ sở: khớp đúng tập đã gửi mới đạt, thiếu/thừa đều lệch', () => {
    const nodes = [node('org-1', true), node('org-2', false), node('org-3', true)];
    expect(
      authCheckstateMatches('Application_UpdateAuthOrganizeList', nodes, ['org-3', 'org-1']),
    ).toBe(true);
    expect(
      authCheckstateMatches('Application_UpdateAuthOrganizeList', nodes, ['org-1']),
    ).toBe(false);
    expect(
      authCheckstateMatches('Application_UpdateAuthOrganizeList', nodes, [
        'org-1',
        'org-2',
        'org-3',
      ]),
    ).toBe(false);
    expect(authCheckstateMatches('Application_UpdateAuthOrganizeList', nodes)).toBe(false);
    expect(
      authCheckstateMatches('Application_UpdateAuthOrganizeList', nodes, ['org-1', 'org-1']),
    ).toBe(false);
  });

  it('ủy quyền tất cả: mọi cơ sở đều tích mới đạt; hủy tất cả: không còn tích', () => {
    expect(
      authCheckstateMatches('Application_AuthAllOrganize', [node('org-1', true), node('org-2', true)]),
    ).toBe(true);
    expect(
      authCheckstateMatches('Application_AuthAllOrganize', [node('org-1', true), node('org-2', false)]),
    ).toBe(false);
    expect(authCheckstateMatches('Application_AuthAllOrganize', [])).toBe(true);
    expect(
      authCheckstateMatches('Application_AuthCancelAllOrganize', [node('org-1', false)]),
    ).toBe(true);
    // Dòng dùng chung toàn cục vẫn làm checkstate > 0: phải báo lệch.
    expect(
      authCheckstateMatches('Application_AuthCancelAllOrganize', [node('org-1', true)]),
    ).toBe(false);
  });

  it('giao diện cảnh báo khi đọc lại lệch, không hiện thành công trơn', () => {
    expect(client).toContain('authCheckstateMatches(');
    expect(client).toContain(
      'Trạng thái tích đọc lại chưa khớp thao tác vừa thực hiện, vui lòng kiểm tra danh sách cơ sở bên dưới trước khi lưu tiếp.',
    );
    expect(client).toContain('Chưa tải lại được trạng thái ủy quyền mới nhất');
  });
});

describe('vòng 16 S1 — thay đổi bên ngoài lúc đang ghi và trạng thái cũ', () => {
  it('sự kiện nút hàng lúc busy được ghi nhớ để đọc lại thêm, không bỏ qua', () => {
    expect(client).toContain('pendingExternalReloadRef');
    expect(client).toContain('pendingExternalReloadRef.current = true;');
    expect(client).not.toContain(
      'detail.keyValue !== appIdRef.current || busyRef.current',
    );
    // Đọc lại thêm có trần ba lượt; còn tồn đọng thì khóa Lưu.
    expect(client).toContain('round < 3 && pendingExternalReloadRef.current');
    const runWrite = client.slice(client.indexOf('async function runWrite'));
    expect(runWrite).toContain('setStaleAuth(true)');
  });

  it('trạng thái cũ khóa cả Ủy quyền tất cả và Hủy tất cả, không chỉ nút Lưu', () => {
    const all = client.slice(client.indexOf('data-testid="app-org-auth-all"'));
    expect(all.slice(0, 200)).toContain('aria-disabled={busy || staleAuth}'); // vòng 32 S3: aria-disabled thay disabled gốc
    const cancelAll = client.slice(
      client.indexOf('data-testid="app-org-auth-cancel-all"'),
    );
    expect(cancelAll.slice(0, 200)).toContain('aria-disabled={busy || staleAuth}'); // vòng 32 S3: aria-disabled thay disabled gốc
    expect(client).toContain(
      'nút Lưu và nút ủy quyền/hủy tất cả đang khóa',
    );
  });

  it('xác nhận ủy quyền/hủy tất cả khi đang sửa dở nói rõ sẽ bỏ thay đổi chưa lưu', () => {
    expect(client.split('Các thay đổi tích chọn chưa lưu sẽ bị bỏ.').length - 1).toBe(2);
  });
});

describe('vòng 16 S1 — đọc lại không giữ lựa chọn của ứng dụng trước (LC-036)', () => {
  it('loadOrgs xóa checked và lỗi nhóm ngay khi bắt đầu đọc', () => {
    const loadOrgs = client.slice(
      client.indexOf('const loadOrgs'),
      client.indexOf('useEffect(() => {', client.indexOf('const loadOrgs')),
    );
    expect(loadOrgs.indexOf('setChecked(new Set())')).toBeGreaterThan(-1);
    expect(loadOrgs.indexOf('setChecked(new Set())')).toBeLessThan(
      loadOrgs.indexOf("bffGet('Organize_GetAuthOrganizeList'"),
    );
    expect(loadOrgs).toContain('setGroupError(null)');
    // Trả về node đọc lại để đối chiếu checkstate sau ghi.
    expect(loadOrgs).toContain('Promise<AuthOrgNode[] | null>');
  });

  it('premium ocean, tiếng Việt có dấu trong phạm vi sửa', () => {
    expect(client).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:amber|teal|emerald|cyan|violet|purple|pink|fuchsia|indigo|lime|yellow|orange)-\d+/,
    );
    expect(client).not.toMatch(/[぀-ヿ㐀-䶿一-鿿]/);
    expect(client).toContain('min-h-[44px]');
    expect(client).toContain('accent-[var(--his-ocean-primary)]');
  });
});
