import { baseBffGet, baseBffPost } from '@/lib/base-bff';

/**
 * /api/base — BFF nghiệp vụ Base qua BaseController trên HOSP.API 5333 (dot-147).
 * GET ?action=<Controller>_<ActionĐọc>&... ; POST {action:<Controller>_<ActionGhi>,...}.
 * Allowlist trong src/lib/base-actions.ts; identity/OrganizeId từ session phía server.
 */
export const GET = baseBffGet;
export const POST = baseBffPost;
