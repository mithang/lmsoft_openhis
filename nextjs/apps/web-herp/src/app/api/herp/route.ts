import { herpBffGet, herpBffPost } from '@/lib/herp-bff';

/**
 * /api/herp — BFF nghiệp vụ Herp qua Herp.API 5336 (dot-146).
 * GET ?action=<đọc>&... ; POST {action:<ghi>,...}. Allowlist trong
 * src/lib/herp-actions.ts; identity/OrganizeId từ session phía server.
 */
export const GET = herpBffGet;
export const POST = herpBffPost;
