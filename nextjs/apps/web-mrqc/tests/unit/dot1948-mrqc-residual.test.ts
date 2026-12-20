import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { trimmedCode, uniqueRowKey } from '@/lib/code-match';

/**
 * dot-1948 MRQC residual (stacked dot-1940 tip 495133175; base V2.2
 * 544f734ca) — rowKey nguyên văn còn sót dot-1940 nêu: DonXin (Id),
 * PatientSearch (Zyh), StaffByDuty (StaffGh), TinNhan (NoticeId/Id),
 * SsoAdminGrids (id normalize). Schema thật: MedicalApplySchema.Id /
 * DutyStaffSchema.StaffGh (mrqc-api nullableStr transform String(v)
 * giữ đệm), CenterPatientSchema.Zyh / MsgNoticeQueueSchema.NoticeId+Id
 * (manage-api nullableStr không trim), normalizeSysLog/normalizeRole
 * id = String(pick ?? '') nguyên văn. Khóa cũ nguyên văn: dòng đệm
 * 'A1'/'A1   ' hai khóa cho cùng mã, hai dòng trắng/trùng hẳn chung
 * khóa React (dùng lại DOM/state dòng kia), NoticeId trắng ('   ',
 * không nullish) chặn fallback Id, id SSO trắng truthy chặn fallback
 * chỉ số. Cùng lớp còn HangMucClient Id nullableNum trùng/vắng chung
 * khóa và ChamDiemClient (dedupe giữ mọi dòng Code trắng, khóa cũ
 * row-i đụng Code thật 'row-i'). Nay mọi getRowKey ngoài ManageBrowse
 * (đã có chỉ số, không đụng IsRoot/wording) là uniqueRowKey: mã trim
 * + chỉ số dòng, mọi dòng trùng vẫn hiện, payload/hiển thị gốc không
 * đổi, hoa/thường vẫn tách. Không Shell/HO71, Sfzh/HealthCardNo,
 * yzlx, gộp hoa/thường. Giữ 1569/1616/1629/1646/1709/1751/1865.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1948 uniqueRowKey — các lưới còn lại', () => {
  it('đệm/trắng/trùng/vắng mỗi dòng một khóa; fallback NoticeId trắng sang Id', () => {
    const donXin = ['A1', 'A1   ', '   ', '   ', null].map((id, i) => uniqueRowKey(id, i));
    expect(donXin).toEqual(['A1-0', 'A1-1', 'row-2', 'row-3', 'row-4']);
    expect(new Set(donXin).size).toBe(donXin.length);
    // TinNhan: NoticeId trắng không còn chặn Id thật.
    expect(uniqueRowKey(trimmedCode('   ') || trimmedCode(' N9 '), 0)).toBe('N9-0');
    expect(uniqueRowKey(trimmedCode('N1   ') || trimmedCode('N2'), 1)).toBe('N1-1');
    // HangMuc Id số trùng/vắng; ChamDiem Code 'row-2' không đụng dòng trắng i=2.
    expect(uniqueRowKey(7, 0)).not.toBe(uniqueRowKey(7, 1));
    expect(uniqueRowKey('row-2', 0)).not.toBe(uniqueRowKey('   ', 2));
    expect(uniqueRowKey('A', 0)).not.toBe(uniqueRowKey('a', 0));
  });

  it('5 lưới dot-1940 nêu + HangMuc/ChamDiem dùng uniqueRowKey, khóa cũ biến mất', () => {
    const cases: [string, string, string][] = [
      ['src/components/DonXinClient.tsx', 'getRowKey={(r: Row, i: number) => uniqueRowKey(r.Id, i)}', 'String(r.Id ?? i)'],
      ['src/components/PatientSearch.tsx', 'getRowKey={(r: Row, i: number) => uniqueRowKey(r.Zyh, i)}', 'String(r.Zyh ?? i)'],
      ['src/components/StaffByDuty.tsx', 'getRowKey={(r: Row, i: number) => uniqueRowKey(r.StaffGh, i)}', 'String(r.StaffGh ?? i)'],
      ['src/components/HangMucClient.tsx', 'getRowKey={(r: Row, i: number) => uniqueRowKey(r.Id, i)}', 'String(r.Id ?? i)'],
      ['src/components/ChamDiemClient.tsx', 'getRowKey={(r: Row, i: number) => uniqueRowKey(r.Code, i)}', 'trimmedCode(r.Code) || `row-${i}`'],
    ];
    for (const [rel, pin, old] of cases) {
      const src = read(rel);
      expect(src).toContain(pin);
      expect(src).not.toContain(old);
      expect(src).toContain('uniqueRowKey');
    }
    const tinNhan = read('src/components/TinNhanClient.tsx');
    const pin = 'getRowKey={(r: Row, i: number) => uniqueRowKey(trimmedCode(r.NoticeId) || trimmedCode(r.Id), i)}';
    expect(tinNhan.split(pin).length - 1).toBe(2);
    expect(tinNhan).not.toContain('String(r.NoticeId ?? r.Id ?? i)');
    const sso = read('src/components/SsoAdminGrids.tsx');
    expect(sso).toContain('getRowKey={(r: SysLogRow, i: number) => uniqueRowKey(r.id, i)}');
    expect(sso).toContain('getRowKey={(r: RoleRow, i: number) => uniqueRowKey(r.id, i)}');
    expect(sso).not.toContain('r.id || String(i)');
  });

  it('schema/BFF chứng minh chuỗi nguyên văn không trim', () => {
    const mrqc = read('src/lib/mrqc-api.ts');
    expect(mrqc).toContain('Id: nullableStr,');
    expect(mrqc).toContain('StaffGh: nullableStr,');
    expect(mrqc).toContain('Id: nullableNum,');
    const manage = read('src/lib/manage-api.ts');
    expect(manage).toContain('Zyh: nullableStr,');
    expect(manage).toContain('NoticeId: nullableStr,');
    const ssoLib = read('src/lib/sso-admin.ts');
    // dot-2073: asStr guard (chuỗi/số hữu hạn) thay String(pick(...))
    // thô từ dot sau 1948 — assert cũ stale đỏ sẵn trên base.
    expect(ssoLib.split("id: asStr(pick(r, 'id', 'Id')) ?? '',").length - 1).toBe(2);
  });
});
