import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BLOCKED_INTEGRATIONS,
  COMPLETED_INTEGRATIONS,
  blockKindExplainer,
  blockKindLabel,
} from '@/lib/blocked';

/**
 * dot-1457 (residual dot-1451): quét toàn bộ src/ của portal MRQC, cụm cũ
 * "mã truy cập dịch vụ" (và biến thể "mã truy cập") phải bằng 0 — không trừ
 * comment nào, vì cả ghi chú kỹ thuật trong src cũng không còn dùng cụm này.
 * Wording thay thế nhất quán với dashboard dot-1451: "quyền truy cập của
 * hệ thống" / "kết nối bằng quyền này", không lộ identifier kỹ thuật.
 * Test lịch sử dot-1451 vẫn giữ cụm cũ trong tests/ (ngoài src) để khóa
 * dashboard — đó là lý do duy nhất cụm cũ còn xuất hiện trong repo app này.
 */

const SRC = join(process.cwd(), 'src');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const QC_PAGES = [
  'src/app/benh-nhan-trung-tam/page.tsx',
  'src/app/can-lam-sang/page.tsx',
  'src/app/cay-benh-an/page.tsx',
  'src/app/cay-loai-mau-benh-an/page.tsx',
  'src/app/chan-doan/page.tsx',
  'src/app/ho-so/xem-truoc/page.tsx',
  'src/app/loai-benh-an/page.tsx',
  'src/app/mau-benh-an/page.tsx',
  'src/app/thong-bao-chua-doc/page.tsx',
  'src/app/thong-bao/page.tsx',
  'src/app/tin-nhan/page.tsx',
  'src/app/y-lenh/page.tsx',
];

describe('dot-1457 MRQC quét wording "mã truy cập dịch vụ" toàn portal (residual dot-1451)', () => {
  it('toàn bộ src/: cụm cũ "mã truy cập dịch vụ" và biến thể "mã truy cập" đều = 0', () => {
    const offenders: string[] = [];
    for (const file of walk(SRC)) {
      const text = readFileSync(file, 'utf8').toLowerCase();
      if (text.includes('mã truy cập dịch vụ') || text.includes('mã truy cập')) {
        offenders.push(relative(process.cwd(), file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it('12 trang QC: ghi rõ kết nối bằng quyền truy cập của hệ thống', () => {
    for (const rel of QC_PAGES) {
      const text = readFileSync(join(process.cwd(), rel), 'utf8');
      expect(text, rel).toContain('kết nối bằng quyền truy cập của hệ thống');
    }
    // dot-1517: biến thể cũ ở thong-bao-chua-doc ("nội dung tĩnh, đang chờ mở
    // khóa...") là sai trạng thái — Hộp tin nhắn đã có đường dữ liệu thật
    // (dot-143) nên câu đó phải vắng mặt, thay bằng phân biệt phạm vi hai trang.
    const unread = readFileSync(join(process.cwd(), 'src/app/thong-bao-chua-doc/page.tsx'), 'utf8');
    expect(unread).not.toContain('đang chờ mở khóa quyền truy cập');
    expect(unread).toContain('không phải nội dung tĩnh ghi sẵn');
  });

  it('lib/blocked.ts: unlock/nhãn/giải thích khớp wording dashboard dot-1451', () => {
    // dot-2003: 5 mục BLOCKED-JWT cũ (menu/orgs/departments/users/user-info)
    // đã prune khỏi catalog; câu unlock dot-1457 nay do connection-status giữ
    // inline (khóa ở dot532), nhãn/giải thích BLOCKED-JWT vẫn giữ nguyên dưới đây.
    const jwtUnlocks = BLOCKED_INTEGRATIONS.filter((b) => b.kind === 'BLOCKED-JWT');
    expect(jwtUnlocks).toHaveLength(0);
    expect(blockKindLabel('BLOCKED-JWT')).toBe(
      'Chưa kết nối được — kiểm tra quyền truy cập của hệ thống.',
    );
    expect(blockKindExplainer('BLOCKED-JWT')).toContain('cần quyền truy cập của hệ thống');
    expect(blockKindExplainer('BLOCKED-JWT')).toContain('đã kết nối bằng quyền này');
    // Biến thể "ứng dụng mã truy cập cổng web" ở mục đã xong cũng đã đổi.
    const qcPatients = COMPLETED_INTEGRATIONS.find((b) => b.id === 'qc-patients');
    expect(qcPatients?.note).toContain('bằng quyền truy cập của cổng web');
  });

  it('không đụng chính sách Sfzh/HealthCardNo ở trang bệnh nhân trung tâm', () => {
    const patient = readFileSync(
      join(process.cwd(), 'src/app/benh-nhan-trung-tam/page.tsx'),
      'utf8',
    );
    expect(patient).toContain("field: 'Sfzh'");
    expect(patient).toContain("field: 'HealthCardNo'");
  });
});
