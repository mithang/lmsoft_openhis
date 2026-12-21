import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1394: ẩn mã tổ chức/GUID kỹ thuật khỏi hiển thị web-pds (xếp chồng
 * dot-1385; nhất quán EMR dot-1363/1368/1369 + MRQC strip). Giữ tên cơ sở/
 * tổ chức, logic chọn cơ sở, schema/payload (UserRow, MenuPayload, BFF).
 * CreatorCode 'Người tạo' (mã người) và pdId 'Mã đợt kiểm kê' (consumer:
 * nhập vào panel lưu/kết thúc/hủy) giữ nguyên. Cột chẩn đoán 'Điểm cuối
 * API' trang chủ giữ nguyên.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1394 PDS ẩn mã tổ chức/GUID hiển thị', () => {
  it('chon-co-so: bỏ Mã tổ chức, giữ Tên cơ sở + logic chọn org', () => {
    const page = readApp('src/app/chon-co-so/page.tsx');
    expect(page).not.toContain('Mã tổ chức');
    expect(page).not.toContain('{operator.topOrganizeId');
    expect(page).toContain('<dt className="font-semibold">Tên cơ sở:</dt>');
    // dot-2233: wiring chuyển sang resolveOrgChooseState (lib/org-choose,
    // khóa khớp topOrganizeId giữ nguyên, bỏ catch-[] + fallback orgs[0]);
    // tên trống hiện tường minh thay '—' trần.
    expect(page).toContain("{org?.name ?? '— (chưa xác định được từ dữ liệu trả về)'}");
    expect(page).toContain(
      'resolveOrgChooseState(orgResult.orgs, operator.topOrganizeId, orgResult.loadError)',
    );
    expect(page).not.toContain('?? orgs[0]');
    expect(page).toContain('data-testid="current-org"');
  });

  it('he-thong detail: bỏ Mã tổ chức/Mã người dùng/Tổ chức cấp trên, giữ Tên tổ chức', () => {
    const detail = readApp('src/app/he-thong/[account]/UserDetailClient.tsx');
    expect(detail).not.toContain('label="Mã tổ chức"');
    expect(detail).not.toContain('label="Mã người dùng"');
    expect(detail).not.toContain('label="Tổ chức cấp trên"');
    expect(detail).not.toContain('text(row.organizeId)');
    expect(detail).not.toContain('text(row.topOrganizeId)');
    expect(detail).not.toContain('text(row.id)');
    expect(detail).toContain('label="Tên tổ chức"');
    expect(detail).toContain('row.organizeName');
    expect(detail).toContain('label="Mã nhân viên"');
  });

  it('he-thong list: cột Tổ chức chỉ tên hoặc —, không mã rút gọn/title GUID; schema giữ', () => {
    const list = readApp('src/app/he-thong/UsersClient.tsx');
    expect(list).not.toContain('shortOrgId');
    expect(list).not.toContain('title={r.organizeId');
    // dot-2134: needle cũ stale — production đã qua keyText
    // (dot-2029: tên trắng/object/bool -> null -> '—', tên thật
    // trim), chặt hơn r.organizeName ?? '—' trần, không hiện GUID.
    expect(list).toContain("render: (r: UserRow) => keyText(r.organizeName) ?? '—'");
    expect(list).not.toContain("render: (r: UserRow) => r.organizeName ?? '—'");
    expect(list).toContain('organizeId: string | null;');
    expect(list).toContain('topOrganizeId: string | null;');
    expect(list).toContain('getRowKey={(row) => row.account ?? row.id ?? \'\'}');
    expect(list).not.toContain('hiển thị mã rút gọn');
  });

  it('RealMenu: tổ chức hiện tại chỉ tên hoặc —, không slice GUID; payload giữ', () => {
    const menu = readApp('src/components/RealMenu.tsx');
    expect(menu).not.toContain('organizeId.slice');
    expect(menu).toContain("Tổ chức hiện tại: {payload.organizeName ?? '—'}");
    // dot-2133: hợp đồng payload chuyển sang MenuPayloadState ở
    // lib/menu (menuPayloadState), vẫn giữ organizeId/appId.
    const menuLib = readApp('src/lib/menu.ts');
    expect(menuLib).toContain('organizeId: string | null;');
    expect(menuLib).toContain('appId: string;');
  });

  it('giữ consumer nghiệp vụ + chẩn đoán: CreatorCode, pdId, Điểm cuối API', () => {
    expect(readApp('src/app/don-hang/page.tsx')).toContain(
      "{ key: 'CreatorCode', header: 'Người tạo' }",
    );
    expect(readApp('src/app/mua-thuoc/page.tsx')).toContain(
      "{ key: 'CreatorCode', header: 'Người tạo' }",
    );
    const kiemKe = readApp('src/app/kiem-ke/page.tsx');
    expect(kiemKe).toContain("{ key: 'pdId', header: 'Mã đợt kiểm kê' }");
    expect(kiemKe).toContain("{ name: 'pdId', label: 'Mã đợt kiểm kê', required: true }");
    expect(readApp('src/app/page.tsx')).toContain(
      "{ key: 'nguon', header: 'Điểm cuối API', render: (r) => r.nguon }",
    );
  });
});
