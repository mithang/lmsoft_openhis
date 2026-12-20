import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1646 (residual MRQC chắc chắn, stacked dot-1642 0da650e5d; base
 * V2.2 544f734ca):
 * (0) BẮT BUỘC theo verify dot-1629 FAIL tĩnh: 2 assertion test cũ do
 * dot-1629 tạo sẽ đỏ vitest — dot1584 ghim guard ManageBrowse
 * `!json.ok`/`json.error` nguyên văn (nay `!json?.ok ||
 * !Array.isArray(json.data)`/`json?.error`) và dot1592 ghim
 * setDeptTruncated thiếu `Number.isFinite(body.total) &&` — đã cập
 * nhật ghim literal mới, không nới guard.
 * (1) BFF ghi không khớp kiểm tra bắt buộc/khoảng mà client đã có
 * (dot-289/321) nên gọi thẳng BFF vẫn ghi dữ liệu trống/sai lên gốc:
 * login username toàn khoảng trắng gửi CheckPwd (tính lần sai) và
 * username có khoảng trắng quanh gửi nguyên văn; cai-dat value
 * ''/toàn khoảng trắng ghi Sys_Config; tin-nhan zyys/fknr default ''
 * và zyysgh toàn khoảng trắng gửi tin trống; phe-duyet shbhlist
 * ' '/,, qua min(1) rồi tra khoa + ghi phê duyệt; hang-muc POST
 * Score/Px âm, Id lẻ/âm, czlx=update không Id; cham-diem POST
 * entity=[] báo lưu thành công giả, qxs thiếu/âm/vượt 20, Code/bllx/
 * zyh trống/toàn khoảng trắng. Nay chặn 400 tại BFF trước mọi ghi/
 * CheckPwd, payload hợp lệ giữ nguyên văn (chỉ username được trim
 * như ô nhập, password giữ nguyên).
 * Giữ apiPath/payload hợp lệ/mặc định, không đụng Sfzh policy
 * (parent quyết)/Shell/HO71.
 * DEPENDENCY: merge chuỗi MRQC …1629–1642–1646 và dot-1137 +
 * dot-1242 trước khi lên live; MRQC merge chặn tới khi fix này được
 * verify PASS + Heavy vitest chuỗi MRQC.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const login = read('src/app/api/auth/login/route.ts');
const caiDat = read('src/app/api/qc/cai-dat/route.ts');
const tinNhan = read('src/app/api/qc/tin-nhan/gui/route.ts');
const pheDuyet = read('src/app/api/qc/don-xin/phe-duyet/route.ts');
const hangMuc = read('src/app/api/qc/hang-muc/route.ts');
const chamDiem = read('src/app/api/qc/cham-diem/route.ts');

describe('dot-1646 MRQC residual chắc chắn', () => {
  it('2 assertion cũ dot1584/dot1592 đã ghim literal mới, không nới', () => {
    const dot1584 = read('tests/unit/dot1584-mrqc-empty-residual.test.ts');
    expect(dot1584).toContain('if (!res.ok || !json?.ok || !Array.isArray(json.data))');
    expect(dot1584).toContain('throw new Error(json?.error ?? `Tải dữ liệu thất bại (HTTP ${res.status})`);');
    expect(dot1584).not.toContain('if (!res.ok || !json.ok) throw new Error(json.error');
    const dot1592 = read('tests/unit/dot1592-mrqc-residual.test.ts');
    expect(dot1592).toContain(
      "setDeptTruncated(typeof body.total === \\'number\\' && Number.isFinite(body.total) && body.total > body.data.length);", // dot-1993: file dot1592 chứa literal đã escape \\'
    );
    // Literal nguồn thật khớp assertion mới.
    expect(read('src/components/ManageBrowse.tsx')).toContain(
      'if (!res.ok || !json?.ok || !Array.isArray(json.data))',
    );
    expect(read('src/app/nguoi-dung/UsersClient.tsx')).toContain(
      "setDeptTruncated(typeof body.total === 'number' && Number.isFinite(body.total) && body.total > body.data.length);",
    );
  });

  it('login/cai-dat/tin-nhan: trường bắt buộc toàn khoảng trắng là 400 tại BFF', () => {
    expect(login).toContain('username: z.string().trim().min(1), password: z.string().min(1)');
    expect(caiDat).toContain('value: z.string().max(4000).refine((v) => v.trim().length > 0),');
    expect(tinNhan).toContain("zyys: z.string().default('').refine((v) => v.trim().length > 0),");
    expect(tinNhan).toContain("fknr: z.string().default('').refine((v) => v.trim().length > 0),");
    expect(tinNhan).toContain('zyysgh: z.string().trim().refine((v) => v.length > 0),'); // dot-1847 trim mã người nhận
    const nonBlank = (v: string) => v.trim().length > 0;
    expect(nonBlank('')).toBe(false);
    expect(nonBlank('   ')).toBe(false);
    expect(nonBlank(' BS ')).toBe(true);
  });

  it('phe-duyet: shbhlist không có mã đơn nào là 400, chuỗi hợp lệ giữ nguyên', () => {
    // dot-1681: chuẩn đoạn chặt hơn (mọi đoạn không rỗng/không đệm/
    // không trùng) thay vị từ some() cũ — không nới guard.
    expect(pheDuyet).toContain('ids.every((id) => id.length > 0 && id === id.trim())');
    expect(pheDuyet).toContain('new Set(ids).size === ids.length');
    const hasId = (v: string) => {
      const ids = v.split(',');
      return ids.every((id) => id.length > 0 && id === id.trim()) && new Set(ids).size === ids.length;
    };
    expect(hasId('')).toBe(false);
    expect(hasId(' ')).toBe(false);
    expect(hasId(',,')).toBe(false);
    expect(hasId('DON-001,,DON-002')).toBe(false);
    expect(hasId('DON-001,DON-001')).toBe(false);
    expect(hasId('DON-001,DON-002')).toBe(true);
  });

  it('hang-muc POST: Score/Px không âm, Id integer > 0, update phải có Id', () => {
    // dot-1681: Id/Px thêm miền an toàn + Px nguyên — chặt hơn.
    expect(hangMuc).toContain('Id: z.number().int().positive().refine(Number.isSafeInteger).nullable().optional(),');
    expect(hangMuc).toContain('Score: z.number().finite().min(0),');
    expect(hangMuc).toContain('Px: z.number().int().min(0).refine(Number.isSafeInteger).nullable().optional(),');
    // dot-1688: literal cũ có dấu ';' cuối đã stale từ dot-1659 (thêm
    // refine insert/BlmbId) — khóa cả ba refine, chặt hơn, không nới.
    // dot-1709 (fix-forward verify dot-1695): item thêm .strict() ở
    // dot-1695 nên literal thành }).strict().refine — khóa luôn strict.
    expect(hangMuc).toContain(
      "}).strict().refine((item) => item.czlx !== 'update' || (item.Id !== null && item.Id !== undefined))",
    );
    expect(hangMuc).toContain(
      ".refine((item) => item.czlx !== 'insert' || item.Id === null || item.Id === undefined)", // dot-1804 thêm refine trần miền gốc sau đó, bỏ ';' cuối stale (dot-1993)
    );
  });

  it('cham-diem POST: entity không rỗng, qxs 0..20, Code/bllx/zyh không trống', () => {
    expect(chamDiem).toContain(').min(1),');
    expect(chamDiem).toContain('qxs: z.number().int().min(0).max(20),'); // dot-1668 int, dot-1681 sua literal cu
    expect(chamDiem).toContain('Code: z.string().trim().refine((v) => v.length > 0),'); // dot-1840 trim Code
    expect(chamDiem).toContain('bllx: z.string().trim().refine((v) => v.length > 0),'); // dot-1827 trim ma dich ghi
    expect(chamDiem).toContain('zyh: z.string().trim().refine((v) => v.length > 0),'); // dot-1827
    expect(chamDiem).not.toContain('qxs: z.number().nullable().optional(),');
  });
});
