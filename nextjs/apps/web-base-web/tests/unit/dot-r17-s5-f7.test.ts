import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 17 slice S5 web-base-web — họ F7 phục hồi phân loại phí
 * và khoản thu (LC-100 đến LC-112, đợt L7). Quy trình sáu bước
 * ghi ở docs/round17-s5-workflow.md.
 *
 * Defect sửa ở slice này:
 * 1. Bản ghi cũ CollectionMethod = 0 (biểu mẫu gốc Base.Web
 *    không có trường phương thức tính phí, lưới gốc HOSP hiện
 *    0 là Thời lượng) khi mở sửa hiện "==Vui lòng chọn==" vì
 *    danh sách chọn tĩnh chỉ có rỗng/1/2, trong khi giá trị
 *    thật vẫn là 0, kiểm tra bắt buộc vẫn qua và Lưu ghi lại
 *    0. Nay thêm lựa chọn 0 "Thời lượng (mặc định cũ)" sau
 *    hai lựa chọn chuẩn 1/2 để hiện đúng giá trị thật.
 * 2. Xóa phân loại phí đang được khoản thu tham chiếu không
 *    có cảnh báo (repo xóa cứng, không kiểm tra sfflCode).
 *    Nay dải hướng dẫn nhắc chỉ xóa phân loại chưa gắn khoản
 *    thu, đang dùng thì tắt Trạng thái.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const rehabClass = read('src/app/phuc-hoi/phan-loai-phi/page.tsx');
const rehabItem = read('src/app/phuc-hoi/khoan-thu/page.tsx');
const baseActions = read('src/lib/base-actions.ts');

describe('vòng 17 S5 F7 — khoản thu: bản ghi cũ CollectionMethod 0 hiện đúng', () => {
  it('danh sách chọn có lựa chọn 0 mặc định cũ sau hai lựa chọn chuẩn 1/2', () => {
    expect(rehabItem).toContain(
      "options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }, { value: '0', label: 'Thời lượng (mặc định cũ)' }]",
    );
    // Nhãn bảng giữ nguyên: 0 và 2 đều là Thời lượng như lưới gốc.
    expect(rehabItem).toContain(
      "valueLabels: { '1': 'Số lần dịch vụ', '2': 'Thời lượng', '0': 'Thời lượng' }",
    );
  });

  it('dải hướng dẫn giải thích bản ghi cũ và hướng chọn khi tạo mới', () => {
    expect(rehabItem).toContain(
      'Tạo mới chọn Số lần dịch vụ hoặc Thời lượng; bản ghi cũ hiện Thời lượng (mặc định cũ) thì giữ nguyên hoặc đổi sang Thời lượng.',
    );
  });
});

describe('vòng 17 S5 F7 — phân loại phí: cảnh báo xóa phân loại đang dùng', () => {
  it('dải hướng dẫn nhắc chỉ xóa phân loại chưa gắn khoản thu', () => {
    expect(rehabClass).toContain(
      'Chỉ xóa phân loại chưa gắn khoản thu nào; phân loại đang được khoản thu dùng thì tắt Trạng thái thay vì xóa.',
    );
  });
});

describe('vòng 17 S5 F7 — sẵn sàng kiểm tra trực tiếp đợt L7 (LC-100 đến LC-112)', () => {
  it('đủ chín action F7 trong hai trang và allowlist BFF', () => {
    const actions = [
      'RehabChargeClassification_GetRehabChargeClassificationList',
      'RehabChargeClassification_GetFormJson',
      'RehabChargeClassification_SubmitForm',
      'RehabChargeClassification_DeleteForm',
      'RehabChargeItem_GetsfflBindSelect',
      'RehabChargeItem_GetRehabChargeItemList',
      'RehabChargeItem_GetFormJson',
      'RehabChargeItem_SubmitForm',
      'RehabChargeItem_DeleteForm',
    ];
    for (const action of actions) {
      expect(rehabClass + rehabItem, action).toContain(action);
      expect(baseActions, action).toContain(`'${action}'`);
    }
  });

  it('trường bắt buộc đúng biểu mẫu gốc, phân loại phí qua selector gốc', () => {
    for (const page of [rehabClass, rehabItem]) {
      expect(page).toContain("name: 'Code'");
      expect(page).toContain("name: 'Name'");
      expect(page).toContain("{ name: 'py', label: 'Mã vần' , required: true, autoFrom: 'Name' }");
      expect(page).toContain('PremiumCatalogCard');
      expect(page).toContain('PremiumGuideStrip');
      expect(page).toContain('emptyHint=');
    }
    expect(rehabItem).toContain(
      "name: 'sfflCode', label: 'Phân loại phí', type: 'select', required: true",
    );
    expect(rehabItem).toContain(
      "codeSelector: { action: 'RehabChargeItem_GetsfflBindSelect', valueFields: ['id', 'value'], labelFields: ['text'], tree: true }",
    );
  });

  it('nội dung hiển thị đủ dấu, không còn cụm không dấu trong hai trang F7', () => {
    for (const page of [rehabClass, rehabItem]) {
      expect(page).not.toMatch(/Phuc hoi|Khoan thu|Phan loai|Thoi luong|Trang thai/);
    }
  });
});
