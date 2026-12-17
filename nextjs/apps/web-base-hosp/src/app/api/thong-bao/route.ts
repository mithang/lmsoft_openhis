import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { catalogUnauthorized, getCatalogOperator, resolveOrganizeId } from '@/lib/catalog';
import { DEMO_ORGANIZE_ID } from '@/lib/hosp-api';
import { getNoticeGroups, getNoticeInbox, summarizeNotice } from '@/lib/notice';

/**
 * GET /api/thong-bao — nhóm thông báo + hộp tin THẬT qua WebAPI.Manage 8016
 * MsgQueue (app-token His.NextJS, dot-130 #143; probe-gate 2026-12-14:
 * GetNoticeGroup 3 nhóm AppId MRQC, NoticeQuery code 40004 hộp tin rỗng).
 * Session bắt buộc 401, upstream lỗi 502. OrganizeId chỉ từ session
 * (fallback org demo như mẫu tu-dien). Token chỉ ở server.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const organizeId = resolveOrganizeId(operator) || DEMO_ORGANIZE_ID;
    const [groups, inbox] = await Promise.all([getNoticeGroups(organizeId), getNoticeInbox(organizeId)]);
    const summary = summarizeNotice(groups, inbox);
    return NextResponse.json({
      ok: true,
      groups,
      inbox,
      groupCount: summary.groupCount,
      inboxCount: summary.inboxCount,
      groupAppIds: summary.groupAppIds,
      source: { endpoint: '+' },
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Không tải được thông báo hệ thống',
        kind: 'UPSTREAM',
        detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
      },
      { status: 502 },
    );
  }
}
