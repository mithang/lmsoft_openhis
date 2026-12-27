import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2881 review157 slice2 X-26 audit sau dot-2865/2878
 * (senior tự approve, quy trình 6 bước):
 *
 * 1. Route ngoài /api/base: kiểm kê lại toàn bộ 41 route =
 *    31 guard mustChangeForbidden + 10 exempt (dot-2878), kể cả
 *    dạng export const (base) và HEAD (legacy-redirect) mà audit
 *    dot-2878 chưa liệt kê handler; guard phải nằm ngay sau
 *    getOrAdoptSession, trước mọi await/searchParams/body khác.
 * 2. Trang: 69 page = 66 await requireOperator() (redirect
 *    /doi-mat-khau khi cờ bật) + 3 exempt (login/forbidden/
 *    doi-mat-khau). Gap FAIL-on-base: trang /doi-mat-khau không
 *    Shell/menu nhưng cũng không có đường đăng xuất (comment
 *    dot-2865 nói "chỉ đổi mật khẩu hoặc đăng xuất" mà UI không
 *    có nút đăng xuất) và phiên không cờ vào thẳng trang này
 *    không có đường về trang chủ — trang cụt.
 * 3. DDL GO batch (parent fix r156, defect Msg207 live r156):
 *    khóa GO đứng riêng sau COMMIT, trước batch verify tham
 *    chiếu cột mới; batch đầu không SELECT cột chưa tồn tại.
 * 4. Gap cùng lớp Msg207 còn sót ở script ZZ must-change:
 *    verify/cleanup tham chiếu cột MustChangePassword trần
 *    trong cùng batch với guard COL_LENGTH — cột chưa có thì
 *    SQL Server biên dịch cả batch lỗi Msg207, guard RETURN/IF
 *    không cứu được (đúng cơ chế defect DDL r156). Câu lệnh
 *    chạm cột phải nằm trong dynamic SQL (sp_executesql) chỉ
 *    chạy khi COL_LENGTH khẳng định cột tồn tại.
 * 5. Middleware edge không đọc được session store nên không
 *    tự ép must-change (không bịa cookie cờ client sửa được);
 *    ép ở requireOperator (trang) + mustChangeForbidden (31
 *    route) + guard action /api/base (dot-2865). Khóa ghi chú
 *    này trong middleware + docs hết residual cũ dot-2865
 *    ("route ngoài /api/base chưa chặn" đã đóng dot-2878).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const apiRoot = join(appRoot, 'src/app/api');
const pageRoot = join(appRoot, 'src/app');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const GUARDED = [
  'applications',
  'co-so',
  'connection-status',
  'danh-muc/bac-si-theo-chuc-vu',
  'danh-muc/chan-doan',
  'danh-muc/chuc-vu',
  'danh-muc/dan-toc',
  'danh-muc/khoa',
  'danh-muc/khu-benh',
  'danh-muc/khu-theo-khoa',
  'danh-muc/nhom-thu-phi',
  'danh-muc/quoc-tich',
  'danh-muc/thu-phi',
  'danh-muc/thu-phi/[sfxmCode]',
  'danh-muc/thuoc',
  'danh-muc/thuoc/[ypCode]',
  'danh-muc/vat-tu',
  'drug-formulations',
  'drug-usage',
  'hosp/notice',
  'hosp/suppliers',
  'menu',
  'nguoi-dung',
  'nguoi-dung/[account]',
  'noi-tru/benh-nhan',
  'print/bhyt-xml-mau',
  'print/bieu-mau',
  'thong-bao',
  'to-chuc/nhan-vien',
  'tu-dien',
  'visit-num',
] as const;

const EXEMPT: Record<string, string> = {
  'doi-mat-khau': 'đường tự đổi mật khẩu duy nhất, phải mở cho phiên hạn chế',
  'auth/logout': 'đường thoát, phải mở',
  health: 'liveness hằng số, không session/dữ liệu',
  base: 'đã guard theo action dot-2865 (chỉ mở tự đổi mật khẩu)',
  'auth/session': 'chỉ danh tính + cờ mustChange của chính phiên',
  'auth/login': 'tạo phiên; cờ đi theo operator, phiên mint ra vẫn hạn chế',
  'auth/sso-adopt': 'adopt phiên; cờ đi theo operator như login',
  'auth/return-sso-home': 'hủy phiên cổng này như logout, đường thoát',
  'auth/client-ip': 'anonymous đúng gốc, chỉ echo IP của caller',
  'legacy-redirect': 'không session/dữ liệu, chỉ map URL gốc, đích tự guard',
};

function listFiles(root: string, name: string): string[] {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name === name)
    .map((e) =>
      relative(root, join(e.parentPath, e.name)).split(sep).join('/'),
    )
    .sort();
}

/** Bỏ comment // và /* *\/ để chữ trong comment không giả danh code. */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
}

describe('dot-2881 audit route ngoài /api/base (41 = 31 guard + 10 exempt)', () => {
  it('kiểm kê toàn bộ route, không thừa/thiếu/chưa phân loại', () => {
    const routes = listFiles(apiRoot, 'route.ts')
      .map((rel) => rel.replace(/\/route\.ts$/, ''))
      .sort();
    expect(GUARDED).toHaveLength(31);
    expect(Object.keys(EXEMPT)).toHaveLength(10);
    const classified = [...GUARDED, ...Object.keys(EXEMPT)].sort();
    expect(new Set(classified).size).toBe(classified.length);
    expect(routes).toEqual(classified);
  });

  it('mọi handler guard (kể cả HEAD/OPTIONS/export const) chặn ngay sau getOrAdoptSession', () => {
    for (const rel of GUARDED) {
      const src = stripComments(readApp(`src/app/api/${rel}/route.ts`));
      const handlers = src
        .split(
          /export (?:async function|function|const) (?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/,
        )
        .slice(1);
      expect(handlers.length, rel).toBeGreaterThan(0);
      for (const handler of handlers) {
        const adoptAt = handler.indexOf('await getOrAdoptSession(');
        const guardAt = handler.indexOf('mustChangeForbidden(');
        expect(adoptAt, rel).toBeGreaterThanOrEqual(0);
        expect(guardAt, rel).toBeGreaterThan(adoptAt);
        // Giữa guard 401 và mustChange không await/upstream nào khác:
        // đoạn từ sau getOrAdoptSession tới guard không chứa await.
        const between = handler.slice(
          adoptAt + 'await getOrAdoptSession('.length,
          guardAt,
        );
        expect(between, rel).not.toContain('await ');
        const bodyAt = handler.search(
          /await req\.(?:json|text)\(|await params|searchParams/,
        );
        if (bodyAt >= 0) expect(guardAt, rel).toBeLessThan(bodyAt);
      }
    }
  });

  it('exempt không gọi helper; base vẫn export const GET/POST qua dispatch guard dot-2865', () => {
    for (const rel of Object.keys(EXEMPT)) {
      const src = stripComments(readApp(`src/app/api/${rel}/route.ts`));
      expect(src, rel).not.toContain('mustChangeForbidden(');
    }
    const base = readApp('src/app/api/base/route.ts');
    expect(base).toContain('export const GET = baseBffGet;');
    expect(base).toContain('export const POST = baseBffPost;');
    const dispatch = readApp('src/lib/base-bff.ts');
    expect(dispatch).toContain('operatorMustChangePassword(operator)');
    expect(dispatch).toContain("action !== 'User_SubmitPersonalPassword'");
    // legacy-redirect HEAD cũng exempt đúng lý do (không session/dữ liệu).
    expect(readApp('src/app/api/legacy-redirect/route.ts')).toContain(
      'export function HEAD',
    );
  });
});

describe('dot-2881 audit trang + /doi-mat-khau không cụt', () => {
  it('69 page = 66 await requireOperator() + login/forbidden/doi-mat-khau', () => {
    const pages = listFiles(pageRoot, 'page.tsx');
    expect(pages).toHaveLength(69);
    const exemptPages = [
      'doi-mat-khau/page.tsx',
      'forbidden/page.tsx',
      'login/page.tsx',
    ];
    for (const rel of pages) {
      const src = stripComments(readApp(`src/app/${rel}`));
      if (exemptPages.includes(rel)) {
        expect(src, rel).not.toContain('await requireOperator()');
      } else {
        expect(src, rel).toContain('await requireOperator()');
      }
    }
    const guard = readApp('src/lib/require-operator.ts');
    expect(guard).toContain('operatorMustChangePassword(resolution.operator)');
    expect(guard).toContain('redirect(MUST_CHANGE_PASSWORD_PATH)');
  });

  it('trang /doi-mat-khau tự validate session, có đăng xuất + về trang chủ khi không cờ', () => {
    const page = readApp('src/app/doi-mat-khau/page.tsx');
    expect(page).toContain('await getOrAdoptSession(');
    expect(page).toContain("redirect('/login')");
    expect(page).toContain('operatorMustChangePassword(operator)');
    // Đường thoát thật (FAIL-on-base: trước dot-2881 không có).
    expect(page).toContain(
      "import { LogoutButton } from '@/components/LogoutButton';",
    );
    expect(page).toContain('<LogoutButton />');
    // Phiên không cờ vào thẳng trang này phải về được trang chủ;
    // phiên có cờ không hiện link trang chủ (sẽ bị redirect vòng).
    expect(page).toMatch(/\{!mustChangePassword \? \([\s\S]*?href="\//);
  });
});

describe('dot-2881 DDL GO batch + script ZZ dynamic SQL (Msg207)', () => {
  const executableSql = (sql: string) =>
    sql
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');

  it('DDL: GO đứng riêng sau COMMIT, trước verify; batch đầu không SELECT cột mới', () => {
    const ddl = executableSql(readApp('scripts/db/must-change-password-ddl.sql'));
    const commitAt = ddl.indexOf('COMMIT TRANSACTION;');
    const goAt = ddl.search(/^GO\s*$/m);
    const verifyAt = ddl.indexOf('sys.columns');
    const countAt = ddl.indexOf('must_change_rows');
    expect(commitAt).toBeGreaterThanOrEqual(0);
    expect(goAt).toBeGreaterThan(commitAt);
    expect(verifyAt).toBeGreaterThan(goAt);
    expect(countAt).toBeGreaterThan(goAt);
    // Batch đầu chỉ định nghĩa cột (ALTER ... ADD) + guard COL_LENGTH,
    // không đọc giá trị cột chưa chắc tồn tại lúc biên dịch batch.
    const firstBatch = ddl.slice(0, goAt);
    expect(firstBatch).toContain("COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword')");
    expect(firstBatch).toMatch(/ADD MustChangePassword bit NOT NULL/);
    expect(firstBatch).toContain('DEFAULT (0)');
    expect(firstBatch).not.toMatch(/MustChangePassword\s*=\s*1/);
    expect(firstBatch).not.toMatch(/logon\.MustChangePassword/);
    expect(ddl).not.toMatch(/DROP\s+(COLUMN|TABLE)/i);
  });

  it('verify ZZ: câu chạm cột nằm trong sp_executesql sau guard COL_LENGTH, ngoài dynamic không tham chiếu cột', () => {
    const verify = executableSql(
      readApp('scripts/fake-seed/verify-zzfake-must-change.sql'),
    );
    expect(verify).toContain('column_exists');
    expect(verify).toContain('sp_executesql');
    const guardAt = verify.indexOf(
      "IF COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NOT NULL",
    );
    const dynAt = verify.indexOf('sp_executesql');
    expect(guardAt).toBeGreaterThanOrEqual(0);
    expect(dynAt).toBeGreaterThan(guardAt);
    // Bỏ chuỗi dynamic N'...' ('' là escape) rồi phần còn lại của
    // batch không được tham chiếu cột trần (Msg207 khi cột vắng).
    const outsideDynamic = verify.replace(/N'[\s\S]*?'(?=\s*[,;)])/g, "N''");
    expect(outsideDynamic).not.toContain('logon.MustChangePassword');
    expect(outsideDynamic).not.toMatch(/MustChangePassword\s*=\s*1/);
    expect(verify).not.toMatch(/^\s*(UPDATE|INSERT|DELETE)\b/im);
  });

  it('cleanup ZZ: UPDATE chạm cột nằm trong sp_executesql, chỉ dòng ZZFAKE, không DELETE', () => {
    const cleanup = executableSql(
      readApp('scripts/fake-seed/cleanup-zzfake-must-change.sql'),
    );
    expect(cleanup).toContain('sp_executesql');
    const guardAt = cleanup.indexOf(
      "IF COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword') IS NULL",
    );
    const dynAt = cleanup.indexOf('sp_executesql');
    expect(guardAt).toBeGreaterThanOrEqual(0);
    expect(dynAt).toBeGreaterThan(guardAt);
    const outsideDynamic = cleanup.replace(/N'[\s\S]*?'(?=\s*[,;)])/g, "N''");
    expect(outsideDynamic).not.toContain('logon.MustChangePassword');
    expect(outsideDynamic).not.toMatch(/MustChangePassword\s*=\s*[01]/);
    expect(cleanup).toMatch(/MustChangePassword\s*=\s*0/);
    expect(cleanup).not.toMatch(/DELETE\s+FROM/i);
  });
});

describe('dot-2881 middleware + docs không còn residual cũ', () => {
  it('middleware ghi rõ không ép must-change ở edge, exempt giữ nguyên', () => {
    const middleware = readApp('src/middleware.ts');
    expect(middleware).toContain('must-change');
    expect(middleware).toContain('mustChangeForbidden');
    expect(middleware).toContain("pathname === '/login'");
    expect(middleware).toContain("pathname === '/api/health'");
    expect(middleware).toContain("pathname.startsWith('/api/auth/')");
    // Không bịa cookie cờ must-change client tự sửa được ở edge.
    expect(stripComments(middleware)).not.toContain('mustChange');
  });

  it('docs: decisions + authz-matrix cập nhật dot-2878/2881, hết "chưa chặn" làm residual hiện hành', () => {
    const decisions = readApp('docs/decisions-vn-group34.md');
    expect(decisions).toContain('dot-2878');
    expect(decisions).toContain('dot-2881');
    expect(decisions).toContain('31 route');
    const authz = readApp('docs/authz-matrix.md');
    expect(authz).toContain('dot-2878');
    expect(authz).toContain('31 route');
  });
});
