import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/middleware';
import { getDocumentText, getDocumentMeta } from '@/lib/store';
import { searchContent } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { docId, query } = await req.json();
    if (!docId || !query) return NextResponse.json({ error: 'docId and query required' }, { status: 400 });

    const meta = getDocumentMeta(user.userId, docId);
    if (!meta) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

    const text = getDocumentText(docId);
    if (!text) return NextResponse.json({ error: 'Document text not found' }, { status: 404 });

    const result = await searchContent(text, query);
    return NextResponse.json({ result, docName: meta.name });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Search failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
