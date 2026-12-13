import type { BllxRecord, BlmbRecord } from './manage-api';

/**
 * Cây loại bệnh án → mẫu con (dot-83 #86a) — hàm thuần, test được.
 * Ghép mẫu vào loại bằng mã loại `Bllx` (đã verify probe dot-83: cả 14 mẫu
 * đều có `Bllx` khớp 1 trong 6 loại, `BllxId` khớp 100% Id loại). Giữ nguyên
 * thứ tự API trả về cho cả loại lẫn mẫu — không sắp xếp lại, không dịch giá
 * trị (Bllxmc/Mbmc tiếng Việt không dấu giữ nguyên; Mblj tiếng Trung giữ nguyên).
 */

export interface BllxTreeNode {
  type: BllxRecord;
  templates: BlmbRecord[];
}

export interface BllxTree {
  nodes: BllxTreeNode[];
  /** Mẫu không ghép được vào loại nào (demo: 0 — chỉ hiện khi có thật). */
  unmatched: BlmbRecord[];
  counts: { types: number; templates: number };
}

export function buildBllxTree(types: BllxRecord[], templates: BlmbRecord[]): BllxTree {
  const byBllx = new Map<string, BlmbRecord[]>();
  const unmatched: BlmbRecord[] = [];
  const typeCodes = new Set(types.map((t) => t.Bllx ?? ''));
  for (const tpl of templates) {
    const code = tpl.Bllx ?? '';
    if (code !== '' && typeCodes.has(code)) {
      const list = byBllx.get(code);
      if (list) list.push(tpl);
      else byBllx.set(code, [tpl]);
    } else {
      unmatched.push(tpl);
    }
  }
  return {
    nodes: types.map((type) => ({ type, templates: byBllx.get(type.Bllx ?? '') ?? [] })),
    unmatched,
    counts: { types: types.length, templates: templates.length },
  };
}
