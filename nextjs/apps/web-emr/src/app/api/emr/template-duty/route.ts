import { z } from 'zod';
import { assignTemplateDuty, getTemplateDuty } from '@/lib/emr-api';
import { emrAction, emrBffGet, emrBffPost, emrEntityList, emrReqStr } from '@/lib/emr-bff';

/**
 * /api/emr/template-duty — phân công quyền mẫu bệnh án qua EMR.API, dot-145.
 * GET action=duty (GetTemplateDuty); POST action=assign (AssignTemplateDuty).
 * Soạn/sửa nội dung mẫu gốc (SaveTemplateContent + DCSoft) KHÔNG làm theo
 * contract — không sửa template gốc.
 */
export const GET = emrBffGet({
  duty: emrAction(z.object({ blmbId: emrReqStr }), (q, ctx) => getTemplateDuty(q.blmbId, ctx)),
});

export const POST = emrBffPost({
  assign: emrAction(
    z.object({ list: emrEntityList, mbId: emrReqStr }),
    (q, ctx) => assignTemplateDuty(q.list, q.mbId, ctx),
  ),
});
