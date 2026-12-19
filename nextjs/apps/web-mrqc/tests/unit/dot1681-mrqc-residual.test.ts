import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasInvalidQueryParams } from '@/lib/query-param';

/**
 * dot-1681 MRQC residual (stacked dot-1676):
 * A. Query khóa trùng/lạ: sp.get lấy giá trị đầu (nguoi-dung
 *    Object.fromEntries lấy giá trị cuối), khóa gõ sai bị bỏ qua rồi
 *    rơi mặc định như đã lọc đúng; DELETE ?id=9&id=100 xóa hạng mục 9.
 * B. Param loại trừ bị bỏ qua im lặng: cham-diem tyzkxm=1 kèm zyh /
 *    keyword ở nhánh bảng chấm; hang-muc GET id kèm blmbId.
 * C. hang-muc POST Id JSON vượt miền an toàn parse thành dòng kề
 *    (update nhầm), Px thứ tự hiển thị 1.5 qua finite>=0 (ô step=1).
 * D. phe-duyet shbhlist 'A,,B'/' A '/'A,A' qua vị từ some() cũ, gửi
 *    nguyên văn hai hệ thống / phê duyệt trùng.
 * E. cai-dat GET keyword >200 bị slice cắt cụt im lặng thành từ khóa
 *    khác; nhan-vien dutyCode toàn khoảng trắng gửi như mã thật thay
 *    vì '' = tất cả theo nhãn client.
 * Không đổi apiPath/payload hợp lệ/mặc định khi vắng param; không đụng
 * Sfzh policy, mặc định yzlx cq, ManageBrowse wording, drug-usage
 * page/rows/yplx (quyết định dot-1629).
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1681 A: query trùng/lạ là 400 ở mọi route có param', () => {
  const routes: [string, string][] = [
    ['app/api/nguoi-dung/route.ts', "['keyword', 'offset', 'limit', 'sort', 'order', 'departmentCode']"],
    ['app/api/qc/benh-nhan-trung-tam/route.ts', "['brbz', 'ksrq', 'jsrq', 'srz']"],
    ['app/api/qc/patients/route.ts', "['brbz', 'ksrq', 'jsrq', 'srz']"],
    ['app/api/qc/can-lam-sang/route.ts', "['jzh', 'ksrq', 'jsrq', 'reportType', 'mzzybz']"],
    ['app/api/qc/cay-benh-an/route.ts', "['zyh']"],
    ['app/api/qc/chan-doan/route.ts', "['zyh']"],
    ['app/api/qc/cham-diem/route.ts', "['bllx', 'zyh', 'keyword', 'tyzkxm']"],
    ['app/api/qc/don-xin/route.ts', "['applyStutas', 'ksrq', 'jsrq', 'page', 'rows']"],
    ['app/api/qc/hang-muc/route.ts', "['id', 'blmbId']"],
    ['app/api/qc/nhan-vien/route.ts', "['dutyCode', 'keyword']"],
    ['app/api/qc/nhom-drg/route.ts', "['zyh', 'batch']"],
    ['app/api/qc/thong-bao/da-gui/route.ts', "['status', 'ksrq', 'jsrq', 'dcl']"],
    ['app/api/qc/y-lenh/route.ts', "['zyh', 'yzlx']"],
    ['app/api/qc/cai-dat/route.ts', "['keyword']"],
  ];

  it('mỗi route khóa allowlist đúng schema/client của nó', () => {
    for (const [path, allowed] of routes) {
      expect(read(path), path).toContain(`hasInvalidQueryParams(sp, ${allowed})`);
    }
    // DELETE hang-muc chỉ nhận id.
    expect(read('app/api/qc/hang-muc/route.ts')).toContain("hasInvalidQueryParams(sp, ['id'])");
    // drug-usage không đụng (quyết định dot-1629).
    expect(read('app/api/drug-usage/route.ts')).not.toContain('hasInvalidQueryParams');
  });

  it('hành vi thật: trùng/lạ chặn, đúng khóa/vắng qua', () => {
    const allowed = ['brbz', 'ksrq', 'jsrq', 'srz'];
    expect(hasInvalidQueryParams(new URLSearchParams(''), allowed)).toBe(false);
    expect(hasInvalidQueryParams(new URLSearchParams('brbz=1&srz=01000'), allowed)).toBe(false);
    expect(hasInvalidQueryParams(new URLSearchParams('brbz=1&brbz=3'), allowed)).toBe(true);
    expect(hasInvalidQueryParams(new URLSearchParams('brbzz=2'), allowed)).toBe(true);
    expect(hasInvalidQueryParams(new URLSearchParams('organizeId=x'), allowed)).toBe(true);
    expect(hasInvalidQueryParams(new URLSearchParams('id=9&id=100'), ['id'])).toBe(true);
  });
});

describe('dot-1681 B: param loại trừ không bị bỏ qua im lặng', () => {
  it('cham-diem tyzkxm/zyh và keyword/bảng chấm', () => {
    const route = read('app/api/qc/cham-diem/route.ts');
    expect(route).toContain(
      "if ((tyzkxm === '1' && sp.get('zyh') !== null) || (tyzkxm === null && sp.get('keyword') !== null)) {",
    );
  });

  it('hang-muc GET id kèm blmbId', () => {
    const route = read('app/api/qc/hang-muc/route.ts');
    expect(route).toContain("if (sp.get('id') !== null && sp.get('blmbId') !== null) {");
  });
});

describe('dot-1681 C: hang-muc POST Id miền an toàn + Px nguyên', () => {
  it('schema + client chặn Px lẻ', () => {
    const route = read('app/api/qc/hang-muc/route.ts');
    expect(route).toContain(
      'Id: z.number().int().positive().refine(Number.isSafeInteger).nullable().optional(),',
    );
    expect(route).toContain(
      'Px: z.number().int().min(0).refine(Number.isSafeInteger).nullable().optional(),',
    );
    expect(route).not.toContain('Px: z.number().finite()');
    const client = read('components/HangMucClient.tsx');
    expect(client).toContain('!Number.isSafeInteger(Number(form.Px))');
    expect(client).toContain("setError('Trường Thứ tự hiển thị phải là số nguyên không âm')");
    // Mirror vị từ: Id parse từ JSON vượt miền an toàn, Px lẻ.
    expect(Number.isSafeInteger(JSON.parse('9007199254740993'))).toBe(false);
    expect(Number.isSafeInteger(9)).toBe(true);
    expect(Number.isSafeInteger(1.5)).toBe(false);
    expect(Number.isSafeInteger(0)).toBe(true);
  });
});

describe('dot-1681 D: shbhlist chuẩn đoạn, không trùng', () => {
  it('vị từ mirror khớp route', () => {
    const route = read('app/api/qc/don-xin/phe-duyet/route.ts');
    expect(route).toContain('ids.every((id) => id.length > 0 && id === id.trim())');
    expect(route).toContain('new Set(ids).size === ids.length');
    const ok = (v: string) => {
      const ids = v.split(',');
      return ids.every((id) => id.length > 0 && id === id.trim()) && new Set(ids).size === ids.length;
    };
    expect(ok('DON-001,DON-002')).toBe(true);
    expect(ok('DON-001')).toBe(true);
    expect(ok('')).toBe(false);
    expect(ok('DON-001,,DON-002')).toBe(false);
    expect(ok(' DON-001')).toBe(false);
    expect(ok('DON-001,DON-001')).toBe(false);
  });
});

describe('dot-1681 E: cai-dat keyword không cắt cụt, nhan-vien trim', () => {
  it('cai-dat >200 là 400, bỏ slice', () => {
    const route = read('app/api/qc/cai-dat/route.ts');
    expect(route).toContain('if (keyword.length > 200) {');
    expect(route).toContain("error: 'Từ khóa tìm kiếm quá dài'");
    expect(route).not.toContain('.slice(0, 200)');
  });

  it('nhan-vien trim dutyCode/keyword + chặn quá dài', () => {
    const route = read('app/api/qc/nhan-vien/route.ts');
    expect(route).toContain("const dutyCode = (sp.get('dutyCode') ?? '').trim();");
    expect(route).toContain("const keyword = (sp.get('keyword') ?? '').trim();");
    expect(route).toContain('if (dutyCode.length > 200 || keyword.length > 200) {');
  });
});
