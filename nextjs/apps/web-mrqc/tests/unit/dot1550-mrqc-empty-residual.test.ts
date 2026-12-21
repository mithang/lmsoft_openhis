import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1550 (residual MRQC, stacked dot-1538): SysConfigClient từng hiện
 * "dữ liệu mẫu MRQC hiện có 0 dòng" cả khi lọc từ khóa không khớp và khi
 * tải lỗi (rows bị xóa); HangMucClient hiện "dữ liệu mẫu hiện chưa có hạng
 * mục" ngay khi chưa chọn/tải loại mẫu và cả khi tải lỗi. Empty nay chỉ kết
 * luận sau tải thành công đúng điều kiện đã áp dụng; lỗi tải hiện riêng kèm
 * thử lại. Không đổi apiPath/payload/value, không đụng Sfzh/TinNhan/Shell.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const sysConfig = read('src/components/SysConfigClient.tsx');
const caiDat = read('src/app/cai-dat/page.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');

describe('dot-1550 MRQC empty/error residual', () => {
  it('SysConfig: bỏ khẳng định tĩnh 0 dòng, empty theo từ khóa đã tải thành công', () => {
    for (const src of [sysConfig, caiDat]) {
      expect(src).not.toContain('dữ liệu mẫu MRQC hiện có 0 dòng');
      expect(src).not.toContain('DB demo có 0 dòng nên danh sách rỗng là đúng');
      expect(src).not.toContain('DB demo 0 dòng → danh sách rỗng là đúng');
    }
    expect(sysConfig).toContain('const [loadedKeyword, setLoadedKeyword] = useState<string | null>(null);');
    expect(sysConfig).toContain('setLoadedKeyword(kw);');
    expect(sysConfig).toContain('setLoadedKeyword(null);');
    expect(sysConfig).toContain('!rows.length && !loading && !loadError && loadedKeyword !== null');
    expect(sysConfig).toContain('Không tìm thấy dòng cấu hình nào khớp từ khóa');
    expect(sysConfig).toContain('Chưa có dòng cấu hình nào trong dữ liệu trả về của tổ chức này.');
    expect(sysConfig).toContain('Số dòng khớp từ khóa đã tìm “${loadedKeyword.trim()}”: ${rows.length}'); // dot-1608: đếm gắn từ khóa đã tìm
  });

  it('SysConfig: lỗi tải riêng kèm thử lại, giữ nguyên apiPath/payload ghi', () => {
    expect(sysConfig).toContain('const [loadError, setLoadError] = useState(\'\');');
    expect(sysConfig).toContain('Danh sách trống ở đây không có nghĩa là chưa có dòng cấu hình nào.');
    expect(sysConfig).toContain('onClick={() => void load(requestedKeyword)}>Thử lại</button>'); // dot-1608: thử lại đúng lần yêu cầu lỗi
    expect(sysConfig).toContain('fetch(`/api/qc/cai-dat?keyword=${encodeURIComponent(kw)}`)');
    expect(sysConfig).toContain("fetch('/api/qc/cai-dat', {");
    expect(sysConfig).toContain('body: JSON.stringify({ code, value }),');
  });

  it('HangMuc: phân biệt chưa tải / lỗi tải / rỗng thật của loại mẫu đã chọn', () => {
    expect(hangMuc).not.toContain('Dữ liệu mẫu hiện chưa có hạng mục gắn loại mẫu');
    expect(hangMuc).not.toContain('placeholder="bản gốc"');
    expect(hangMuc).toContain('placeholder="Mã loại mẫu bệnh án"');
    expect(hangMuc).toContain('const [loadedFor, setLoadedFor] = useState<string | null>(null);');
    expect(hangMuc).toContain('setLoadedFor(id);');
    expect(hangMuc).toContain('setLoadedFor(null);');
    expect(hangMuc).toContain("trimmedCode(loadedFor) === trimmedCode(blmbId) && trimmedCode(blmbId) !== ''"); // dot-1960 applied đệm
    expect(hangMuc).toContain("'Chưa tải được hạng mục'");
    expect(hangMuc).toContain("'Chưa tải hạng mục'");
    expect(hangMuc).toContain(
      'Loại mẫu đã chọn chưa có hạng mục trong dữ liệu trả về — thêm mới bằng biểu mẫu bên dưới.',
    );
    expect(hangMuc).toContain('Danh sách trống ở đây không có nghĩa là loại mẫu chưa có hạng mục.');
    expect(hangMuc).toContain('onClick={() => void load(requestedFor ?? blmbId)}>Thử lại</button>'); // dot-1616: thử lại đúng lần yêu cầu lỗi
  });

  it('HangMuc: giữ nguyên apiPath/payload thêm-sửa-xóa', () => {
    expect(hangMuc).toContain('fetch(`/api/qc/hang-muc?blmbId=${encodeURIComponent(id)}`)');
    expect(hangMuc).toContain("fetch('/api/qc/hang-muc', {");
    expect(hangMuc).toContain('body: JSON.stringify({ item }),');
    expect(hangMuc).toContain('fetch(`/api/qc/hang-muc?id=${encodeURIComponent(String(id))}`, { method: \'DELETE\' })');
    // dot-2146: needle cu stale — production dot-2123 chat hon: Id
    // toan khoang trang trim thanh insert + Id null (khong update/0 gia).
    expect(hangMuc).toContain("czlx: form.Id.trim() ? 'update' : 'insert',");
    expect(hangMuc).toContain('Id: form.Id.trim() ? Number(form.Id.trim()) : null,');
    expect(hangMuc).not.toContain("czlx: form.Id ? 'update' : 'insert',");
  });
});
