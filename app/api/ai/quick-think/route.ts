import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/middleware';
import { getDocumentText, getDocumentMeta } from '@/lib/store';
import { quickThink } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { docId, question } = await req.json();
    if (!docId || !question) return NextResponse.json({ error: 'docId and question required' }, { status: 400 });
    const meta = getDocumentMeta(user.userId, docId);
    if (!meta) return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    const text = getDocumentText(docId);
    if (!text) return NextResponse.json({ error: 'Text not found' }, { status: 404 });
    const result = await quickThink(text, question);
    return NextResponse.json({ result, docName: meta.name });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
