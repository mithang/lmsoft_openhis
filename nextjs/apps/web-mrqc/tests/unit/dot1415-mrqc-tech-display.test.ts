import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function read(rel: string): string {
  return readFileSync(join(process.cwd(), rel), 'utf8');
}

/** Chỉ dòng hiển thị (bỏ comment) để không cấm identifier trong ghi chú kỹ thuật. */
function displayed(rel: string): string {
  return read(rel)
    .split('\n')
    .filter((line) => !/^\s*(\*|\/\/)/.test(line))
    .join('\n');
}

describe('dot-1415 MRQC ẩn GUID/trường kỹ thuật hiển thị, giữ mã nghiệp vụ', () => {
  it('chon-co-so không hiện GUID tổ chức/OrgList, giữ tên cơ sở + tài khoản', () => {
    const src = displayed('src/app/chon-co-so/page.tsx');
    expect(src).not.toContain('operator.topOrganizeId ??');
    expect(src).not.toContain('OrgList`');
    expect(src).toContain('Tên cơ sở:');
    expect(src).toContain('operator.userCode');
    // vòng 18 S3: danh sách cơ sở theo liên kết nhân viên của
    // tài khoản + nút chuyển thật, vẫn không hiện GUID tổ chức
    expect(src).toContain('getUserOrgList(operator)');
    expect(src).toContain('<OrgSwitchList orgs={switchable} />');
  });

  it('loại/mẫu/cây bệnh án: bỏ Id/OrganizeId/ParentId/BllxId/BlId/MbId khỏi chi tiết, giữ mã nghiệp vụ + rowKey', () => {
    for (const rel of [
      'src/app/loai-benh-an/page.tsx',
      'src/app/mau-benh-an/page.tsx',
      'src/app/cay-benh-an/page.tsx',
      'src/app/ho-so/xem-truoc/page.tsx',
    ]) {
      const src = displayed(rel);
      for (const banned of [
        "field: 'Id'",
        "field: 'OrganizeId'",
        "field: 'ParentId'",
        "field: 'BllxId'",
        "field: 'BlId'",
        "field: 'MbId'",
      ]) {
        expect(src, `${rel} còn ${banned}`).not.toContain(banned);
      }
      expect(src).toContain("rowKeyFields={['Id']}");
    }
    expect(displayed('src/app/loai-benh-an/page.tsx')).toContain("field: 'Bllx'");
    expect(displayed('src/app/mau-benh-an/page.tsx')).toContain("field: 'Mbbm'");
    const tree = displayed('src/components/BllxTree.tsx');
    expect(tree).not.toContain("['Id',");
    expect(tree).not.toContain('fmt(selectedTemplate.OrganizeId)');
    expect(tree).not.toContain('fmt(selectedType.ParentId)');
    expect(tree).toContain('fmt(selectedTemplate.Mbbm)');
  });

  it('thông báo: bỏ NoticeId/NoticeGroupId/AppId/OpenPath khỏi chi tiết tin, giữ CreatorCode + map trạng thái', () => {
    const tabs = displayed('src/components/NoticeTabs.tsx');
    for (const banned of ["field: 'NoticeId'", "field: 'NoticeGroupId'", "field: 'AppId'", "field: 'OpenPath'"]) {
      expect(tabs).not.toContain(banned);
    }
    expect(tabs).toContain("field: 'CreatorCode'");
    expect(tabs).toContain("rowKeyFields={['Id', 'NoticeId']}");
    const groups = displayed('src/components/NoticeGroups.tsx');
    expect(groups).toContain("map: { '1': 'Đang dùng', '0': 'Ngừng dùng' }");
    expect(groups).toContain("field: 'CreatorCode'");
    const sent = displayed('src/app/thong-bao/page.tsx');
    expect(sent).toContain("map: { '0': 'Chưa gửi', '1': 'Đã gửi', '2': 'Đã đọc', '9': 'Chờ xử lý' }");
    expect(sent).not.toContain('Thời gian tạo nhóm');
  });

  it('người dùng: không hiện GUID tổ chức/người dùng, giữ tên tổ chức + tài khoản + mã nhân viên', () => {
    const list = displayed('src/app/nguoi-dung/UsersClient.tsx');
    expect(list).not.toContain('shortOrgId');
    expect(list).not.toContain('title={r.organizeId');
    expect(list).toContain('r.organizeName');
    const detail = displayed('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).not.toContain('text(row.organizeId)');
    expect(detail).not.toContain('text(row.topOrganizeId)');
    expect(detail).not.toContain('text(row.id)');
    expect(detail).toContain('row.organizeName');
    expect(detail).toContain('text(row.account)');
    expect(detail).toContain('text(row.gh)');
  });

  it('nhãn Việt: RyysGh là mã, trang chủ/SysConfig không còn nhãn API/Value thô; Sfzh/HealthCardNo không đụng', () => {
    const patient = displayed('src/app/benh-nhan-trung-tam/page.tsx');
    expect(patient).toContain("label: 'Mã bác sĩ nhập viện', field: 'RyysGh'");
    expect(patient).toContain("field: 'Sfzh'");
    expect(patient).toContain("field: 'HealthCardNo'");
    const home = displayed('src/app/page.tsx');
    expect(home).not.toContain('Điểm cuối API');
    expect(home).not.toContain('Dữ liệu thật qua API');
    expect(home).toContain("header: 'Nguồn dữ liệu'");
    expect(displayed('src/components/SysConfigClient.tsx')).not.toContain('Chỉ sửa Value');
  });
});
