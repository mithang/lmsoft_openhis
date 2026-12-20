import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { areaOptionsFromAreas, type PatiArea } from '@/lib/ward-bed';
import { workspaceCellArg } from '@/lib/text-normalize';

/**
 * dot-1958 CIS residual (stacked dot-1951 a75bca2f7, base V2.2
 * 544f734ca; verify dot-1951 xuất hiện trước commit, CONDITIONAL
 * fix-forward 1 needle test dot1951 đã sửa trong đợt này): (1) CatalogClient + UserDetailClient lỗi
 * tải không có onRetry như UsersClient — phải tải lại cả trang;
 * nay reloadNonce chạy lại effect, guard cancelled giữ nguyên.
 * (2) WardBed dropdown khu: mã đệm ' K1 '/'K1' thành 2 option cùng
 * value, nhiều khu không mã thành nhiều option '—' disabled; nay
 * areaOptionsFromAreas dedupe mã trim + nâng tên thật (thẻ khu/đếm
 * vẫn mọi dòng). (3) LogoutButton guard chỉ state busy: 2 click
 * trước render lại cùng busy=false POST đăng xuất 2 lần; nay ref
 * khóa ngay như CisWriteForm/LoginForm, mở lại khi lỗi. Không nới
 * allowlist74, không chạm slug-map/Code/Gender/DRG/LisPacs yjbz/
 * KcApply/sett-query/menu numeric.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

const area = (bqCode: unknown, bqmc: unknown): PatiArea =>
  ({ bqId: null, bqCode, bqmc, organizeId: null, py: null, zt: null }) as PatiArea;

describe('dot-1958 areaOptionsFromAreas dedupe/đệm', () => {
  it('mã đệm trùng value gộp một, dòng sau có tên thật nâng nhãn', () => {
    expect(
      areaOptionsFromAreas([
        area(' K1 ', '   '),
        area('K1', ' Khu Nội '),
        area('K2', 'Khu Ngoại'),
        area(' K2', 'Khu Ngoại 2'),
      ]),
    ).toEqual([
      { code: 'K1', label: 'Khu Nội (K1)', disabled: false },
      { code: 'K2', label: 'Khu Ngoại (K2)', disabled: false },
    ]);
  });

  it('nhiều khu không mã chỉ một option disabled, tên thật đến sau nâng nhãn', () => {
    expect(
      areaOptionsFromAreas([
        area(null, null),
        area('   ', 'Khu Không Mã'),
        area('', ''),
      ]),
    ).toEqual([{ code: '', label: 'Khu Không Mã', disabled: true }]);
  });

  it('không gộp hoa/thường (lọc client phân biệt), mã số 0 giữ', () => {
    expect(
      areaOptionsFromAreas([area('k1', 'Khu thường'), area('K1', 'Khu hoa'), area(0, '')]),
    ).toEqual([
      { code: 'k1', label: 'Khu thường (k1)', disabled: false },
      { code: 'K1', label: 'Khu hoa (K1)', disabled: false },
      { code: '0', label: '0', disabled: false },
    ]);
  });

  it('client dùng options đã dedupe, thẻ khu vẫn map mọi areas', () => {
    const client = src('components/WardBedClient.tsx');
    expect(client).toContain('areaOptionsFromAreas(areas).map((o, oi)');
    expect(client).toContain('grouped.map(({ area, relations: depts }, areaIndex)');
    expect(client).not.toContain('{areas.map((a, ai) => (');
  });
});

describe('dot-1958 retry lỗi tải Catalog/UserDetail', () => {
  it('CatalogClient: onRetry tăng nonce, effect phụ thuộc nonce + cancelled giữ', () => {
    const s = src('components/CatalogClient.tsx');
    expect(s).toContain('const [reloadNonce, setReloadNonce] = useState(0);');
    expect(s).toContain('}, [slug, reloadNonce]);');
    expect(s).toContain('onRetry={() => setReloadNonce((n) => n + 1)}');
    expect(s).toContain('let cancelled = false;');
  });

  it('UserDetailClient: onRetry tăng nonce, effect phụ thuộc nonce + cancelled giữ', () => {
    const s = src('app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(s).toContain('const [reloadNonce, setReloadNonce] = useState(0);');
    expect(s).toContain('}, [account, reloadNonce]);');
    expect(s).toContain('onRetry={() => setReloadNonce((n) => n + 1)}');
    expect(s).toContain('let cancelled = false;');
  });
});

describe('dot-1958 LogoutButton ref-guard chống POST trùng', () => {
  it('khóa ref trước await, mở lại trong catch, không guard state-only', () => {
    const s = src('components/LogoutButton.tsx');
    expect(s).toContain('const submittingRef = useRef(false);');
    expect(s).toContain('if (submittingRef.current) return;');
    expect(s).toContain('submittingRef.current = true;');
    expect(s).toContain('submittingRef.current = false;');
    expect(s).not.toContain('if (busy) return;');
    // Thứ tự: khóa ref trước fetch đăng xuất.
    expect(s.indexOf('submittingRef.current = true;')).toBeLessThan(
      s.indexOf("fetch('/api/auth/logout'"),
    );
  });
});

describe('dot-1958 không nới allowlist74/slug-map', () => {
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
