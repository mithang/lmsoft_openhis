import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { arrangeDateFilterDefaults } from '@/lib/or-date-defaults';
import { dateTimeCellText } from '@/lib/or-lookup';
import { drugUsageYplxCellText, drugUsageZtCellText } from '@/lib/drug-usage-dict';

/**
 * dot-1667 OR residual chắc chắn (stacked dot-1657 d27b014ad):
 * - Filter grid sắp xếp gốc còn thiếu ở Next.js: OpArrangement/
 *   Index.cshtml txt_ksrq mặc định 01/MM/yyyy, txt_jsrq +1 tháng,
 *   stafflist Bác sĩ mổ chính ysgh; queryParams gửi ksrq/jsrq/ysgh,
 *   backend GetArrangeList lọc a.sssj between khi cả hai khác null và
 *   b.ysgh khi khác rỗng/'undefined'. Nay thêm 3 filter + mặc định
 *   AddMonths kẹp cuối tháng như .NET.
 * - Cột audit catalog: grid gốc OPAnesthesia/OpNotchGrade/OpOperation/
 *   OpRoom/OpStaff Index.cshtml đều có CreateTime Thời gian tạo +
 *   CreatorCode Người tạo; repo GetPagintionList select * entity có
 *   sẵn 2 property nên payload có thật, Next.js chưa hiện. Nay thêm
 *   trước Id (gốc Id hidden, Next giữ Mã bản ghi cuối cho sửa/xóa).
 * - Dashboard: sssj qua plainCellText hiện ISO thô lệch grid sap-xep
 *   formatCellValue; fallback yplx/zt hiện 'Loại —'/'Hiệu lực —' khi
 *   rỗng, mã lạ không ghi chưa xác minh. Nay dateTimeCellText +
 *   helper cell giữ nhãn đã biết nguyên văn.
 * Chỉ filter đọc/hiển thị; payload ghi/key/endpoint không đổi.
 * Không or-api.ts/Shell/allowlist mới/backend, không probe
 * GetNewFieldUniqueValueDB.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const WEB = 'Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Views';
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';

describe('dot-1667 filter ksrq/jsrq/ysgh grid sắp xếp theo gốc', () => {
  it('mặc định: 01 tháng này -> +1 tháng, AddMonths kẹp cuối tháng', () => {
    expect(arrangeDateFilterDefaults(new Date(2026, 11, 20))).toEqual({
      ksrq: '2026-12-01',
      jsrq: '2027-01-20',
    });
    expect(arrangeDateFilterDefaults(new Date(2026, 0, 31))).toEqual({
      ksrq: '2026-01-01',
      jsrq: '2026-02-28',
    });
    expect(arrangeDateFilterDefaults(new Date(2024, 0, 31)).jsrq).toBe('2024-02-29');
    expect(arrangeDateFilterDefaults(new Date(2026, 2, 31)).jsrq).toBe('2026-04-30');
    expect(arrangeDateFilterDefaults(new Date(2026, 4, 9))).toEqual({
      ksrq: '2026-05-01',
      jsrq: '2026-06-09',
    });
  });

  it('provenance gốc + wiring sap-xep, filter cũ nguyên', () => {
    const view = readRepo(`${WEB}/OpArrangement/Index.cshtml`);
    expect(view).toContain('value="@DateTime.Now.ToString("01/MM/yyyy")"');
    expect(view).toContain('value="@DateTime.Now.AddMonths(1).ToString("dd/MM/yyyy")"');
    expect(view).toContain('ksrq: $("#txt_ksrq").val()');
    expect(view).toContain('jsrq: $("#txt_jsrq").val()');
    expect(view).toContain('ysgh: $("#stafflist").val()');
    const svc = readRepo(`${INFRA}/OpArrangementDmnService.cs`);
    expect(svc).toContain('and a.sssj between @ksrq and @jsrq');
    expect(svc).toContain('dto.ysgh == "undefined"');
    expect(svc).toContain('and b.ysgh=@ysgh');

    const client = read('src/app/sap-xep/Client.tsx');
    expect(client).toContain("{name:'ksrq',label:'Từ ngày',type:'date',defaultValue:dateDefaults.ksrq}");
    expect(client).toContain("{name:'jsrq',label:'Đến ngày',type:'date',defaultValue:dateDefaults.jsrq}");
    expect(client).toContain('ysghFilterField');
    expect(client).toContain(
      'queryParams:{ keyword:v.keyword||null, bq:v.bq||null, room:v.room||null, sszt:v.sszt||null, ksrq:v.ksrq||null, jsrq:v.jsrq||null, ysgh:v.ysgh||null }',
    );
    // Form xếp lịch ysgh required giữ nguyên, filter không required.
    expect(client).toContain("name: 'ysgh', label: 'Bác sĩ mổ chính', required: true");
    expect(client).toContain("emptyLabel: 'Tất cả bác sĩ'");
  });
});

describe('dot-1667 cột audit 5 danh mục theo grid gốc', () => {
  const catalogs: [string, string, string][] = [
    ['src/app/gay-me/page.tsx', 'OPAnesthesia', 'ORAnesthesia'],
    ['src/app/cap-bac/page.tsx', 'OpNotchGrade', 'ORNotchGrade'],
    ['src/app/ca-mo/Client.tsx', 'OpOperation', 'OROperation'],
    ['src/app/phong-mo/page.tsx', 'OpRoom', 'ORRoom'],
    ['src/app/nhan-vien/page.tsx', 'OpStaff', 'ORStaff'],
  ];

  it('gốc có cột audit, entity/repo payload có sẵn, Next hiện trước Id', () => {
    for (const [rel, viewDir, entity] of catalogs) {
      const view = readRepo(`${WEB}/${viewDir}/Index.cshtml`);
      expect(view).toContain('label: "Thời gian tạo", name: "CreateTime"');
      expect(view).toContain('label: "Người tạo", name: "CreatorCode"');
      const ent = readRepo(`${INFRA}/Entity/${entity}Entity.cs`);
      expect(ent).toContain('public DateTime CreateTime');
      expect(ent).toContain('public string CreatorCode');
      const repo = readRepo(`${INFRA}/${entity}Repo.cs`);
      expect(repo).toMatch(/select \* from OR_/);
      const src = read(rel);
      expect(src).toContain(
        "{key:'CreateTime',label:'Thời gian tạo'},{key:'CreatorCode',label:'Người tạo'},{key:'Id',label:'Mã bản ghi'}",
      );
    }
  });
});

describe('dot-1667 dashboard sssj/yplx/zt', () => {
  it('dateTimeCellText: ISO -> dd/MM/yyyy HH:mm:ss, rỗng —, không ISO nguyên văn', () => {
    expect(dateTimeCellText('2026-12-20T08:30:00', 'sssj')).toBe('20/12/2026 08:30:00');
    expect(dateTimeCellText('2026-12-20', 'sssj')).toBe('20/12/2026');
    for (const v of [null, undefined, '', '   ']) {
      expect(dateTimeCellText(v, 'sssj')).toBe('—');
    }
    expect(dateTimeCellText('chưa rõ', 'sssj')).toBe('chưa rõ');
  });

  it('yplx/zt: nhãn đã biết nguyên văn, rỗng —, mã lạ chưa xác minh', () => {
    expect(drugUsageYplxCellText('1')).toBe('Thuốc tây');
    expect(drugUsageYplxCellText('2')).toBe('Thuốc đông y');
    expect(drugUsageYplxCellText(' 1 ')).toBe('Thuốc tây');
    expect(drugUsageZtCellText('1')).toBe('✓ Hiệu lực');
    expect(drugUsageZtCellText('0')).toBe('Ngừng dùng');
    for (const v of [null, undefined, '', '   ']) {
      expect(drugUsageYplxCellText(v)).toBe('—');
      expect(drugUsageZtCellText(v)).toBe('—');
    }
    expect(drugUsageYplxCellText('9')).toBe('Mã 9 (chưa xác minh ý nghĩa)');
    expect(drugUsageZtCellText('2')).toBe('Mã 2 (chưa xác minh ý nghĩa)');
  });

  it('wiring dashboard, không còn fallback Loại/Hiệu lực —', () => {
    const page = read('src/app/page.tsx');
    expect(page).toContain("dateTimeCellText(r.sssj, 'sssj')");
    expect(page).toContain('drugUsageYplxCellText(r.yplx)');
    expect(page).toContain('drugUsageZtCellText(r.zt)');
    expect(page).not.toContain('`Loại ${plainCellText(r.yplx)}`');
    expect(page).not.toContain('`Hiệu lực ${plainCellText(r.zt)}`');
    expect(page).not.toContain('plainCellText(r.sssj)');
  });
});
