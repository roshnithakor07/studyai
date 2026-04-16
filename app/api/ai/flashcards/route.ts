import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/middleware';
import { getDocumentText, getDocumentMeta } from '@/lib/store';
import { generateFlashcards } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { docId } = await req.json();
    if (!docId) return NextResponse.json({ error: 'docId required' }, { status: 400 });

    const meta = getDocumentMeta(user.userId, docId);
    if (!meta) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

    const text = getDocumentText(docId);
    if (!text) return NextResponse.json({ error: 'Document text not found' }, { status: 404 });

    const flashcards = await generateFlashcards(text);
    return NextResponse.json({ flashcards, docName: meta.name });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate flashcards';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
