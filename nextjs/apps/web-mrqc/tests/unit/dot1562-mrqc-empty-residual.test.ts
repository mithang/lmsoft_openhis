import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1562 (residual MRQC, stacked dot-1550): ChamDiemClient hiện "Chưa có
 * hạng mục chấm điểm" ngay khi chưa tải và cả khi tải lỗi, nuốt lỗi tải danh
 * sách loại mẫu (select trống lặng), và load() xóa thông báo lưu thành công
 * khi save() tải lại. DonXinClient hiện "Không có đơn xin nào … trong
 * khoảng ngày mặc định" trước khi tải xong/khi tải lỗi dù giao diện không
 * có lọc ngày. Empty nay chỉ kết luận sau tải thành công đúng điều kiện đã
 * áp dụng; lỗi tải hiện riêng kèm thử lại. Không đổi apiPath/payload/value,
 * không đụng Sfzh/TinNhan/Shell.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const donXin = read('src/components/DonXinClient.tsx');

describe('dot-1562 MRQC empty/error residual', () => {
  it('ChamDiem: phân biệt chưa tải / lỗi tải / rỗng thật của đúng loại mẫu + hồ sơ', () => {
    expect(chamDiem).toContain(
      'const [loadedFor, setLoadedFor] = useState<{ bllx: string; zyh: string } | null>(null);',
    );
    expect(chamDiem).toContain('const requested = target ?? { bllx, zyh };'); // dot-1616: tải lại/thử lại đúng điều kiện
    expect(chamDiem).toContain('setLoadedFor(requested);');
    expect(chamDiem).toContain('setLoadedFor(null);');
    expect(chamDiem).toContain("loadedFor !== null && trimmedCode(loadedFor.bllx) === trimmedCode(bllx) && trimmedCode(loadedFor.zyh) === trimmedCode(zyh) && trimmedCode(bllx) !== ''"); // dot-1919 so mã trim, dot-1993 cập nhật ghim
    expect(chamDiem).toContain("'Chưa tải được bảng chấm điểm'");
    expect(chamDiem).toContain("'Chưa tải bảng chấm điểm'");
    expect(chamDiem).toContain(
      'Loại mẫu và hồ sơ đã chọn chưa có hạng mục chấm điểm trong dữ liệu trả về.',
    );
    expect(chamDiem).toContain(
      'Bảng trống ở đây không có nghĩa là loại mẫu chưa có hạng mục chấm điểm.',
    );
    expect(chamDiem).toContain('onClick={() => void load(requestedFor ?? undefined)}>Thử lại</button>'); // dot-1616
  });

  it('ChamDiem: lỗi tải loại mẫu không bị nuốt, thông báo lưu không bị tải lại xóa', () => {
    expect(chamDiem).not.toContain('} catch {\n        setTypes([]);');
    expect(chamDiem).toContain('if (!res.ok || json?.ok !== true || !data || !Array.isArray(data.types) || !Array.isArray(data.templates))'); // dot-1616 body rỗng + dot-1642 data sai shape là lỗi
    expect(chamDiem).toContain(
      'Danh sách loại mẫu trống ở đây không có nghĩa là chưa có loại mẫu nào',
    );
    expect(chamDiem).toContain('onClick={() => void loadTypes()}>Thử lại</button>');
    // load() không tự xóa message; chỉ submit thủ công mới xóa thông báo cũ,
    // nên save() setMessage rồi await load() vẫn giữ thông báo thành công.
    const loadBody = chamDiem.slice(chamDiem.indexOf('async function load('), chamDiem.indexOf('async function save()')); // dot-1616: load(target?)
    expect(loadBody).not.toContain('setMessage(null);');
    expect(chamDiem).toContain("setMessage(`${typeof json.message === 'string' && json.message.trim() ? json.message.trim() : 'Đã lưu điểm chấm'} (loại mẫu ${saveBllx}, số nhập viện ${saveZyh})`);"); // dot-1616; dot-2138 needle đồng bộ message-string chặt
  });

  it('ChamDiem: giữ nguyên apiPath/payload tải + lưu', () => {
    expect(chamDiem).toContain("fetch('/api/qc/cay-loai-mau')");
    expect(chamDiem).toContain(
      'fetch(`/api/qc/cham-diem?bllx=${encodeURIComponent(requested.bllx)}&zyh=${encodeURIComponent(requested.zyh)}`)', // dot-1616
    );
    expect(chamDiem).toContain("fetch('/api/qc/cham-diem', {");
    expect(chamDiem).toContain('body: JSON.stringify({ entity, bllx: saveBllx, blmc, zyh: saveZyh }),'); // dot-1616: đích ghi = loadedFor
  });

  it('DonXin: empty chỉ kết luận cho đúng trạng thái đã tải thành công, bỏ khoảng ngày mặc định', () => {
    expect(donXin).not.toContain('trong khoảng ngày mặc định');
    expect(donXin).toContain('const [loadedStatus, setLoadedStatus] = useState<string | null>(null);');
    expect(donXin).toContain('setLoadedStatus(st);');
    expect(donXin).toContain('setLoadedStatus(null);');
    expect(donXin).toContain('loadedStatus === status');
    expect(donXin).toContain("'Chưa tải được danh sách đơn xin'");
    expect(donXin).toContain("'Đang tải danh sách đơn xin…'");
    expect(donXin).toContain('Chưa có đơn xin bệnh án nào trong dữ liệu trả về.');
    expect(donXin).toContain('trong dữ liệu trả về.`');
    expect(donXin).toContain(
      'Danh sách trống ở đây không có nghĩa là không có đơn xin nào.',
    );
    expect(donXin).toContain('onClick={() => void load(requestedStatus)}>Thử lại</button>'); // dot-1616: thử lại đúng lần yêu cầu lỗi
  });

  it('DonXin: giữ nguyên apiPath/payload phê duyệt', () => {
    expect(donXin).toContain('fetch(`/api/qc/don-xin?applyStutas=${encodeURIComponent(st)}`)');
    expect(donXin).toContain("fetch('/api/qc/don-xin/phe-duyet', {");
    expect(donXin).toContain('body: JSON.stringify({ shbhlist }),');
    expect(donXin).toContain("if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : 'Phê duyệt thất bại');"); // dot-1616 body rỗng là lỗi; dot-2138 needle đồng bộ error-string chặt
  });
});
