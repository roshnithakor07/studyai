// Provider-agnostic AI client
const AI_API_KEY  = process.env.AI_API_KEY  || '';
const AI_BASE_URL = process.env.AI_BASE_URL || 'https://api.groq.com/openai/v1';
const AI_MODEL    = process.env.AI_MODEL    || 'llama-3.3-70b-versatile';

interface Message { role: 'system' | 'user' | 'assistant'; content: string; }

async function callAI(messages: Message[], maxTokens = 2048): Promise<string> {
  const response = await fetch(`${AI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AI_API_KEY}` },
    body: JSON.stringify({ model: AI_MODEL, messages, max_tokens: maxTokens, temperature: 0.3 }),
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`AI API error ${response.status}: ${err}`);
  }
  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

export function chunkText(text: string, maxChunkSize = 6000): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    if ((current + s).length > maxChunkSize && current) {
      chunks.push(current.trim());
      current = s;
    } else {
      current += ' ' + s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

// ─── Summary ─────────────────────────────────────────────────────────────────
export async function generateSummary(text: string): Promise<string> {
  const chunks = chunkText(text, 5000);
  if (chunks.length === 1) {
    return callAI([
      { role: 'system', content: `You are an expert study assistant for college students preparing for exams. Create a comprehensive, well-structured summary.\nInclude:\n1. **Overview** – Main topic and purpose\n2. **Key Concepts** – Core ideas with brief explanations\n3. **Important Points** – Bullet list of must-know facts\n4. **Key Definitions** – Important terms\n5. **Exam Tips** – What to focus on\nUse markdown formatting.` },
      { role: 'user', content: `Summarize:\n\n${chunks[0]}` },
    ], 2048);
  }
  const partials: string[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const p = await callAI([
      { role: 'system', content: `Summarize section ${i+1}/${chunks.length} concisely, preserving all key concepts and facts.` },
      { role: 'user', content: chunks[i] },
    ], 900);
    partials.push(p);
  }
  return callAI([
    { role: 'system', content: `Synthesize section summaries into one comprehensive exam-prep summary.\nInclude:\n1. **Overview**\n2. **Key Concepts**\n3. **Important Points**\n4. **Key Definitions**\n5. **Exam Tips**\nUse markdown. Be thorough.` },
    { role: 'user', content: partials.join('\n\n---\n\n') },
  ], 2048);
}

// ─── Smart Search ─────────────────────────────────────────────────────────────
export async function searchContent(text: string, query: string): Promise<string> {
  const chunks = chunkText(text, 5000);
  const lq = query.toLowerCase();
  const words = lq.split(/\s+/);
  const relevant = chunks.filter(c => words.some(w => c.toLowerCase().includes(w)));
  const context = (relevant.length ? relevant.slice(0, 4) : chunks.slice(0, 3)).join('\n\n---\n\n');
  return callAI([
    { role: 'system', content: `You are an expert study assistant. A student is searching for: "${query}".\nFind ALL relevant information:\n1. **Direct Mentions** – Exact content about this topic\n2. **Related Concepts** – Connected ideas\n3. **Key Points** – Important facts\n4. **Examples** – Any examples mentioned\n5. **Important Sentences** – Most exam-relevant sentences\nBe comprehensive. Format with markdown.` },
    { role: 'user', content: `Search for "${query}" in:\n\n${context}` },
  ], 2048);
}

// ─── Deep Research ────────────────────────────────────────────────────────────
export async function deepResearch(text: string, topic: string): Promise<string> {
  const chunks = chunkText(text, 5000);
  const lq = topic.toLowerCase();
  const words = lq.split(/\s+/);
  const relevant = chunks.filter(c => words.some(w => c.toLowerCase().includes(w)));
  const allChunks = relevant.length >= 2 ? relevant : chunks;

  // Analyse every relevant chunk deeply
  const analyses: string[] = [];
  for (let i = 0; i < Math.min(allChunks.length, 6); i++) {
    const a = await callAI([
      { role: 'system', content: `You are a deep academic researcher. Deeply analyse this section for the topic "${topic}". Extract:\n- All direct information about the topic\n- Underlying concepts and principles\n- Relationships to other ideas\n- Historical context or examples if present\n- Anything a student must deeply understand` },
      { role: 'user', content: allChunks[i] },
    ], 1200);
    analyses.push(a);
  }

  return callAI([
    { role: 'system', content: `You are an expert academic researcher and study coach. Create a DEEP RESEARCH REPORT on "${topic}" from the analyses below.\n\nStructure:\n## 🔬 Deep Research: ${topic}\n\n### 📌 Core Understanding\n### 🧩 Detailed Breakdown\n### 🔗 Connections & Relationships\n### 📐 Underlying Principles\n### 🧪 Examples & Applications\n### ❓ Common Misconceptions\n### 💡 Exam Insight\n### 📚 Further Study Points\n\nBe exhaustive and academically rigorous. Use markdown.` },
    { role: 'user', content: analyses.join('\n\n---\n\n') },
  ], 3000);
}

// ─── Book Deep Reading ────────────────────────────────────────────────────────
export async function deepReadBook(text: string): Promise<string> {
  const chunks = chunkText(text, 5000);
  const partials: string[] = [];
  for (let i = 0; i < Math.min(chunks.length, 8); i++) {
    const a = await callAI([
      { role: 'system', content: `You are reading a book/chapter deeply. Extract from this section:\n- Core arguments and thesis\n- Key evidence and examples\n- Important quotes or statements (paraphrased)\n- Author's reasoning pattern\n- Critical insights a student must note` },
      { role: 'user', content: chunks[i] },
    ], 1000);
    partials.push(a);
  }
  return callAI([
    { role: 'system', content: `You are an expert literary and academic analyst. Create COMPREHENSIVE BOOK NOTES from these chapter analyses.\n\nFormat:\n## 📖 Deep Reading Notes\n\n### 🎯 Central Theme & Thesis\n### 📋 Chapter-by-Chapter Breakdown\n### 💎 Most Important Insights\n### 🗣️ Key Arguments Made\n### 📊 Evidence & Examples Used\n### 🔍 Critical Analysis\n### ⭐ Top 10 Must-Remember Points\n### 📝 Exam-Ready Summary\n### 🤔 Questions to Think About\n\nBe thorough — students rely on this instead of re-reading the whole book.` },
    { role: 'user', content: partials.join('\n\n---\n\n') },
  ], 3500);
}

// ─── Quick Think ──────────────────────────────────────────────────────────────
export async function quickThink(text: string, question: string): Promise<string> {
  const chunks = chunkText(text, 8000);
  const context = chunks.slice(0, 2).join('\n\n');
  return callAI([
    { role: 'system', content: `You are a brilliant, fast-thinking tutor. Answer the student's question quickly and clearly using the document content.\n\nRules:\n- Be direct and confident\n- Use bullet points for clarity\n- Highlight the most important answer in bold\n- Give a "Quick Answer" first, then details\n- If the answer isn't in the document, say so and reason from first principles\n- End with one exam tip` },
    { role: 'user', content: `Document context:\n${context}\n\nQuestion: ${question}` },
  ], 1200);
}

// ─── Generate Study Image (mind map / diagram as SVG description) ──────────────
export async function generateStudyDiagram(text: string, diagramType: string): Promise<string> {
  const chunks = chunkText(text, 6000);
  const context = chunks.slice(0, 2).join('\n\n');
  return callAI([
    { role: 'system', content: `You are an expert at creating visual study aids. Generate a ${diagramType} from the content.\n\nReturn a clean, structured text-based diagram using ASCII/Unicode art and markdown. Make it visually clear and study-friendly:\n- For mind maps: use tree structure with → and branches\n- For flowcharts: use boxes [] and arrows →\n- For tables: use markdown table format\n- For timelines: use chronological list with dates\n- For concept maps: show relationships with labels\n\nMake it comprehensive but readable. Include ALL key concepts.` },
    { role: 'user', content: `Create a ${diagramType} from:\n\n${context}` },
  ], 2500);
}

// ─── Generate Study Document (export-ready notes) ─────────────────────────────
export async function generateStudyDocument(text: string, docType: string): Promise<string> {
  const chunks = chunkText(text, 5000);
  const partials: string[] = [];
  for (let i = 0; i < Math.min(chunks.length, 5); i++) {
    const a = await callAI([
      { role: 'system', content: `Extract all important study material from this section for a ${docType}.` },
      { role: 'user', content: chunks[i] },
    ], 900);
    partials.push(a);
  }
  const templates: Record<string, string> = {
    'Revision Notes': `Create professional REVISION NOTES:\n## 📝 Revision Notes\n### Topics Covered\n### Key Concepts\n### Important Formulas/Rules\n### Definitions\n### Quick Reference Points\n### Common Exam Questions`,
    'Cheat Sheet': `Create a CHEAT SHEET (concise, dense, exam-day ready):\n## ⚡ Cheat Sheet\nUse tables, bullet points, symbols. Pack maximum info minimum space.`,
    'Study Guide': `Create a comprehensive STUDY GUIDE:\n## 📚 Study Guide\n### Learning Objectives\n### Core Content\n### Practice Questions\n### Summary\n### Self-Test Checklist`,
    'Cornell Notes': `Format as CORNELL NOTES:\n## Cornell Notes\n| Cue Column | Notes Column |\n|---|---|\nMain ideas on left, details on right. Add summary at bottom.`,
  };
  const instruction = templates[docType] || templates['Revision Notes'];
  return callAI([
    { role: 'system', content: `You are an expert study material creator. ${instruction}\n\nUse rich markdown formatting. Make it print-ready.` },
    { role: 'user', content: partials.join('\n\n---\n\n') },
  ], 3000);
}

// ─── Flashcards ───────────────────────────────────────────────────────────────
export async function generateFlashcards(text: string): Promise<Array<{question: string; answer: string}>> {
  const chunks = chunkText(text, 8000);
  const context = chunks.slice(0, 2).join('\n\n');
  const result = await callAI([
    { role: 'system', content: `Generate 12-18 flashcards for exam preparation. Return ONLY valid JSON array:\n[{"question":"...","answer":"..."}]\nNo markdown, no explanation, just the JSON array.` },
    { role: 'user', content: `Generate flashcards from:\n\n${context}` },
  ], 2500);
  try { return JSON.parse(result.replace(/```json\n?|\n?```/g, '').trim()); } catch { return []; }
}

// ─── Quiz ─────────────────────────────────────────────────────────────────────
export async function generateQuiz(text: string): Promise<Array<{question: string; options: string[]; correct: number; explanation: string}>> {
  const chunks = chunkText(text, 8000);
  const context = chunks.slice(0, 2).join('\n\n');
  const result = await callAI([
    { role: 'system', content: `Generate 8 multiple-choice quiz questions. Return ONLY valid JSON array:\n[{"question":"...","options":["A","B","C","D"],"correct":0,"explanation":"..."}]\n"correct" is 0-based index. No markdown, just JSON array.` },
    { role: 'user', content: `Generate quiz from:\n\n${context}` },
  ], 2500);
  try { return JSON.parse(result.replace(/```json\n?|\n?```/g, '').trim()); } catch { return []; }
}

// ─── Key Points ───────────────────────────────────────────────────────────────
export async function generateKeyPoints(text: string): Promise<string> {
  const chunks = chunkText(text, 5000);
  const context = chunks.slice(0, 3).join('\n\n');
  return callAI([
    { role: 'system', content: `Extract the most important exam points.\n## 🎯 Must-Know Key Points\n## 📌 Critical Definitions\n## ⚡ Quick Facts\n## 🔢 Important Numbers/Dates\n## ⚠️ Common Mistakes to Avoid\nUse markdown. Be concise but complete.` },
    { role: 'user', content: `Extract from:\n\n${context}` },
  ], 2000);
}
