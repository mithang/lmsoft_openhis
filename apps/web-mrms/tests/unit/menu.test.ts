import { describe, expect, it } from 'vitest';
import { groupMenuByWorkspace, normalizeMenuNode, workspaceOf, type MenuNode } from '@/lib/menu';

/**
 * Unit test dot-54 (#59) — helper nhóm workspace + parse menu.
 * Fixture = 26 node thật của AppId MR (probe dot-54, GetMenuListbyAppId
 * code 10000): 4 root + 21 con + 1 mồ côi ('test khung co ban').
 */
const n = (id: string, parentId: string | null, name: string, target = 'iframe'): MenuNode => ({
  id,
  parentId,
  name,
  urlAddress: target === 'iframe' ? `/RecordManage/${name.replaceAll(' ', '')}` : '',
  target,
});

const MR_NODES: MenuNode[] = [
  n('0ebe90f8-3731-4413-83ec-b780957c0a8d', '3eba0059-942e-4024-8641-31859d517be7', 'Chan doan benh'),
  n('dfa380a5-3a40-463c-b209-261b4cf263f4', '3eba0059-942e-4024-8641-31859d517be7', 'Chan doan benh ly'),
  n('3244a6a1-ab0d-4b2c-abc3-7d169c3f9c3f', '3eba0059-942e-4024-8641-31859d517be7', 'U Ma'),
  n('f479fe26-83cc-40ac-9db7-2f9afcb907db', '3eba0059-942e-4024-8641-31859d517be7', 'Phan loai lon thu phi'),
  n('1df887d0-dce5-4ec8-b5bc-180c6d15a20d', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'Ngoai tru Lich truc Bao cao thong ke'),
  n('947ca6a8-e5fc-435c-aead-add644106933', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'Noi tru Bao cao thong ke'),
  n('380c7581-56b4-4831-981c-fdfe0cfab78a', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'Bang tong hop thong ke benh an'),
  n('3527b31d-afe8-434a-9eee-aa27b211997f', null, 'Quan ly benh an', 'expand'),
  n('361af56c-b3ac-42e9-b14b-1e4a6bcccd88', '3527b31d-afe8-434a-9eee-aa27b211997f', 'Benh an Ky nhan'),
  n('7f4c3b29-b3ec-4f44-a414-8aff6ad69609', '3eba0059-942e-4024-8641-31859d517be7', 'Benh an Khoa Tuong ung'),
  n('8c455fef-9a83-4641-a155-16130d8aacfb', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'Trang dau benh an Noi tru Du Ve Ke Tong 4-1'),
  n('de39a473-094a-4051-92da-d8dddac45e3e', '3eba0059-942e-4024-8641-31859d517be7', 'Benh an Chi phi Loai Cai dat'),
  n('92c8d5ac-e27f-4e83-bc65-8bde9ca7fdd9', '3527b31d-afe8-434a-9eee-aa27b211997f', 'Trang dau benh an'),
  n('eb9d1d2a-731a-45bd-b98b-f6f39d71316c', null, 'Bao cao Quan ly', 'expand'),
  n('fa4b262f-b902-4fe3-8d4a-ae0f7585cfe4', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'Noi tru Bao cao'),
  n('87ee6f0e-7bb2-48fd-b6f9-18093d006cac', null, 'Du lieu Thong ke', 'expand'),
  n('3eba0059-942e-4024-8641-31859d517be7', null, 'Quan ly tu dien', 'expand'),
  n('85731267-731f-4063-a35d-3ad96e70941d', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'Bang dang ky xuat vien'),
  n('b2fee8b3-a70f-4350-be22-ae28b3bb0453', '3eba0059-942e-4024-8641-31859d517be7', 'Benh an Chi tiet chi phi Tuong ung'),
  n('ff266980-5a2e-4343-a149-9a419bea2ab0', '3527b31d-afe8-434a-9eee-aa27b211997f', 'Tra cuu lich su Noi tru benh nhan'),
  n('36522f82-cfa1-40d1-83d7-28734288cf20', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'So dang ky phau thuat'),
  n('d28d8221-d2e3-4aaa-b161-028f41cbf596', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'So dang ky tu vong'),
  n('4ae5abf0-58d9-4c80-b147-960794beb76f', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'Bao cao thong ke pho phau thuat'),
  n('f02c999c-508b-449f-98ae-ade3a33d352d', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'Bao cao thong ke pho benh'),
  n('108dcbe3-1d3a-42f5-a226-ac1b3c71f0aa', 'eb9d1d2a-731a-45bd-b98b-f6f39d71316c', 'Buong benh Nhat ky Thong ke'),
  n('d64cdc79-984c-4bdd-811e-9f3ac76086d8', '5a6bc0e0-7202-41b7-94c1-630522eaaad2', 'test khung co ban'),
];

describe('normalizeMenuNode', () => {
  it('chuẩn hóa camelCase từ BaseAPI', () => {
    expect(
      normalizeMenuNode({
        id: 'x',
        parentId: 'p',
        name: 'Chan doan benh',
        urlAddress: '/RecordManage/Dictionary/Diag',
        target: 'iframe',
      }),
    ).toEqual({
      id: 'x',
      parentId: 'p',
      name: 'Chan doan benh',
      urlAddress: '/RecordManage/Dictionary/Diag',
      target: 'iframe',
    });
  });

  it('chấp nhận PascalCase', () => {
    const node = normalizeMenuNode({ Id: 'y', ParentId: null, Name: 'Bao cao', UrlAddress: '/A', Target: 'expand' });
    expect(node.id).toBe('y');
    expect(node.parentId).toBeNull();
    expect(node.name).toBe('Bao cao');
  });
});

describe('workspaceOf', () => {
  it('xếp đúng 5 workspace theo từ khóa', () => {
    expect(workspaceOf('Ngoai tru Lich truc Bao cao thong ke')).toBe('Ngoại trú');
    expect(workspaceOf('Noi tru Bao cao thong ke')).toBe('Nội trú');
    expect(workspaceOf('Phan loai lon thu phi')).toBe('Viện phí');
    expect(workspaceOf('Benh an Chi phi Loai Cai dat')).toBe('Viện phí');
    expect(workspaceOf('Chan doan benh')).toBe('Chung');
  });

  it('ưu tiên từ khóa đầu tiên: chứa cả noi tru và thu phi → Nội trú', () => {
    expect(workspaceOf('Noi tru Bao cao thu phi')).toBe('Nội trú');
  });

  it('không phân biệt dấu/hoa-thường', () => {
    expect(workspaceOf('Nội trú Báo cáo')).toBe('Nội trú');
    expect(workspaceOf('DƯỢC')).toBe('Dược');
  });
});

describe('groupMenuByWorkspace (26 node thật MR)', () => {
  it('section theo thứ tự Ngoại trú / Nội trú / Viện phí / Chung (Dược trống)', () => {
    const sections = groupMenuByWorkspace(MR_NODES);
    expect(sections.map((s) => s.workspace)).toEqual(['Ngoại trú', 'Nội trú', 'Viện phí', 'Chung']);
  });

  it('số mục con từng workspace: 1 / 4 / 3 / 14 (tổng 22 mục + 4 root = 26 node)', () => {
    const sections = groupMenuByWorkspace(MR_NODES);
    const counts = new Map(sections.map((s) => [s.workspace, s.groups.reduce((n, g) => n + g.items.length, 0)]));
    expect(counts.get('Ngoại trú')).toBe(1);
    expect(counts.get('Nội trú')).toBe(4);
    expect(counts.get('Viện phí')).toBe(3);
    expect(counts.get('Chung')).toBe(14);
    expect([...counts.values()].reduce((a, b) => a + b, 0)).toBe(22);
  });

  it('giữ thứ tự API trong nhóm + nhóm con theo root cha', () => {
    const sections = groupMenuByWorkspace(MR_NODES);
    const chung = sections.find((s) => s.workspace === 'Chung')!;
    expect(chung.groups.map((g) => g.rootName)).toEqual([
      'Quan ly benh an',
      'Bao cao Quan ly',
      'Du lieu Thong ke',
      'Quan ly tu dien',
      'Mục chưa rõ nhóm gốc',
    ]);
    expect(chung.groups[0]!.items.map((i) => i.name)).toEqual(['Benh an Ky nhan', 'Trang dau benh an']);
  });

  it('root không có con vẫn hiện nhóm rỗng (Du lieu Thong ke)', () => {
    const sections = groupMenuByWorkspace(MR_NODES);
    const chung = sections.find((s) => s.workspace === 'Chung')!;
    const empty = chung.groups.find((g) => g.rootName === 'Du lieu Thong ke')!;
    expect(empty.items).toEqual([]);
  });

  it('node mồ côi không bị giấu (test khung co ban)', () => {
    const sections = groupMenuByWorkspace(MR_NODES);
    const chung = sections.find((s) => s.workspace === 'Chung')!;
    const orphan = chung.groups.find((g) => g.rootId === null)!;
    expect(orphan.rootName).toBe('Mục chưa rõ nhóm gốc');
    expect(orphan.items.map((i) => i.name)).toEqual(['test khung co ban']);
  });
});
