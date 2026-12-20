import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1481 (xếp chồng dot-1479 <- dot-1478) Sett — nhãn form submit hồ
 * sơ bảo hiểm đúng gốc .NET Form.cshtml, label-only:
 * - CommercialInsuranceFiling/Form.cshtml: patId 'mã nội bộ bệnh nhân'
 *   (27), bxName 'Công ty bảo hiểm' (20) với bxCode ẩn ở data-label
 *   (97/180) + selector cột bxCode 'Mã' (155) nên field nhập thẳng mã
 *   của Next ghi 'Mã công ty bảo hiểm', ksrq 'Ngày bắt đầu' (51), jsrq
 *   'Ngày kết thúc' (55), zcs 'Tổng số lần' (61), sycs 'còn lại Số lần'
 *   (65, chuẩn hóa 'Số lần còn lại' dot-1438).
 * - MedicalInsurance/Form.cshtml: patId 'mã nội bộ bệnh nhân' (22),
 *   ksrq 'Ngày bắt đầu' (38), jsrq 'Ngày kết thúc' (42), zcs 'Tổng số
 *   lần' (48), sycs 'còn lại Số lần' (52, chuẩn hóa như trên).
 * Nhãn cũ 'Mã bệnh nhân'/'Mã BH'/'Từ ngày'/'Đến ngày'/'Tổng lần' biến
 * mất khỏi 2 form submit (kể cả cột kết quả patId); name/thứ tự field,
 * required/type/derivedFrom, keyword, rowAction xóa theo id giữ nguyên
 * khóa dot-1412/dot-1471/dot-1479 — không đổi payload/ghi BHYT/tiền.
 * patId/bxCode gốc readonly/ẩn tự điền qua tra cứu blh/selector bxName;
 * Next chưa có selector nên vẫn hiện nhập tay (residual, không ẩn field
 * bắt buộc của payload). Comment residual backend BHYT stale từ
 * dot-1471 (chưa select nlshow/zjh) đã hết đúng từ dot-1478.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

function sectionOf(page: string, action: string): string {
  const start = page.indexOf(`action: '${action}'`);
  const next = page.indexOf('{ title:', start + 10);
  return page.slice(start, next === -1 ? undefined : next);
}

function fieldNames(section: string): string[] {
  const fields = section.slice(section.indexOf('fields:'), section.indexOf('columns:'));
  return [...fields.matchAll(/name: '(\w+)'/g)].map((m) => m[1]);
}

const OLD_LABELS = [
  "label: 'Mã bệnh nhân'",
  "label: 'Mã BH'",
  "label: 'Từ ngày'",
  "label: 'Đến ngày'",
  "label: 'Tổng lần'",
];

describe('dot-1481 Sett nhãn form submit hồ sơ bảo hiểm đúng gốc Form.cshtml', () => {
  it('gốc thương mại: patId/bxName+bxCode ẩn/ksrq/jsrq/zcs/sycs đúng nhãn', () => {
    const form = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsuranceFiling/Form.cshtml',
    );
    for (const token of [
      'mã nội bộ bệnh nhân:</th>',
      'Công ty bảo hiểm:</th>',
      '$("#bxName").attr("data-label", data["bxCode"])',
      'params["bxCode"] = $("#bxName").attr("data-label")',
      "label: 'Mã', name: 'bxCode'",
      'Ngày bắt đầu:</th>',
      'Ngày kết thúc:</th>',
      'Tổng số lần:</th>',
      'còn lại Số lần:</th>',
    ]) {
      expect(form).toContain(token);
    }
  });

  it('gốc BHYT: patId/ksrq/jsrq/zcs/sycs đúng nhãn', () => {
    const form = readRepo(
      'Newtouch.Sett.Web/Areas/KnowledgeBaseManage/Views/MedicalInsurance/Form.cshtml',
    );
    for (const token of [
      'mã nội bộ bệnh nhân:</th>',
      'Ngày bắt đầu:</th>',
      'Ngày kết thúc:</th>',
      'Tổng số lần:</th>',
      'còn lại Số lần:</th>',
    ]) {
      expect(form).toContain(token);
    }
  });

  it('FE thương mại: nhãn form+cột patId đúng gốc, nhãn cũ mất, payload nguyên', () => {
    const page = read('src/app/bao-hiem/page.tsx');
    const submit = sectionOf(page, 'CommercialInsuranceFiling_SubmitForm');
    const expected = [
      "{ name: 'patId', label: 'Mã nội bộ bệnh nhân' , required: true}",
      "{ name: 'bxCode', label: 'Mã công ty bảo hiểm' , required: true}",
      "{ name: 'ksrq', label: 'Ngày bắt đầu', type: 'date' , required: true}",
      "{ name: 'jsrq', label: 'Ngày kết thúc', type: 'date' , required: true}",
      "{ name: 'zcs', label: 'Tổng số lần', type: 'number', step: '1', required: true }",
      "{ name: 'sycs', label: 'Số lần còn lại', type: 'number', step: '1', required: true, derivedFrom: 'zcs' }",
      "columns: [{ key: 'patId', label: 'Mã nội bộ bệnh nhân' }]",
    ];
    const order = expected.map((s) => submit.indexOf(s));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const old of OLD_LABELS) expect(submit).not.toContain(old);
    expect(fieldNames(submit)).toEqual(['patId', 'bxCode', 'ksrq', 'jsrq', 'zcs', 'sycs']);
    // Không thêm field bịa/readonly gốc (blh tra cứu, bxName, xm, nlshow, zt).
    for (const name of ['blh', 'bxName', 'xm', 'nlshow', 'zt']) {
      expect(submit).not.toContain(`name: '${name}'`);
    }
    // Keyword + xóa theo id của danh sách giữ nguyên.
    const list = sectionOf(page, 'CommercialInsuranceFiling_SelectList');
    expect(list).toContain("{ name: 'keyword'");
    expect(list).toContain(
      "rowAction: { label: 'Xóa hồ sơ', action: 'CommercialInsuranceFiling_DeleteForm', paramKey: 'id', rowKey: 'id'",
    );
  });

  it('FE BHYT: nhãn form+cột patId đúng gốc, nhãn cũ mất, payload nguyên, hết comment stale', () => {
    const page = read('src/app/bao-hiem-y-te/page.tsx');
    const submit = sectionOf(page, 'MedicalInsurance_SubmitForm');
    const expected = [
      "{ name: 'patId', label: 'Mã nội bộ bệnh nhân' , required: true}",
      "{ name: 'ksrq', label: 'Ngày bắt đầu', type: 'date' , required: true}",
      "{ name: 'jsrq', label: 'Ngày kết thúc', type: 'date' , required: true}",
      "{ name: 'zcs', label: 'Tổng số lần', type: 'number', step: '1', required: true }",
      "{ name: 'sycs', label: 'Số lần còn lại', type: 'number', step: '1', required: true, derivedFrom: 'zcs' }",
      "columns: [{ key: 'patId', label: 'Mã nội bộ bệnh nhân' }]",
    ];
    const order = expected.map((s) => submit.indexOf(s));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const old of OLD_LABELS) expect(submit).not.toContain(old);
    expect(fieldNames(submit)).toEqual(['patId', 'ksrq', 'jsrq', 'zcs', 'sycs']);
    for (const name of ['blh', 'bxCode', 'xm', 'nlshow', 'zt']) {
      expect(submit).not.toContain(`name: '${name}'`);
    }
    const list = sectionOf(page, 'MedicalInsurance_SelectFilingList');
    expect(list).toContain("{ name: 'keyword'");
    expect(list).toContain(
      "rowAction: { label: 'Xóa hồ sơ', action: 'MedicalInsurance_DeleteForm', paramKey: 'id', rowKey: 'id'",
    );
    // Comment residual dot-1471 hết đúng từ dot-1478: không còn khẳng
    // định backend chưa select nlshow/zjh, thay bằng ghi chú dot-1478.
    expect(page).not.toContain('chưa select');
    expect(page).not.toContain('2 cột mới trống');
    expect(page).toContain('Backend dot-1478 đã');
  });
});
