import { describe, expect, it } from 'vitest';
import {
  isSensitiveParityKey,
  parityRowsOf,
  stripSensitiveDeep,
  visibleDetailEntries,
} from '@/lib/mrms-parity-shape';
import { visibleAutoColumnKeys } from '@/lib/mrms-auto-columns';
import { stripSensitive } from '@/lib/mrms-api';

// dot-1390 (xếp chồng dot-1374 ec1776950): residual verify dot-1374 —
// regex *_SN/_SI/_QX/_JD không khớp tiền tố chứa underscore
// (GZDW_JDZ_SN) và parityRowsOf nhánh array/{rows} không sanitize
// xmldata nếu dữ liệu không qua BFF.
// Kiểm chứng toàn repo .cs (grep không phân biệt hoa/thường tại
// ec1776950): 34 khóa *_SN/_SI/_QX/_JD phân biệt = 16 khóa
// CSD/XZZ/HKDZ/LXRDZ, CSDZ_QX (CIS MedicalDTO), 16 khóa
// R_CSD/R_XZZ/R_HKDZ/R_LXRDZ (EMR BasyRelVO, map sang CSD_SN... ở
// MRHomePageDmnService) — tất cả là thành phần địa chỉ — trừ đúng
// sx_qx (BabasyVO MRMS/EMR, nhóm truyền máu sx_hxb/sx_xxb/sx_xj/
// sx_qx/sx_qt; _qx = toàn huyết). Regex dot-1374 lọt R_* và nuốt
// sx_qx; dot-1390 sửa cả hai.
const RAW_HTML = '<html><script>alert(1)</script><body>Mau</body></html>';
const PLACEHOLDER =
  `[Mẫu HTML DCWriter: ${RAW_HTML.length} ký tự — không hiển thị mã thô]`;

describe('dot-1390 tiền tố địa chỉ chứa underscore', () => {
  it('khớp R_* thật trong repo + tiền tố underscore mới, mọi casing', () => {
    for (const k of [
      'R_CSD_SN', 'R_XZZ_SI', 'R_HKDZ_QX', 'R_LXRDZ_JD', // EMR BasyRelVO
      'r_csd_jd', 'R_Lxrdz_Sn',
      'GZDW_JDZ_SN', 'gzdw_jdz_qx', 'FOO_BAR_JD', // tiền tố mới
      'CSD_SN', 'XZZ_SI', 'HKDZ_QX', 'LXRDZ_JD', 'CSDZ_QX', // khóa cũ
      'GZDWJDZ_SN', 'FOO_SN', 'Abc_Jd',
    ]) expect(isSensitiveParityKey(k), k).toBe(true);
  });

  it('không nuốt khóa nghiệp vụ: sx_qx truyền máu + khóa ngắn/dạng lạ', () => {
    for (const k of [
      'sx_qx', 'SX_QX', 'sx_hxb', 'sx_xxb', 'sx_xj', 'sx_qt', // truyền máu
      'ba_jy', 'dzbl_id', 'BAH', 'ZYH', 'XM', 'templateName',
      'SN', 'sn', 'a_sn', 'Ab_Jd', // tiền tố < 3 ký tự chữ-số
      'a_b_sn', 'a_bc_sn', // underscore nhưng tổng chữ-số < 4
      '_CSD_SN', 'CSD__SN', 'CSD_SN1', 'XZZ_SNX', // dạng không phải khóa VO
    ]) expect(isSensitiveParityKey(k), k).toBe(false);
  });

  it('strip/detail/cột tự động loại R_*/GZDW_JDZ_* nhưng giữ sx_qx', () => {
    const row = {
      BAH: 'BA1', XM: 'Nguyen Van A', sx_qx: '2',
      R_CSD_SN: 'Tinh X', GZDW_JDZ_JD: 'Duong Y', CSD_SN: 'Tinh Z',
    };
    const kept = { BAH: 'BA1', XM: 'Nguyen Van A', sx_qx: '2' };
    expect(stripSensitive(row)).toEqual(kept);
    expect(Object.fromEntries(visibleDetailEntries(row))).toEqual(kept);
    expect(visibleAutoColumnKeys(Object.keys(row)))
      .toEqual(['BAH', 'XM', 'sx_qx']);
    // Lồng sâu cũng vậy.
    expect(stripSensitiveDeep({ rows: [row] })).toEqual({ rows: [kept] });
  });
});

describe('dot-1390 parityRowsOf sanitize xmldata mọi nhánh', () => {
  it('nhánh array + {rows}: xmldata thô thành placeholder, không mutate input', () => {
    const arr = [{ BAH: 'BA1', xmldata: RAW_HTML }, { BAH: 'BA2' }];
    const rows = parityRowsOf(arr, '/api/MrFee/GetPagintionList');
    expect(rows[0].xmldata).toBe(PLACEHOLDER);
    expect(JSON.stringify(rows)).not.toContain('<script>');
    expect(arr[0].xmldata).toBe(RAW_HTML); // input nguyên vẹn
    expect(rows[1]).toBe(arr[1]); // dòng không xmldata giữ tham chiếu

    const paged = { rows: [{ zyh: 'ZY1', XmlData: RAW_HTML }], records: 1 };
    const [r] = parityRowsOf(paged, '/api/MrFee/GetPagintionList');
    expect(r.XmlData).toBe(PLACEHOLDER);
    expect(paged.rows[0].XmlData).toBe(RAW_HTML);
  });

  it('xmldata lồng sâu trong dòng cũng sanitize, khóa nhạy cảm vẫn giữ ở rowsOf', () => {
    const data = [{
      BAH: 'BA1', SFZH: '001',
      record: { zyh: 'ZY1', xmldata: RAW_HTML },
      list: [{ XMLDATA: RAW_HTML }],
    }];
    const [row] = parityRowsOf(data, '/api/Anything/List');
    expect((row.record as Record<string, unknown>).xmldata).toBe(PLACEHOLDER);
    expect((row.list as Record<string, unknown>[])[0].XMLDATA).toBe(PLACEHOLDER);
    // parityRowsOf không strip khóa nhạy cảm (BFF/detail/auto-col lo).
    expect(row.SFZH).toBe('001');
    expect(data[0].record.xmldata).toBe(RAW_HTML);
  });

  it('nhánh object đơn GetFormJson/GetFormJsonFee + LoadMedicalRecordHtml', () => {
    const [a] = parityRowsOf(
      { BAH: 'BA1', xmldata: RAW_HTML }, '/api/MainRecord/GetFormJson',
    );
    expect(a.xmldata).toBe(PLACEHOLDER);
    const [b] = parityRowsOf(
      { BAH: 'BA1', xmldata: RAW_HTML }, '/api/MainRecord/GetFormJsonFee',
    );
    expect(b.xmldata).toBe(PLACEHOLDER);
    const [c] = parityRowsOf(
      { xmldata: RAW_HTML, templateName: 'Mau', record: { zyh: 'ZY1' } },
      '/api/Record/LoadMedicalRecordHtml',
    );
    expect(c.xmldata).toBe(PLACEHOLDER);
    expect(c.zyh).toBe('ZY1');
  });

  it('idempotent: qua BFF trước, hoặc parityRowsOf hai lần, placeholder không đổi', () => {
    const data = { rows: [{ BAH: 'BA1', xmldata: RAW_HTML }] };
    const once = parityRowsOf(data, '/api/Anything/List');
    const twice = parityRowsOf(once, '/api/Anything/List');
    expect(twice[0].xmldata).toBe(PLACEHOLDER);
    const viaBff = parityRowsOf(stripSensitive(data), '/api/Anything/List');
    expect(viaBff[0].xmldata).toBe(PLACEHOLDER);
    // null/rỗng giữ nguyên mọi nhánh.
    expect(parityRowsOf([{ xmldata: null }], '/api/Anything/List')[0].xmldata)
      .toBeNull();
    expect(parityRowsOf({ rows: [{ xmldata: '' }] }, '/api/Anything/List')[0].xmldata)
      .toBe('');
  });
});
