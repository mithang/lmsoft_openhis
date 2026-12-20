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
  // dot-1876: ghép mã loại phải trim cả hai phía như filterRows
  // dot-1871 — cột char đệm khiến loại Bllx='1   ' và mẫu Bllx='1'
  // (hoặc ngược lại) trượt ghép, mẫu rơi unmatched và số mẫu theo
  // loại ở /hang-muc thành 0 dù cùng một mã. Mã toàn khoảng trắng
  // trim thành '' → unmatched như mã vắng, không ghép vào loại trắng.
  // Bản ghi gốc/thứ tự giữ nguyên, chỉ khóa ghép được trim.
  const codeOf = (v: string | null | undefined): string => (v ?? '').trim();
  const typeCodes = new Set(types.map((t) => codeOf(t.Bllx)));
  for (const tpl of templates) {
    const code = codeOf(tpl.Bllx);
    if (code !== '' && typeCodes.has(code)) {
      const list = byBllx.get(code);
      if (list) list.push(tpl);
      else byBllx.set(code, [tpl]);
    } else {
      unmatched.push(tpl);
    }
  }
  // dot-1928: hai dòng loại trùng mã sau trim ('1'/'1   ', Bllx
  // nullableStr nguyên văn) trước đây cùng nhận byBllx.get('1') nên
  // mẫu hiện/đếm hai lần (tổng mẫu theo loại > counts.templates,
  // summarizeHangMucTypes nhân đôi templateCount). Nay chỉ dòng loại
  // đầu tiên của mỗi mã đã trim nhận mẫu (giữ dòng đầu như dedupe
  // dot-1912/1919), dòng trùng sau vẫn giữ node với templates rỗng
  // không giấu dữ liệu; mã trắng không nhận mẫu như cũ; không gộp
  // hoa/thường ('A'/'a' vẫn hai mã).
  const claimed = new Set<string>();
  const nodes = types.map((type) => {
    const code = codeOf(type.Bllx);
    if (code === '' || claimed.has(code)) return { type, templates: [] as BlmbRecord[] };
    claimed.add(code);
    return { type, templates: byBllx.get(code) ?? [] };
  });
  return {
    nodes,
    unmatched,
    counts: { types: types.length, templates: templates.length },
  };
}
