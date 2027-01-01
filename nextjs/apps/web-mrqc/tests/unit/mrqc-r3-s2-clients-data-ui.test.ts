import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APPLY_STATUS_ENUM, APPLY_TYPE_ENUM, applyStatusLabel, applyTypeLabel } from '@/lib/clients-data';

/**
 * mrqc vòng 3 S2 (UI, chỉ components): nối nguồn enum ClientsData
 * typed vòng 2 (lib/clients-data) vào UI đơn xin.
 * Khuyết thật trước sửa: DonXinClient viết cứng nhãn trạng thái
 * 0/1 ở tab lọc + cột Trạng thái, thiếu th=2 "Trả lại" (dòng
 * ApplyStatus=2 hiện số thô "2"), không hiện loại đơn theo
 * ApplyTypeEnum, thông báo thành công còn nền teal (lệch mẫu 3
 * một xanh #003087/trắng). itemDetails chưa có API (kiểm kê vòng
 * 1 mục 38 PARTIAL) nên UI phải nói rõ chưa có nguồn dữ liệu,
 * không bịa chi tiết hạng mục.
 */
const donXin = readFileSync(join(process.cwd(), 'src/components/DonXinClient.tsx'), 'utf8');

describe('mrqc r3 s2 — ClientsData enum vào UI đơn xin', () => {
  it('nguồn enum vòng 2 đủ nhãn, gồm Trả lại', () => {
    expect(APPLY_STATUS_ENUM.map((i) => i.Desc)).toEqual(['Chưa phê duyệt', 'Đã phê duyệt', 'Trả lại']);
    expect(APPLY_TYPE_ENUM.map((i) => i.Desc)).toEqual(['Hồ sơ mới', 'Sửa hồ sơ']);
    expect(applyStatusLabel(2)).toBe('Trả lại');
    expect(applyTypeLabel(0)).toBe('Hồ sơ mới');
  });

  it('DonXinClient dùng lib/clients-data, không viết cứng nhãn trạng thái/loại đơn', () => {
    expect(donXin).toContain("from '@/lib/clients-data'");
    expect(donXin).toContain('APPLY_STATUS_ENUM');
    expect(donXin).toContain('applyStatusLabel(r.ApplyStatus)');
    expect(donXin).toContain('applyTypeLabel(r.ApplyType)');
    expect(donXin).not.toContain("'Chưa phê duyệt'");
    expect(donXin).not.toContain("'Đã phê duyệt'");
    expect(donXin).not.toContain("'Hồ sơ mới'");
    expect(donXin).not.toContain("'Sửa hồ sơ'");
  });

  it('tab lọc suy từ enum nhưng chỉ giá trị BFF nhận (rỗng/0/1), chú giải đủ cả Trả lại', () => {
    // BFF /api/qc/don-xin chỉ nhận applyStutas ''/0/1 (radio gốc);
    // tab "2" sẽ bị từ chối nên không dựng tab lọc giả, nhưng nhãn
    // Trả lại vẫn hiện ở cột Trạng thái + chú giải danh mục.
    expect(donXin).toMatch(/APPLY_STATUS_ENUM\.filter\(\(item\) => item\.Value === 0 \|\| item\.Value === 1\)/);
    expect(donXin).toContain('APPLY_STATUS_ENUM.map');
    expect(donXin).toContain('APPLY_TYPE_ENUM.map');
  });

  it('cột Loại đơn + Trạng thái, giá trị lạ/vắng không gán nhãn giả', () => {
    expect(donXin).toContain("header: 'Loại đơn'");
    expect(donXin).toContain("header: 'Trạng thái'");
    expect(donXin).toContain('applyStatusLabel(r.ApplyStatus) ?? fmt(r.ApplyStatus)');
    expect(donXin).toContain('applyTypeLabel(r.ApplyType) ?? fmt(r.ApplyType)');
  });

  it('itemDetails có nguồn thật từ vòng 18: tải từ máy chủ, lỗi hiện riêng, không bịa dữ liệu', () => {
    expect(donXin).toContain('itemDetails');
    expect(donXin).toContain("fetch('/api/qc/clients-data')");
    expect(donXin).not.toContain('chưa có nguồn dữ liệu từ máy chủ');
    expect(donXin).toContain('Không có đơn xin nào');
    expect(donXin).toContain('Thử lại');
    expect(donXin).toContain('Danh sách trống ở đây không có nghĩa là không có đơn xin nào.');
  });

  it('mẫu 3: một xanh #003087/trắng, full màn hình, không màu trang trí', () => {
    expect(donXin).toContain('bg-[#003087]');
    expect(donXin).toContain('bg-white');
    expect(donXin).toContain('w-full');
    expect(donXin).not.toMatch(/\b(teal|amber|emerald|yellow|green)-/);
    expect(donXin).not.toContain('gradient');
    expect(donXin).not.toContain('max-w-');
    expect(donXin).not.toContain('mx-auto');
  });
});
