import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 24 — S3 tiếp cận (a11y), vùng cuộn tự quản trong
 * components + src/app. Nền b64a0d0c2.
 *
 * Vòng 21 S3 đã sửa vùng nội dung toàn văn cuộn ngang không
 * tới được bằng bàn phím (role="region" + tên vùng +
 * tabIndex 0 + focus-visible), nhưng bốn vùng cuộn còn lại
 * trong phạm vi S3 chưa được sửa cùng lớp khuyết:
 *
 * 1) DonXinClient: danh mục hạng mục kiểm soát
 *    (itemDetails) là <ul max-h-64 overflow-y-auto> thuần
 *    chữ, không phần tử focusable nào bên trong — người
 *    dùng bàn phím không cuộn xuống được phần danh mục bị
 *    cắt dưới chiều cao tối đa (axe
 *    scrollable-region-focusable).
 * 2) DrgGroupForm: bảng kết quả nhóm DRG hàng loạt
 *    min-w-[560px] trong khung overflow-x-auto, cũng không
 *    phần tử focusable nào — khổ hẹp cột DRG/Loại hồ sơ
 *    nằm ngoài khung và không cuộn ngang bằng bàn phím
 *    được.
 * 3) SysConfigClient: bảng cấu hình overflow-x-auto chỉ có
 *    nút chọn ở cột Mã đầu tiên; Tab chỉ đưa focus quanh
 *    cột đầu, các cột Giá trị/Ghi chú/Người sửa cuối/Sửa
 *    cuối lúc ở phía phải không cuộn tới bằng bàn phím
 *    được trên khổ hẹp.
 * 4) UserSelectorClient: khung cây max-h-[560px]
 *    overflow-auto chỉ cuộn được bằng cách Tab qua từng
 *    checkbox; không có điểm dừng để cuộn rà soát cây
 *    bằng phím mũi tên/PageDown, và khi cây trống/đang
 *    tải thì không phần tử focusable nào trong khung.
 *
 * Sửa theo đúng mẫu toàn văn vòng 21: mỗi khung cuộn là
 * role="region" có tên vùng tiếng Việt, tabIndex={0},
 * focus-visible viền xanh mẫu 3 #003087. Tên vùng hai bảng
 * khớp caption sẵn có (caption giữ nguyên); danh mục đơn
 * xin chuyển khung cuộn từ <ul> sang div bọc ngoài để giữ
 * nguyên ngữ nghĩa danh sách (role="region" đặt thẳng lên
 * <ul> sẽ xóa ngữ nghĩa list, còn vùng focus không phải
 * khung cuộn thì phím mũi tên không cuộn được danh mục). Giữ nguyên nghiệp vụ/payload/
 * testid/nhãn nhìn thấy/kích thước khung, mẫu 3 một xanh,
 * tiếng Việt có dấu, đích chạm 44px không đổi. Khóa cũ
 * r11/r16 S2 về khung overflow DRG cập nhật theo chuỗi
 * markup mới (ý định khóa giữ nguyên). Không đụng
 * HO71/globals.css/src/lib.
 * Residual: khung cuộn trong AppTable (@his-next/ui-web,
 * ngoài phạm vi components + src/app của S3) vẫn chưa
 * focusable — cần vòng riêng ở packages; ChamDiemClient
 * khung ngoài bọc AppTable nên không thêm vùng cuộn lồng
 * nhau ở đây. Trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca) BLOCKED — không có trong VM; test
 * chỉ khóa cấu trúc ARIA/tên vùng/tabIndex, không chứng
 * minh trải nghiệm đọc màn hình.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const donXin = read('src/components/DonXinClient.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const selector = read('src/app/nguoi-dung/chon/UserSelectorClient.tsx');
const toanVan = read('src/components/ToanVanHoSo.tsx');

describe('MRQC r24 S3 a11y — vùng cuộn tới được bằng bàn phím', () => {
  it('tiền đề: mẫu toàn văn vòng 21 là region có tên + tabIndex 0', () => {
    expect(toanVan).toContain('role="region"');
    expect(toanVan).toContain('aria-label="Nội dung toàn văn hồ sơ"');
    expect(toanVan).toContain('tabIndex={0}');
  });

  it('đơn xin: danh mục hạng mục trong vùng cuộn có tên, giữ ngữ nghĩa ul', () => {
    expect(donXin).toContain('role="region"');
    expect(donXin).toContain('aria-label="Danh mục hạng mục kiểm soát"');
    expect(donXin).toContain('tabIndex={0}');
    // Vùng cuộn là chính khung chứa danh sách (phím mũi tên
    // cuộn khung đang focus), ul giữ nguyên ngữ nghĩa list.
    expect(donXin).toContain('className="mt-1 max-h-64 overflow-y-auto');
    expect(donXin).not.toContain('<ul role="region"');
    expect(donXin).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
  });

  it('DRG hàng loạt: khung cuộn ngang là region có tên khớp caption bảng', () => {
    expect(drg).toContain('role="region"');
    expect(drg).toContain('aria-label="Bảng kết quả chạy nhóm DRG hàng loạt"');
    expect(drg).toContain(
      '<caption className="sr-only">Kết quả chạy nhóm DRG hàng loạt</caption>',
    );
    expect(drg).toContain('tabIndex={0}');
    expect(drg).toContain('min-w-[560px]');
    expect(drg).toContain('data-testid="drg-batch-result"');
  });

  it('cấu hình hệ thống: khung cuộn ngang là region có tên khớp caption bảng', () => {
    expect(sysConfig).toContain('role="region"');
    expect(sysConfig).toContain('aria-label="Bảng danh sách cấu hình hệ thống"');
    expect(sysConfig).toContain(
      '<caption className="sr-only">Danh sách cấu hình hệ thống</caption>',
    );
    expect(sysConfig).toContain('tabIndex={0}');
    expect(sysConfig).toContain('overflow-x-auto rounded-md border border-slate-200 bg-white');
  });

  it('chọn người dùng: khung cây là region có tên, cuộn rà soát bằng bàn phím', () => {
    expect(selector).toContain('role="region"');
    expect(selector).toContain('aria-label="Cây người dùng, khoa và tổ chức"');
    expect(selector).toContain('tabIndex={0}');
    expect(selector).toContain('max-h-[560px] overflow-auto');
  });

  it('regression: không vùng cuộn nào dùng tabIndex dương, đích chạm 44px giữ nguyên', () => {
    for (const src of [donXin, drg, sysConfig, selector]) {
      expect(src).not.toMatch(/tabIndex=\{[1-9]/);
    }
    for (const src of [donXin, drg, sysConfig]) {
      expect(src).toContain('min-h-[44px]');
    }
  });
});
