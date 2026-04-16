import { NextRequest } from 'next/server';
import { verifyToken } from './auth';

export function getAuthUser(req: NextRequest): { userId: string; email: string; name: string } | null {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);
  return verifyToken(token);
}
