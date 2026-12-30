import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { baseBffPost, validateSelfParentSubmit } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { excludeSelfAndDescendants, parseParentTree } from '@/lib/parent-tree';
import { createSession } from '@/lib/session';

/**
 * Vòng 26 S1 web-base-web — LC-019: driver vòng 25 hết thời
 * gian chờ khi mở biểu mẫu Sửa loại từ điển cha/con ZZFAKE.
 * Nguyên nhân thật: cây cấp cha chỉ tải lúc mở trang, không
 * làm mới sau ghi/khi mở biểu mẫu nên loại cha vừa tạo vắng
 * mặt trong danh sách chọn; thêm nữa chu trình cũ không đổi
 * vẫn lưu qua và gọi thẳng BFF tự-cha vẫn ghi được. Nay cây
 * làm mới khi mở Thêm/Sửa và sau ghi thành công, cấp dưới bị
 * chặn kể cả không đổi, BFF chốt tự-cha cho bốn action ghi có
 * cây cha. Upstream callBase giả lập hoàn toàn: không mạng,
 * không đăng nhập thật, không POST ghi thật.
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const operator = {
  userId: 'user-r26-s1',
  userCode: 'NV26S1',
  userName: 'Người kiểm vòng 26 S1',
  organizeId: 'org-r26-s1',
  topOrganizeId: 'top-org-r26-s1',
};

function postJson(body: unknown): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest('http://127.0.0.1:3538/api/base', {
    method: 'POST',
    headers: {
      cookie: `${SESSION_COOKIE}=${id}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue({ result: { message: 'Thao tác thành công.' } });
});

describe('vòng 26 S1 — danh sách loại cha loại chính nó và con cháu (LC-019)', () => {
  const options = parseParentTree([
    { id: 'zzfake-cha', text: 'ZZFAKE loại cha', value: 'zzfake-cha', parentId: null },
    { id: 'zzfake-con', text: 'ZZFAKE loại con', value: 'zzfake-con', parentId: 'zzfake-cha' },
    { id: 'zzfake-chau', text: 'ZZFAKE loại cháu', value: 'zzfake-chau', parentId: 'zzfake-con' },
    { id: 'loai-khac', text: 'Loại khác', value: 'loai-khac', parentId: null },
  ]);

  it('sửa loại cha: chính nó, con và cháu đều vắng mặt', () => {
    expect(excludeSelfAndDescendants(options, 'zzfake-cha').map((o) => o.value)).toEqual([
      'loai-khac',
    ]);
  });

  it('sửa loại con: chính nó và cháu vắng mặt, loại cha vẫn chọn được', () => {
    expect(excludeSelfAndDescendants(options, 'zzfake-con').map((o) => o.value)).toEqual([
      'zzfake-cha',
      'loai-khac',
    ]);
  });

  it('thêm mới giữ nguyên cây', () => {
    expect(excludeSelfAndDescendants(options, '').map((o) => o.value)).toEqual([
      'zzfake-cha',
      'zzfake-con',
      'zzfake-chau',
      'loai-khac',
    ]);
  });
});

describe('vòng 26 S1 — cây cấp cha làm mới, không dựa cây cũ (LC-019)', () => {
  const client = readApp('src/components/BaseCrudClient.tsx');

  it('mở Thêm và mở Sửa đều làm mới cây cấp cha (cộng lần tải lúc mở trang)', () => {
    expect(client.split('if (parentField) void loadParentTree();').length - 1).toBe(3);
  });

  it('lưu biểu mẫu, thao tác dòng và xóa xong đều làm mới cây cấp cha', () => {
    expect(client.split('if (parentField) await loadParentTree();').length - 1).toBe(3);
  });

  it('cấp dưới bị chặn kể cả khi giá trị không đổi', () => {
    expect(client).toContain(
      'v && editingId && isKnownParent(parentOptions, v) &&',
    );
    expect(client).not.toContain('v && v !== initial && editingId && isKnownParent');
    expect(client).toContain('không thể chọn chính bản ghi hoặc cấp dưới làm cấp cha');
  });
});

describe('vòng 26 S1 — chốt tự-cha tại BFF (LC-019)', () => {
  it('ItemsType tự-cha bị chặn qua keyValue và qua Id trong entity', () => {
    expect(
      validateSelfParentSubmit('ItemsType_SubmitForm', {
        keyValue: 'zzfake-cha',
        entity: { Id: 'zzfake-cha', ParentId: 'zzfake-cha' },
      }),
    ).toContain('Loại cha không thể chọn chính bản ghi làm cấp cha');
    expect(
      validateSelfParentSubmit('ItemsType_SubmitForm', {
        entity: { id: 'zzfake-cha', parentid: ' zzfake-cha ' },
      }),
    ).toContain('Loại cha không thể chọn chính bản ghi làm cấp cha');
  });

  it('ChargeCategory tự-cha số dlId bị chặn, nhãn đúng màn hình', () => {
    expect(
      validateSelfParentSubmit('ChargeCategory_SubmitForm', {
        keyValue: '12',
        entity: { dlId: 12, ParentId: 12 },
      }),
    ).toContain('Phân loại cha không thể chọn chính bản ghi làm cấp cha');
    expect(
      validateSelfParentSubmit('Department_SubmitForm', {
        keyValue: 'khoa-1',
        entity: { Id: 'khoa-1', ParentId: 'khoa-1' },
      }),
    ).toContain('Khoa cha không thể chọn chính bản ghi làm cấp cha');
    expect(
      validateSelfParentSubmit('Organize_SubmitForm', {
        keyValue: 'co-so-1',
        entity: { Id: 'co-so-1', ParentId: 'co-so-1' },
      }),
    ).toContain('Cơ sở cha không thể chọn chính bản ghi làm cấp cha');
  });

  it('cha thật, gốc, tạo mới và action khác giữ nguyên đường cũ', () => {
    expect(
      validateSelfParentSubmit('ItemsType_SubmitForm', {
        keyValue: 'zzfake-con',
        entity: { Id: 'zzfake-con', ParentId: 'zzfake-cha' },
      }),
    ).toBeNull();
    for (const parentId of ['', '0', null, undefined]) {
      expect(
        validateSelfParentSubmit('ItemsType_SubmitForm', {
          keyValue: 'zzfake-cha',
          entity: { Id: 'zzfake-cha', ParentId: parentId },
        }),
      ).toBeNull();
    }
    expect(
      validateSelfParentSubmit('ItemsType_SubmitForm', {
        entity: { Name: 'ZZFAKE loại mới', ParentId: 'zzfake-cha' },
      }),
    ).toBeNull();
    expect(
      validateSelfParentSubmit('ItemsData_SubmitForm', {
        keyValue: 'muc-1',
        entity: { Id: 'muc-1', ParentId: 'muc-1' },
      }),
    ).toBeNull();
  });

  it('dispatch tự-cha trả 400 và không gọi upstream', async () => {
    const res = await baseBffPost(
      postJson({
        action: 'ItemsType_SubmitForm',
        keyValue: 'zzfake-cha',
        entity: { Id: 'zzfake-cha', Name: 'ZZFAKE loại cha', ParentId: 'zzfake-cha' },
      }),
    );
    expect(res.status).toBe(400);
    const json = (await res.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
    expect(json.error).toContain('Loại cha không thể chọn chính bản ghi làm cấp cha');
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('dispatch cha thật vẫn qua upstream đúng một lần', async () => {
    const res = await baseBffPost(
      postJson({
        action: 'ItemsType_SubmitForm',
        keyValue: 'zzfake-con',
        entity: { Id: 'zzfake-con', Name: 'ZZFAKE loại con', ParentId: 'zzfake-cha' },
      }),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    expect(mockCallBase.mock.calls[0][0]).toBe('ItemsType_SubmitForm');
  });
});
