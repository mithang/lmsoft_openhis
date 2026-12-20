/**
 * Logic thuần nhóm thông báo MRQC (dot-122 #134) — chuẩn hóa/sắp xếp/lọc
 * danh sách nhóm từ MsgQueue/GetNoticeGroup. Không gọi mạng, test độc lập.
 * Giá trị dữ liệu giữ nguyên văn hệ thống (tên nhóm không dấu như API trả),
 * không tự dịch. GroupYwlx theo enum vendor đã xác nhận dot-104
 * (0=Chung, 1=Ngoại trú, 2=Nằm viện); NoticeRange chưa có tài liệu enum
 * trong repo nên chỉ hiện mã thô, không bịa nhãn.
 */
import { normalizeSearchText } from './browse-filter';
import { scalarFormText, trimmedCode } from './code-match';

/** dot-2064: mã nhóm/zt/ywlx chỉ chuỗi trim/số hữu hạn (trimmedCode
 * dot-2053) và chuỗi 'Infinity'/'NaN' dạng chữ cũng là rác — mảng
 * ['ZKNotice01']/['1'] không thành mã/zt thật, object không thành
 * '[object Object]' khi sắp/lọc, bool không thành 'true'. */
function groupCodeText(v: unknown): string {
  const s = trimmedCode(v);
  return /^[+-]?(Infinity|NaN)$/.test(s) ? '' : s;
}

export interface NoticeGroupRow {
  Id?: string | null;
  GroupTag?: string | null;
  GroupName?: string | null;
  GroupDesc?: string | null;
  GroupYwlx?: number | null;
  NoticeRange?: number | null;
  DefaultTitle?: string | null;
  DefaultContent?: string | null;
  AppId?: string | null;
  zt?: string | null;
  [k: string]: unknown;
}

export const GROUP_YWLX_LABELS: Record<string, string> = {
  '0': 'Chung',
  '1': 'Ngoại trú',
  '2': 'Nằm viện',
};

export function groupYwlxLabel(v: number | null | undefined): string {
  // dot-2064: NaN/Infinity/mảng [1]/bool/object runtime -> '—' như
  // thiếu, không hiện 'NaN'/'[object Object]' hay khớp nhãn giả;
  // mã lạ hữu hạn giữ thô như cũ.
  const code = groupCodeText(v);
  if (code === '') return '—';
  return GROUP_YWLX_LABELS[code] ?? code;
}

/**
 * Chỉ giữ nhóm đang hiệu lực (zt='1' hoặc thiếu zt), sắp theo GroupTag.
 * dot-1884: zt đệm khoảng trắng (cột char, vd '1   '/' 1 ') trước đây so
 * exact nên nhóm đang dùng bị loại khỏi danh sách; nay trim trước khi so.
 * zt='0' đệm/mã lạ/trắng/rỗng vẫn bị loại như cũ, thiếu zt (null/undefined)
 * vẫn giữ, bản ghi gốc giữ nguyên văn.
 * dot-1890: khóa sắp GroupTag cũng trim trước khi so — gốc
 * MsgQueueDmnService.NoticeGroupQuery không sắp xếp nên thứ tự GroupTag là
 * lớp trình bày Next.js; mã đệm đầu ('  ZKNotice02') trước đây bị đẩy lên
 * trước mọi mã không đệm thay vì đứng đúng vị trí mã. Trim bằng nhau thì
 * tie-break nguyên văn cho thứ tự xác định; bản ghi gốc không đổi.
 */
export function normalizeNoticeGroups(rows: NoticeGroupRow[]): NoticeGroupRow[] {
  return rows
    // dot-2064: zt qua groupCodeText — zt số 1 giữ như '1', zt mảng
    // ['1']/bool/object loại như mã lạ (trước đây .trim() vỡ với
    // zt không phải chuỗi, String(GroupTag) cho khóa sắp giả).
    .filter((r) => r.zt === null || r.zt === undefined || groupCodeText(r.zt) === '1')
    .slice()
    .sort((a, b) => {
      const ka = groupCodeText(a.GroupTag);
      const kb = groupCodeText(b.GroupTag);
      // Tie-break nguyên văn chỉ từ chuỗi thật (dot-1890 giữ thứ tự
      // mã đệm); GroupTag rác coi như vắng, đứng đầu theo index gốc.
      const ra = typeof a.GroupTag === 'string' ? a.GroupTag : '';
      const rb = typeof b.GroupTag === 'string' ? b.GroupTag : '';
      return ka.localeCompare(kb) || ra.localeCompare(rb);
    });
}

/** Lọc client-side theo từ khóa trên mã/tên/mô tả nhóm (không phân biệt hoa thường/dấu, dot-1629). */
export function filterNoticeGroups(rows: NoticeGroupRow[], keyword: string): NoticeGroupRow[] {
  const k = normalizeSearchText(keyword).trim();
  if (!k) return rows;
  return rows.filter((r) =>
    // dot-2064: field tìm qua scalarFormText — object/mảng/bool
    // không thành '[object object]'/'zknotice01' khớp từ khóa giả;
    // tên/mô tả chuỗi thật giữ nguyên văn để tìm như cũ.
    [r.GroupTag, r.GroupName, r.GroupDesc].some((v) =>
      normalizeSearchText(scalarFormText(v)).includes(k),
    ),
  );
}

/**
 * dot-2068 (residual verify63): chỉ GroupTag chuỗi thật mới khớp
 * nhóm ZKNoticeBl — String(['ZKNoticeBl...']) trước đây khớp giả,
 * object có toString cũng khớp. Tag đệm khoảng trắng vẫn khớp
 * như includes cũ.
 */
export function isZkNoticeGroupTag(v: unknown): boolean {
  return typeof v === 'string' && v.includes('ZKNoticeBl');
}

/**
 * dot-2068: khóa sắp CreateTime giảm dần (getSentNotices) — chỉ
 * chuỗi thật; mảng/object/bool/số và chuỗi 'Infinity'/'NaN' dạng
 * chữ coi như vắng (String(...) trước đây cho khóa giả, 'Infinity'
 * đứng đầu như tin mới nhất). Đệm khoảng trắng trim khi so,
 * tie-break nguyên văn như dot-1890.
 */
export function compareSentNoticeCreateTimeDesc(a: unknown, b: unknown): number {
  const key = (v: unknown): string =>
    typeof v === 'string' && !/^[+-]?(Infinity|NaN)$/.test(v.trim()) ? v : '';
  const ka = key(a);
  const kb = key(b);
  return kb.trim().localeCompare(ka.trim()) || kb.localeCompare(ka);
}
