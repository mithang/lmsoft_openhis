import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateSysWardBedSubmit } from '@/lib/sys-ward-bed-submit';
import { validateSysWardRoomSubmit } from '@/lib/sys-ward-room-submit';

/**
 * dot-2861 review154 slice6 X-22/X-23 + X-26 (base V2.2
 * 37a10feb0): hàng đợi residual dot-2847 nêu đích danh "mã
 * tier1 họ giường/phòng (bq/bf/cw/ks)". Kiểm kê: giường
 * bqCode/bfCode/cwCode strict đã fk nhưng tier1 key:false
 * 0/3; phòng bqCode/bfCode (bắt buộc) + ksCode (FK khoa,
 * tùy chọn) chưa có khái niệm key 0/3 — tổng 0/6 mã
 * khu/phòng/giường/khoa qua được mã rác whitespace nội bộ/
 * phẩy/ẩn/bidi/fullwidth/hỏng, không khớp FK danh mục nào
 * (bqCode/bfCode/ksCode là select FK thật, cwCode/bfCode là
 * mã duy nhất theo OrganizeId ở repo gốc). Khu bệnh bqcode
 * họ Ward đã key:true dot-2728 — hai họ con lệch lớp trên.
 *
 * Senior tự approve (Planning→Review): key-check
 * isBadKeyText 6/6 đồng nhất các họ trước; bfNo Số phòng +
 * cwmc Tên + bz Ghi chú là text hiển thị, giữ khoảng trắng
 * (không fk); ksCode rỗng explicit vẫn xóa chủ đích như
 * form gốc; mã hợp lệ chứa '-'/'.'/'/' trim vẫn qua.
 *
 * X-26 must-change: SysUserLogOnEntity (backend) không có
 * cột/cờ must-change (quét tĩnh khóa sự thật này) và scope
 * slice chỉ nextjs/apps/web-base-hosp/** nên không thêm cột
 * backend được; cờ Redis/BFF rời bịa bị loại (bypass qua
 * portal khác/SSO, mất khi flush, không gắn bản ghi tài
 * khoản) — BFF giữ tín hiệu trung thực
 * mustChangeEnforced:false dot-2854 tới khi slice backend
 * thêm cột + kiểm login + xóa cờ khi tự đổi. X-22/X-23/X-26
 * vẫn PARTIAL, không tự promote.
 */
const BAD = [
  'MA 01',
  'MA,01',
  'MA\u206001',
  'ＭＡ０１',
  'MA\u202e01',
  'MA\u200b01',
  '&nbsp;',
  'MA\ufffd01',
  'MA\ud80001',
  'M'.repeat(257),
];

const bed = () => ({
  entity: {
    bqCode: 'BQ1',
    bfCode: 'P101',
    cwCode: 'G1',
    cwmc: 'Giường 1',
    cwlx: '1',
    cwdj: '1',
    zt: '1',
  },
});
const room = () => ({
  entity: {
    bqCode: 'BQ1',
    bfNo: '101',
    bfCode: 'P101',
    ksCode: 'K01',
    bz: '',
    zt: '1',
  },
});

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot2861 X-22/X-23 mã giường/phòng tier1 key 6/6', () => {
  it('giường bqCode/bfCode/cwCode mã rác đều bị chặn, hợp lệ qua', () => {
    expect(validateSysWardBedSubmit(bed())).toBeNull();
    for (const field of ['bqCode', 'bfCode', 'cwCode'] as const) {
      for (const bad of BAD) {
        const p = bed();
        p.entity[field] = bad;
        expect(validateSysWardBedSubmit(p), `${field}=${bad}`).not.toBeNull();
      }
      const ok = bed();
      ok.entity[field] = ' BQ-1.2/3 ';
      expect(validateSysWardBedSubmit(ok), field).toBeNull();
      expect(ok.entity[field]).toBe('BQ-1.2/3');
    }
    const named = bed();
    named.entity.cwmc = 'Giường hồi sức 1';
    expect(validateSysWardBedSubmit(named)).toBeNull();
  });

  it('phòng bqCode/bfCode/ksCode mã rác đều bị chặn, hợp lệ qua', () => {
    expect(validateSysWardRoomSubmit(room())).toBeNull();
    for (const field of ['bqCode', 'bfCode', 'ksCode'] as const) {
      for (const bad of BAD) {
        const p = room();
        p.entity[field] = bad;
        expect(validateSysWardRoomSubmit(p), `${field}=${bad}`).not.toBeNull();
      }
      const ok = room();
      ok.entity[field] = ' P-101.2/3 ';
      expect(validateSysWardRoomSubmit(ok), field).toBeNull();
      expect(ok.entity[field]).toBe('P-101.2/3');
    }
  });

  it('ksCode rỗng xóa chủ đích, bfNo/bz text khoảng trắng giữ nguyên', () => {
    const p = room();
    p.entity.ksCode = '';
    p.entity.bfNo = '101 A';
    p.entity.bz = 'Phòng gần thang máy';
    expect(validateSysWardRoomSubmit(p)).toBeNull();
  });

  it('khóa tĩnh: giường 3 key:true + phòng 3 key, cwmc/bfNo/bz không key', () => {
    const bedSrc = read('src/lib/sys-ward-bed-submit.ts');
    for (const name of ['bqcode', 'bfcode', 'cwcode']) {
      expect(bedSrc).toMatch(
        new RegExp(`name: '${name}'[^}]*key: true`),
      );
    }
    expect(bedSrc).toMatch(/name: 'cwmc'[^}]*key: false/);
    const roomSrc = read('src/lib/sys-ward-room-submit.ts');
    for (const name of ['bqcode', 'bfcode', 'kscode']) {
      expect(roomSrc).toMatch(
        new RegExp(`name: '${name}'[^}]*key: true`),
      );
    }
    expect(roomSrc).toMatch(/name: 'bfno'[^}]*key: false/);
    expect(roomSrc).toMatch(/name: 'bz'[^}]*key: false/);
  });
});

describe('dot2861 X-26 must-change tín hiệu trung thực (cập nhật dot-2865)', () => {
  it('SysUserLogOnEntity có cột MustChangePassword, BFF enforced theo ack', () => {
    const entity = readFileSync(
      join(
        appRoot,
        '..',
        '..',
        '..',
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysUserLogOnEntity.cs',
      ),
      'utf8',
    );
    expect(entity).toContain('Sys_UserLogOn');
    // dot-2865: cột backend đã thêm, BFF không còn false cứng —
    // enforced theo ack DB, thiếu ack = false trong helper.
    expect(entity).toContain('MustChangePassword');
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain('mustChangePassword: true');
    expect(bff).toContain('mustChangeEnforced: ackMustChangeEnforced(data)');
    expect(bff).not.toContain('mustChangeEnforced: false');
    expect(bff).not.toContain('mustChangeEnforced: true');
  });
});
