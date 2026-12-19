import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  isSensitiveParityKey,
  parityRowsOf,
  visibleDetailEntries,
} from '@/lib/mrms-parity-shape';
import { visibleAutoColumnKeys } from '@/lib/mrms-auto-columns';
import { stripSensitive } from '@/lib/mrms-api';

// dot-1341: panel chi tiết MRMS lộ OrganizeId; GetFormJson/GetFormJsonFee
// (BasyVO object đơn) + LoadMedicalRecordHtml ({record,...}) qua rowsOf cũ
// thành lưới rỗng nhưng payload chứa JKKH/PATID/DH/địa chỉ/SFZH.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const basy = {
  Id: 'b1', USERNAME: 'u', YLFKFS: '1', JKKH: 'jk', BAH: 'BA1',
  PATID: 'p1', ZYH: 'ZY1', XM: 'Nguyen Van A', SFZH: '001', XZZ: 'addr',
  DH: '090', HKDZ: 'hk', LXRDZ: 'lxr-addr', LXRDH: '091', OrganizeId: 'org',
  zdlist: [{ JBMC: 'Benh', OrganizeId: 'org', SFZH: '001' }],
};

describe('dot-1341 strip nhạy cảm MRMS (case-insensitive)', () => {
  it('nhận diện OrganizeId/JKKH/PATID/DH/địa chỉ/SFZH mọi casing, không nuốt khóa nghiệp vụ', () => {
    for (const k of [
      'OrganizeId', 'organizeid', 'TOPORGANIZEID', 'JKKH', 'jkkh', 'PATID',
      'patid', 'DH', 'dh', 'LXRDH', 'DWDH', 'SFZH', 'Sfzh', 'cardno', 'ZJH',
      'XZZ', 'HKDZ', 'LXRDZ', 'GZDWJDZ', 'CSD', 'XZZ_SN', 'hkdz_qx', 'LXRDZ_JD',
    ]) expect(isSensitiveParityKey(k), k).toBe(true);
    for (const k of ['BAH', 'ZYH', 'XM', 'Id', 'baksId', 'parentId', 'ZFY', 'ksmc', 'templateName']) {
      expect(isSensitiveParityKey(k), k).toBe(false);
    }
  });

  it('chi tiết lọc khóa nhạy cảm cả object lồng, giữ trường nghiệp vụ + Id', () => {
    const entries = Object.fromEntries(visibleDetailEntries(basy));
    expect(Object.keys(entries)).toEqual(['Id', 'USERNAME', 'YLFKFS', 'BAH', 'ZYH', 'XM', 'zdlist']);
    expect(entries.zdlist).toEqual([{ JBMC: 'Benh' }]);
  });

  it('BFF stripSensitive cùng denylist: payload BasyVO/record sạch', () => {
    expect(stripSensitive(basy)).toEqual({
      Id: 'b1', USERNAME: 'u', YLFKFS: '1', BAH: 'BA1', ZYH: 'ZY1',
      XM: 'Nguyen Van A', zdlist: [{ JBMC: 'Benh' }],
    });
    expect(stripSensitive({ record: { OrganizeId: 'o', zyh: 'Z1' } }))
      .toEqual({ record: { zyh: 'Z1' } });
  });

  it('cột tự động không hiện khóa nhạy cảm trong slice(0,8)', () => {
    const keys = visibleAutoColumnKeys(Object.keys(basy)).slice(0, 8);
    expect(keys).toEqual(['USERNAME', 'YLFKFS', 'BAH', 'ZYH', 'XM', 'zdlist']);
  });
});

describe('dot-1341 shape 3 endpoint object đơn', () => {
  it('GetFormJson/GetFormJsonFee: BasyVO thành 1 dòng', () => {
    expect(parityRowsOf(basy, '/api/MainRecord/GetFormJson')).toEqual([basy]);
    expect(parityRowsOf({ ...basy, ZFY: 100 }, '/api/MainRecord/GetFormJsonFee'))
      .toHaveLength(1);
  });

  it('BasyVO rỗng (chưa nhập keyValue/zyh) không thành dòng trắng', () => {
    const empty = { Id: null, XM: null, NL: 0, CreateTime: '0001-01-01T00:00:00', zdlist: null };
    expect(parityRowsOf(empty, '/api/MainRecord/GetFormJson')).toEqual([]);
    expect(parityRowsOf(null, '/api/MainRecord/GetFormJson')).toEqual([]);
  });

  it('LoadMedicalRecordHtml: làm phẳng record, giữ template/note/xmldata', () => {
    const data = {
      xmldata: null, templateId: 'bl1', templateName: 'Mau', note: 'Chua doc duoc',
      record: { ID: 'bl1', bllx: '1', zyh: 'ZY1', OrganizeId: 'org', ksmc: 'Khoa A' },
    };
    expect(parityRowsOf(data, '/api/Record/LoadMedicalRecordHtml')).toEqual([{
      xmldata: null, templateId: 'bl1', templateName: 'Mau', note: 'Chua doc duoc',
      ID: 'bl1', bllx: '1', zyh: 'ZY1', OrganizeId: 'org', ksmc: 'Khoa A',
    }]);
    // Sau strip BFF + chi tiết: OrganizeId trong record không còn.
    const [row] = parityRowsOf(stripSensitive(data), '/api/Record/LoadMedicalRecordHtml');
    expect(Object.fromEntries(visibleDetailEntries(row))).not.toHaveProperty('OrganizeId');
  });

  it('lưới thường giữ nguyên; object lạ ngoài 3 endpoint không bịa dòng', () => {
    expect(parityRowsOf([{ a: 1 }], '/api/MrFee/GetPagintionList')).toEqual([{ a: 1 }]);
    expect(parityRowsOf({ rows: [{ a: 1 }], records: 1 }, '/api/MrFee/GetPagintionList'))
      .toEqual([{ a: 1 }]);
    expect(parityRowsOf({ message: 'ok' }, '/api/MrFee/GetPagintionList')).toEqual([]);
    expect(parityRowsOf('text', '/api/MainRecord/GetFormJson')).toEqual([]);
  });

  it('MrmsParity dùng parityRowsOf theo endpoint + visibleDetailEntries', () => {
    const parity = read('src/components/MrmsParity.tsx');
    expect(parity).toContain('parityRowsOf(data, props.endpoint)');
    expect(parity).toContain('visibleDetailEntries(detail)');
    expect(parity).not.toContain('Object.entries(detail)');
  });
});
