import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeNoticeGroups } from '@/lib/notice-group';

/**
 * dot-1890 MRQC residual (stacked dot-1884 tip 90cfa8fe2; base V2.2
 * 544f734ca) — dot-1884-verify-report.md chưa có đầu vòng, xuất hiện
 * trước commit: PASS tĩnh, không fix-forward bắt buộc, ứng viên mục 5
 * đúng việc vòng này. Ứng viên residual dot-1884: khóa sắp xếp nguyên
 * văn chưa trim. Quét src còn đúng 3 localeCompare, cả 3 đều so khóa thô:
 * 1) notice-group sắp GroupTag: gốc MsgQueueDmnService.NoticeGroupQuery
 *    (Newtouch.HIS.Center/.../MsgQueue/MsgQueueDmnService.cs:95-100)
 *    không sắp xếp, MsgQueueController.GetNoticeGroupAsync (:51-59) trả
 *    nguyên thứ tự truy vấn — thứ tự GroupTag là lớp trình bày Next.js.
 *    Mã đệm đầu '  ZKNotice02' bị đẩy trước mọi mã không đệm. Nay trim
 *    khóa khi so, tie-break nguyên văn, bản ghi gốc không đổi.
 * 2) manage-api getSentNotices sắp CreateTime giảm dần: gốc
 *    MedicalCenterController.GetMessageSendData
 *    (Newtouch.MRQC.Web/.../MedicalCenterController.cs:333)
 *    OrderByDescending(p => p.CreateTime) với CreateTime là DateTime
 *    (Newtouch.MRQC.Infrastructure/.../MsgNoticeGroupVo.cs:56) — sắp theo
 *    giá trị thời gian; chuỗi đệm đầu ở Next.js bị đẩy xuống cuối. Nay
 *    trim khóa khi so, tie-break nguyên văn.
 * 3) UsersClient dropdown khoa sắp theo tên: tên đệm đầu bị đẩy lên đầu
 *    dropdown. Nay trim khóa khi sắp 'vi', tie-break nguyên văn,
 *    code/name hiển thị + giá trị lọc giữ nguyên.
 * Không đụng ManageBrowse rawFmt/wording/map zt, page.tsx py/yplx/zt,
 * chon-co-so, formatCellValue i18n, Sfzh/HealthCardNo, yzlx, Shell/HO71.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1890 normalizeNoticeGroups sắp GroupTag đệm', () => {
  it('mã đệm đầu đứng đúng vị trí mã, trắng/vắng đầu, gốc nguyên văn', () => {
    const rows = [
      { GroupTag: '  ZKNotice02', zt: '1' },
      { GroupTag: 'ZKNotice01', zt: '1' },
      { GroupTag: ' AAA', zt: '1' },
      { GroupTag: 'B', zt: '1' },
      { GroupTag: '  ', zt: '1' },
      { GroupTag: null, zt: '1' },
      { GroupTag: 'ZKNotice01   ', zt: '1' },
      { GroupTag: 'ZKNotice02', zt: '1' },
    ];
    const out = normalizeNoticeGroups(rows);
    expect(out.map((r) => r.GroupTag)).toEqual([
      null,
      '  ',
      ' AAA',
      'B',
      'ZKNotice01',
      'ZKNotice01   ',
      '  ZKNotice02',
      'ZKNotice02',
    ]);
    // Không sửa bản ghi gốc, không đổi mảng đầu vào.
    expect(rows[0].GroupTag).toBe('  ZKNotice02');
  });

  it('khóa literal trim + tie-break, hết so GroupTag thô', () => {
    const src = read('src/lib/notice-group.ts');
    expect(src).toContain('ka.localeCompare(kb) || ra.localeCompare(rb)'); // dot-2064
    expect(src).not.toContain("String(a.GroupTag ?? '').localeCompare");
  });
});

describe('dot-1890 khóa sắp CreateTime/tên khoa đệm', () => {
  // Mô phỏng đúng biểu thức đã sửa ở manage-api (giảm dần) và UsersClient.
  const byCreateTimeDesc = (a: string | null, b: string | null): number => {
    const ka = String(a ?? '');
    const kb = String(b ?? '');
    return kb.trim().localeCompare(ka.trim()) || kb.localeCompare(ka);
  };
  const byDeptName = (a: string, b: string): number =>
    a.trim().localeCompare(b.trim(), 'vi') || a.localeCompare(b, 'vi');

  it('CreateTime đệm đầu không bị đẩy xuống cuối khi sắp giảm dần', () => {
    const rows = [
      ' 2026-01-02 00:00:00',
      '2026-01-03 00:00:00',
      '2026-01-01 00:00:00   ',
      null,
    ];
    expect([...rows].sort(byCreateTimeDesc)).toEqual([
      '2026-01-03 00:00:00',
      ' 2026-01-02 00:00:00',
      '2026-01-01 00:00:00   ',
      null,
    ]);
  });

  it('tên khoa đệm đầu đứng đúng vị trí chữ, không lên đầu dropdown', () => {
    const names = ['  Tim mạch', 'Cấp cứu', '  Cấp cứu', 'Nội'];
    expect([...names].sort(byDeptName)).toEqual(['  Cấp cứu', 'Cấp cứu', 'Nội', '  Tim mạch']);
  });

  it('khóa literal trim + tie-break ở cả hai chỗ, hết so khóa thô', () => {
    const api = read('src/lib/manage-api.ts');
    // dot-2068: khóa trim + tie-break chuyển sang notice-group helper.
    expect(api).toContain('compareSentNoticeCreateTimeDesc(a.CreateTime, b.CreateTime)');
    expect(read('src/lib/notice-group.ts')).toContain(
      'kb.trim().localeCompare(ka.trim()) || kb.localeCompare(ka)',
    );
    expect(api).not.toContain("String(b.CreateTime ?? '').localeCompare");
    // dot-1897: sắp xếp dropdown chuyển sang lib/department-options
    // (dedupe mã đã trim), khóa trim + tie-break giữ nguyên.
    const users = read('src/app/nguoi-dung/UsersClient.tsx');
    expect(users).toContain('setDeptOptions(buildDepartmentOptions(collected))');
    const deptOpts = read('src/lib/department-options.ts');
    expect(deptOpts).toContain(
      "a.name.trim().localeCompare(b.name.trim(), 'vi') ||",
    );
    expect(deptOpts).toContain("a.name.localeCompare(b.name, 'vi') ||");
    expect(deptOpts).not.toContain('.sort((a, b) => a.name.localeCompare(b.name');
  });
});
