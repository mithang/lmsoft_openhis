import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1330 (residual dot-1327-verify): mã lịch thật ở /sap-xep.
 * GetArrangeList: a=OR_ApplyInfo left join b=OR_Arrangement on a.Id=b.ApplyId,
 * select a.Id (=ApplyInfo.Id, keyValue xếp/hủy — view gốc OpArrangement/Index
 * dùng row.Id cho arrangeShow/arrangeCancel/registOperation, uniqueId:"Id")
 * + ApplyId (=b.ApplyId). Mã lịch thật b.Id trước đây không select nên không
 * hiện được. Fix: VO + SQL thêm b.Id as arrangeId (null khi chưa xếp do left
 * join), KHÔNG đổi nghĩa Id/ApplyId/keyValue; FE thêm cột arrangeId "Mã lịch"
 * cạnh Id "Mã đơn". GetArrangeObjByApplyId (cùng VO, Id=b.Id sẵn) cũng thêm
 * b.Id as arrangeId cho nhất quán, giữ nguyên Id/ApplyId của nó.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const segment = (t: string, from: string, to?: string) => {
  const start = t.indexOf(from);
  expect(start, `không thấy mốc "${from}"`).toBeGreaterThanOrEqual(0);
  const end = to ? t.indexOf(to, start) : t.length;
  expect(end, `không thấy mốc "${to}"`).toBeGreaterThan(start);
  return t.slice(start, end);
};

describe('dot-1330 arrangeId mã lịch thật cho sap-xep OR', () => {
  it('VO có arrangeId, giữ Id/ApplyId/Applyno', () => {
    const vo = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/ValueObjects/ArrangeListVO.cs');
    expect(vo).toContain('public string arrangeId { get; set; }');
    expect(vo).toContain('public string Id { get; set; }');
    expect(vo).toContain('public string ApplyId { get; set; }');
    expect(vo).toContain('public string Applyno { get; set; }');
  });

  it('GetArrangeList: b.Id as arrangeId đúng nguồn, Id vẫn a.Id, left join giữ null khi chưa xếp', () => {
    const svc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OpArrangementDmnService.cs');
    const list = segment(svc, 'public IList<ArrangeListVO> GetArrangeList(QueryArrangeDto dto)', 'public string getArrangeIdByApplyId');
    expect(list).toContain('select a.OrganizeId,a.Id,b.Id as arrangeId,ApplyId,');
    expect(list).toContain('from [dbo].OR_ApplyInfo a left join [dbo].OR_Arrangement b on a.Id=b.ApplyId');
    // Không alias sai nguồn: a.Id không thành arrangeId, b.Id không đè Id.
    expect(list).not.toMatch(/a\.Id\s+as\s+arrangeId\b/);
    expect(list).not.toMatch(/b\.Id\s+as\s+Id\b/);
    expect(list).not.toMatch(/select a\.OrganizeId,b\.Id,/);
  });

  it('GetArrangeObjByApplyId: thêm b.Id as arrangeId, giữ Id=b.Id và ApplyId=a.id', () => {
    const svc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OpArrangementDmnService.cs');
    const obj = segment(svc, 'public ArrangeListVO GetArrangeObjByApplyId', 'public ORApplyInfoEntity GetApplyInfoByKey');
    expect(obj).toContain('select Top 1 a.OrganizeId,b.Id,b.Id as arrangeId,a.id ApplyId,');
    expect(obj).toContain('left join [dbo].OR_Arrangement b on a.Id=b.ApplyId');
    expect(obj).not.toMatch(/a\.Id\s+as\s+arrangeId\b/);
  });

  it('FE sap-xep: cột Id Mã đơn + arrangeId Mã lịch, form xếp/hủy keyValue vẫn Mã đơn', () => {
    const t = read('src/app/sap-xep/Client.tsx');
    const grid = segment(t, 'Lịch sắp xếp', 'Xếp lịch cho đơn');
    expect(grid).toContain('endpoint="/api/OpArrangement/GetGridList"');
    expect(grid).toContain("{key:'Id',label:'Mã đơn'}");
    expect(grid).toContain("{key:'arrangeId',label:'Mã lịch'}");
    expect(grid).not.toContain("{key:'ApplyId'");
    expect(grid).toContain("{key:'Applyno',label:'Số đơn'}");
    const forms = segment(t, 'Xếp lịch cho đơn');
    // Cả xếp lẫn hủy đều keyValue=Mã đơn (ApplyInfo.Id), không đổi sang mã lịch.
    expect(forms.match(/\{name:'keyValue',label:'Mã đơn',required:true\}/g)).toHaveLength(2);
    expect(forms).not.toContain("{name:'keyValue',label:'Mã lịch'");
    expect(forms).toContain('keyValue: v.keyValue');
  });
});
