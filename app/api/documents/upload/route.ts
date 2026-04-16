import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/middleware';
import { addDocumentToUser } from '@/lib/store';
import { extractTextFromBuffer } from '@/lib/parser';
import { v4 as uuidv4 } from 'uuid';

export const config = { api: { bodyParser: false } };

// 100MB limit
export async function POST(req: NextRequest) {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const MAX_SIZE = 100 * 1024 * 1024; // 100MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File exceeds 100MB limit' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { text, pageCount } = await extractTextFromBuffer(buffer, file.type, file.name);

    if (!text || text.trim().length < 10) {
      return NextResponse.json({ error: 'Could not extract text from file. Ensure it is not a scanned image-only PDF.' }, { status: 422 });
    }

    const docId = uuidv4();
    const docMeta = {
      id: docId,
      name: file.name,
      uploadedAt: new Date().toISOString(),
      size: file.size,
      pageCount,
      textLength: text.length,
    };

    addDocumentToUser(user.userId, docMeta, text);

    return NextResponse.json({ document: docMeta });
  } catch (err: unknown) {
    console.error('Upload error:', err);
    const message = err instanceof Error ? err.message : 'Upload failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
