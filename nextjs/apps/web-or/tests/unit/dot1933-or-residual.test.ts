import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1933 OR residual (stacked dot-1923 71f694b7e, base V2.2
 * 544f734ca). Rà header/query/env/đệm trắng/race/identity/loading/
 * dedupe/sắp xếp còn lại: env/query/header đã sạch qua các dot trước
 * (env trim, splitYfCodes dedupe, NEXT_PUBLIC_SSO_URL helper, guard
 * '/' SSO, secureCookieAttr, resolveAdoptNextPath, x-login-next
 * dot-1923); race seq đã có ở GridPanel/ChargeItemSearch/
 * DrugUsageDictionary, cancelled ở UserDetail/RealMenu/catalog.
 * Residual thật ở phân trang dùng bộ lọc CHƯA áp dụng: GridPanel
 * (OrParity, dùng khắp catalog/lịch mổ) nút Trang trước/sau/Tải lại
 * gọi load(values, ...) với `values` là ô nhập đang gõ dở, và
 * ChargeItemSearch gotoPage gọi load(keyword.trim(), p) tương tự —
 * sửa filter/từ khóa chưa bấm Tìm rồi bấm Trang sau là nhảy thẳng
 * trang 2 của bộ lọc mới (bỏ qua trang 1, total/trang lệch giữa
 * chừng), trong khi UsersClient/StaffClient/DrugUsageDictionary đã
 * tách appliedKeyword/appliedQ đúng mẫu. Fix: GridPanel giữ
 * appliedValues (chỉ load đầu/submit Tìm cập nhật qua load()),
 * phân trang/Tải lại dùng appliedValues; ChargeItemSearch giữ
 * appliedKeyword (submit Tìm cập nhật), gotoPage dùng
 * appliedKeyword. Payload/key/endpoint/trim dot-1805 nguyên; không
 * chạm Shell.tsx/HO71/users.ts/or-api.ts/session.ts, Lưu mẫu
 * phí/BedCode, svcOrganizeId fallback, foldText trùng; không probe
 * GetNewFieldUniqueValueDB.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1933 OR residual', () => {
  it('GridPanel phân trang/Tải lại dùng appliedValues, không dùng values đang gõ dở', () => {
    const parity = read('src/components/OrParity.tsx');
    expect(parity).toContain(
      'const [appliedValues, setAppliedValues] = useState<Record<string, string>>(() => initialValues(filters));',
    );
    // Chỉ load() (load đầu + submit Tìm + phân trang với applied) cập nhật.
    expect(parity).toContain('setAppliedValues(vals);');
    expect(parity).toContain('onClick={() => void load(appliedValues, page - 1)}');
    expect(parity).toContain('onClick={() => void load(appliedValues, page + 1)}');
    expect(parity).toContain('onClick={() => void load(appliedValues, page)}');
    // Đường cũ dùng ô nhập chưa áp dụng phải hết.
    expect(parity).not.toContain('void load(values, page - 1)');
    expect(parity).not.toContain('void load(values, page + 1)');
    expect(parity).not.toContain('void load(values, page)');
    // Submit Tìm vẫn load values hiện tại trang 1 + trim dot-1805 nguyên.
    expect(parity).toContain('void load(values, 1);');
    expect(parity).toContain('const cleanVals = trimmedFieldValues(vals);');
  });

  it('ChargeItemSearch gotoPage dùng appliedKeyword, submit Tìm mới cập nhật', () => {
    const search = read('src/components/ChargeItemSearch.tsx');
    expect(search).toContain("const [appliedKeyword, setAppliedKeyword] = useState('');");
    expect(search).toContain('const kw = keyword.trim();');
    expect(search).toContain('setAppliedKeyword(kw);');
    expect(search).toContain('void load(kw, 1);');
    expect(search).toContain('void load(appliedKeyword, p);');
    // Đường cũ phân trang theo từ khóa đang gõ dở phải hết.
    expect(search).not.toContain('void load(keyword.trim(), p);');
    expect(search).not.toContain('void load(keyword.trim(), 1);');
    // Endpoint/query nguyên.
    expect(search).toContain('`/api/mau-phi?keyword=${encodeURIComponent(kw)}&page=${p}&pageSize=20`');
  });
});
