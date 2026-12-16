import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: trường select/radio cố định gốc MRMS không để text tự do. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-225 select MRMS', () => {
  it('MrmsParity hỗ trợ options/defaultValue cho grid + write form', () => {
    const t = read('src/components/MrmsParity.tsx');
    expect(t).toContain('options?: { value: string; label: string }[]; defaultValue?: string');
    expect(t).toContain('<select className={inputCls}');
  });
  it('blzt tab ký nhận 1/2/3/4 mặc định 1; write blzt select bắt buộc', () => {
    const t = read('src/app/nhan-ho-so/page.tsx');
    expect(t).toContain('"defaultValue": "1"');
    for (const v of ['1', '2', '3', '4']) expect(t).toContain(`value:'${v}'`);
    expect(t).not.toContain("label:'Trạng thái (1/2/3/4)'");
  });
  it('bllx EnumBllx 1-6 và isToLock 1 khóa/2 mở khóa là select', () => {
    const t = read('src/app/nhan-ho-so/xem-truoc/page.tsx');
    expect(t).toContain("value:'5',label:'5 — Trang đầu bệnh án'");
    expect(t).toContain("value:'1',label:'1 — Khóa'");
    expect(t).toContain("value:'2',label:'2 — Mở khóa'");
    expect(read('src/app/nhan-ho-so/xem-truoc-v2/page.tsx')).toContain('"value":"6"');
  });
  it('bazt Enumbazt 1/2/3, blzt xuất viện, RYTJ/XB trang đầu là select', () => {
    expect(read('src/app/trang-dau-benh-an/page.tsx')).toContain('"value":"3","label":"3 — Đã lưu trữ"');
    expect(read('src/app/trang-dau-benh-an/tra-cuu-xuat-vien/page.tsx')).toContain('"value":"3","label":"3 — Đã ký nhận"');
    const t = read('src/app/trang-dau-benh-an/chinh-sua/page.tsx');
    expect(t).toContain("name:'RYTJ',label:'Đường nhập viện (RYTJ)',required:true,options:");
    expect(t).toContain("name:'XB',label:'Giới tính (XB)',required:true,options:");
    expect(t).toContain("value:'9',label:'9 — Khác'");
  });
});
