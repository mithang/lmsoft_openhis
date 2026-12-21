import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { hasEmrIdentityCode, identityFromOperator, type EmrIdentity } from '@/lib/emr-api';
import { emrAction, emrBffGet, emrBffPost } from '@/lib/emr-bff';
import { createSession, SESSION_COOKIE } from '@/lib/session';

/**
 * dot-459 (thi công dot-1286) — chặn ghi EMR khi identity session thiếu mã
 * người dùng: backend suy CreatorCode từ userCode ?? rygh, cả hai
 * trống/whitespace → CreatorCode rỗng / lỗi cột NOT NULL. BFF chặn ghi
 * (401, không gọi backend), đọc giữ nguyên, không bịa user.
 */

const identity = (userCode: string, rygh: string): EmrIdentity => ({
  userCode, rygh, userName: '', deptCode: '', deptName: '', staffId: '',
});

describe('dot-459 — hasEmrIdentityCode / identityFromOperator trim', () => {
  it('identity whitespace/rỗng cả userCode lẫn rygh → false', () => {
    expect(hasEmrIdentityCode(identity('', ''))).toBe(false);
    expect(hasEmrIdentityCode(identity('   ', ' \t '))).toBe(false);
  });

  it('chỉ rygh → true; chỉ userCode → true', () => {
    expect(hasEmrIdentityCode(identity('', '000000'))).toBe(true);
    expect(hasEmrIdentityCode(identity('  ', '000000'))).toBe(true);
    expect(hasEmrIdentityCode(identity('000000', ''))).toBe(true);
  });

  it("identityFromOperator({userCode:' 000000 '}) trim đúng", () => {
    expect(identityFromOperator({ userCode: ' 000000 ' }).userCode).toBe('000000');
    expect(identityFromOperator({ userCode: '   ', rygh: ' 000000 ' })).toMatchObject({
      userCode: '', rygh: '000000',
    });
  });
});

describe('dot-459 — dispatch: POST thiếu identity → 401 handler không chạy, GET vẫn qua', () => {
  function authedRequest(operator: Parameters<typeof createSession>[0], init?: RequestInit): NextRequest {
    const { id } = createSession(operator);
    return new NextRequest('http://127.0.0.1:3535/api/emr/test', {
      ...init,
      // RequestInit.signal cho phép null, NextRequest chỉ nhận AbortSignal|undefined.
      signal: init?.signal ?? undefined,
      headers: { cookie: `${SESSION_COOKIE}=${id}`, 'content-type': 'application/json' },
    });
  }

  // Phiên SSO-adopt có UserId nhưng thiếu cả UserCode lẫn rygh (đường tới
  // được ở dot-459 §2) — whitespace cũng phải bị chặn.
  const noCodeOperator = { userId: 'u-1', userCode: '   ', rygh: '' };

  it('POST ghi thiếu mã người dùng → 401, handler không chạy', async () => {
    const run = vi.fn(async () => ({ result: true }));
    const post = emrBffPost({ save: emrAction(z.object({}), run) });
    const res = await post(authedRequest(noCodeOperator, {
      method: 'POST',
      body: JSON.stringify({ action: 'save' }),
    }));
    expect(res.status).toBe(401);
    // dot-2143: thông báo hiển thị không lộ mã trường nội bộ (CreatorCode);
    // guard/status/handler-không-chạy giữ nguyên dot-459.
    expect(await res.json()).toEqual({
      ok: false,
      error: 'Phiên đăng nhập thiếu mã người dùng, vui lòng đăng nhập lại',
    });
    expect(run).not.toHaveBeenCalled();
  });

  it('GET đọc cùng phiên thiếu mã vẫn qua handler', async () => {
    const run = vi.fn(async () => [{ zyh: '01000' }]);
    const get = emrBffGet({ list: emrAction(z.object({}), run) });
    const req = authedRequest(noCodeOperator);
    const res = await get(new NextRequest(`${req.url}?action=list`, {
      headers: { cookie: req.headers.get('cookie') ?? '' },
    }));
    expect(res.status).toBe(200);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('POST có userCode (kể cả kèm khoảng trắng) vẫn qua handler, identity đã trim', async () => {
    const run = vi.fn(async (_input: unknown, ctx: { identity: EmrIdentity }) => ctx.identity.userCode);
    const post = emrBffPost({ save: emrAction(z.object({}), run) });
    const res = await post(authedRequest(
      { userId: 'u-2', userCode: ' 000000 ', rygh: '' },
      { method: 'POST', body: JSON.stringify({ action: 'save' }) },
    ));
    expect(res.status).toBe(200);
    expect(run).toHaveBeenCalledTimes(1);
    expect((await res.json()).data).toBe('000000');
  });
});
