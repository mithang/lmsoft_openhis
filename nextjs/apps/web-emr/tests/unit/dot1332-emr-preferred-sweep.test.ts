import { describe, expect, it } from 'vitest';
import {
  ADVICE_COLS, BLCTGL_COLS, BLYS_GRID_COLS, BLYS_TREE_COLS, DIAG_COLS, HLJL_COLS,
  LIS_PACS_COLS, NURSING_PAT_COLS, OUTPATIENT_COLS, OUTPATIENT_TREE_COLS, PAT_COLS,
  RULES_TREE_COLS, STRUCTURE_COLS, SURGERY_COLS, TREE_COLS, YZ_COLS_CQ, YZ_COLS_LS,
  blctglSubmitFields, isRecordDoc, pickColumns,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1332 (emr-preferred-fieldtext-scan W202): khóa preferred theo shape VO
 * thật của EMR.API (serializer Newtonsoft giữ tên property, gồm kế thừa).
 * Row mẫu dựng từ property list VO; mọi tên preferred phải tồn tại trên VO
 * (trừ mảng dùng chung 2 shape/scope, ghi rõ) để tên chết không quay lại —
 * tên sai bị pickColumns bỏ lặng lẽ rồi lấp cột audit/mã nội bộ.
 */
const lower = (xs: string[]) => xs.map((x) => x.toLowerCase());
function expectNoDeadNames(preferred: string[], voKeys: string[]) {
  const vo = new Set(lower(voKeys));
  expect(lower(preferred).filter((p) => !vo.has(p))).toEqual([]);
}

describe('dot-1332 — preferred khớp VO từng endpoint', () => {
  it('PAT_COLS hợp nhất 4 scope (gộp phần dot-1312): sex/age/birth/cqrq/RecordStu, không xb/nl/cyrq/blh/bazt; bqmc chỉ list/home (dot-1439/1453)', () => {
    // PatientzbqResponseDto (+PatientmyResponseDto kế thừa) / PatientycqResponseDto
    const my = ['id', 'cwmc', 'xm', 'sex', 'age', 'zyh', 'ryrq', 'hljb', 'wzjb', 'brzt',
      'brxzmc', 'ysmc', 'zdmc', 'nlshow', 'gms', 'cardno', 'cqrq', 'zybz', 'blh',
      'RecordStu', 'CommitTime', 'Commitor'];
    const ward = my.slice(0, 15);
    const discharged = ['id', 'xm', 'zyh', 'cardno', 'cwmc', 'sex', 'age', 'ryrq',
      'cqrq', 'ysmc', 'zdmc', 'nlshow'];
    // PatListVO : ZybrjbxxEntity — dot-1439 bổ sung bqmc (string) + age
    // (int?) sau cwmc đúng thứ tự property VO; dot-1453 cập nhật fixture
    // này (trước đây thiếu age/bqmc nên assert "list không có age" đã sai).
    const list = ['Id', 'OrganizeId', 'zyh', 'blh', 'xm', 'py', 'wb', 'sfzh', 'sex',
      'birth', 'zybz', 'DeptCode', 'WardCode', 'ysgh', 'BedCode', 'BedName', 'ryrq',
      'rqrq', 'cqrq', 'brxzmc', 'cardno', 'zdmc', 'zt', 'RecordStu', 'CommitTime',
      'Commitor', 'nlshow', 'isCheck', 'cyts', 'cwmc', 'bqmc', 'age', 'RecordStusm', 'zybzmc'];
    expectNoDeadNames(PAT_COLS, [...my, ...list]);
    for (const dead of ['xb', 'nl', 'cyrq', 'blh', 'bazt']) {
      expect(lower(PAT_COLS)).not.toContain(dead);
    }
    // bqmc không chết: chỉ scope list có (3 DTO my/ward/discharged không
    // có) nên PAT_COLS chung vẫn loại bqmc, home đọc r.bqmc trực tiếp
    // (dot-1439). Không nới assert cũ: age nay PHẢI có ở list.
    expect(list).toContain('age');
    expect(list).toContain('bqmc');
    for (const scope of [my, ward, discharged]) {
      expect(lower(scope)).not.toContain('bqmc');
    }
    expect(lower(PAT_COLS)).not.toContain('bqmc');
    expect(lower(PAT_COLS)).toContain('age');
    const row = (keys: string[]) => Object.fromEntries(keys.map((k) => [k, 'x']));
    // Mỗi scope: cột ưu tiên thật đứng trước, sex luôn có mặt.
    for (const keys of [my, ward, discharged, list]) {
      const cols = pickColumns([row(keys)], PAT_COLS, 8);
      expect(cols.slice(0, 3)).toEqual(['zyh', 'xm', 'sex']);
    }
    expect(pickColumns([row(my)], PAT_COLS, 11)).toContain('RecordStu');
    // dot-1453: list nay có cả age (dot-1439) lẫn birth — PAT_COLS ưu
    // tiên age trước birth, cả hai đều hiện trong 11 cột; bqmc không
    // thuộc PAT_COLS nên không được pickColumns lôi vào cột ưu tiên.
    const listCols = pickColumns([row(list)], PAT_COLS, 11);
    expect(listCols).toContain('age');
    expect(listCols).toContain('birth');
    expect(listCols.indexOf('age')).toBeLessThan(listCols.indexOf('birth'));
    expect(listCols).not.toContain('bqmc');
  });

  it('cây văn bản Name thay blmc; outpatient-tree cùng VO', () => {
    const vo = ['Id', 'Name', 'Blzt', 'Doccode', 'Docname', 'Blrq', 'parentId',
      'parentbllx', 'BllxId', 'zyh', 'mzh', 'BlId', 'bllx', 'addPermit', 'ctrlLevel'];
    expectNoDeadNames(TREE_COLS, vo);
    expectNoDeadNames(OUTPATIENT_TREE_COLS, vo);
    expect(lower(TREE_COLS)).not.toContain('blmc');
  });

  it('print y lệnh: cq tzsj/deptname, ls tách zfsj/wardname', () => {
    expectNoDeadNames(YZ_COLS_CQ, ['xmmc', 'yzpcmc', 'kssj', 'tzsj', 'ysgh', 'deptname', 'bedCode', 'yzzt']);
    expectNoDeadNames(YZ_COLS_LS, ['xmmc', 'yzpcmc', 'kssj', 'zfsj', 'ysgh', 'wardname', 'bedCode', 'yzzt']);
  });

  it('admin: structure/rules-tree/blctgl/diag/outpatient theo entity/DTO thật', () => {
    expectNoDeadNames(STRUCTURE_COLS, ['Id', 'OrganizeId', 'Bllx', 'Table_EngLish_Name',
      'Table_Name', 'Regex', 'Px', 'CreateTime', 'CreatorCode', 'Zt']);
    expectNoDeadNames(RULES_TREE_COLS, ['Id', 'bllx', 'bllxmc', 'zt', 'OrganizeId',
      'ParentId', 'IsRoot', 'px']);
    // Blctgl 2 shape: wrapper gốc + BlctglEntity con — hợp của hai shape.
    expectNoDeadNames(BLCTGL_COLS, ['id', 'value', 'text', 'parentId', 'hasChildren',
      'ID', 'OrganizeId', 'qx', 'mc', 'ksbm', 'ctnr', 'py', 'zt']);
    expectNoDeadNames(DIAG_COLS, ['zdCode', 'zdName', 'orgId', 'icd10', 'zdlx']);
    expectNoDeadNames(OUTPATIENT_COLS, ['mzh', 'xm', 'xb', 'ghksmc', 'ghsj', 'zlkssj', 'nlshow']);
  });

  it('nursing pat-tree hzxm + hljl jlrq/bqhlcontent', () => {
    expectNoDeadNames(NURSING_PAT_COLS, ['OrganizeId', 'bqCode', 'bqmc', 'zyh',
      'hzxm', 'sex', 'nl', 'BedNo', 'rqrq', 'cqrq']);
    expectNoDeadNames(HLJL_COLS, ['Id', 'blId', 'jlrq', 'tw', 'mb', 'hx', 'xy',
      'bqhlcontent', 'hsqm', 'zt', 'jlwzsj', 'mbbh']);
  });

  it('advice/LIS-PACS tách tab, blys tree+grid, surgery BasyOpDto', () => {
    expectNoDeadNames(ADVICE_COLS, ['yzlb', 'yzlx', 'yzzt', 'kssj', 'ysmc', 'yznr',
      'zh', 'tzsj', 'yl', 'yldw', 'yf', 'pc', 'yzt']);
    expectNoDeadNames(LIS_PACS_COLS, ['OrganizeId', 'xm', 'lissqdh', 'sqdh',
      'ztId', 'ztmc', 'sqsj', 'syncStatus']);
    expectNoDeadNames(BLYS_TREE_COLS, ['id', 'value', 'text', 'parentId', 'hasChildren',
      'yssjid', 'ysmc', 'yscode', 'Id', 'px', 'zt']);
    expectNoDeadNames(BLYS_GRID_COLS, ['ysmc', 'yscode', 'px', 'zt', 'Id', 'yssjid']);
    expectNoDeadNames(SURGERY_COLS, ['Id', 'BAH', 'ZYH', 'SSJCZBM', 'SSJCZRQ', 'SSJB',
      'SSJCZMC', 'MZFS', 'SZMC', 'MZFSMS', 'zt']);
  });
});

describe('dot-1332 — IsRoot an toàn + Blctgl type/qx', () => {
  it('isRecordDoc: cần BlId thật, nút nhóm chỉ có Id không phải văn bản', () => {
    expect(isRecordDoc({ Id: 'node-1', Name: 'Nhóm' })).toBe(false);
    expect(isRecordDoc({ Id: 'node-1', BlId: '', Name: 'Nhóm' })).toBe(false);
    expect(isRecordDoc({ Id: 'node-2', BlId: 'bl-1', Name: 'Văn bản' })).toBe(true);
    expect(isRecordDoc({ BlId: 'bl-1', IsRoot: '1' })).toBe(false);
  });

  it('Blctgl tạo mục gốc: type=mulu, mlqx fallback quyền lọc, mlmc từ mc, qx map vào entity', () => {
    const f = blctglSubmitFields({ mc: 'Danh mục A', ctnr: 'x', mlqx: '' }, '', '', '1');
    expect(f.type).toBe('mulu');
    expect(f.mlqx).toBe('1');
    expect(f.mlmc).toBe('Danh mục A');
    expect(f.parentId).toBe('');
    expect(f.entity.qx).toBe('1');
  });

  it('Blctgl tạo mục con: không mulu, parentId giữ, qx = mlqx đã chọn', () => {
    const f = blctglSubmitFields({ mc: 'Mục con', mlqx: '2', parentId: 'root-1' }, '', '', '1');
    expect(f.type).toBe('');
    expect(f.parentId).toBe('root-1');
    expect(f.entity.qx).toBe('2');
  });

  it('Blctgl sửa mục gốc: không mulu (không dời parent), không ghi đè qx khi mlqx trống', () => {
    const f = blctglSubmitFields({ ID: 'root-1', mc: 'A', qx: 0, parentId: '0' }, '', 'root-1', '1');
    expect(f.type).toBe('');
    expect(f.mlqx).toBe('');
    expect(f.entity.qx).toBe(0);
  });
});
