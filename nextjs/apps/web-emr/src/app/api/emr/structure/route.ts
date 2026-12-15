import { z } from 'zod';
import {
  deleteElement, deleteElementDetail, getBlTable, getBlysList, getBlysmx, getElementDetail,
  getElementTree, submitElement, submitElementDetail,
} from '@/lib/emr-api';
import {
  emrAction, emrBffGet, emrBffPost, emrEntity, emrPage, emrReqStr, emrRows, emrStr,
} from '@/lib/emr-bff';

/**
 * /api/emr/structure — cấu trúc bệnh án Bljgh (yếu tố/bảng cấu trúc) qua
 * EMR.API, dot-145. GET action=tree|detail|bl-table|blys-list|blysmx;
 * POST action=submit|delete|submit-detail|delete-detail (backend kiểm org).
 */
export const GET = emrBffGet({
  tree: emrAction(z.object({}), (_q, ctx) => getElementTree(ctx)),
  detail: emrAction(
    z.object({ elementId: emrReqStr, page: emrPage, rows: emrRows }),
    (q, ctx) => getElementDetail(q.elementId, q.page, q.rows, ctx),
  ),
  'bl-table': emrAction(z.object({ keyword: emrStr }), (q, ctx) => getBlTable(q.keyword, ctx)),
  'blys-list': emrAction(z.object({ keyword: emrStr }), (q, ctx) => getBlysList(q.keyword, ctx)),
  blysmx: emrAction(z.object({ keyword: emrStr }), (q, ctx) => getBlysmx(q.keyword, ctx)),
});

export const POST = emrBffPost({
  submit: emrAction(
    z.object({ entity: emrEntity, keyValue: emrStr }),
    (q, ctx) => submitElement(q.entity, q.keyValue, ctx),
  ),
  delete: emrAction(z.object({ keyValue: emrReqStr }), (q, ctx) => deleteElement(q.keyValue, ctx)),
  'submit-detail': emrAction(
    z.object({ entity: emrEntity, keyValue: emrStr }),
    (q, ctx) => submitElementDetail(q.entity, q.keyValue, ctx),
  ),
  'delete-detail': emrAction(
    z.object({ keyValue: emrReqStr }),
    (q, ctx) => deleteElementDetail(q.keyValue, ctx),
  ),
});
