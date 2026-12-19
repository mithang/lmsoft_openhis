import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-439 ngày/tiền/trạng thái', () => {
  it('EMR quyết toán BHYT + MRQC thời gian tạo nhóm qua formatCellValue', () => {
    const emr = read('web-emr/src/components/PatientFeeViews.tsx');
    expect(emr).toContain('formatCellValue(r[c.key], c.key)');
    expect(emr).not.toContain('slice(0, 19)');
    expect(read('web-mrqc/src/components/TinNhanClient.tsx')).toContain(
      "formatCellValue(r.CreateTime, 'CreateTime')",
    );
  });

  it('Base Web duyệt phân trang định dạng theo khóa, map tra giá trị thô', () => {
    const s = read('web-base-web/src/components/ServerPagedBrowse.tsx');
    expect(s).toContain('formatCellValue(row[cell.field], cell.field)');
    expect(s).toContain('cell.map[raw]');
  });

  it('Sett đơn hàng chỉ TotalAmount là tiền; tóm tắt nội trú theo khóa; SSO thống kê theo khóa', () => {
    const order = read('web-sett/src/components/OrderSearch.tsx');
    expect(order).toContain("key === 'TotalAmount'");
    expect(order).not.toContain("if (typeof v === 'number') return formatVND(v);");
    const inhos = read('web-sett/src/components/InHosSummary.tsx');
    expect(inhos).toContain('cellValue(r[k], k)');
    expect(inhos).toContain('return formatCellValue(v, key);');
    expect(read('web-sso/src/app/workspace/WorkspaceClient.tsx')).toContain(
      'formatCellValue(r[c], c)',
    );
  });
});
