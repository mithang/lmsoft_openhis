import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { ApiError } from '@his-next/api-client';
import {
  countDistinctPeople,
  filterStaff,
  normalizeStaff,
  resolveStaffOrganizeId,
  staffError,
  staffOk,
  staffUnauthorized,
  type StaffListResult,
} from '@/lib/staff';
import { DEMO_ORGANIZE_ID, formatManageTimestamp, manageEnvelope } from '@/lib/manage-api';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { GET } from '@/app/api/nhan-vien/route';

/**
 * dot-125 — unit test nhân viên OR chỉ-đọc (#137, HisDoctorQuery).
 * Fixture = dòng thật probe-gate dot-125 (14 dòng / 6 người; lấy 4 dòng
 * mẫu: 000000 ×2 chức vụ, bacsi ×1, 1 dòng RYGW null). Không token/secret.
 */

const rawRows = [
  { RYDM: '000000', RYXM: 'Quan tri vien', RYGW: 'Bac si kham suc khoe', RYDM_HIS: '000000', RYLXDH: null, RYKSJS: 'zzys', RYZC: 'Bac si kham suc khoe' },
  { RYDM: '000000', RYXM: 'Quan tri vien', RYGW: 'Nhan vien thu phi', RYDM_HIS: '000000', RYLXDH: null, RYKSJS: 'zzys', RYZC: 'Nhan vien thu phi' },
  { RYDM: 'bacsi', RYXM: 'Bac si Demo', RYGW: 'Bac si', RYDM_HIS: 'bacsi', RYLXDH: null, RYKSJS: null, RYZC: 'Bac si' },
  { RYDM: 'thungan', RYXM: 'Thu ngan Demo', RYGW: null, RYDM_HIS: 'thungan', RYLXDH: null, RYKSJS: null, RYZC: null },
];

const mockFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/manage-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/manage-api')>();
  return { ...mod, getHisDoctor: mockFetch };
});

describe('normalizeStaff / filterStaff / countDistinctPeople', () => {
  const rows = rawRows.map(normalizeStaff);

  it('map đúng field RY* → StaffRow, null giữ null', () => {
    expect(rows[0]).toEqual({
      code: '000000', name: 'Quan tri vien', position: 'Bac si kham suc khoe',
      title: 'Bac si kham suc khoe', deptRole: 'zzys', hisCode: '000000', phone: null,
    });
    expect(rows[3]?.position).toBeNull();
    expect(rows[3]?.deptRole).toBeNull();
  });

  it('field lạ bị loại, chuỗi rỗng/khoảng trắng → null', () => {
    const r = normalizeStaff({ RYDM: ' 000000 ', RYXM: '  ', RYGW: undefined } as never);
    expect(r.code).toBe('000000');
    expect(r.name).toBeNull();
    expect(r.position).toBeNull();
  });

  it('lọc keyword theo tên/chức vụ/mã, không phân biệt hoa thường', () => {
    expect(filterStaff(rows, 'thu phi')).toHaveLength(1);
    expect(filterStaff(rows, 'BACSI')).toHaveLength(1);
    expect(filterStaff(rows, '000000')).toHaveLength(2);
    expect(filterStaff(rows, '')).toHaveLength(4);
    expect(filterStaff(rows, 'xyz-khong-co')).toHaveLength(0);
  });

  it('đếm người duy nhất theo mã', () => {
    expect(countDistinctPeople(rows)).toBe(3);
    expect(countDistinctPeople([])).toBe(0);
  });
});

describe('manage-api envelope + organizeId', () => {
  it('envelope đúng shape His.NextJS', () => {
    const env = manageEnvelope({}, 'org-1');
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe('org-1');
    expect(env.Data).toEqual({});
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('formatManageTimestamp pad 2 số', () => {
    expect(formatManageTimestamp(new Date(Date.UTC(2026, 0, 2, -4, 4, 5)) /* dot-2050: instant UTC -> giờ ICT */)).toBe('2026-01-02 03:04:05');
  });



  it('organizeId: session trước, thiếu → rỗng fail-closed (dot-1750, hết demo org)', () => {
    expect(resolveStaffOrganizeId({ topOrganizeId: 'org-a' } as never)).toBe('org-a');
    expect(resolveStaffOrganizeId({ organizeId: 'org-b' } as never)).toBe('org-b');
    expect(resolveStaffOrganizeId({ topOrganizeId: ' ', organizeId: 'org-b' } as never)).toBe('org-b');
    expect(resolveStaffOrganizeId({} as never)).toBe('');
  });
});

describe('response chuẩn', () => {
  it('401 khi chưa login', async () => {
    const res = staffUnauthorized();
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ ok: false, kind: 'AUTH' });
  });

  it('ok: {ok,data,total,source} + distinctPeople/upstreamTotal', async () => {
    const result: StaffListResult = {
      rows: rawRows.map(normalizeStaff), total: 4, distinctPeople: 3, upstreamTotal: 14,
    };
    const body = await staffOk(result).json();
    expect(body.ok).toBe(true);
    expect(body.total).toBe(4);
    expect(body.distinctPeople).toBe(3);
    expect(body.upstreamTotal).toBe(14);
    expect(body.source).toEqual({ endpoint: 'api/lis/HisDoctorQuery' });
    expect(body.data).toHaveLength(4);
  });

  it('lỗi upstream → 502, không lộ token', async () => {
    const res = staffError(new Error('connect ECONNREFUSED 127.0.0.1:8016'));
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body).toMatchObject({ ok: false, kind: 'UPSTREAM' });
  });
});

describe('GET /api/nhan-vien', () => {
  // KHÔNG beforeEach mockReset/mockClear: clearing mock sau rejected promise làm vitest báo unhandled rejection oan (đã repro dot-125) — assert not-called bằng snapshot calls.

  it('upstream lỗi → 502', async () => {
    const { id } = createSession({ userCode: '000000' } as never);
    const req = new NextRequest('http://127.0.0.1/api/nhan-vien', {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    });
    mockFetch.mockRejectedValue(new ApiError('HTTP 500', { code: 'HTTP_500', status: 500 }));
    const res = await GET(req);
    expect(res.status).toBe(502);
  });

  it('no-cookie → 401, không gọi upstream', async () => {
    const callsBefore = mockFetch.mock.calls.length;
    const res = await GET(new NextRequest('http://127.0.0.1/api/nhan-vien'));
    expect(res.status).toBe(401);
    expect(mockFetch.mock.calls.length).toBe(callsBefore);
  });

  it('đã login → 200 chuẩn shape, keyword truyền xuống', async () => {
    mockFetch.mockResolvedValue(rawRows);
    const { id } = createSession({ userCode: '000000', topOrganizeId: DEMO_ORGANIZE_ID } as never);
    const req = new NextRequest('http://127.0.0.1/api/nhan-vien?keyword=bacsi', {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    });
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ ok: true, total: 1, distinctPeople: 1, upstreamTotal: 4 });
    expect(body.data[0].code).toBe('bacsi');
    expect(mockFetch).toHaveBeenCalledWith(DEMO_ORGANIZE_ID);
  });

  it('keyword quá dài → 400', async () => {
    const { id } = createSession({ userCode: '000000' } as never);
    const req = new NextRequest(`http://127.0.0.1/api/nhan-vien?keyword=${'x'.repeat(101)}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    });
    const callsBefore = mockFetch.mock.calls.length;
    expect((await GET(req)).status).toBe(400);
    expect(mockFetch.mock.calls.length).toBe(callsBefore);
  });

});
