import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { joinedUsageNames } from '@/lib/drug-usage-dict';
import { workspaceCellArg } from '@/lib/text-normalize';

/**
 * dot-1964 CIS residual (stacked dot-1958 6312a0996, base V2.2
 * 544f734ca; verify dot-1958 PASS tĩnh xuất hiện trước commit,
 * không fix-forward bắt buộc): (1) UsersClient gom dropdown khoa
 * lỗi giữa chừng từng break im lặng, khoa thiếu khỏi dropdown
 * không dấu hiệu/thử lại; nay cờ lỗi + nonce thử lại riêng phần
 * khoa, guard cancelled giữ nguyên. (2) RoundingList nút Làm mới
 * không khóa/nhãn busy khi đang tải (bấm dồn tạo load chồng, chỉ
 * seq guard cứu); nay disabled + aria-busy + nhãn Đang tải.
 * (3) joinedUsageNames map theo yfNames: tên ngắn hơn/rỗng trong
 * khi yfCodes còn mã từng mất mã vị trí sau hoặc hiện '—' dù có
 * mã; nay duyệt độ dài lớn hơn, tên thiếu lùi mã cùng vị trí.
 * Không nới allowlist74, không chạm Shell/slug-map/Code/Gender/
 * DRG/LisPacs yjbz/KcApply/sett-query/menu numeric.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1964 joinedUsageNames không mất mã khi tên ngắn/rỗng', () => {
  it('yfNames rỗng nhưng yfCodes có mã: hiện mã thay vì —', () => {
    expect(joinedUsageNames({ yfNames: [], yfCodes: ['5', ' 402 '] })).toBe(
      '5, 402',
    );
  });

  it('yfNames ngắn hơn yfCodes: mã vị trí sau không bị cắt', () => {
    expect(
      joinedUsageNames({
        yfNames: ['Uong', null],
        yfCodes: ['5', '402', '601'],
      }),
    ).toBe('Uong, 402, 601');
  });

  it('yfNames dài hơn yfCodes + cả hai rỗng giữ hành vi cũ', () => {
    expect(
      joinedUsageNames({ yfNames: ['Uong', '  '], yfCodes: ['5'] }),
    ).toBe('Uong, —');
    expect(joinedUsageNames({ yfNames: [], yfCodes: [] })).toBe('—');
    expect(joinedUsageNames({ yfNames: 'Uong', yfCodes: ['5'] })).toBe('5');
  });
});

describe('dot-1964 UsersClient dropdown khoa retry khi gom lỗi', () => {
  it('cờ lỗi ở cả nhánh HTTP/shape và catch, nonce chạy lại effect', () => {
    const s = src('app/nguoi-dung/UsersClient.tsx');
    expect(s).toContain(
      'const [deptOptionsError, setDeptOptionsError] = useState(false);',
    );
    expect(s).toContain(
      'const [deptReloadNonce, setDeptReloadNonce] = useState(0);',
    );
    expect(s).toContain('{ failed = true; break; }');
    expect(s).toContain('setDeptOptionsError(failed);');
    expect(s).toContain('}, [deptReloadNonce]);');
    expect(s).toContain('data-testid="nguoi-dung-dept-retry"');
    expect(s).toContain('setDeptReloadNonce((n) => n + 1)');
    // Guard cancelled của effect gom khoa giữ nguyên.
    expect(s).toContain('let cancelled = false;');
    // Không còn break im lặng ở nhánh lỗi gom khoa.
    expect(s).not.toContain(
      'if (!r.ok || body?.ok !== true || !Array.isArray(body.data)) break;',
    );
  });
});

describe('dot-1964 RoundingList nút làm mới busy', () => {
  it('disabled + aria-busy + nhãn đang tải, seq guard giữ nguyên', () => {
    const s = src('components/RoundingList.tsx');
    expect(s).toContain('disabled={loading}');
    expect(s).toContain('aria-busy={loading}');
    expect(s).toContain("{loading ? 'Đang tải…' : 'Làm mới ngay'}");
    expect(s).toContain('const seq = ++seqRef.current;');
  });
});

describe('dot-1964 không nới allowlist74/slug-map', () => {
  it('allowlist đúng 74, không xb/zt/gender/code', () => {
    const s = src('lib/text-normalize.ts');
    const block = s.slice(
      s.indexOf('const WORKSPACE_SCALAR_COLUMNS'),
      s.indexOf(']);', s.indexOf('const WORKSPACE_SCALAR_COLUMNS')),
    );
    const cols = [...block.matchAll(/'([a-z0-9]+)'/g)].map((m) => m[1]);
    expect(new Set(cols).size).toBe(74);
    for (const banned of ['xb', 'zt', 'gender', 'code']) {
      expect(cols).not.toContain(banned);
    }
  });

  it('xb đúng slug null, Gender/Code/thiếu slug giữ nguyên', () => {
    expect(workspaceCellArg(true, 'xb', 'hang-doi')).toBeNull();
    expect(workspaceCellArg(true, 'Gender', 'he-thong')).toBe(true);
    expect(workspaceCellArg(true, 'Code', 'tu-dien-phu')).toBe(true);
    expect(workspaceCellArg(true, 'xb')).toBe(true);
  });
});
