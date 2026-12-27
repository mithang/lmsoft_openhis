import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2870 (review155 X-36, slice5b — respawn dot-2868 blocked
 * execution-risk, wt-2868 không đụng): nhãn đếm BHYT bền vững +
 * khóa mẫu số 58 = 24 đã đo + 34 còn lại.
 *
 * Planning: kiểm kê r155 slice5 — 58 action paged (bản đồ phạm vi
 * dot-2836) trừ 24 action đã đo count DB cùng phạm vi
 * (registry scripts/x36-count-scope.mjs dot-2839/2844, 28 dòng
 * phạm vi) = đúng 34 action chưa đo. Quét nhãn "N dòng" còn lại:
 * 4 bề mặt BHYT mất nhãn đếm ở idle/loading/lỗi thay vì bền vững
 * 3 trạng thái — CombinationClient panel BHYT (nhãn chỉ khi
 * ybSearched && !ybLoading && !ybError, còn lại im lặng) +
 * MedicineBhytClient 3 panel (thuốc BHYT trần 200, BHYT nông
 * thôn mới, tên hạng mục BHYT trần 50; nhãn chỉ khi result &&
 * !nullResult).
 *
 * Review (senior tự approve, mẫu dot-2830/2793 +
 * pagedCountStateLabel dot-2687 showPage:false): một dòng đếm
 * bền vững aria-live từng bề mặt; idle/loading/lỗi/nullResult =
 * "chưa xác định" (không Tổng 0 giả, không im lặng), rỗng thật
 * = "Tổng 0 dòng…" cạnh NullNote/EmptyNote nguyên văn (phân
 * biệt null/rỗng-chưa-nạp giữ nguyên), trần 200/50 + ghi chú
 * cắt hiển thị RENDER_CAP giữ nguyên, xóa kết quả cũ trước tra
 * (dot-2651/2657) giữ nguyên. MedicineBhyt tách lỗi từng panel
 * (panelErrors) khỏi error/busy dùng chung để lỗi panel khác/
 * hệ số không biến nhãn panel này thành chưa xác định (mẫu tách
 * loadError dot-2830). Không hardcode số demo, không đổi
 * payload/nghiệp vụ. X-36 giữ PARTIAL: đo DB/live 34 action +
 * nhãn mới 3 trạng thái desktop/mobile thuộc web-checker sau
 * merge + rebuild; AdminResetPasswordClient reload giữ Tổng cũ
 * là residual vòng sau (ngoài họ BHYT/34, User đã đo).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

/** 58 action kind paged thật từ allowlist đọc (mẫu dot-2836). */
function pagedActions(): string[] {
  const src = read('src/lib/base-actions.ts');
  const section = src.split('BASE_READ_ACTIONS')[1].split('BASE_WRITE_ACTIONS')[0];
  return [...section.matchAll(/'([A-Za-z0-9_]+)':\s*'(paged|rows|row|any)'/g)]
    .filter((m) => m[2] === 'paged')
    .map((m) => m[1]);
}

/** Bản đồ phạm vi dot-2836: action -> {ret, org}. */
function scopeMap(): Map<string, { ret: string; org: string }> {
  const doc = read('docs/data-counts-matrix.md');
  const section = doc.split('## Cập nhật dot-2836')[1].split('## Cập nhật dot-2839')[0];
  const map = new Map<string, { ret: string; org: string }>();
  for (const line of section.split('\n')) {
    const m =
      /^\| `([A-Za-z0-9_]+)` \| [A-Za-z0-9_.]+ \| (Paged|full-list) \| (Org|ScopeOrg|TopOrg|none) \|/.exec(
        line.trim(),
      );
    if (m) map.set(m[1], { ret: m[2], org: m[3] });
  }
  return map;
}

/** Bảng 34 action còn lại trong mục dot-2870 của data-counts-matrix. */
function remainingRows(): { action: string; ret: string; org: string }[] {
  const doc = read('docs/data-counts-matrix.md');
  const section = doc.split('## Cập nhật dot-2870')[1];
  expect(section, 'thiếu mục dot-2870 trong data-counts-matrix').toBeTruthy();
  const rows: { action: string; ret: string; org: string }[] = [];
  for (const line of section.split('\n')) {
    const m =
      /^\| \d+ \| `([A-Za-z0-9_]+)` \| (Paged|full-list) \| (Org|ScopeOrg|TopOrg|none) \|/.exec(
        line.trim(),
      );
    if (m) rows.push({ action: m[1], ret: m[2], org: m[3] });
  }
  return rows;
}

describe('dot-2870 review155 X-36 nhãn đếm BHYT + mẫu số 58=24+34', () => {
  it('helper 3 trạng thái showPage:false không bịa Tổng 0', () => {
    const base = { total: null, unit: 'dòng BHYT', page: 1, totalPages: null, showPage: false };
    expect(pagedCountStateLabel({ ...base, loading: true, error: '' })).toBe(
      'Đang tải — chưa xác định tổng số dòng BHYT',
    );
    expect(pagedCountStateLabel({ ...base, loading: false, error: 'x' })).toBe(
      'Không tải được dữ liệu — chưa xác định tổng số dòng BHYT',
    );
    expect(pagedCountStateLabel({ ...base, loading: false, error: '' })).toBe(
      'Chưa xác định tổng số dòng BHYT',
    );
    expect(pagedCountStateLabel({ ...base, loading: false, error: '', total: 0 })).toBe(
      'Tổng 0 dòng BHYT',
    );
  });

  it('CombinationClient panel BHYT: nhãn bền vững idle/loading/lỗi/rỗng thật', () => {
    const src = read('src/app/to-chuc/to-hop/CombinationClient.tsx');
    expect(src).toContain('data-testid="combination-yb-count"');
    expect(src).toContain('loading: ybLoading,');
    expect(src).toContain('error: ybError,');
    // Idle (chưa tra) total null = chưa xác định; chỉ tra xong
    // không lỗi mới trình số dòng thật (rỗng thật Tổng 0).
    expect(src).toContain('total: ybSearched && !ybLoading && !ybError ? ybRows.length : null,');
    expect(src).toContain("unit: 'dòng BHYT',");
    expect(src).toContain('showPage: false,');
    // Trần 200 + câu chỉ đọc nguyên văn giữ; nhãn cũ im lặng bỏ.
    expect(src).toContain('tối đa 200 dòng như hệ thống gốc');
    expect(src).toContain('Chỉ đọc để đối chiếu — lưu đối mã BHYT chưa mở ở cổng mới.');
    expect(src).not.toContain('? `${ybRows.length} dòng BHYT');
    // Xóa kết quả BHYT lọc cũ khi tra (dot-2657) giữ nguyên.
    expect(src).toContain('setYbRows([]); // dot-2657 X-36: xóa kết quả BHYT của lọc cũ');
  });

  it('MedicineBhytClient 3 panel: nhãn bền vững, tách lỗi từng panel, giữ Null/EmptyNote + trần', () => {
    const src = read('src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx');
    expect(src).toContain("import { pagedCountStateLabel } from '@/lib/pagination';");
    for (const id of [
      'medicine-bhyt-yb-count',
      'medicine-bhyt-xnh-count',
      'medicine-bhyt-name-count',
    ]) {
      expect(src).toContain(`data-testid="${id}"`);
    }
    // Lỗi từng panel tách khỏi error/busy dùng chung (dot-2830).
    expect(src).toContain('panelErrors');
    expect(src).toContain("loading: busy === 'yb',");
    expect(src).toContain("loading: busy === 'xnh',");
    expect(src).toContain("loading: busy === 'name',");
    expect(src).toContain('error: panelErrors.yb,');
    expect(src).toContain('error: panelErrors.xnh,');
    expect(src).toContain('error: panelErrors.name,');
    // Idle/nullResult total null = chưa xác định; rỗng thật Tổng 0.
    expect(src).toContain('total: yb && !yb.nullResult ? yb.rows.length : null,');
    expect(src).toContain('total: xnh && !xnh.nullResult ? xnh.rows.length : null,');
    expect(src).toContain('total: names && !names.nullResult ? names.rows.length : null,');
    expect(src.match(/showPage: false,/g)).toHaveLength(3);
    // Trần 200/50 + cắt hiển thị RENDER_CAP giữ nguyên.
    expect(src).toContain('hệ thống gốc trả tối đa 200 dòng đầu');
    expect(src).toContain('hệ thống gốc trả tối đa 50 dòng đầu');
    expect(src).toContain('hiển thị ${RENDER_CAP} dòng đầu');
    // NullNote/EmptyNote phân biệt null/rỗng-chưa-nạp giữ nguyên.
    expect(src).toContain('{yb?.nullResult ? <NullNote /> : null}');
    expect(src).toContain('{xnh?.nullResult ? <NullNote /> : null}');
    expect(src).toContain('{names?.nullResult ? <NullNote /> : null}');
    expect(src).toContain("catalogEmptyWarning(yb, 'danh mục thuốc BHYT')");
    expect(src).toContain("catalogEmptyWarning(xnh, 'danh mục BHYT nông thôn mới')");
    expect(src).toContain("catalogEmptyWarning(names, 'danh mục tên hạng mục BHYT')");
    // Xóa kết quả cũ trước tra (dot-2651) giữ nguyên; nhãn cũ bỏ.
    expect(src).toContain('setYb(null);');
    expect(src).toContain('setXnh(null);');
    expect(src).toContain('setNames(null);');
    expect(src).not.toContain('{yb.rows.length} dòng');
    expect(src).not.toContain('{xnh.rows.length} dòng');
    expect(src).not.toContain('{names.rows.length} dòng');
  });

  it('mẫu số khóa: 58 paged = 24 registry đã đo + 34 doc còn lại, disjoint, khớp ret/org dot-2836', async () => {
    const paged = pagedActions();
    expect(paged).toHaveLength(58);
    expect(new Set(paged).size).toBe(58);

    const registryPath = join(appRoot, 'scripts/x36-count-scope.mjs');
    expect(existsSync(registryPath), 'thiếu scripts/x36-count-scope.mjs').toBe(true);
    const { COUNT_SCOPE_ROWS } = (await import(registryPath)) as {
      COUNT_SCOPE_ROWS: { action: string }[];
    };
    const measured = [...new Set(COUNT_SCOPE_ROWS.map((r) => r.action))];
    expect(measured).toHaveLength(24);
    expect(COUNT_SCOPE_ROWS).toHaveLength(28);

    const remaining = remainingRows();
    expect(remaining).toHaveLength(34);
    const remainingActions = remaining.map((r) => r.action);
    expect(new Set(remainingActions).size).toBe(34);
    // Disjoint + union đúng 58 paged của base-actions.
    expect(remainingActions.filter((a) => measured.includes(a))).toEqual([]);
    expect([...measured, ...remainingActions].sort()).toEqual([...paged].sort());
    // Ret/org từng dòng 34 khớp bản đồ phạm vi dot-2836.
    const map = scopeMap();
    expect(map.size).toBe(58);
    for (const row of remaining) {
      expect(map.get(row.action), `${row.action} không có trong bản đồ dot-2836`).toEqual({
        ret: row.ret,
        org: row.org,
      });
    }
  });

  it('doc dot-2870 ghi residual trung thực, không fake số live, X-36 giữ PARTIAL', () => {
    const doc = read('docs/data-counts-matrix.md');
    const section = doc.split('## Cập nhật dot-2870')[1] ?? '';
    expect(section).toContain('58 = 24 + 34');
    expect(section).toContain('X-36 giữ PARTIAL');
    expect(section).not.toMatch(/X-36 (đã )?PASS/);
    expect(section).toContain('web-checker');
  });
});
