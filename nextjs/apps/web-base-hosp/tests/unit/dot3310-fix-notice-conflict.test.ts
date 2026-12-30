import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3310 FIX KHẨN: NoticeSendForm còn 4 khối merge-conflict marker
// đã commit (HEAD premium-forms dot-3301 vs dot-3302-premium-mobile)
// làm next build FAIL. Resolve theo UNION trình bày premium cả hai
// phía: giữ his-form-*/his-input/his-btn-primary (form) + his-surface
// và utility mobile (chạm 48px, chữ 15-16px, nút toàn chiều ngang ở
// điện thoại); utility xung đột lấy mức mobile lớn hơn (mt-8 thay
// mt-6, mt-1.5 thay mt-1, min-h-[48px] thay min-h-[44px]).
// Không đổi nghiệp vụ/API/route/quyền/form-binding/id/aria/handler/
// chữ hiển thị — neo các hợp đồng đó bên dưới.
// Marker viết dạng regex {7} để chính test này không chứa marker.
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const notice = read('src/components/NoticeSendForm.tsx');
const markerLine = /^(<{7}|={7}|>{7})(\s|$)/m;

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

describe('dot-3310 hết conflict marker', () => {
  it('NoticeSendForm: 0 marker', () => {
    expect(notice).not.toMatch(markerLine);
  });

  it('toàn bộ src web-base-hosp: 0 file chứa marker đầu dòng', () => {
    const offenders = walk(join(appRoot, 'src'))
      .filter((p) => /\.(ts|tsx|css|json)$/.test(p))
      .filter((p) => markerLine.test(readFileSync(p, 'utf8')));
    expect(offenders).toEqual([]);
  });
});

describe('dot-3310 union premium form + mobile còn nguyên', () => {
  it('khối 1: thẻ his-form-card + his-surface mt-8, tiêu đề/ghi chú hai phía', () => {
    expect(notice).toContain('className="his-form-card his-surface mt-8 w-full"');
    expect(notice).toContain(
      'className="his-form-section-title text-xl font-extrabold tracking-tight text-slate-900"',
    );
    expect(notice).toContain(
      'className="his-form-section-note mt-2 text-[15px] leading-relaxed text-slate-700"',
    );
    expect(notice).toContain('className="his-form-grid mt-4"');
  });

  it('khối 2+3: hai ô his-input + utility mobile 48px/text-base/focus ring', () => {
    const union =
      'className="his-input mt-1.5 min-h-[48px] w-full rounded-md border border-slate-300 px-3 py-2 text-base shadow-sm focus:border-[#003087] focus:outline-none focus:ring-2 focus:ring-[#003087]"';
    expect(notice.split(union).length - 1).toBe(2);
    expect(notice.split('className="his-field"').length - 1).toBe(2);
    expect(notice.split('className="his-field-error"').length - 1).toBe(2);
  });

  it('khối 4: nút his-btn-primary + mobile 48px/toàn ngang/touch-manipulation', () => {
    expect(notice).toContain(
      'className="his-btn-primary mt-4 inline-flex min-h-[48px] w-full touch-manipulation items-center justify-center rounded-md bg-[#003087] px-5 py-2 text-[15px] font-semibold text-white shadow-sm hover:bg-[#00215C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] disabled:opacity-50 sm:w-auto"',
    );
  });

  it('nghiệp vụ/id/aria/handler/chữ hiển thị không đổi', () => {
    expect(notice).toContain("fetch('/api/hosp/notice'");
    expect(notice).toContain('noticeSendFieldError(user, message)');
    expect(notice).toContain('id="notice-send-panel"');
    expect(notice).toContain('id="notice-recipients"');
    expect(notice).toContain('id="notice-message"');
    expect(notice).toContain('id="notice-send-btn"');
    expect(notice).toContain('aria-label="Gửi thông báo"');
    expect(notice).toContain('onClick={submit}');
    expect(notice).toContain('Gửi thông báo');
    expect(notice).toContain('Người nhận (mã)');
    expect(notice).toContain('Nội dung thông báo');
    expect(notice).toContain("'Gửi tin nhắn'");
  });
});
