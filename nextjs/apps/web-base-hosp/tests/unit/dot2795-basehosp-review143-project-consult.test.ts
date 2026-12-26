import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { consultWriteReflected, type ConsultRoom } from '../../src/app/he-thong/tu-van/consult';
import { projectDeleteReflected } from '../../src/app/to-chuc/du-an/project-mx';

/**
 * dot-2795 (review143 slice6, Project A153-A157 + Consult fake-flow):
 * - Consult ghi-lưu trước đây báo thành công theo ack rồi reload,
 *   không verify phòng mới thật sự xuất hiện (expert trùng zsCode
 *   bị gốc continue lặng, normal tạo thiếu vẫn ack) — tiền lệ
 *   verify-after-write Project Mx dot-2625.
 * - Project xóa dự án báo "Xóa thành công!" trước khi tải lại
 *   catalog, không verify dự án đã biến mất.
 * - Seed ZZFAKE139 chỉ có nút gốc sys_kmglzb: A154
 *   ProjectTypeChildForm (mục con sjkmdm=gốc) chưa có dòng fake
 *   để live-check fake-flow; thêm nút con ZZFAKE139C.
 */
const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

function room(zsId: string): ConsultRoom {
  return {
    zsId, zsCode: zsId, zsmc: zsId, ksCode: 'K1', ys: '', xh: 1,
    zt: '1', createTime: '', creatorCode: '',
  };
}

describe('dot2795 consult verify-after-write', () => {
  it('expert: chỉ reflected khi có phòng zsId mới', () => {
    expect(consultWriteReflected([room('a')], [room('a'), room('b')], { kind: 'expert', picked: 1 })).toBe(true);
    // Trùng zsCode: gốc continue, ack success nhưng 0 phòng mới.
    expect(consultWriteReflected([room('a')], [room('a')], { kind: 'expert', picked: 1 })).toBe(false);
    expect(consultWriteReflected([room('a')], [room('b')], { kind: 'expert', picked: 1 })).toBe(false);
  });
  it('normal: đúng zssl phòng mới, không mất phòng cũ', () => {
    expect(consultWriteReflected([room('a')], [room('a'), room('b'), room('c')], { kind: 'normal', zssl: 2 })).toBe(true);
    expect(consultWriteReflected([room('a')], [room('a'), room('b')], { kind: 'normal', zssl: 2 })).toBe(false);
    expect(consultWriteReflected([room('a')], [room('b'), room('c')], { kind: 'normal', zssl: 2 })).toBe(false);
  });
  it('client chụp rooms trước ghi, verify sau ghi mới báo thành công', () => {
    const client = read('src/app/he-thong/tu-van/ConsultClient.tsx');
    expect(client).toContain('consultWriteReflected');
    expect(client.indexOf('fetchRooms(browserFetch')).toBeGreaterThan(-1);
    expect(client).toContain('chưa xuất hiện sau khi tải lại');
  });
});

describe('dot2795 project delete verify-after-write', () => {
  it('chỉ reflected khi kmdm biến mất khỏi catalog', () => {
    const catalog = { projects: [{ kmdm: 'ZZFAKE139', name: 'x', parentId: '', isRoot: true }], roots: [] };
    expect(projectDeleteReflected(catalog, 'ZZFAKE139')).toBe(false);
    expect(projectDeleteReflected({ projects: [], roots: [] }, 'ZZFAKE139')).toBe(true);
    expect(projectDeleteReflected(catalog, '  ')).toBe(false);
  });
  it('client tải catalog tươi sau xóa rồi mới báo thành công', () => {
    const client = read('src/app/to-chuc/du-an/ProjectMxClient.tsx');
    expect(client).toContain('projectDeleteReflected');
    expect(client).toContain('vẫn còn trong danh sách sau khi tải lại');
  });
});

describe('dot2795 seed nút con ZZFAKE139C (A154)', () => {
  const seed = read('scripts/fake-seed/seed-zzfake139.sql');
  const cleanup = read('scripts/fake-seed/cleanup-zzfake139.sql');
  const verify = read('scripts/fake-seed/verify-zzfake139.sql');
  it('seed con sjkmdm=gốc ZZFAKE139, guard idempotent từng dòng trong 1 INSERT', () => {
    expect(seed).toContain("'ZZFAKE139C Muc con du an gia (demo)', 'ZZFAKE139C', @mark, 1, 0, 1");
    expect(seed).toContain("WHERE kmdm = 'ZZFAKE139C' AND OrganizeId = @org");
    // Không thêm INSERT/UPDATE mới: khóa đếm dot2766/2776/2788 giữ nguyên.
    expect(seed.match(/INSERT INTO/g)).toHaveLength(10);
    expect(seed.match(/^UPDATE [^;]+;/gms)).toHaveLength(2);
  });
  it('cleanup xóa cả gốc+con theo CreatorCode, verify assert liên kết cha-con', () => {
    expect(cleanup).toContain("kmdm IN (@mark, 'ZZFAKE139C')");
    expect(verify).toContain('ZZFAKE139C');
    expect(verify).toContain('child OK');
  });
});
