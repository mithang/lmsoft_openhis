import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 20 S2 — rà đường ghi UpdateUserRole (mục 35/31) sau vòng
 * 18/19. Mock toàn bộ upstream, KHÔNG ghi DB thật. Defect còn lại:
 *  - Hai POST đồng thời cùng baseHeldIds (hai tab/quản trị) cùng qua
 *    chốt tập gốc trước khi bên nào ghi xong (TOCTOU): bên sau ghi
 *    đè thầm bên trước, cả hai có thể báo thành công. BFF phải tuần
 *    tự hóa ghi theo người dùng đích trong cùng tiến trình; POST
 *    thứ hai đọc lại tập gốc sau khi POST đầu xong -> 409, không
 *    ghi lần hai.
 *  - Ghi đã được hệ thống gốc xác nhận (ack) nhưng đọc lại đối
 *    chiếu lỗi: trước đây rơi vào catch chung "Không cập nhật
 *    được" như thể chưa ghi, dễ bấm thử lại ghi trùng. Phải báo rõ
 *    đã gửi cập nhật nhưng chưa đọc lại được để xác nhận.
 *  - Client: chốt gửi trùng chỉ bằng state (không ref đồng bộ như
 *    ChamDiem/HangMuc), phản hồi ghi muộn của tài khoản cũ vẫn
 *    onSaved/tải lại đè tài khoản mới, tập held trả về lệch tập đã
 *    gửi vẫn hiện thành công, và tải lại sau ghi/lỗi không đồng bộ
 *    mục "Vai trò đang giữ" với danh sách gán.
 */
// Vòng 57 S1 (residual vòng 56): importOriginal giữ helper thật
// (isBlankIdentityText mà user-token/route vai-tro dùng cho guard
// operator/tổ chức), chỉ thay getSession/withSessionRefresh.
vi.mock('@/lib/session', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/session')>();
  return {
    ...orig,
    getSession: vi.fn(),
    withSessionRefresh: (_req: unknown, res: unknown) => res,
  };
});
vi.mock('@/lib/users', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/users')>();
  return { ...orig, fetchSysUserPage: vi.fn() };
});
vi.mock('@/lib/sso-admin', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/sso-admin')>();
  return { ...orig, callSsoAdmin: vi.fn(), callSsoAdminUpdateUserRole: vi.fn() };
});

import { POST } from '@/app/api/nguoi-dung/[account]/vai-tro/route';
import { getSession } from '@/lib/session';
import { fetchSysUserPage } from '@/lib/users';
import { callSsoAdmin, callSsoAdminUpdateUserRole } from '@/lib/sso-admin';
import { roleIdSetMatches } from '@/lib/user-roles';

const mockedSession = vi.mocked(getSession);
const mockedPage = vi.mocked(fetchSysUserPage);
const mockedRead = vi.mocked(callSsoAdmin);
const mockedWrite = vi.mocked(callSsoAdminUpdateUserRole);

const OPERATOR = {
  userId: 'op-1', userCode: '000000', userName: '000000',
  topOrganizeId: 'org-1',
} as never;

const ROLES = [
  { id: 'role-qc', text: 'Kiểm soát chất lượng', code: 'QC' },
  { id: 'role-doc', text: 'Bác sĩ', code: 'BS' },
  { id: 'role-nurse', text: 'Điều dưỡng', code: null },
];

function treeOf(heldIds: readonly string[]) {
  return ROLES.map((r) => ({
    ...r,
    selected: heldIds.includes(r.id),
    checkstate: heldIds.includes(r.id) ? 1 : 0,
  }));
}

function roleReq(body: unknown) {
  return new NextRequest('http://127.0.0.1:3020/api/nguoi-dung/zzfake01/vai-tro', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}
const params = { params: Promise.resolve({ account: 'zzfake01' }) };

beforeEach(() => {
  vi.clearAllMocks();
  mockedSession.mockReturnValue(OPERATOR);
  mockedPage.mockResolvedValue({
    rows: [{ account: 'zzfake01', id: 'user-zzfake', name: 'ZZFAKE', organizeId: 'org-1', topOrganizeId: 'org-1' }],
    total: 1, departmentFiltered: false,
  } as never);
  mockedRead.mockResolvedValue(treeOf(['role-qc']) as never);
  mockedWrite.mockResolvedValue(
    'Thao tác thành công (hiệu lực khi người dùng đăng nhập lại)' as never,
  );
});

describe('roleIdSetMatches', () => {
  it('khớp tập bất kể thứ tự; lệch/thiếu/thừa/trùng đều không khớp', () => {
    expect(roleIdSetMatches(['role-doc', 'role-qc'], ['role-qc', 'role-doc'])).toBe(true);
    expect(roleIdSetMatches([], [])).toBe(true);
    expect(roleIdSetMatches(['role-doc'], ['role-qc'])).toBe(false);
    expect(roleIdSetMatches(['role-doc'], ['role-doc', 'role-qc'])).toBe(false);
    expect(roleIdSetMatches(['role-doc', 'role-doc'], ['role-doc', 'role-doc'])).toBe(false);
  });
});

describe('POST vai-tro đồng thời', () => {
  it('hai POST cùng tập gốc: POST hai chờ, đọc lại thấy tập đã đổi -> 409, chỉ ghi một lần', async () => {
    let held: string[] = ['role-qc'];
    mockedRead.mockImplementation((async () => treeOf(held)) as never);
    let releaseFirst!: () => void;
    const firstWrite = new Promise<string>((resolve) => {
      releaseFirst = () => {
        held = ['role-doc'];
        resolve('Thao tác thành công (hiệu lực khi người dùng đăng nhập lại)');
      };
    });
    mockedWrite
      .mockImplementationOnce((() => firstWrite) as never)
      .mockImplementation((async (_op: never, args: { roleIds: string[] }) => {
        held = [...args.roleIds];
        return 'Thao tác thành công (hiệu lực khi người dùng đăng nhập lại)';
      }) as never);

    const p1 = POST(
      roleReq({ roleIds: ['role-doc'], confirm: true, baseHeldIds: ['role-qc'] }),
      params,
    );
    await vi.waitFor(() => expect(mockedWrite).toHaveBeenCalledTimes(1));
    const p2 = POST(
      roleReq({ roleIds: ['role-nurse'], confirm: true, baseHeldIds: ['role-qc'] }),
      params,
    );
    // Cho POST hai đủ vòng microtask/macrotask để chạm đường ghi
    // nếu không có tuần tự hóa.
    await new Promise((r) => setImmediate(r));
    await new Promise((r) => setImmediate(r));
    const writesWhileFirstPending = mockedWrite.mock.calls.length;

    releaseFirst();
    const res1 = (await p1)!;
    const res2 = (await p2)!;
    expect(writesWhileFirstPending).toBe(1);
    expect(res1.status).toBe(200);
    expect(res2.status).toBe(409);
    expect(mockedWrite).toHaveBeenCalledTimes(1);
    expect(held).toEqual(['role-doc']);
  });

  it('ghi đã ack nhưng đọc lại lỗi -> 502 nói rõ đã gửi, chưa xác nhận được', async () => {
    mockedRead
      .mockResolvedValueOnce(treeOf(['role-qc']) as never)
      .mockRejectedValueOnce(new Error('upstream doc lai loi'));
    const res = (await POST(
      roleReq({ roleIds: ['role-doc'], confirm: true, baseHeldIds: ['role-qc'] }),
      params,
    ))!;
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.error).toContain('Đã gửi cập nhật');
    expect(body.error).toContain('chưa đọc lại được');
    expect(mockedWrite).toHaveBeenCalledTimes(1);
  });
});

describe('client gán vai trò nối chốt vòng 20', () => {
  const detail = readFileSync(
    'src/app/nguoi-dung/[account]/UserDetailClient.tsx',
    'utf8',
  );

  it('chống gửi trùng bằng ref đồng bộ + chỉ ghi từ bước xác nhận', () => {
    expect(detail).toContain('const savingRef = useRef(false)');
    expect(detail).toContain(
      'if (savingRef.current || saving || !options || !confirming) return;',
    );
    expect(detail).toContain('savingRef.current = true;');
    expect(detail).toContain('savingRef.current = false;');
  });

  it('phản hồi ghi muộn của tài khoản cũ không đè tài khoản mới', () => {
    expect(detail).toContain('accountRef.current !== saveAccount');
    expect(detail).toContain('<RoleAssignSection key={account} account={account}');
  });

  it('tập held trả về lệch tập đã gửi không báo thành công; tải lại đồng bộ mục đang giữ', () => {
    expect(detail).toContain(
      'roleIdSetMatches(held.map((r) => r.id), sentRoleIds)',
    );
    // Cả đường thành công lẫn đường lỗi đều đồng bộ từ danh sách
    // tải lại (fresh), không để mục "Vai trò đang giữ" cũ.
    expect(detail.split('onSaved(heldOf(fresh))').length - 1).toBeGreaterThanOrEqual(2);
  });
});
