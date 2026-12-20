import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { firstNonBlank, trimmedCode, uniqueRowKey } from '@/lib/code-match';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';

/**
 * dot-1969 MRQC residual (stacked dot-1960 tip f8c0da4da; base V2.2
 * 544f734ca) — không có dot-1960-verify-report.md riêng, report
 * dot-1960 không fix-forward.
 * 1) firstNonBlank còn sót: PatientSearch Khoa chỉ DeptName (DeptCode
 *    thật bị giấu khi tên trắng/vắng), Bác sĩ `ZYYS ?? RyysGh` bị
 *    ZYYS toàn khoảng trắng chặn; BllxTree tên loại/mẫu trắng hiện
 *    '—' dù mã Bllx/Mbbm có sẵn; TinNhan nhãn bác sĩ RYXM trắng hiện
 *    '— (mã)' + RYDM đệm nguyên văn trong nhãn dù value đã trim;
 *    DrgGroupForm `single.zyh ?? submittedZyh` bị zyh trắng chặn;
 *    link tin-nhan Xm đệm char nguyên văn vào form (BFF gui không
 *    trim xm).
 * 2) Nhãn raw: HangMuc cột Loại kiểm soát hiện raw '1   '/'2' thay
 *    vì nhãn select form; DonXin ApplyStatus nullableNum vắng/lạ
 *    đều bị gán 'Chưa phê duyệt'.
 * 3) Khóa/identity dòng: SysConfig key={i} chỉ chỉ số; DrgGroupForm
 *    batch key=r.Index trùng/trắng chung khóa; PatientSearch hai
 *    dòng trùng Zyh sau trim cùng hiện 'Đang chọn', HangMuc hai
 *    dòng trùng Id cùng hiện 'Đang xóa…' — nay so identity dòng.
 * Không Shell/HO71, Sfzh/HealthCardNo, ManageBrowse IsRoot, yzlx,
 * gộp hoa/thường departmentCode. Giữ 1569/1616/1629/1646/1709/
 * 1751/1865.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1969 firstNonBlank/trim còn sót', () => {
  it('tên trắng/vắng rơi xuống mã thật, giá trị thật nguyên văn', () => {
    expect(firstNonBlank('   ', 'KS01')).toBe('KS01');
    expect(firstNonBlank(null, 'BS02')).toBe('BS02');
    expect(firstNonBlank('Khoa Nội', 'KS01')).toBe('Khoa Nội');
    expect(firstNonBlank('   ', '01000')).toBe('01000');
    expect(trimmedCode('  Nguyễn Văn A  ')).toBe('Nguyễn Văn A');
  });

  it('nhãn bác sĩ: tên trắng chỉ hiện mã trim, dedupe giữ option đầu', () => {
    const doctors = [
      { RYDM: 'BS01   ', RYXM: '   ' },
      { RYDM: 'BS01', RYXM: 'Bác sĩ Một' },
      { RYDM: 'BS02', RYXM: 'Bác sĩ Hai' },
    ];
    const opts = dedupeDropdownOptions(
      doctors.map((d) => ({
        value: d.RYDM ?? '',
        label: trimmedCode(d.RYXM) ? `${String(d.RYXM)} (${trimmedCode(d.RYDM)})` : trimmedCode(d.RYDM),
      })),
    );
    expect(opts).toEqual([
      { value: 'BS01', label: 'BS01' },
      { value: 'BS02', label: 'Bác sĩ Hai (BS02)' },
    ]);
  });

  it('client dùng firstNonBlank/trimmedCode, hết needle cũ, schema nullableStr', () => {
    const patient = read('src/components/PatientSearch.tsx');
    for (const s of [
      'firstNonBlank(r.DeptName, r.DeptCode)',
      'firstNonBlank(selected.DeptName, selected.DeptCode)',
      'firstNonBlank(selected.ZYYS, selected.RyysGh)',
      'encodeURIComponent(trimmedCode(selected.Xm))',
    ])
      expect(patient).toContain(s);
    expect(patient).not.toContain('selected.ZYYS ?? selected.RyysGh');
    expect(patient).not.toContain("String(selected.Xm ?? '')");
    const tree = read('src/components/BllxTree.tsx');
    expect(tree).toContain('firstNonBlank(node.type.Bllxmc, node.type.Bllx)');
    expect(tree).toContain('firstNonBlank(tpl.Mbmc, tpl.Mbbm)');
    const tinNhan = read('src/components/TinNhanClient.tsx');
    expect(tinNhan).toContain('trimmedCode(d.RYXM)');
    expect(tinNhan).not.toContain('label: `${fmt(d.RYXM)} (${fmt(d.RYDM)})`');
    expect(read('src/components/DrgGroupForm.tsx')).toContain(
      'firstNonBlank(single.zyh, submittedZyh)',
    );
    const manage = read('src/lib/manage-api.ts');
    for (const s of ['DeptCode: nullableStr', 'DeptName: nullableStr', 'RyysGh: nullableStr', 'RYDM: nullableStr', 'RYXM: nullableStr', 'Bllxmc: nullableStr', 'Mbmc: nullableStr'])
      expect(manage).toContain(s);
    // BFF gui không trim xm (chỉ jzh/zyysgh) nên client trim ở link.
    const gui = read('src/app/api/qc/tin-nhan/gui/route.ts');
    expect(gui).toContain("xm: z.string().default('')");
    expect(gui).toContain('jzh: z.string().trim()');
  });
});

describe('dot-1969 nhãn raw zklx/ApplyStatus', () => {
  it('zklx đệm ra nhãn select, mã lạ giữ raw; ApplyStatus chỉ 0/1 có nhãn', () => {
    const zklxLabel = (v: unknown) =>
      trimmedCode(v) === '1' ? '1 — Loại bệnh án' : trimmedCode(v) === '2' ? '2 — Mẫu bệnh án' : String(v ?? '—');
    expect(zklxLabel('1   ')).toBe('1 — Loại bệnh án');
    expect(zklxLabel('2')).toBe('2 — Mẫu bệnh án');
    expect(zklxLabel('9')).toBe('9');
    const statusLabel = (v: unknown) =>
      String(v) === '1' ? 'Đã phê duyệt' : String(v) === '0' ? 'Chưa phê duyệt' : v == null ? '—' : String(v);
    expect(statusLabel(1)).toBe('Đã phê duyệt');
    expect(statusLabel(0)).toBe('Chưa phê duyệt');
    expect(statusLabel(2)).toBe('2');
    expect(statusLabel(null)).toBe('—');
    expect(statusLabel(undefined)).toBe('—');
  });

  it('client pin nhãn mới, hết raw/gán mặc định cũ, schema đúng kiểu', () => {
    const hangMuc = read('src/components/HangMucClient.tsx');
    expect(hangMuc).toContain("trimmedCode(r.zklx) === '1'");
    expect(hangMuc).toContain("'1 — Loại bệnh án'");
    expect(hangMuc).toContain("'2 — Mẫu bệnh án'");
    expect(hangMuc).not.toContain("render: (r: Row) => fmt(r.zklx)");
    const donXin = read('src/components/DonXinClient.tsx');
    expect(donXin).toContain("trimmedCode(r.ApplyStatus) === '0'"); // dot-2053 scalar guard
    expect(donXin).toContain('fmt(r.ApplyStatus)');
    expect(donXin).not.toContain("=== '1' ? 'Đã phê duyệt' : 'Chưa phê duyệt'");
    expect(read('src/lib/mrqc-api.ts')).toContain('zklx: nullableStr');
    expect(read('src/lib/mrqc-api.ts')).toContain('ApplyStatus: nullableNum');
  });
});

describe('dot-1969 khóa/identity dòng', () => {
  it('uniqueRowKey tách dòng trùng/trắng, identity tách dòng trùng mã', () => {
    expect(uniqueRowKey('CFG1   ', 0)).not.toBe(uniqueRowKey('CFG1', 1));
    expect(uniqueRowKey('   ', 0)).not.toBe(uniqueRowKey(null, 1));
    expect(uniqueRowKey('01000', 2)).toBe('01000-2');
    const rows = [{ Zyh: '01000' }, { Zyh: '01000   ' }];
    const selected = rows[0];
    expect(rows.map((r) => selected === r)).toEqual([true, false]);
  });

  it('client so identity + uniqueRowKey, hết so mã/key chỉ số cũ', () => {
    const patient = read('src/components/PatientSearch.tsx');
    expect(patient).toContain("selected === r ? 'Đang chọn'");
    expect(patient).not.toContain('trimmedCode(r.Zyh) === zyh');
    const hangMuc = read('src/components/HangMucClient.tsx');
    expect(hangMuc).toContain("removingRow === r ? 'Đang xóa…'");
    expect(hangMuc).toContain('setRemovingRow(row)');
    expect(hangMuc).toContain('setRemovingRow(null)');
    expect(hangMuc).not.toContain("removingId === String(r.Id) ? 'Đang xóa…'");
    // Guard chống xóa chồng dot-1616/1952 giữ nguyên.
    expect(hangMuc).toContain('if (removingId !== null) return;');
    const sys = read('src/components/SysConfigClient.tsx');
    expect(sys).toContain('key={uniqueRowKey(row.Code, i)}');
    expect(sys).not.toContain('<tr key={i}');
    const drg = read('src/components/DrgGroupForm.tsx');
    expect(drg).toContain('key={uniqueRowKey(r.Index, i)}');
    expect(drg).not.toContain('key={r.Index}');
  });
});
