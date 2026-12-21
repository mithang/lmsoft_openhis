import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';

/**
 * dot-1912 MRQC residual (stacked dot-1897 tip 572562951; base V2.2
 * 544f734ca; verify dot-1897 xuất hiện trước commit: PASS tĩnh,
 * không fix-forward bắt buộc) — rà dropdown/option dedupe nguyên văn còn lại sau
 * dot-1897 (khoa) + localeCompare chưa trim. Quét src: localeCompare
 * còn đúng 3 chỗ (department-options/manage-api/notice-group) đều đã
 * trim khóa chính + tie-break nguyên văn (dot-1890), .sort còn lại là
 * drg-group sắp số ZdOrder; distinctFilterOptions/filterRows
 * (browse-filter, dot-1871) đã trim hai phía, option tĩnh
 * (ManageBrowse fields/PatientSearch/wtdj/zklx/page-size) không đệm.
 * Còn sai lệch chắc chắn: dropdown loại mẫu ChamDiem/HangMuc ghép
 * types+templates nguyên văn String(Id) không dedupe và dropdown bác
 * sĩ TinNhan lấy nguyên văn RYDM — mã đệm char/trùng dòng thành option
 * trùng nhãn + trùng React key, mã trắng thành option value trắng,
 * trong khi BFF cham-diem trim bllx/BlmbId, hang-muc trim
 * blmbId/BlmbId, tin-nhan/gui zod trim zyysgh nên các option đó cùng
 * một đích tải/ghi. Nay dedupeDropdownOptions (lib/dropdown-options,
 * client-safe) dedupe theo value đã trim, giữ nhãn/thứ tự option đầu,
 * mã trắng/vắng loại, không gộp hoa/thường (quyết định riêng như
 * departmentCode dot-1897). Không đụng ManageBrowse/page.tsx/
 * chon-co-so/formatCellValue/Sfzh/HealthCardNo/yzlx, Shell/HO71.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1912 dedupeDropdownOptions — dedupe mã đệm dropdown còn lại', () => {
  it("loại mẫu: 'MB1'/'MB1   '/' MB1' (types+templates) gộp 1, giữ nhãn đầu", () => {
    expect(
      dedupeDropdownOptions([
        { value: 'MB1', label: 'Vào viện (1)' },
        { value: 'MB2   ', label: 'Mẫu: Bệnh án nội khoa' },
        { value: ' MB1', label: 'Mẫu: trùng đích với MB1' },
        { value: 'MB1   ', label: 'Mẫu: trùng đích với MB1' },
        { value: 'MB3', label: 'Mẫu: Bệnh án ngoại khoa' },
      ]),
    ).toEqual([
      { value: 'MB1', label: 'Vào viện (1)' },
      { value: 'MB2', label: 'Mẫu: Bệnh án nội khoa' },
      { value: 'MB3', label: 'Mẫu: Bệnh án ngoại khoa' },
    ]);
  });

  it('bác sĩ: RYDM đệm/trùng dòng gộp 1, value đã trim, thứ tự gốc giữ nguyên', () => {
    expect(
      dedupeDropdownOptions([
        { value: 'BS02   ', label: 'Trần Văn B (BS02   )' },
        { value: 'BS01', label: 'Nguyễn Văn A (BS01)' },
        { value: ' BS02', label: 'Trần Văn B ( BS02)' },
      ]),
    ).toEqual([
      { value: 'BS02', label: 'Trần Văn B (BS02   )' },
      { value: 'BS01', label: 'Nguyễn Văn A (BS01)' },
    ]);
  });

  it('mã trắng/vắng không thành option; hoa/thường vẫn tách; mã khác thật tách', () => {
    expect(
      dedupeDropdownOptions([
        { value: '   ', label: 'Ma' },
        { value: '', label: 'Ma' },
        { value: null, label: 'Ma' },
        { value: undefined, label: 'Ma' },
        { value: 'mb1', label: 'thường' },
        { value: 'MB1', label: 'hoa' },
        { value: 7, label: 'số' },
        { value: ' 7 ', label: 'số đệm' },
      ]),
    ).toEqual([
      { value: 'mb1', label: 'thường' },
      { value: 'MB1', label: 'hoa' },
      { value: '7', label: 'số' },
    ]);
    expect(dedupeDropdownOptions([])).toEqual([]);
  });

  it('3 client dùng hàm thật; BFF đích đều trim giá trị option', () => {
    for (const rel of ['src/components/ChamDiemClient.tsx', 'src/components/HangMucClient.tsx']) {
      const src = read(rel);
      expect(src).toContain("import { dedupeDropdownOptions } from '@/lib/dropdown-options'");
      expect(src).toContain('setTypes(dedupeDropdownOptions(opts))');
      expect(src).not.toContain('setTypes(opts)');
    }
    const tinNhan = read('src/components/TinNhanClient.tsx');
    expect(tinNhan).toContain("import { dedupeDropdownOptions } from '@/lib/dropdown-options'");
    expect(tinNhan).toContain('dedupeDropdownOptions(');
    expect(tinNhan).not.toContain('value={String(d.RYDM');
    // Đích tải/ghi trim nên option đệm/trùng không cho kết quả khác.
    expect(read('src/app/api/qc/cham-diem/route.ts')).toContain(
      "const bllx = (sp.get('bllx') ?? '').trim();",
    );
    expect(read('src/app/api/qc/cham-diem/route.ts')).toContain(
      'bllx: z.string().trim().refine((v) => v.length > 0)',
    );
    expect(read('src/app/api/qc/hang-muc/route.ts')).toContain(
      "getZkxmList((sp.get('blmbId') ?? '').trim(), organizeId)",
    );
    expect(read('src/app/api/qc/hang-muc/route.ts')).toContain('BlmbId: z.string().trim().optional()');
    expect(read('src/app/api/qc/tin-nhan/gui/route.ts')).toContain(
      'zyysgh: z.string().trim().refine((v) => v.length > 0)',
    );
    // Lib client-safe: không kéo server-only vào bundle.
    const lib = read('src/lib/dropdown-options.ts');
    expect(lib).not.toContain('next/server');
    expect(lib).not.toContain("from './manage-api'");
  });

  it('localeCompare còn lại trong src đều đã trim khóa chính (quét toàn src)', () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    const hits = walk('src')
      .filter((f) => /\.(ts|tsx)$/.test(f))
      .flatMap((f) =>
        read(f)
          .split('\n')
          .filter((line) => line.includes('localeCompare'))
          .map((line) => `${f}: ${line.trim()}`),
      );
    // 3 khóa chính đã trim + tie-break nguyên văn dot-1890 (+ mã khoa
    // vốn đã trim ở department-options); không còn so khóa thô đứng đầu.
    // dot-2146: needle cu stale — manage-api het localeCompare;
    // notice-group dot-2064/2068: ka/kb o normalizeNoticeGroups da
    // qua groupCodeText=trimmedCode (trim san) nen localeCompare
    // tran tren khoa da trim + tie-break ra/rb nguyen van chuoi that;
    // compareSentNoticeCreateTimeDesc van trim khoa chinh truoc.
    const notice = read('src/lib/notice-group.ts');
    expect(notice).toContain('const s = trimmedCode(v);');
    expect(notice).toContain('const ka = groupCodeText(a.GroupTag);');
    expect(notice).toContain('const kb = groupCodeText(b.GroupTag);');
    expect(hits.sort()).toEqual(
      [
        "src/lib/department-options.ts: a.name.trim().localeCompare(b.name.trim(), 'vi') ||",
        "src/lib/department-options.ts: a.name.localeCompare(b.name, 'vi') ||",
        "src/lib/department-options.ts: a.code.localeCompare(b.code, 'vi'),",
        'src/lib/notice-group.ts: return ka.localeCompare(kb) || ra.localeCompare(rb);',
        'src/lib/notice-group.ts: return kb.trim().localeCompare(ka.trim()) || kb.localeCompare(ka);',
      ].sort(),
    );
  });
});
