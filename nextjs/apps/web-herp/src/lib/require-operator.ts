import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { OperatorModel } from '@his-next/shared-types';
import { getSession, SESSION_COOKIE } from './session';

/** Lớp bảo vệ 2 (server): page tự validate session, không chỉ dựa middleware. */
export async function requireOperator(): Promise<OperatorModel> {
  const operator = getSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!operator) redirect('/login');
  return operator;
}
