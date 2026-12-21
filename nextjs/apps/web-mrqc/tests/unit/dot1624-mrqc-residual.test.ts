import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1624 (residual MRQC chắc chắn, stacked dot-1616 e7c1876ae; base
 * V2.2 544f734ca): (1) TinNhanClient nuốt lỗi tải tin đã gửi/tin chờ xử
 * lý/danh sách bác sĩ thành danh sách trống (đọc thành chưa có tin/bác
 * sĩ), một bên lỗi xóa cả hai, thiếu race guard, rỗng kết luận cho
 * trạng thái chưa tải. (2) Nhãn đếm khi tải lại: UsersClient/
 * SsoAdminGrids gắn từ khóa/khoa/trang MỚI vào số của lần tải trước;
 * SysConfigClient đếm không tự ghi là số cũ khi đang tải lại.
 * (3) Giới thiệu ManageBrowse còn khẳng định cũ "5 trang / dữ liệu demo
 * ít" trong khi khung dùng cho nhiều trang duyệt chỉ-đọc và lượng dữ
 * liệu do dữ liệu thật quyết định.
 * Giữ apiPath/payload/mặc định, không đụng Sfzh policy (parent quyết)/
 * Shell/HO71.
 * DEPENDENCY: merge chuỗi MRQC …1616–1624 và dot-1137 + dot-1242
 * trước khi lên live.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const tinNhan = read('src/components/TinNhanClient.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');
const sso = read('src/components/SsoAdminGrids.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const manageBrowse = read('src/components/ManageBrowse.tsx');

describe('dot-1624 MRQC residual chắc chắn', () => {
  it('TinNhan: lỗi tải hiện riêng + thử lại đúng lần yêu cầu, không nuốt thành trống', () => {
    expect(tinNhan).toContain('const [sentError, setSentError] = useState<string | null>(null);');
    expect(tinNhan).toContain('const [dclError, setDclError] = useState<string | null>(null);');
    expect(tinNhan).toContain('const [doctorsError, setDoctorsError] = useState<string | null>(null);');
    expect(tinNhan).toContain('Danh sách trống ở đây không có nghĩa là chưa có tin đã gửi nào.');
    expect(tinNhan).toContain('Danh sách trống ở đây không có nghĩa là không có tin chờ xử lý nào.');
    expect(tinNhan).toContain('Danh sách bác sĩ trống ở đây không có nghĩa là chưa có bác sĩ nào');
    expect(tinNhan).toContain('onClick={() => void loadSent(requestedStatus)}>Thử lại</button>');
    expect(tinNhan).toContain('onClick={() => void loadDoctors()}>Thử lại</button>');
    // Không còn nuốt lỗi kiểu cũ.
    expect(tinNhan).not.toContain('setSent(ja.ok ? (ja.data ?? []) : []);');
    expect(tinNhan).not.toContain('setDoctors(json.ok ? (json.data ?? []) : []);');
    // HTTP lỗi / body rỗng là lỗi tải, kể cả khi gửi tin.
    expect(tinNhan).toContain('if (!res.ok || json?.ok !== true || !Array.isArray(json.data))'); // dot-1642: data sai shape là lỗi
    expect(tinNhan).toContain('Không tải được danh sách bác sĩ (HTTP ${res.status})'); // dot-1642 guard Array.isArray o tren
    // dot-2133: production đã chặt hơn needle cũ — error không phải
    // chuỗi có nội dung (số/object/trắng) lùi fallback, không hiện rác;
    // khóa đúng hành vi thật ở TinNhanClient, không nới guard.
    expect(tinNhan).toContain(
      "if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : 'Gửi tin nhắn thất bại');",
    );
    expect(tinNhan).not.toContain("throw new Error(json?.error ?? 'Gửi tin nhắn thất bại')");
    expect(tinNhan).toContain('await res.json().catch(() => null)');
  });

  it('TinNhan: hai danh sách độc lập, race guard, rỗng/đếm theo trạng thái đã tải', () => {
    expect(tinNhan).toContain('await Promise.allSettled([');
    expect(tinNhan).toContain('const seq = ++seqRef.current;');
    expect(tinNhan).toContain('const seq = ++doctorsSeqRef.current;');
    expect(tinNhan).toContain('if (seq !== seqRef.current) return;');
    expect(tinNhan).toContain('setLoadedStatus(st);');
    expect(tinNhan).toContain('loadedStatus === status');
    expect(tinNhan).toContain('Số tin trong dữ liệu trả về cho trạng thái đã tải: {sent.length}');
    expect(tinNhan).toContain('Số tin chờ xử lý trong dữ liệu trả về: {dcl.length}');
    expect(tinNhan).toContain('đang tải lại, danh sách bên dưới là của lần tải trước');
    // Tải lại sau gửi theo trạng thái đã tải, đổi tab xóa kết quả gửi cũ.
    expect(tinNhan).toContain('await loadSent(loadedStatus ?? status);');
    expect(tinNhan).toContain('body: JSON.stringify({ sendvo: form, zyysgh }),');
    expect(tinNhan).toContain('`/api/qc/thong-bao/da-gui?status=${encodeURIComponent(st)}`');
    expect(tinNhan).toContain("'/api/qc/thong-bao/da-gui?status=9&dcl=1'");
    expect(tinNhan).toContain("fetch('/api/qc/bac-si')");
  });

  it('Users/SsoAdmin: nhãn đếm/rỗng/phân trang gắn điều kiện đã tải, ghi rõ số cũ khi tải lại', () => {
    expect(users).toContain('setLoaded({ keyword: appliedKeyword, dept, page, pageSize });');
    expect(users).toContain('khớp từ khóa đã tải “${loaded.keyword.trim()}”');
    expect(users).not.toContain('khớp từ khóa “${appliedKeyword.trim()}”');
    expect(users).toContain('Trang {loaded?.page ?? page} / {totalPages}');
    expect(users).toContain('đang tải lại, số này là của lần tải trước');
    expect(sso).toContain('setLoadedApplied(applied);');
    expect(sso).toContain('khớp từ khóa đã tải “${loadedApplied}”');
    expect(sso).not.toContain('khớp từ khóa đã tìm “${applied}”');
    expect(sso).toContain("emptyProps(state.grid, state.loadedApplied, 'dòng nhật ký')");
    expect(sso).toContain("emptyProps(state.grid, state.loadedApplied, 'vai trò')");
    expect(sysConfig).toContain(
      "{loading && loadedKeyword !== null ? ' — đang tải lại, số này là của lần tải trước' : ''}",
    );
  });

  it('ManageBrowse intro: bỏ khẳng định 5 trang / dữ liệu demo ít', () => {
    expect(manageBrowse).not.toContain('dùng chung cho 5 trang');
    expect(manageBrowse).not.toContain('(dữ liệu demo ít');
    expect(manageBrowse).toContain('các trang duyệt chỉ-đọc của MRQC');
    expect(manageBrowse).toContain('phân trang client 5 dòng/trang trên dữ liệu đã tải');
  });
});
