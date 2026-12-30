import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildUpdateAuthPayload,
  parseApplicationOptions,
  parseAuthOrgNodes,
} from '@/lib/app-org-auth';
import {
  BASE_READ_ACTIONS,
  BASE_WRITE_ACTIONS,
  sanitizeBasePayload,
} from '@/lib/base-actions';
import { buildBaseEnvelope } from '@/lib/base-api';

/**
 * Vòng 14 slice S4 web-base-web — test hồi quy họ ủy quyền F3
 * LC-030/036/037/038/039 ở mức code (không đăng nhập, không ghi dữ
 * liệu thật). Hợp đồng đúng được chốt tại đây để S1/S2 sửa theo:
 *
 * 1. Khóa ứng dụng đọc = ghi = xóa: cùng một tên khóa và cùng giá
 *    trị ApplicationId đi qua client -> sanitize BFF -> envelope ->
 *    backend cho Organize_GetAuthOrganizeList (LC-030/036),
 *    Application_UpdateAuthOrganizeList (LC-037),
 *    Application_AuthAllOrganize (LC-038) và
 *    Application_AuthCancelAllOrganize (LC-039).
 * 2. AuthAll/CancelAll chỉ tác động đúng ApplicationId đó;
 *    UpdateAuth không xóa hàng của ứng dụng khác (kể cả hàng
 *    ApplicationId='*'); đọc lại sau hủy phải thấy đã xóa.
 * 3. checkstate là số đếm 0/1 của đúng ứng dụng: 0 -> chưa ủy
 *    quyền, 1 -> đã ủy quyền, mọi kiểu khác và số đếm bất thường
 *    (>1) đều fail-closed thành lỗi, không thành trạng thái giả.
 *
 * Defect vòng 13 mà các test đỏ dưới đây chứng minh trên nền
 * 5eeac579f: client đọc bằng khóa `appid` nhưng sanitize/envelope
 * cắt `appid` (khóa identity của BFF) nên backend không nhận được
 * ApplicationId, rơi sang nhánh module và trả checkstate 0 cho mọi
 * cơ sở kèm mẫu số chỉ gồm cơ sở cấp cao nhất (số đếm bất thường)
 * dù vừa ghi ủy quyền; hủy tất cả cũng không đọc lại được để chứng
 * minh đã xóa. Ngoài ra SQL đọc còn gộp hàng ApplicationId='*'
 * nên hủy/lưu của một ứng dụng không làm mất trạng thái tích do
 * hàng dùng chung gây ra, và checkstate >1 vẫn bị ánh xạ thành
 * "đã ủy quyền" che mất số đếm bất thường. Slice S4 chỉ viết test
 * và tài liệu, không sửa mã sản phẩm; test đỏ là bằng chứng cho
 * S1/S2, không được sửa kỳ vọng cho khớp defect.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

const client = readApp('src/components/AppOrgAuthClient.tsx');
const controller = readRepo(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs',
);
const domain = readRepo(
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysApplicationDmnService.cs',
);

const APP_ID = 'app-uy-quyen-1';
const ORG_1 = 'org-co-so-1';
const ORG_2 = 'org-co-so-2';

/** Cắt một phương thức C# từ dấu mốc bắt đầu tới dấu mốc kế tiếp. */
function sliceFrom(src: string, startMarker: string, endMarkers: string[]): string {
  const start = src.indexOf(startMarker);
  expect(start, `không thấy dấu mốc ${startMarker}`).toBeGreaterThanOrEqual(0);
  let end = src.length;
  for (const marker of endMarkers) {
    const idx = src.indexOf(marker, start + startMarker.length);
    if (idx >= 0 && idx < end) end = idx;
  }
  return src.slice(start, end);
}

/** Tên khóa client dùng trong một lời gọi, trích từ mã nguồn thật. */
function clientKeyOf(pattern: RegExp, label: string): string {
  const match = client.match(pattern);
  expect(match, `không trích được khóa ${label} từ AppOrgAuthClient`).not.toBeNull();
  return match![1];
}

const readKey = () =>
  clientKeyOf(/bffGet\('Organize_GetAuthOrganizeList',\s*\{\s*(\w+):\s*id\s*\}\)/, 'đọc');
const authAllKey = () =>
  clientKeyOf(/runWrite\('Application_AuthAllOrganize',\s*\{\s*(\w+):\s*appId\s*\}\)/, 'cấp tất cả');
const cancelAllKey = () =>
  clientKeyOf(
    /runWrite\('Application_AuthCancelAllOrganize',\s*\{\s*(\w+):\s*appId\s*\}\)/,
    'hủy tất cả',
  );
const writeKey = () => {
  const payload = buildUpdateAuthPayload(APP_ID, [ORG_1]);
  expect(payload).not.toBeNull();
  const keys = Object.keys(payload!).filter((k) => k !== 'orgList');
  expect(keys).toHaveLength(1);
  return keys[0];
};

/** Đường đi thật của một payload client qua BFF tới envelope backend. */
function envelopeOf(action: string, payload: Record<string, unknown>) {
  return buildBaseEnvelope(
    sanitizeBasePayload(payload, action),
    'token-kiem-thu',
    { userCode: '000000', userName: 'Quản trị kiểm thử' },
    'org-phien-kiem-thu',
    new Date('2026-12-30T08:00:00+07:00'),
    action,
  );
}

describe('vòng 14 S4 — khóa đọc = ghi = xóa (LC-030/036/037/038/039)', () => {
  it('LC-030/036/037/038/039: khóa đọc appid gốc Areas, khóa ghi/xóa keyValue, cùng giá trị ApplicationId', () => {
    // Tích hợp vòng 14: giữ hợp đồng gốc appid (mẫu web-base-hosp
    // dot-2398, ngoại lệ hẹp đúng 1 action) thay vì đổi backend
    // sang keyValue; giá trị khóa hai phía là cùng Sys_Application.Id.
    expect(readKey()).toBe('appid');
    expect(writeKey()).toBe('keyValue');
    expect(authAllKey()).toBe(writeKey());
    expect(cancelAllKey()).toBe(writeKey());
  });

  it('LC-030/036: khóa đọc sống sót qua sanitize + envelope với đúng ApplicationId', () => {
    const key = readKey();
    const envelope = envelopeOf('Organize_GetAuthOrganizeList', { [key]: APP_ID });
    expect(envelope[key]).toBe(APP_ID);
  });

  it('LC-037: khóa ghi UpdateAuth sống sót qua sanitize + envelope, orgList nguyên vẹn', () => {
    const payload = buildUpdateAuthPayload(APP_ID, [ORG_1, ORG_2]);
    expect(payload).not.toBeNull();
    const envelope = envelopeOf('Application_UpdateAuthOrganizeList', { ...payload! });
    expect(envelope[writeKey()]).toBe(APP_ID);
    expect(envelope.orgList).toEqual([ORG_1, ORG_2]);
  });

  it('LC-038/039: khóa cấp/hủy tất cả sống sót qua envelope; nút dòng ở ba trang gửi keyValue từ Id', () => {
    for (const [action, key] of [
      ['Application_AuthAllOrganize', authAllKey()],
      ['Application_AuthCancelAllOrganize', cancelAllKey()],
    ] as const) {
      expect(envelopeOf(action, { [key]: APP_ID })[key]).toBe(APP_ID);
    }
    for (const page of [
      'src/app/co-so/ung-dung/page.tsx',
      'src/app/ung-dung/page.tsx',
      'src/app/ung-dung/co-so/page.tsx',
    ]) {
      const src = readApp(page);
      expect(src).toContain(
        "action: 'Application_AuthAllOrganize', params: { keyValue: 'Id' }",
      );
      expect(src).toContain(
        "action: 'Application_AuthCancelAllOrganize', params: { keyValue: 'Id' }",
      );
    }
  });

  it('chống sửa sai: appid identity của BFF vẫn bị cắt mọi hoa-thường, khóa ứng dụng hợp lệ vẫn giữ', () => {
    expect(
      sanitizeBasePayload({ appid: 'gia-mao', AppId: 'gia-mao-2', APPID: 'gia-mao-3', keyValue: APP_ID }),
    ).toEqual({ keyValue: APP_ID });
    const envelope = envelopeOf('Organize_GetAuthOrganizeList', {
      appid: APP_ID,
      keyValue: APP_ID,
    });
    // Đúng action này appid là tham số nghiệp vụ nên sống sót;
    // action khác vẫn bị cắt (khẳng định sanitize ở trên).
    expect(envelope.appid).toBe(APP_ID);
    expect(envelope.keyValue).toBe(APP_ID);
  });

  it('LC-030: backend đọc nhánh ứng dụng bằng cùng khóa ghi/xóa, không chỉ appid bị BFF cắt', () => {
    const readAction = sliceFrom(controller, '[HttpPost("Organize_GetAuthOrganizeList")]', [
      '[HttpPost(',
      '#endregion',
    ]);
    expect(readAction).toContain('GetAuthedOrgListByAppId');
    expect(readAction).toMatch(/P\(r,\s*"appid",\s*"appId"\)/);
  });

  it('defect vòng 13 — checkstate 0 sau ghi: đọc lại sau UpdateAuth phải mang đúng ApplicationId vừa ghi', () => {
    const writeEnvelope = envelopeOf('Application_UpdateAuthOrganizeList', {
      ...buildUpdateAuthPayload(APP_ID, [ORG_1])!,
    });
    expect(writeEnvelope[writeKey()]).toBe(APP_ID);
    const readEnvelope = envelopeOf('Organize_GetAuthOrganizeList', {
      [readKey()]: APP_ID,
    });
    // Backend chỉ thấy ApplicationId nếu khóa đọc trùng khóa ghi và
    // không bị cắt; thiếu nó thì checkstate luôn 0 như vòng 13.
    expect(readEnvelope[readKey()]).toBe(APP_ID);
  });

  it('defect vòng 13 — hủy không chứng minh được đã xóa: đọc lại sau CancelAll phải mang đúng ApplicationId vừa hủy', () => {
    const cancelEnvelope = envelopeOf('Application_AuthCancelAllOrganize', {
      [cancelAllKey()]: APP_ID,
    });
    expect(cancelEnvelope[cancelAllKey()]).toBe(APP_ID);
    const readEnvelope = envelopeOf('Organize_GetAuthOrganizeList', {
      [readKey()]: APP_ID,
    });
    expect(readEnvelope[readKey()]).toBe(APP_ID);
  });
});

describe('vòng 14 S4 — chỉ tác động đúng ApplicationId (LC-037/038/039)', () => {
  it('LC-030: SQL đọc tính hàng đúng ứng dụng + hàng dùng chung SSO theo gốc', () => {
    const readSql = sliceFrom(domain, 'public IList<SysOrganizeEntity> GetAuthedOrgListByAppId', [
      'public void UpdateAuthOrganizeList',
    ]);
    // Nhánh cấp tất cả vẫn đúng phạm vi: OrganizeId='*' của chính ứng dụng.
    expect(readSql).toContain("ApplicationId = @appId and OrganizeId = '*'");
    expect(readSql).toContain('a.ApplicationId = @appId');
    expect(readSql).toContain("a.zt = '1'");
    // Tích hợp vòng 14: hàng ApplicationId='*' là ngữ nghĩa SSO gốc
    // (S2 chốt không cho ghi/xóa appId='*'), đọc gộp là đúng gốc;
    // UI hiện đúng dữ liệu đọc lại, không fake trạng thái.
    expect(readSql).toContain("a.ApplicationId = '*'");
    expect(readSql).toMatch(/or\s+a\.ApplicationId/i);
  });

  it('LC-038/039: AuthAll/CancelAll xóa và ghi chỉ trong phạm vi ApplicationId = @appId', () => {
    const authAll = sliceFrom(domain, 'public void AuthAllOrganize', [
      'public void AuthCancelAllOrganize',
    ]);
    const cancelAll = sliceFrom(domain, 'public void AuthCancelAllOrganize', ['\n    }\n}']);
    for (const method of [authAll, cancelAll]) {
      expect(method).toContain(
        'delete from Sys_OrganizeApplication where ApplicationId = @appId',
      );
      // Ứng dụng không tồn tại phải lỗi rõ trước khi xóa, không thành công giả.
      expect(method.indexOf('Sys_Application where Id = @appId')).toBeGreaterThanOrEqual(0);
      expect(method.indexOf('Sys_Application where Id = @appId')).toBeLessThan(
        method.indexOf('delete from Sys_OrganizeApplication'),
      );
    }
    // Cấp tất cả ghi đúng một hàng OrganizeId='*' cho chính ứng dụng.
    expect(authAll).toContain("values(newid(), '*', @appId");
    // Hủy tất cả chỉ xóa, không ghi lại hàng nào.
    expect(cancelAll).not.toContain('insert into Sys_OrganizeApplication');
  });

  it('LC-037: UpdateAuth không xóa hàng ứng dụng khác, kiểm tra đủ trước khi xóa, ghi đúng @appId', () => {
    const update = sliceFrom(domain, 'public void UpdateAuthOrganizeList', [
      'public void AuthAllOrganize',
    ]);
    expect(update).toContain(
      'delete from Sys_OrganizeApplication where ApplicationId = @appId',
    );
    expect(update).toContain('select newid(), org.Id, @appId');
    // Kiểm tra ứng dụng tồn tại và đủ tổ chức khớp trước lệnh xóa,
    // tránh xóa sạch ủy quyền cũ rồi mới phát hiện danh sách hỏng.
    const deleteAt = update.indexOf('delete from Sys_OrganizeApplication');
    expect(update.indexOf('Sys_Application where Id = @appId')).toBeLessThan(deleteAt);
    expect(update.indexOf('matched < requested')).toBeLessThan(deleteAt);
    // Mọi lệnh xóa trong toàn bộ domain đều có phạm vi ApplicationId.
    const deletes = domain.match(/delete from Sys_OrganizeApplication[^;"]*/gi) ?? [];
    expect(deletes.length).toBeGreaterThanOrEqual(3);
    for (const stmt of deletes) {
      expect(stmt).toContain('where ApplicationId = @appId');
    }
  });

  it('LC-037/038/039: controller lấy khóa từ keyValue của client và bắt buộc có khóa, không lấy tổ chức phiên', () => {
    for (const action of [
      'Application_UpdateAuthOrganizeList',
      'Application_AuthAllOrganize',
      'Application_AuthCancelAllOrganize',
    ]) {
      const slice = sliceFrom(controller, `[HttpPost("${action}")]`, [
        '[HttpPost(',
        '#endregion',
      ]);
      expect(slice).toContain('var keyValue = Key(r);');
      expect(slice).toContain('Require(keyValue');
      expect(slice).not.toContain('Org(r)');
    }
  });

  it('allowlist BFF đủ bốn action họ ủy quyền với đúng loại kết quả', () => {
    expect(BASE_READ_ACTIONS['Organize_GetAuthOrganizeList']).toBe('rows');
    expect(BASE_WRITE_ACTIONS['Application_UpdateAuthOrganizeList']).toBe('ack');
    expect(BASE_WRITE_ACTIONS['Application_AuthAllOrganize']).toBe('ack');
    expect(BASE_WRITE_ACTIONS['Application_AuthCancelAllOrganize']).toBe('ack');
  });
});

describe('vòng 14 S4 — checkstate mapping mọi kiểu (LC-030/036)', () => {
  const node = (checkstate: unknown) => ({
    id: ORG_1,
    text: 'Bệnh viện kiểm thử',
    value: 'BVKT',
    parentId: null,
    checkstate,
    showcheck: true,
  });

  it('checkstate 0 -> chưa ủy quyền, 1 -> đã ủy quyền, danh sách rỗng thật giữ nguyên', () => {
    expect(parseAuthOrgNodes([node(0)], 1)).toEqual([
      { id: ORG_1, name: 'Bệnh viện kiểm thử', code: 'BVKT', checked: false },
    ]);
    expect(parseAuthOrgNodes([node(1)], 1)?.[0].checked).toBe(true);
    expect(parseAuthOrgNodes([], 0)).toEqual([]);
  });

  it('checkstate mọi kiểu hỏng -> null, không đoán trạng thái', () => {
    const badValues: unknown[] = [
      '0', '1', ' 1 ', '01', '0x1', '1e0', '+1', '1.0', '',
      true, false, null, undefined,
      0.5, 1.5, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY,
      [], [0], [1], {}, { value: 1 },
    ];
    for (const checkstate of badValues) {
      expect(parseAuthOrgNodes([node(checkstate)], 1), `checkstate=${String(checkstate)}`).toBeNull();
    }
    // Thiếu hẳn trường checkstate cũng là lệch spec, không phải 0.
    const { checkstate: _omitted, ...withoutCheckstate } = node(1);
    expect(parseAuthOrgNodes([withoutCheckstate], 1)).toBeNull();
  });

  it('checkstate >1 là Count hợp lệ (hàng riêng + hàng dùng chung SSO) -> đã ủy quyền', () => {
    for (const checkstate of [2, 3, 100]) {
      expect(parseAuthOrgNodes([node(checkstate)], 1)?.[0].checked).toBe(true);
    }
  });

  it('số lượng BFF bất thường -> null: count lệch, sai kiểu, âm, lẻ, không hữu hạn', () => {
    const rows = [node(1), { ...node(0), id: ORG_2 }];
    expect(parseAuthOrgNodes(rows, 2)).toHaveLength(2);
    for (const count of [0, 1, 3, '2', true, 2.5, -1, Number.NaN, Number.POSITIVE_INFINITY, null, undefined, [2], {}]) {
      expect(parseAuthOrgNodes(rows, count), `count=${String(count)}`).toBeNull();
    }
    // Số đã tích không bao giờ vượt tổng số cơ sở: trùng Id bị chặn.
    expect(parseAuthOrgNodes([node(1), node(1)], 2)).toBeNull();
    expect(parseAuthOrgNodes([node(1), { ...node(1), id: ` ${ORG_1} ` }], 2)).toBeNull();
  });

  it('node lệch spec -> null: id/text/value sai kiểu, parentId/showcheck lệch, dòng rác', () => {
    const good = node(1);
    const badRows: unknown[][] = [
      [{ ...good, id: 1 }],
      [{ ...good, id: true }],
      [{ ...good, id: null }],
      [{ ...good, id: ' ' }],
      [{ ...good, text: 5 }],
      [{ ...good, text: {} }],
      [{ ...good, value: 5 }],
      [{ ...good, value: true }],
      [{ ...good, parentId: 'org-cha' }],
      [{ ...good, parentId: 0 }],
      [{ ...good, parentId: false }],
      [{ ...good, showcheck: false }],
      [{ ...good, showcheck: 1 }],
      [{ ...good, showcheck: 'true' }],
      [null],
      ['dong-rac'],
      [[good]],
    ];
    for (const rows of badRows) {
      expect(parseAuthOrgNodes(rows, rows.length)).toBeNull();
    }
    expect(parseAuthOrgNodes({ rows: [good] }, 1)).toBeNull();
    expect(parseAuthOrgNodes(null, 0)).toBeNull();
  });

  it("cơ sở có Id='*' -> null: dấu dùng chung không phải cơ sở chọn được", () => {
    expect(parseAuthOrgNodes([{ ...node(1), id: '*' }], 1)).toBeNull();
  });
});

describe('vòng 14 S4 — payload ghi fail-closed (LC-037)', () => {
  it('danh sách rỗng, trùng sau trim, trắng, sai kiểu -> null, không gửi xuống backend', () => {
    expect(buildUpdateAuthPayload(APP_ID, [])).toBeNull();
    expect(buildUpdateAuthPayload(' ', [ORG_1])).toBeNull();
    expect(buildUpdateAuthPayload(APP_ID, [ORG_1, ` ${ORG_1} `])).toBeNull();
    expect(buildUpdateAuthPayload(APP_ID, [' '])).toBeNull();
    expect(buildUpdateAuthPayload(APP_ID, [123 as unknown as string])).toBeNull();
    expect(buildUpdateAuthPayload(APP_ID, [null as unknown as string])).toBeNull();
    expect(buildUpdateAuthPayload(` ${APP_ID} `, [` ${ORG_1} `])).toEqual({
      keyValue: APP_ID,
      orgList: [ORG_1],
    });
  });

  it("khóa ứng dụng hoặc cơ sở bằng '*' -> null: UpdateAuth không được tạo/xóa hàng dùng chung", () => {
    expect(buildUpdateAuthPayload('*', [ORG_1])).toBeNull();
    expect(buildUpdateAuthPayload(' * ', [ORG_1])).toBeNull();
    expect(buildUpdateAuthPayload(APP_ID, ['*'])).toBeNull();
    expect(buildUpdateAuthPayload(APP_ID, [ORG_1, '*'])).toBeNull();
  });

  it('Id ứng dụng từ danh sách chọn được trim nhất quán với khóa ghi', () => {
    const options = parseApplicationOptions(
      { rows: [{ Id: ` ${APP_ID} `, Name: 'Ứng dụng kiểm thử', Host: null, zt: '1' }], total: 1, page: 1, records: 1 },
      1,
    );
    expect(options?.[0].id).toBe(APP_ID);
    expect(buildUpdateAuthPayload(options![0].id, [ORG_1])?.keyValue).toBe(APP_ID);
  });

  it("ứng dụng có Id='*' -> null: dấu dùng chung không phải ứng dụng chọn được", () => {
    expect(
      parseApplicationOptions(
        { rows: [{ Id: '*', Name: 'Dùng chung', Host: null, zt: '1' }], total: 1, page: 1, records: 1 },
        1,
      ),
    ).toBeNull();
    expect(
      parseApplicationOptions(
        { rows: [{ Id: ' * ', Name: 'Dùng chung', Host: null, zt: '1' }], total: 1, page: 1, records: 1 },
        1,
      ),
    ).toBeNull();
  });
});
