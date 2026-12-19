import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { YZZT_LABELS, yzztLabel } from '@/lib/manage-api';
import { BLOCKED_INTEGRATIONS, blockKindExplainer } from '@/lib/blocked';
import { ROUNDING_LIMITS } from '@/lib/rounding-list';

/**
 * dot-1476 — nhãn thô/tiếng Anh/vendor còn lại trong UI hiển thị web-cis.
 * Đối chiếu gốc .NET CIS: EnumYzzt (EnumDBzy.cs) mã 3 = "DC" nhưng
 * formatter AdviceList/ZyyzQueryAdviceList/MedicalorderQuery.cshtml
 * không hiện "DC" ở cột trạng thái (có giờ thực hiện → "Thực hiện",
 * chưa có → "Duyệt"; mã 4 dài hạn "Dừng", tạm thời "Hủy bỏ");
 * Advicedc rút lại lệnh dừng/hủy, khôi phục Duyệt/Thực hiện.
 * Tên dịch vụ nội bộ (Sett.API/BaseAPI/Report Server), tên method
 * (SaveYy/CancelYy/SubmitForm/…), tên hãng tham chiếu thiết kế và
 * header "Mã PY" đổi sang diễn đạt nghiệp vụ tiếng Việt; mã quyết
 * F-API-01 giữ nguyên (mã quyết định đang chờ, không phải nhãn vendor),
 * code/enum/field key/payload không đổi.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

/** Bỏ comment khối/dòng để chỉ quét chuỗi người dùng thấy. */
function displayed(rel: string): string {
  return read(rel)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((l) => !/^\s*\/\//.test(l))
    .join('\n');
}

function walk(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir)).flatMap((name) => {
    const rel = join(dir, name);
    return statSync(join(process.cwd(), rel)).isDirectory() ? walk(rel) : [rel];
  });
}

const RAW =
  /Sett\.API|BaseAPI|Report Server|Epic|Athenahealth|SaveYy|CancelYy|InspectionCategory|SubmitForm|WardMaintenance|BedLevelCharge|BedNo|\bOrgList\b|Mã PY/;

describe('dot-1476 CIS nhãn thô/tiếng Anh/vendor', () => {
  it('yzzt mã 3 không hiện thô DC: nhãn lọc + ô bảng đúng formatter gốc', () => {
    expect(YZZT_LABELS[3]).toBe('Đã lệnh dừng/hủy');
    expect(yzztLabel(3)).toBe('Đã lệnh dừng/hủy');
    expect(yzztLabel(3, { Yzlb: 'Dài hạn', Zxsj: '2026-12-19 08:00:00' })).toBe('Thực hiện');
    expect(yzztLabel(3, { Yzlb: 'Dài hạn', Zxsj: null })).toBe('Duyệt');
    expect(yzztLabel(3, { Yzlb: 'Tạm thời', Zxsj: '' })).toBe('Duyệt');
    // mã khác giữ nguyên; mã 4 phân biệt dài hạn/tạm thời như gốc
    expect(yzztLabel(0, { Yzlb: 'Dài hạn', Zxsj: null })).toBe('Chờ duyệt');
    expect(yzztLabel(4, { Yzlb: 'Dài hạn', Zxsj: null })).toBe('Dừng');
    expect(yzztLabel(4, { Yzlb: 'Tạm thời', Zxsj: null })).toBe('Hủy bỏ');
    expect(yzztLabel(4)).toBe('Dừng');
    expect(yzztLabel(9, { Yzlb: 'Dài hạn', Zxsj: null })).toBe('Không rõ (9)');
    // 2 bảng y lệnh truyền ngữ cảnh dòng
    expect(read('src/components/DoctorAdviceSearch.tsx')).toContain('yzztLabel(r.Yzzt, r)');
    expect(read('src/components/PatientRecord360Search.tsx')).toContain('yzztLabel(r.Yzzt, r)');
  });

  it('chuỗi hiển thị app/components không còn tên dịch vụ/method/vendor thô (trừ Shell)', () => {
    const files = [...walk('src/app'), ...walk('src/components')].filter(
      (f) => f.endsWith('.tsx') && !f.endsWith('Shell.tsx') && !f.includes('/api/'),
    );
    expect(files.length).toBeGreaterThan(30);
    for (const f of files) {
      expect(displayed(f), f).not.toMatch(RAW);
    }
  });

  it('nhãn chặn/ghi chú/lỗi viện phí diễn đạt nghiệp vụ, giữ mã quyết F-API-01', () => {
    const texts = [
      ...BLOCKED_INTEGRATIONS.flatMap((b) => [b.name, b.endpoint, b.unlock]),
      blockKindExplainer('BLOCKED-JWT'),
      ...ROUNDING_LIMITS,
    ].join('\n');
    expect(texts).not.toMatch(RAW);
    expect(texts).not.toMatch(/mã cw\b/);
    expect(texts).toContain('hệ thống viện phí');
    expect(texts).toContain('F-API-01');
    const sett = displayed('src/lib/settapi.ts');
    expect(sett).not.toMatch(/Sett\.API/);
    expect(sett).toContain('Không kết nối được hệ thống viện phí');
    expect(sett).not.toContain('ở ${path}');
  });

  it('header mã vần nhất quán, không đổi field key py', () => {
    const dict = read('src/components/DrugUsageDictionary.tsx');
    expect(dict).toContain("key: 'py', header: 'Mã vần'");
    expect(dict).not.toContain('Mã PY');
  });
});
