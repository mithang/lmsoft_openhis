import type { BllxRecord, BlmbRecord } from './manage-api';
import { buildBllxTree } from './bllx-tree';

/**
 * Tóm tắt loại mẫu bệnh án cho /hang-muc (dot-129 #142) — hàm thuần.
 * Tái dùng cây dot-83 (ghép mẫu vào loại bằng mã Bllx); trang hạng mục chỉ
 * hiện mỗi loại + số mẫu thuộc loại, cây đầy đủ ở /cay-loai-mau-benh-an.
 * Hạng mục chấm điểm theo loại nằm DB MRQC nội bộ (BLOCKED-NO-API) — hàm này
 * không suy ra hạng mục nào.
 */
export interface HangMucTypeSummary {
  id: string;
  code: string;
  name: string;
  templateCount: number;
}

export interface HangMucSummary {
  types: HangMucTypeSummary[];
  totalTypes: number;
  totalTemplates: number;
  unmatchedTemplates: number;
}

export function summarizeHangMucTypes(types: BllxRecord[], templates: BlmbRecord[]): HangMucSummary {
  const tree = buildBllxTree(types, templates);
  return {
    types: tree.nodes.map((n) => ({
      id: n.type.Id ?? '',
      code: n.type.Bllx ?? '',
      name: n.type.Bllxmc ?? '',
      templateCount: n.templates.length,
    })),
    totalTypes: tree.counts.types,
    totalTemplates: tree.counts.templates,
    unmatchedTemplates: tree.unmatched.length,
  };
}
