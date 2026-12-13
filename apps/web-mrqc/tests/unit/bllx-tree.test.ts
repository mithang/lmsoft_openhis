import { describe, expect, it } from 'vitest';
import { buildBllxTree } from '@/lib/bllx-tree';
import type { BllxRecord, BlmbRecord } from '@/lib/manage-api';

/**
 * Unit dot-83 — ghép cây loại → mẫu bằng mã Bllx.
 * Dữ liệu mẫu rút từ raw JSON probe dot-83 (86a1-bllx.json / 86a2-mb.json):
 * 6 loại, 14 mẫu; không gọi mạng, không login.
 */
const TYPES: BllxRecord[] = [
  { Id: 't-yzd', OrganizeId: 'org', Bllx: 'yzd', Bllxmc: 'Y lenh don', ParentId: null, IsRoot: '1' },
  { Id: 't-4', OrganizeId: 'org', Bllx: '4', Bllxmc: 'Van ban cham soc', ParentId: null, IsRoot: '1' },
  { Id: 't-1', OrganizeId: 'org', Bllx: '1', Bllxmc: 'Vao/ra vien Ghi chep', ParentId: null, IsRoot: '1' },
  { Id: 't-3', OrganizeId: 'org', Bllx: '3', Bllxmc: 'Van ban khac', ParentId: null, IsRoot: '1' },
  { Id: 't-5', OrganizeId: 'org', Bllx: '5', Bllxmc: 'Trang dau benh an', ParentId: null, IsRoot: '1' },
  { Id: 't-2', OrganizeId: 'org', Bllx: '2', Bllxmc: 'Ho so dien bien benh', ParentId: null, IsRoot: '1' },
];

const TEMPLATES: BlmbRecord[] = [
  { Id: 'm1', OrganizeId: 'org', Mbbm: '00338', Mbmc: 'Nhap vien Ghi chep', BllxId: 't-1', Bllxmc: 'Van thu Noi tru', Mblj: '\\File\\Template\\x.xml', Bllx: '1' },
  { Id: 'm2', OrganizeId: 'org', Mbbm: '00365', Mbmc: 'Ghi chep benh trinh hang ngay', BllxId: 't-2', Bllxmc: 'Ho so dien bien benh', Mblj: '', Bllx: '2' },
  { Id: 'm3', OrganizeId: 'org', Mbbm: '00360', Mbmc: 'Phieu xin y kien dong y cua benh nhan', BllxId: 't-3', Bllxmc: 'Van thu khac', Mblj: '', Bllx: '3' },
  { Id: 'm4', OrganizeId: 'org', Mbbm: '00337', Mbmc: 'Ra vien Ghi chep', BllxId: 't-1', Bllxmc: 'Van thu Noi tru', Mblj: '', Bllx: '1' },
  { Id: 'm5', OrganizeId: 'org', Mbbm: '00298', Mbmc: 'Trang dau benh an', BllxId: 't-5', Bllxmc: 'Trang dau benh an', Mblj: '', Bllx: '5' },
  { Id: 'm6', OrganizeId: 'org', Mbbm: '00364', Mbmc: 'Dai han Y lenh', BllxId: 't-yzd', Bllxmc: 'Y lenh don', Mblj: '', Bllx: 'yzd' },
  { Id: 'm7', OrganizeId: 'org', Mbbm: '00361', Mbmc: 'Ghi chep nhap vien - Mau trong', BllxId: 't-1', Bllxmc: 'Van thu Noi tru', Mblj: '', Bllx: '1' },
  { Id: 'm8', OrganizeId: 'org', Mbbm: '00362', Mbmc: 'Ghi chep ra vien - Mau trong', BllxId: 't-1', Bllxmc: 'Van thu Noi tru', Mblj: '', Bllx: '1' },
  { Id: 'm9', OrganizeId: 'org', Mbbm: '00356', Mbmc: 'Ghi chep benh trinh dau', BllxId: 't-2', Bllxmc: 'Ho so dien bien benh', Mblj: '', Bllx: '2' },
  { Id: 'm10', OrganizeId: 'org', Mbbm: '00354', Mbmc: 'Dieu duong Ho so dien bien benh don', BllxId: 't-4', Bllxmc: 'Van thu dieu duong', Mblj: '', Bllx: '4' },
  { Id: 'm11', OrganizeId: 'org', Mbbm: '00363', Mbmc: 'Tam thoi Y lenh', BllxId: 't-yzd', Bllxmc: 'Y lenh don', Mblj: '', Bllx: 'yzd' },
  { Id: 'm12', OrganizeId: 'org', Mbbm: '00357', Mbmc: 'Phieu thuc hien dieu tri khong dung thuoc', BllxId: 't-3', Bllxmc: 'Van thu khac', Mblj: '', Bllx: '3' },
  { Id: 'm13', OrganizeId: 'org', Mbbm: '00359', Mbmc: 'Nhung dieu benh nhan noi tru can biet', BllxId: 't-3', Bllxmc: 'Van thu khac', Mblj: '', Bllx: '3' },
  { Id: 'm14', OrganizeId: 'org', Mbbm: '00358', Mbmc: 'Giay chung nhan benh', BllxId: 't-3', Bllxmc: 'Van thu khac', Mblj: '', Bllx: '3' },
];

describe('buildBllxTree — cây loại → mẫu (dot-83)', () => {
  it('ghép đủ 6 loại + 14 mẫu, đúng số mẫu từng loại (1:4, 3:4, 2:2, yzd:2, 5:1, 4:1)', () => {
    const tree = buildBllxTree(TYPES, TEMPLATES);
    expect(tree.counts).toEqual({ types: 6, templates: 14 });
    expect(tree.unmatched).toEqual([]);
    const byCode = new Map(tree.nodes.map((n) => [n.type.Bllx, n.templates.map((t) => t.Mbbm)]));
    expect(byCode.get('1')).toEqual(['00338', '00337', '00361', '00362']);
    expect(byCode.get('3')).toEqual(['00360', '00357', '00359', '00358']);
    expect(byCode.get('2')).toEqual(['00365', '00356']);
    expect(byCode.get('yzd')).toEqual(['00364', '00363']);
    expect(byCode.get('5')).toEqual(['00298']);
    expect(byCode.get('4')).toEqual(['00354']);
  });

  it('giữ nguyên thứ tự loại như API trả, giữ nguyên giá trị gốc (Mblj tiếng Trung)', () => {
    const tree = buildBllxTree(TYPES, TEMPLATES);
    expect(tree.nodes.map((n) => n.type.Bllx)).toEqual(['yzd', '4', '1', '3', '5', '2']);
    expect(tree.nodes[2].templates[0]?.Mblj).toBe('\\File\\Template\\x.xml');
  });

  it('mẫu có mã loại lạ rơi vào unmatched, không mất dữ liệu', () => {
    const stray: BlmbRecord = { Id: 'mx', OrganizeId: 'org', Mbbm: '99999', Mbmc: 'Mau la', BllxId: null, Bllxmc: null, Mblj: null, Bllx: 'ZZ' };
    const tree = buildBllxTree(TYPES, [...TEMPLATES, stray]);
    expect(tree.unmatched).toEqual([stray]);
    expect(tree.counts.templates).toBe(15);
  });

  it('loại không có mẫu vẫn giữ node với templates rỗng', () => {
    const tree = buildBllxTree(TYPES, TEMPLATES.slice(0, 1));
    expect(tree.nodes.find((n) => n.type.Bllx === '4')?.templates).toEqual([]);
  });
});
