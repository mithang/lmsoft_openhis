/**
 * Logic thuần nhóm thông báo MRQC (dot-122 #134) — chuẩn hóa/sắp xếp/lọc
 * danh sách nhóm từ MsgQueue/GetNoticeGroup. Không gọi mạng, test độc lập.
 * Giá trị dữ liệu giữ nguyên văn hệ thống (tên nhóm không dấu như API trả),
 * không tự dịch. GroupYwlx theo enum vendor đã xác nhận dot-104
 * (0=Chung, 1=Ngoại trú, 2=Nằm viện); NoticeRange chưa có tài liệu enum
 * trong repo nên chỉ hiện mã thô, không bịa nhãn.
 */
import { normalizeSearchText } from './browse-filter';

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
  if (v === null || v === undefined) return '—';
  return GROUP_YWLX_LABELS[String(v)] ?? String(v);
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
    .filter((r) => r.zt === null || r.zt === undefined || r.zt.trim() === '1')
    .slice()
    .sort((a, b) => {
      const ka = String(a.GroupTag ?? '');
      const kb = String(b.GroupTag ?? '');
      return ka.trim().localeCompare(kb.trim()) || ka.localeCompare(kb);
    });
}

/** Lọc client-side theo từ khóa trên mã/tên/mô tả nhóm (không phân biệt hoa thường/dấu, dot-1629). */
export function filterNoticeGroups(rows: NoticeGroupRow[], keyword: string): NoticeGroupRow[] {
  const k = normalizeSearchText(keyword).trim();
  if (!k) return rows;
  return rows.filter((r) =>
    [r.GroupTag, r.GroupName, r.GroupDesc].some((v) => normalizeSearchText(v).includes(k)),
  );
}
