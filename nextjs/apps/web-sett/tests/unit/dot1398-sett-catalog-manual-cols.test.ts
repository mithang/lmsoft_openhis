import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { settCatalogColumns } from '@/lib/sett-catalog-columns';

/**
 * dot-1398 (xếp chồng dot-1386): residual dot-1331 — catalog nhập tay loại
 * khác mặc định thì cột tĩnh lệch field thật. Đối chiếu ParityService:
 * YbCatalogue allowlist rybl21 (SQL tường minh prm_.../jylsh/jyyzm) /
 * dic_sfdl (select *, dlmc/ybmc đã chứng minh dot-1331) / zdinfo+dic_jx
 * (select *, schema ngoài repo -> cột động denylist); CatalogList mọi
 * nhánh alias code/name + cột phụ theo loại, loại lạ/rỗng -> department
 * code/name/py. Không đổi payload/filter, chỉ cột hiển thị theo loại đã
 * gửi; cột vắng key thật bị bỏ (không cột trống), khớp case-insensitive.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const keys = (kind: 'yb' | 'system', cat: string, rows: Record<string, unknown>[]) =>
  settCatalogColumns(kind, cat, rows).map((c) => c.key);

describe('dot-1398 Sett catalog nhập tay cột khớp loại', () => {
  it('yb: rybl21/dic_sfdl cột tường minh đúng nhãn, chuẩn hóa case/space/rỗng như backend', () => {
    const rybl = [{ prm_ykc010: '1', prm_akc190: 'x', prm_aac001: 'p', prm_aac003: 'A', prm_aac002: 'id', prm_akc021: 'h', prm_akc023: 'd', jylsh: 'j', jyyzm: 'secret-code' }];
    expect(settCatalogColumns('yb', 'rybl21', rybl)).toEqual([
      { key: 'prm_ykc010', label: 'Mã đăng ký' },
      { key: 'prm_aac003', label: 'Họ tên' },
      { key: 'jylsh', label: 'Số giao dịch' },
    ]);
    // gõ tay ở trang mặc định dic_sfdl + hoa/khoảng trắng: backend Trim+hạ thường
    expect(keys('yb', ' RYBL21 ', rybl)).toEqual(['prm_ykc010', 'prm_aac003', 'jylsh']);
    expect(keys('yb', '', rybl)).toEqual(['prm_ykc010', 'prm_aac003', 'jylsh']); // rỗng -> rybl21
    expect(settCatalogColumns('yb', 'dic_sfdl', [{ dlmc: 'Phí giường', ybmc: 'BHYT' }])).toEqual([
      { key: 'dlmc', label: 'Loại phí' },
      { key: 'ybmc', label: 'Tên BHYT' },
    ]);
    // select * giữ case cột DB: khớp case-insensitive, dùng key thật
    expect(keys('yb', 'dic_sfdl', [{ DLMC: 'x', YBMC: 'y' }])).toEqual(['DLMC', 'YBMC']);
    // cột vắng key thật bị bỏ, không cột trống
    expect(keys('yb', 'dic_sfdl', [{ dlmc: 'x' }])).toEqual(['dlmc']);
  });

  it('yb: zdinfo/dic_jx schema chưa chắc -> cột động key thật qua denylist + cấm phụ', () => {
    const rows = [{ label: 'Chẩn đoán', code: 'A01', OrganizeId: 'org', sfzh: 'cccd', jyyzm: 'yc', prm_aac002: 'id', token: 't' }];
    expect(keys('yb', 'zdinfo', rows)).toEqual(['label', 'code']);
    expect(keys('yb', 'dic_jx', [{ jxmc: 'Dạng bào chế', Id: 1, CreatorCode: 'admin' }])).toEqual(['jxmc']);
    // loại ngoài allowlist backend Fail (không row) -> không bịa cột tĩnh
    expect(settCatalogColumns('yb', 'khong-co', [])).toEqual([]);
    // cột tường minh vắng hết -> động denylist, vẫn cấm định danh/mã xác thực
    expect(keys('yb', 'rybl21', [{ prm_aac001: 'p', jyyzm: 'yc', khac: 'v' }])).toEqual(['khac']);
  });

  it('system: cột phụ đúng alias SQL từng loại, loại lạ/rỗng -> department', () => {
    expect(keys('system', 'duty', [{ code: '1', name: 'BS', Description: 'mô tả' }]))
      .toEqual(['code', 'name', 'Description']); // không còn py trống như cột tĩnh department
    expect(keys('system', 'chargeitem', [{ code: '1', name: 'XQ', sfdlCode: 'dl', dw: 'lần', dj: 10, py: 'xq' }]))
      .toEqual(['code', 'name', 'sfdlCode', 'dw', 'dj', 'py']);
    expect(keys('system', 'staff', [{ code: 'nv1', name: 'A', DepartmentCode: 'k1' }]))
      .toEqual(['code', 'name', 'DepartmentCode']);
    expect(keys('system', 'failedcode', [{ code: 'E1', name: 'lỗi' }])).toEqual(['code', 'name']);
    expect(keys('system', 'sfdlbase', [{ code: 'dl', name: 'Phí', py: 'p', mzzybz: '1' }]))
      .toEqual(['code', 'name', 'py', 'mzzybz']);
    expect(keys('system', 'xjzffs', [{ code: '1', name: 'TM', xjzffs: '?' }])).toEqual(['code', 'name']);
    const dept = [{ code: 'k1', name: 'Khoa', py: 'k' }];
    expect(keys('system', 'department', dept)).toEqual(['code', 'name', 'py']);
    expect(keys('system', 'loai-la', dept)).toEqual(['code', 'name', 'py']); // backend default department
    expect(keys('system', '', dept)).toEqual(['code', 'name', 'py']);
    expect(keys('system', ' BRXZ ', dept)).toEqual(['code', 'name', 'py']);
  });

  it('panel + trang opt-in đúng section catalog, payload/filter không đổi', () => {
    const panel = read('src/components/SettParityPanel.tsx');
    expect(panel).toContain('catalogColumns?: SettCatalogKind');
    expect(panel).toContain('settCatalogColumns(section.catalogColumns, String(submitted?.catalog ?? \'\'), rows ?? [])');
    expect(panel).toContain('setSubmitted(params)');
    expect(panel).toContain('await run(values)'); // gửi nguyên values như cũ
    expect(read('src/app/bao-hiem-y-te/page.tsx')).toContain("catalogColumns: 'yb'");
    expect(read('src/app/dang-ky-giu-cho/page.tsx')).toContain("catalogColumns: 'yb'");
    const heThong = read('src/app/he-thong/page.tsx');
    expect(heThong.match(/catalogColumns: 'system'/g)).toHaveLength(4);
    // section ghi/xóa catalog không opt-in (cột kết quả tĩnh giữ nguyên)
    expect(heThong).not.toContain("SystemManage_SubmitCatalog', autoLoad");
  });
});
