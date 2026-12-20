import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { firstNonBlank, trimmedCode } from '@/lib/code-match';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';

/**
 * dot-1960 MRQC residual (stacked dot-1952 tip 6414f58af; base V2.2
 * 544f734ca) — không có dot-1952-verify-report.md riêng, report
 * dot-1952 ghi verify dot-1948 PASS tĩnh, không fix-forward.
 * 1) Fallback `??` bị chuỗi trắng chặn: mọi trường tên/mã đều
 *    nullableStr nguyên văn nên tên toàn khoảng trắng ('   ' truthy)
 *    che mã thật — DonXin Khoa/Bác sĩ/Người phê duyệt, PatientSearch
 *    Giường, StaffByDuty Khoa, TinNhan Nhóm hiện '—' dù mã có sẵn;
 *    nặng hơn mẫu bệnh án Id trắng chặn MbId thật qua `t.Id ?? t.MbId`
 *    rồi dedupeDropdownOptions (dot-1912) loại luôn option mẫu khỏi
 *    dropdown ChamDiem/HangMuc. Nay firstNonBlank bỏ qua trắng/vắng,
 *    giá trị thật nguyên văn, không gộp hoa/thường.
 * 2) Applied đệm: BFF cham-diem/hang-muc/patients/nhan-vien/cai-dat
 *    đều trim điều kiện nhưng client so loaded/requested với ô nhập
 *    nguyên văn — tìm ' MB1 ' rồi xóa đệm (hoặc ngược lại) bị báo
 *    "đã thay đổi chưa tải/tìm" giả, kết luận rỗng lật sang "chưa
 *    tải", ghi chú thử lại SysConfig sai. Nay so trimmedCode hai
 *    phía; loaded/save giữ nguyên văn (BFF trim như cũ).
 * Không Shell/HO71, Sfzh/HealthCardNo, ManageBrowse IsRoot, yzlx,
 * gộp hoa/thường departmentCode. Giữ 1569/1616/1629/1646/1709/
 * 1751/1865.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1960 firstNonBlank fallback không bị chuỗi trắng chặn', () => {
  it('bỏ qua trắng/vắng, giữ nguyên văn giá trị thật, hoa/thường tách', () => {
    expect(firstNonBlank('   ', 'KS01')).toBe('KS01');
    expect(firstNonBlank(null, undefined, '', '  G12  ')).toBe('  G12  ');
    expect(firstNonBlank('Khoa Nội', 'KS01')).toBe('Khoa Nội');
    expect(firstNonBlank('   ', null, '')).toBeUndefined();
    expect(firstNonBlank('a1', 'A1')).toBe('a1');
    expect(firstNonBlank(0, 'x')).toBe(0);
  });

  it('mẫu Id trắng lấy MbId thật nên không mất khỏi dropdown', () => {
    const templates = [
      { Id: '   ', MbId: 'MB1', Blmc: '  ', Mbmc: 'Mẫu nhập viện' },
      { Id: null, MbId: null, Blmc: null, Mbmc: null },
    ];
    const opts = templates.flatMap((t) => {
      const id = firstNonBlank(t.Id, t.MbId);
      return id
        ? [{ value: String(id), label: `Mẫu: ${String(firstNonBlank(t.Blmc, t.Mbmc, id))}` }]
        : [];
    });
    expect(dedupeDropdownOptions(opts)).toEqual([{ value: 'MB1', label: 'Mẫu: Mẫu nhập viện' }]);
  });

  it('client dùng firstNonBlank, hết fallback ?? tên/mã, schema nullableStr', () => {
    for (const f of ['ChamDiemClient', 'HangMucClient']) {
      const src = read(`src/components/${f}.tsx`);
      expect(src).toContain('const id = firstNonBlank(t.Id, t.MbId);');
      expect(src).toContain('firstNonBlank(t.Blmc, t.Mbmc, id)');
      expect(src).toContain('firstNonBlank(t.Bllx, t.Id)');
      expect(src).not.toContain('t.Id ?? t.MbId');
    }
    const donXin = read('src/components/DonXinClient.tsx');
    for (const s of [
      'firstNonBlank(r.ApplyDeptName, r.ApplyDept)',
      'firstNonBlank(r.ApplyDoctorName, r.ApplyDoctor)',
      'firstNonBlank(r.ApproverName, r.Approver)',
    ]) expect(donXin).toContain(s);
    expect(read('src/components/PatientSearch.tsx')).toContain('firstNonBlank(r.BedName, r.BedCode)');
    expect(read('src/components/PatientSearch.tsx')).toContain(
      'firstNonBlank(selected.BedName, selected.BedCode)',
    );
    expect(read('src/components/StaffByDuty.tsx')).toContain('firstNonBlank(r.ksmc, r.ks)');
    expect(read('src/components/TinNhanClient.tsx')).toContain('firstNonBlank(r.GroupName, r.GroupTag)');
    const mrqc = read('src/lib/mrqc-api.ts');
    for (const s of ['ApplyDeptName: nullableStr', 'ksmc: nullableStr']) expect(mrqc).toContain(s);
    const manage = read('src/lib/manage-api.ts');
    for (const s of ['BedName: nullableStr', 'GroupName: nullableStr', 'Id: nullableStr'])
      expect(manage).toContain(s);
  });
});

describe('dot-1960 applied đệm so trim hai phía', () => {
  it('chỉ khác đệm thì không đổi, khác mã thật vẫn đổi', () => {
    const changed = (loaded: string, current: string) =>
      trimmedCode(loaded) !== trimmedCode(current);
    expect(changed(' MB1 ', 'MB1')).toBe(false);
    expect(changed('MB1', 'MB1   ')).toBe(false);
    expect(changed('   ', '')).toBe(false);
    expect(changed('MB1', 'MB2')).toBe(true);
    expect(changed('mb1', 'MB1')).toBe(true);
  });

  it('banner/empty/retry-note so trimmedCode, BFF trim điều kiện', () => {
    const chamDiem = read('src/components/ChamDiemClient.tsx');
    expect(chamDiem).toContain('trimmedCode(loadedFor.bllx) !== trimmedCode(bllx)');
    expect(chamDiem).toContain('trimmedCode(loadedFor.zyh) === trimmedCode(zyh)');
    expect(chamDiem).not.toContain('loadedFor.bllx !== bllx');
    const hangMuc = read('src/components/HangMucClient.tsx');
    expect(hangMuc).toContain('trimmedCode(loadedFor) !== trimmedCode(blmbId)');
    expect(hangMuc).not.toContain('loadedFor === blmbId');
    expect(read('src/components/PatientSearch.tsx')).toContain(
      'trimmedCode(loadedFilters.srz) !== trimmedCode(filters.srz)',
    );
    const staff = read('src/components/StaffByDuty.tsx');
    expect(staff).toContain('trimmedCode(loadedFor.dutyCode) !== trimmedCode(dutyCode)');
    expect(staff).toContain('trimmedCode(loadedFor?.dutyCode) || trimmedCode(loadedFor?.keyword)');
    const sysConfig = read('src/components/SysConfigClient.tsx');
    expect(sysConfig).toContain('trimmedCode(keyword) !== trimmedCode(requestedKeyword)');
    expect(sysConfig).toContain('trimmedCode(keyword) !== trimmedCode(loadedKeyword)');
    // BFF là đích chuẩn hóa: mọi điều kiện trên đều trim tại route.
    expect(read('src/app/api/qc/cham-diem/route.ts')).toContain("const bllx = (sp.get('bllx') ?? '').trim();");
    expect(read('src/app/api/qc/hang-muc/route.ts')).toContain("(sp.get('blmbId') ?? '').trim()");
    expect(read('src/app/api/qc/patients/route.ts')).toContain('srz: z.string().trim().optional()');
    expect(read('src/app/api/qc/nhan-vien/route.ts')).toContain("const dutyCode = (sp.get('dutyCode') ?? '').trim();");
    expect(read('src/app/api/qc/cai-dat/route.ts')).toContain("const keyword = (sp.get('keyword') ?? '').trim();");
  });
});
