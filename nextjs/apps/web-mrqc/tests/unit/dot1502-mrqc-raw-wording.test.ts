import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BLOCKED_INTEGRATIONS,
  COMPLETED_INTEGRATIONS,
  STOPPED_INTEGRATIONS,
  blockKindExplainer,
  blockKindLabel,
} from '@/lib/blocked';
import { XEM_TRUOC_FULL_PREVIEW_UNLOCK, XEM_TRUOC_TREE_ENDPOINT } from '@/lib/ho-so-xem-truoc';

/**
 * dot-1502 (stacked dot-1492, ngoài dot-1415/1457): quét nhãn thô/tiếng Anh
 * còn lại trên bề mặt hiển thị MRQC. Phạm vi quét: src/app (trừ api/),
 * src/components (trừ Shell.tsx của parent và TinNhanClient.tsx — không đụng
 * phụ thuộc formatDateISO của dot-1492/1242), lib/blocked.ts và
 * lib/ho-so-xem-truoc.ts (chuỗi hiển thị). Comment kỹ thuật không tính.
 * Giữ tên riêng/viết tắt nghiệp vụ đã thống nhất: MRQC, QC, DRG/MDC/ADRG,
 * ICD-10, LIS, Excel, Windows, HTTP (mã lỗi), CMND/CCCD/BHYT.
 * Không đụng chính sách Sfzh/HealthCardNo, payload, backend.
 * dot-1569: kept 'hàng đợi thông báo' đã stale sau dot-1517/1538 đổi wording
 * thong-bao-chua-doc — thay bằng wording hiển thị hiện tại của dot-1538 và
 * khóa cụm cũ vào BANNED (không đưa lại UI, không nới guard).
 */

const EXCLUDED = new Set(['src/components/Shell.tsx', 'src/components/TinNhanClient.tsx']);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function displayedFiles(): { rel: string; text: string }[] {
  const files = [
    ...walk(join(process.cwd(), 'src/app')).filter(
      (f) => !relative(process.cwd(), f).startsWith(join('src/app/api')),
    ),
    ...walk(join(process.cwd(), 'src/components')),
    join(process.cwd(), 'src/lib/blocked.ts'),
    join(process.cwd(), 'src/lib/ho-so-xem-truoc.ts'),
  ];
  return files
    .map((f) => relative(process.cwd(), f))
    .filter((rel) => !EXCLUDED.has(rel))
    .map((rel) => ({
      rel,
      text: readFileSync(join(process.cwd(), rel), 'utf8')
        .split('\n')
        .filter((line) => !/^\s*(\/\*|\*|\/\/)/.test(line))
        .join('\n'),
    }));
}

const BANNED = [
  'cổng 8016',
  'Sys_Config',
  'Newtouch_MRQC',
  'MRQC.API',
  'Msg_NoticeQueue',
  'NoticeJob',
  'NoticeRead',
  'NoticeListRead',
  'job thông báo',
  'hàng đợi thông báo',
  'Hàng đợi thông báo',
  'tab chờ',
  'hai tab',
  'gán/đổi role',
  'reset mật khẩu',
  'central API',
  ' (dutyCode)', // dot-1993: '(dutyCode)' khớp trimmedCode(dutyCode) trong code, nhãn thô thật có dấu cách trước ngoặc
  'leavingType',
  'Mã cấu hình (Code)',
  'Giá trị mới (Value)',
  'mojibake',
  'JSON trả',
  'điểm cuối',
  'API gốc',
  'API trả',
  'qua API',
  'DCWriter',
  'đã shed',
  'MRQC Web',
  'ActiveX',
  'IE-only',
  'cổng SSO',
  'bệnh án EMR',
  "label: 'jy —",
  "label: 'jc —",
  "label: 'zy —",
  "label: 'mz —",
  "label: 'cq —",
  "label: 'ls —",
  "label: 'dr —",
  "label: 'zx —",
  'Nhập zyh',
];

describe('dot-1502 MRQC quét nhãn thô/tiếng Anh còn lại (ngoài dot-1415/1457)', () => {
  it('bề mặt hiển thị không còn nhãn thô trong danh sách khóa', () => {
    const offenders: string[] = [];
    for (const { rel, text } of displayedFiles()) {
      for (const banned of BANNED) {
        if (text.includes(banned)) offenders.push(`${rel}: ${banned}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('nhãn thay thế tiếng Việt và giá trị gửi đi giữ nguyên', () => {
    const all = displayedFiles()
      .map((f) => f.text)
      .join('\n');
    // Giá trị option/payload không đổi, chỉ nhãn hiển thị đổi.
    for (const kept of [
      "{ value: 'jy', label: 'Xét nghiệm' }",
      "{ value: 'mz', label: 'Ngoại trú' }",
      "{ value: 'cq', label: 'Dài hạn' }",
      "{ value: 'zx', label: 'Đang thực hiện' }",
      'tiến trình thông báo',
      'Sau khi đăng nhập, cả hai mục chưa đọc và chờ xử lý đều xem được tại trang này',
      'Danh sách trống không đồng nghĩa lỗi tải',
      'gán/đổi vai trò, đặt lại mật khẩu',
      'Mã chức vụ (để trống = tất cả)',
      'trạng thái ra viện mặc định',
      'lỗi mã hóa ký tự từ hệ thống gốc',
      'cổng đăng nhập chung',
    ]) {
      expect(all, kept).toContain(kept);
    }
  });

  it('blocked/xem-trước: nguồn dữ liệu và lý do chặn không lộ thuật ngữ thô', () => {
    const values = [
      ...BLOCKED_INTEGRATIONS,
      ...COMPLETED_INTEGRATIONS,
      ...STOPPED_INTEGRATIONS,
    ].flatMap((b) => [b.name, b.endpoint, 'unlock' in b ? b.unlock : b.note]);
    values.push(
      blockKindLabel('BLOCKED-NO-API'),
      blockKindExplainer('BLOCKED-NO-API'),
      blockKindExplainer('BLOCKED-NO-DATA'),
      XEM_TRUOC_TREE_ENDPOINT,
      XEM_TRUOC_FULL_PREVIEW_UNLOCK,
    );
    for (const v of values) {
      expect(v).not.toMatch(/\bAPI\b|điểm cuối|DCWriter|shed|MRQC Web|ActiveX|IE-only/);
    }
    expect(XEM_TRUOC_TREE_ENDPOINT).toBe('hệ thống gốc');
  });

  it('không đụng chính sách Sfzh/HealthCardNo', () => {
    const patient = readFileSync(
      join(process.cwd(), 'src/app/benh-nhan-trung-tam/page.tsx'),
      'utf8',
    );
    expect(patient).toContain("field: 'Sfzh'");
    expect(patient).toContain("field: 'HealthCardNo'");
  });
});
