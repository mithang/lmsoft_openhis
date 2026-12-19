import { describe, expect, it } from 'vitest';
import {
  isSensitiveParityKey,
  parityRowsOf,
  sanitizeXmldataValue,
  stripSensitiveDeep,
  visibleDetailEntries,
} from '@/lib/mrms-parity-shape';
import { visibleAutoColumnKeys } from '@/lib/mrms-auto-columns';
import { stripSensitive } from '@/lib/mrms-api';

// dot-1374 (xếp chồng dot-1341): residual xmldata text thô, *_SN chưa
// generic, LXRXM ngoài scope. Căn cứ backend: xmldata = nội dung file
// mẫu HTML DCWriter trên máy chủ (RecordControllers.LoadMedicalRecordHtml
// đọc DcWriterFileRoter + blxtml + tên mẫu + ".html"; gốc .NET Web trả
// JSON cho editor PreViewV2, không in mã thô). LXRXM = "Tên người liên
// hệ" (BasyVO:210), lxr cùng nghĩa ở PatListVO/ZybrjbxxVO/BabasyVO.
// *_SN/_SI/_QX/_JD trong MRMS backend chỉ là thành phần địa chỉ
// (CSD/XZZ/HKDZ/LXRDZ ở BasyVO).
const RAW_HTML = '<html><script>alert(1)</script><body>Mau benh an</body></html>';

describe('dot-1374 xmldata: placeholder an toàn, không dump markup thô', () => {
  it('BFF stripSensitive thay xmldata bằng placeholder kèm độ dài, giữ template/note', () => {
    const out = stripSensitive({
      xmldata: RAW_HTML, templateId: 'bl1', templateName: 'Mau', note: null,
      record: { ID: 'bl1', zyh: 'ZY1', OrganizeId: 'org' },
    }) as Record<string, unknown>;
    expect(out.xmldata).toBe(
      `[Mẫu HTML DCWriter: ${RAW_HTML.length} ký tự — không hiển thị mã thô]`,
    );
    expect(JSON.stringify(out)).not.toContain('<script>');
    expect(JSON.stringify(out)).not.toContain('alert(1)');
    expect(out.templateName).toBe('Mau');
    expect(out.record).toEqual({ ID: 'bl1', zyh: 'ZY1' });
  });

  it('xmldata null/rỗng giữ nguyên (note backend giải thích), object lạ cũng placeholder', () => {
    expect(sanitizeXmldataValue(null)).toBeNull();
    expect(sanitizeXmldataValue('')).toBe('');
    expect(sanitizeXmldataValue(undefined)).toBeUndefined();
    expect(sanitizeXmldataValue({ a: '<b>x</b>' }))
      .toBe('[Nội dung mẫu DCWriter — không hiển thị mã thô]');
    // Mọi casing + lồng sâu đều sanitize ở strip đệ quy.
    expect(stripSensitiveDeep({ rows: [{ XmlData: RAW_HTML, BAH: 'BA1' }] }))
      .toEqual({
        rows: [{
          XmlData: `[Mẫu HTML DCWriter: ${RAW_HTML.length} ký tự — không hiển thị mã thô]`,
          BAH: 'BA1',
        }],
      });
  });

  it('parityRowsOf LoadMedicalRecordHtml sanitize cả khi chưa qua BFF, idempotent sau BFF', () => {
    const data = {
      xmldata: RAW_HTML, templateId: 'bl1', templateName: 'Mau', note: null,
      record: { ID: 'bl1', zyh: 'ZY1', ksmc: 'Khoa A' },
    };
    const [row] = parityRowsOf(data, '/api/Record/LoadMedicalRecordHtml');
    expect(row.xmldata).toBe(
      `[Mẫu HTML DCWriter: ${RAW_HTML.length} ký tự — không hiển thị mã thô]`,
    );
    // Qua BFF trước rồi mới parityRowsOf: placeholder không bị tính lại độ dài.
    const [row2] = parityRowsOf(
      stripSensitive(data), '/api/Record/LoadMedicalRecordHtml',
    );
    expect(row2.xmldata).toBe(row.xmldata);
    // Panel chi tiết cũng chỉ thấy placeholder.
    expect(Object.fromEntries(visibleDetailEntries(row)).xmldata).toBe(row.xmldata);
    // xmldata null vẫn giữ nguyên như dot-1341.
    const [row3] = parityRowsOf(
      { ...data, xmldata: null }, '/api/Record/LoadMedicalRecordHtml',
    );
    expect(row3.xmldata).toBeNull();
  });
});

describe('dot-1374 thành phần địa chỉ *_SN/_SI/_QX/_JD generic', () => {
  it('mọi tiền tố địa chỉ (kể cả tiền tố mới GZDWJDZ/FOO) đều nhạy cảm, mọi casing', () => {
    for (const k of [
      'CSD_SN', 'XZZ_SI', 'HKDZ_QX', 'LXRDZ_JD', // 4 tiền tố thật BasyVO
      // dot-1390: tiền tố 2 ký tự (Ab_Jd) không còn khớp — sx_qx
      // (truyền máu toàn huyết, BabasyVO) chứng minh tiền tố 2 ký tự
      // va chạm khóa nghiệp vụ; xem dot1390 test.
      'GZDWJDZ_SN', 'gzdwjdz_qx', 'FOO_SN', 'Abc_Jd', // tiền tố mới/lạ
    ]) expect(isSensitiveParityKey(k), k).toBe(true);
  });

  it('không nuốt khóa nghiệp vụ/khóa ngắn không phải thành phần địa chỉ', () => {
    for (const k of ['BAH', 'ZYH', 'XM', 'Id', 'zdlist', 'SN', 'sn', 'a_sn', 'templateName']) {
      expect(isSensitiveParityKey(k), k).toBe(false);
    }
  });

  it('strip/detail/cột tự động loại thành phần địa chỉ tiền tố mới', () => {
    const row = {
      BAH: 'BA1', XM: 'Nguyen Van A', GZDWJDZ_SN: 'Tinh X',
      GZDWJDZ_JD: 'Duong Y', CSD_SN: 'Tinh Z',
    };
    expect(stripSensitive(row)).toEqual({ BAH: 'BA1', XM: 'Nguyen Van A' });
    expect(Object.keys(Object.fromEntries(visibleDetailEntries(row))))
      .toEqual(['BAH', 'XM']);
    expect(visibleAutoColumnKeys(Object.keys(row))).toEqual(['BAH', 'XM']);
  });
});

describe('dot-1374 LXRXM/lxr: strip nhất quán gói liên hệ', () => {
  it('LXRXM/lxr nhạy cảm mọi casing; XM bệnh nhân + GX quan hệ giữ nguyên', () => {
    for (const k of ['LXRXM', 'lxrxm', 'Lxrxm', 'lxr', 'LXR']) {
      expect(isSensitiveParityKey(k), k).toBe(true);
    }
    for (const k of ['XM', 'xm', 'GX', 'lxrgx']) {
      expect(isSensitiveParityKey(k), k).toBe(false);
    }
  });

  it('BasyVO/PatListVO qua BFF + chi tiết không còn tên người liên hệ', () => {
    const basy = {
      BAH: 'BA1', XM: 'Nguyen Van A', LXRXM: 'Nguyen Van B', GX: 'Vo',
      LXRDH: '091', LXRDZ: 'addr',
    };
    expect(stripSensitive(basy)).toEqual({ BAH: 'BA1', XM: 'Nguyen Van A', GX: 'Vo' });
    expect(Object.keys(Object.fromEntries(visibleDetailEntries(basy))))
      .toEqual(['BAH', 'XM', 'GX']);
    expect(stripSensitive({ rows: [{ zyh: 'ZY1', lxr: 'Tran Thi C', lxrgx: 'Me' }] }))
      .toEqual({ rows: [{ zyh: 'ZY1', lxrgx: 'Me' }] });
    expect(visibleAutoColumnKeys(Object.keys(basy))).toEqual(['BAH', 'XM', 'GX']);
  });
});
