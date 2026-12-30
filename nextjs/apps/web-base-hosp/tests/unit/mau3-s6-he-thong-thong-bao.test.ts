// Mẫu 3 slice S6 (người dùng chọn, senior tự duyệt —
// docs/mau3-quyet-dinh.md): hệ thống/thông báo/đăng nhập/chọn cơ sở/
// đổi mật khẩu trắng nghiêm túc, xanh biển đậm một màu, cấm
// gradient/nhiều màu, trải hết chiều ngang (trừ đăng nhập hẹp hợp
// lý). Chỉ trình bày: nghiệp vụ/API/testid giữ nguyên.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function tsxFiles(relDir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(join(appRoot, relDir))) {
    const rel = `${relDir}/${name}`;
    if (statSync(join(appRoot, rel)).isDirectory()) out.push(...tsxFiles(rel));
    else if (name.endsWith('.tsx')) out.push(rel);
  }
  return out;
}

const scopeFiles = [
  ...tsxFiles('src/app/he-thong'),
  ...tsxFiles('src/app/thong-bao'),
  ...tsxFiles('src/app/login'),
  ...tsxFiles('src/app/chon-co-so'),
  ...tsxFiles('src/app/doi-mat-khau'),
  'src/components/LoginForm.tsx',
  'src/components/NoticeCenter.tsx',
  'src/components/NoticeSendForm.tsx',
  'src/components/NoticeRealtime.tsx',
  'src/components/premium-he-thong.tsx',
  'src/components/BaseDot160Tools.tsx',
  'src/components/CommonLibraryTabs.tsx',
  'src/components/DataStates.tsx',
];

describe('mẫu 3 S6: một màu xanh biển đậm, cấm gradient/nhiều màu', () => {
  it('không gradient, quầng sáng, thẻ kính hay skeleton gradient trong phạm vi S6', () => {
    for (const rel of scopeFiles) {
      const src = read(rel);
      expect(src, rel).not.toMatch(/bg-gradient|linear-gradient|radial-gradient/);
      expect(src, rel).not.toMatch(/blur-3xl|blur-2xl|backdrop-blur/);
      expect(src, rel).not.toContain('his-hero');
      expect(src, rel).not.toContain('his-skeleton');
      expect(src, rel).not.toContain('his-glass');
    }
  });

  it('không màu trang trí amber/green/sky/teal/emerald/violet trong phạm vi S6', () => {
    for (const rel of scopeFiles) {
      expect(read(rel), rel).not.toMatch(
        /\b(amber|green|sky|teal|emerald|violet|purple|pink|orange|cyan|indigo|rose)-\d/,
      );
    }
  });

  it('đầu trang hệ thống/thông báo trắng toàn ngang, vạch xanh biển đậm đặc', () => {
    for (const rel of [
      'src/app/he-thong/bao-cao/page.tsx',
      'src/app/he-thong/cau-hinh-toan-cuc/page.tsx',
      'src/app/he-thong/dang-ky-truy-cap/page.tsx',
      'src/app/he-thong/thu-vien-chung/page.tsx',
      'src/app/he-thong/tu-van/page.tsx',
      'src/app/thong-bao/page.tsx',
      'src/app/chon-co-so/page.tsx',
      'src/app/doi-mat-khau/page.tsx',
    ]) {
      const src = read(rel);
      expect(src, rel).toContain(
        'w-full border border-[#D7E6F0] border-t-4 border-t-[#003087] bg-white',
      );
      expect(src, rel).toContain('text-[#003087]');
    }
  });
});

describe('mẫu 3 S6: toàn màn hình, bảng/biểu mẫu trải hết ngang', () => {
  it('đổi mật khẩu không gom giữa max-w, trải hết ngang nền trắng', () => {
    const src = read('src/app/doi-mat-khau/page.tsx');
    expect(src).toContain('flex min-h-dvh w-full flex-col bg-white');
    expect(src).not.toMatch(/max-w-xl|mx-auto/);
  });

  it('bảng thông báo/BHYT và biểu mẫu tư vấn/gửi thông báo dùng w-full', () => {
    expect(read('src/components/NoticeCenter.tsx')).toContain(
      '<table className="w-full min-w-full text-left text-sm" data-testid="thong-bao-groups">',
    );
    expect(read('src/components/NoticeCenter.tsx')).toContain(
      '<table className="w-full min-w-full text-left text-sm" data-testid="thong-bao-inbox">',
    );
    expect(read('src/components/BaseDot160Tools.tsx')).toContain(
      '<table className="w-full min-w-full text-sm"',
    );
    const consult = read('src/app/he-thong/tu-van/ConsultClient.tsx');
    expect(consult).toContain('mt-4 grid w-full gap-4');
    expect(consult).not.toContain('max-w-xl');
    expect(read('src/components/NoticeSendForm.tsx')).toContain('his-surface mt-8 w-full');
    expect(read('src/components/NoticeRealtime.tsx')).toContain('his-surface mt-8 w-full');
    expect(read('src/components/CommonLibraryTabs.tsx')).toContain(
      '<div className="mt-4 w-full min-w-0">',
    );
  });

  it('không còn max-width gom giữa ngoài đăng nhập hẹp hợp lý', () => {
    for (const rel of scopeFiles) {
      if (rel.includes('login') || rel.endsWith('LoginForm.tsx')) continue;
      expect(read(rel), rel).not.toMatch(/max-w-(3xl|xl|prose|5xl)/);
    }
  });
});

describe('mẫu 3 S6: đăng nhập trắng sạch, một điểm nhấn xanh biển đậm', () => {
  it('thẻ đăng nhập trắng hẹp, nút chính xanh biển đậm đặc, giữ id/API', () => {
    const src = read('src/components/LoginForm.tsx');
    expect(src).toContain('items-center justify-center bg-white');
    expect(src).toContain('max-w-[26rem]');
    expect(src).toContain('border-t-4 border-t-[#003087] bg-white');
    expect(src).toContain("style={{ backgroundColor: '#003087' }}");
    expect(src).toContain('id="login-username"');
    expect(src).toContain('id="login-password"');
    expect(src).toContain("fetch('/api/auth/login'");
    expect(read('src/app/login/page.tsx')).toContain('min-h-dvh bg-white');
  });

  it('khung chờ đăng nhập đúng hình thẻ trắng hẹp, khung xương đặc một màu', () => {
    const src = read('src/app/login/loading.tsx');
    expect(src).toContain('max-w-[26rem]');
    expect(src).toContain('border-t-[#003087] bg-white');
    expect(src).toContain('role="status"');
    expect(src).not.toContain('max-w-5xl');
  });

  it('tài liệu quyết định mẫu 3 ghi rõ lựa chọn của người dùng và chuẩn toàn portal', () => {
    const doc = read('docs/mau3-quyet-dinh.md');
    expect(doc).toContain('Người dùng đã chọn **mẫu 3**');
    expect(doc).toContain('toàn màn hình');
    expect(doc).toContain('Senior tự duyệt');
    expect(doc).toContain('Cấm gradient');
    expect(doc).toContain('#003087');
  });
});
