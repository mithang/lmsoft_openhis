import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveAdoptTarget } from '@/lib/redirect-target';

/**
 * dot-1616 (residual MRQC chắc chắn, stacked dot-1608 248be2bf4; base
 * V2.2 544f734ca): (0) BẮT BUỘC vá bypass open-redirect tab/LF/CR của
 * resolveAdoptTarget (verify dot-1608 FAIL: '/<TAB>/evil.example' qua
 * guard rồi WHATWG parser giải thành http://evil.example/) — từ chối
 * mọi ký tự điều khiển U+0000–U+001F/U+007F; CHẶN merge chuỗi MRQC tới
 * khi commit này được merge. (1) LogoutButton điều hướng /login cả khi
 * máy chủ lỗi (phiên có thể còn), lỗi mạng không thông báo, bấm đúp.
 * (2) UnreadNoticeBadge chỉ tải lúc mount, số cũ giữ nguyên khi tải lại
 * lỗi, count âm/thập phân vẫn hiện. (3) ChamDiem/HangMuc lưu theo ô
 * nhập vừa sửa chưa tải lại (ghi sang hồ sơ/loại mẫu khác), HangMuc
 * nuốt lỗi tải loại mẫu + xóa không xác nhận/bấm đúp. (4) DonXin/
 * PatientSearch/StaffByDuty/DrgGroupForm thiếu race guard, HTTP lỗi/
 * body rỗng có thể thành thành công, thử lại/tải lại sai điều kiện.
 * Giữ apiPath/payload/mặc định, không đụng Sfzh policy (parent quyết)/
 * TinNhanClient/Shell/HO71.
 * DEPENDENCY: merge chuỗi MRQC …1608–1616 và dot-1137 + dot-1242
 * trước khi lên live.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const redirect = read('src/lib/redirect-target.ts');
const logout = read('src/components/LogoutButton.tsx');
const badge = read('src/components/UnreadNoticeBadge.tsx');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');
const donXin = read('src/components/DonXinClient.tsx');
const patient = read('src/components/PatientSearch.tsx');
const staff = read('src/components/StaffByDuty.tsx');
const drg = read('src/components/DrgGroupForm.tsx');

describe('dot-1616 MRQC residual chắc chắn', () => {
  it('resolveAdoptTarget: từ chối tab/LF/CR và mọi ký tự điều khiển (bypass dot-1608)', () => {
    // dot-1996: charCode loop thay regex ký tự điều khiển (no-control-regex).
    expect(redirect).toContain('if (code <= 0x1f || code === 0x7f) return');
    for (const evil of [
      '/\t/evil.example',
      '/\n/evil.example',
      '/\r/evil.example',
      '/\r\n/evil.example',
      '/\u0000/evil.example',
      '/\u000b/evil.example',
      '/\u001f/evil.example',
      '/\u007f/evil.example',
      '/ho-so\t',
      '\t/evil.example',
    ]) {
      expect(resolveAdoptTarget(evil), JSON.stringify(evil)).toBe('/');
      // Đích cuối cùng sau WHATWG parser vẫn cùng origin.
      expect(new URL(resolveAdoptTarget(evil), 'http://127.0.0.1:3000').origin).toBe(
        'http://127.0.0.1:3000',
      );
    }
    expect(resolveAdoptTarget('/ho-so')).toBe('/ho-so');
    expect(resolveAdoptTarget('/ho-so/xem-truoc?zyh=1')).toBe('/ho-so/xem-truoc?zyh=1');
  });

  it('LogoutButton: chỉ về /login khi máy chủ xác nhận, lỗi hiện rõ, chặn bấm đúp', () => {
    expect(logout).toContain("const res = await fetch('/api/auth/logout', {");
    expect(logout).toContain("headers: { 'Content-Type': 'application/json' }");
    expect(logout).toContain('if (!res.ok || json?.ok !== true) throw new Error');
    expect(logout).toContain('Chưa đăng xuất được — phiên có thể vẫn còn. Vui lòng thử lại.');
    expect(logout).toContain('if (busyRef.current) return;');
    // Điều hướng nằm sau kiểm tra ok, không còn await fetch rồi push thẳng.
    expect(logout.indexOf('if (!res.ok')).toBeLessThan(logout.indexOf("router.push('/login')"));
  });

  it('UnreadNoticeBadge: tải lại khi focus/hiện tab, race guard, count nguyên >= 0, lỗi xóa số cũ', () => {
    expect(badge).toContain("fetch('/api/qc/thong-bao/chua-doc')");
    expect(badge).toContain("window.addEventListener('focus', onFocus);");
    expect(badge).toContain("document.addEventListener('visibilitychange', onVisibility);");
    expect(badge).toContain('const seq = ++seqRef.current;');
    expect(badge).toContain('Number.isInteger(j.count) && j.count >= 0');
    expect(badge).toContain('setCount(null);');
    expect(badge).not.toContain('setInterval');
  });

  it('ChamDiem: lưu theo loadedFor, race guard, thử lại đúng lần yêu cầu lỗi', () => {
    expect(chamDiem).toContain('const { bllx: saveBllx, zyh: saveZyh } = loadedFor;');
    expect(chamDiem).toContain('BlmbId: saveBllx,');
    expect(chamDiem).toContain('Zyh: saveZyh,');
    expect(chamDiem).toContain('body: JSON.stringify({ entity, bllx: saveBllx, blmc, zyh: saveZyh }),');
    expect(chamDiem).not.toContain('BlmbId: bllx,');
    expect(chamDiem).toContain('await load(loadedFor);');
    expect(chamDiem).toContain('onClick={() => void load(requestedFor ?? undefined)}>Thử lại</button>');
    expect(chamDiem).toContain('const seq = ++seqRef.current;');
    expect(chamDiem).toContain('const seq = ++typesSeqRef.current;');
    expect(chamDiem).toContain('bảng bên dưới và nút Lưu vẫn thuộc');
  });

  it('HangMuc: lỗi loại mẫu hiện + thử lại, lưu/xóa theo loadedFor, xóa có xác nhận', () => {
    expect(hangMuc).toContain('const [typesError, setTypesError] = useState<string | null>(null);');
    expect(hangMuc).toContain('onClick={() => void loadTypes()}>Thử lại</button>');
    expect(hangMuc).toContain('const saveBlmbId = loadedFor ?? blmbId;');
    expect(hangMuc).toContain('BlmbId: saveBlmbId,');
    expect(hangMuc).not.toContain('BlmbId: blmbId,');
    expect(hangMuc).toContain('await load(saveBlmbId);');
    expect(hangMuc).toContain('await load(loadedFor ?? blmbId);');
    expect(hangMuc).toContain('window.confirm(`Xóa hạng mục');
    expect(hangMuc).toContain('if (removingId !== null) return;');
    expect(hangMuc).toContain('onClick={() => void load(requestedFor ?? blmbId)}>Thử lại</button>');
    expect(hangMuc).toContain('body: JSON.stringify({ item }),');
  });

  it('DonXin/PatientSearch/StaffByDuty/Drg: race guard + HTTP lỗi/body rỗng là lỗi', () => {
    for (const src of [donXin, patient, staff]) {
      expect(src).toContain('const seq = ++seqRef.current;');
      expect(src).toContain('if (seq !== seqRef.current) return;');
      expect(src).toContain('if (seq === seqRef.current) setLoading(false);');
      expect(src).toContain('await res.json().catch(() => null)');
    }
    expect(donXin).toContain('await load(loadedStatus ?? status);');
    expect(donXin).toContain('(số đơn đã duyệt: ${shbhlist})');
    expect(donXin).toContain('body: JSON.stringify({ shbhlist }),');
    expect(patient).toContain('Số hồ sơ trong dữ liệu trả về cho điều kiện đã tìm: {rows.length}');
    expect(patient).toContain('Hồ sơ đang chọn thuộc lần tìm trước');
    expect(staff).toContain('Số nhân viên trong dữ liệu trả về cho điều kiện đã tìm: {rows.length}');
    expect(drg).toContain('const seq = ++singleSeqRef.current;');
    expect(drg).toContain('const seq = ++batchSeqRef.current;');
    expect(drg).toContain('json?.ok !== true ||'); // dot-1642: guard mo rong result/messages/results, khong noi
  });
});
