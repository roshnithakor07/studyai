'use client';
import React, { useState, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import MarkdownRenderer from './MarkdownRenderer';

interface Doc { id: string; name: string; pageCount?: number; textLength: number; size: number; }
interface Props { doc: Doc; }
type Tool = 'summary'|'search'|'keypoints'|'deep-research'|'book-notes'|'quick-think'|'diagram'|'document'|'flashcards'|'quiz';
interface FC { question: string; answer: string; }
interface QQ { question: string; options: string[]; correct: number; explanation: string; }

function fmt(b: number) { return b < 1048576 ? `${(b/1024).toFixed(1)} KB` : `${(b/1048576).toFixed(1)} MB`; }

function Spinner({ msg, sub }: { msg: string; sub?: string }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'64px 24px', gap:'16px' }}>
      <div style={{ position:'relative', width:'56px', height:'56px' }}>
        <div style={{ position:'absolute', inset:0, border:'3px solid var(--border)', borderTopColor:'var(--accent)', borderRadius:'50%', animation:'spin 0.8s linear infinite' }}/>
        <div style={{ position:'absolute', inset:'8px', border:'2px solid var(--border)', borderBottomColor:'var(--accent-purple)', borderRadius:'50%', animation:'spin 1.2s linear infinite reverse' }}/>
      </div>
      <div style={{ textAlign:'center' }}>
        <p style={{ color:'var(--text-primary)', fontWeight:'600', fontSize:'15px' }}>{msg}</p>
        {sub && <p style={{ color:'var(--text-muted)', fontSize:'12px', marginTop:'6px' }}>{sub}</p>}
      </div>
    </div>
  );
}

function ResultBox({ badge, badgeColor, content, onRegen, copyable }: { badge: string; badgeColor: string; content: string; onRegen?: () => void; copyable?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard.writeText(content); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <div className="card animate-fade-in" style={{ padding:'24px' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'20px', flexWrap:'wrap' }}>
        <span className="badge" style={{ background:`${badgeColor}20`, color:badgeColor, border:`1px solid ${badgeColor}40` }}>{badge}</span>
        <div style={{ display:'flex', gap:'8px', marginLeft:'auto' }}>
          {copyable && (
            <button className="btn-ghost" style={{ padding:'5px 12px', fontSize:'12px' }} onClick={copy}>
              {copied ? '✓ Copied' : '⎘ Copy'}
            </button>
          )}
          {onRegen && (
            <button className="btn-ghost" style={{ padding:'5px 12px', fontSize:'12px' }} onClick={onRegen}>↺ Redo</button>
          )}
        </div>
      </div>
      <MarkdownRenderer content={content} />
    </div>
  );
}

export default function AIToolsPanel({ doc }: Props) {
  const { token } = useAuth();
  const [activeTool, setActiveTool] = useState<Tool>('summary');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loadingMsg, setLoadingMsg] = useState('');
  // Results
  const [summary, setSummary] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [searchR, setSearchR] = useState('');
  const [keyPts, setKeyPts] = useState('');
  const [deepTopic, setDeepTopic] = useState('');
  const [deepR, setDeepR] = useState('');
  const [bookR, setBookR] = useState('');
  const [qtQ, setQtQ] = useState('');
  const [qtR, setQtR] = useState('');
  const [diagType, setDiagType] = useState('Mind Map');
  const [diagR, setDiagR] = useState('');
  const [docType, setDocType] = useState('Revision Notes');
  const [docR, setDocR] = useState('');
  const [flashcards, setFlashcards] = useState<FC[]>([]);
  const [flipped, setFlipped] = useState<number|null>(null);
  const [quiz, setQuiz] = useState<QQ[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const initialized = useRef(false);

  const api = useCallback(async (endpoint: string, body: object) => {
    const res = await fetch(endpoint, {
      method:'POST',
      headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed');
    return data;
  }, [token]);

  const run = useCallback(async (fn: () => Promise<void>) => {
    setLoading(true); setError('');
    try { await fn(); } catch(e: unknown) { setError(e instanceof Error ? e.message : 'Error'); }
    finally { setLoading(false); setLoadingMsg(''); }
  }, []);

  const doSummary    = useCallback(() => run(async () => { setLoadingMsg('Generating comprehensive summary…'); const d = await api('/api/ai/summary',{ docId:doc.id }); setSummary(d.summary); }), [run, api, doc.id]);
  const doKeyPts     = useCallback(() => run(async () => { setLoadingMsg('Extracting key exam points…'); const d = await api('/api/ai/keypoints',{ docId:doc.id }); setKeyPts(d.keyPoints); }), [run, api, doc.id]);
  const doBookNotes  = useCallback(() => run(async () => { setLoadingMsg('Deep-reading your book/chapter…'); const d = await api('/api/ai/book-notes',{ docId:doc.id }); setBookR(d.result); }), [run, api, doc.id]);
  const doFlashcards = useCallback(() => run(async () => { setLoadingMsg('Creating flashcard deck…'); const d = await api('/api/ai/flashcards',{ docId:doc.id }); setFlashcards(d.flashcards); setFlipped(null); }), [run, api, doc.id]);
  const doQuiz       = useCallback(() => run(async () => { setLoadingMsg('Building quiz questions…'); const d = await api('/api/ai/quiz',{ docId:doc.id }); setQuiz(d.quiz); setAnswers(new Array(d.quiz.length).fill(-1)); setSubmitted(false); }), [run, api, doc.id]);
  const doSearch     = useCallback(() => { if (!searchQ.trim()) return; run(async () => { setLoadingMsg(`Searching for "${searchQ}"…`); setSearchR(''); const d = await api('/api/ai/search',{ docId:doc.id, query:searchQ }); setSearchR(d.result); }); }, [run, api, doc.id, searchQ]);
  const doDeepRes    = useCallback(() => { if (!deepTopic.trim()) return; run(async () => { setLoadingMsg(`Researching "${deepTopic}" deeply…`); setDeepR(''); const d = await api('/api/ai/deep-research',{ docId:doc.id, topic:deepTopic }); setDeepR(d.result); }); }, [run, api, doc.id, deepTopic]);
  const doQuickThink = useCallback(() => { if (!qtQ.trim()) return; run(async () => { setLoadingMsg('Thinking fast…'); setQtR(''); const d = await api('/api/ai/quick-think',{ docId:doc.id, question:qtQ }); setQtR(d.result); }); }, [run, api, doc.id, qtQ]);
  const doDiagram    = useCallback(() => run(async () => { setLoadingMsg(`Creating ${diagType}…`); setDiagR(''); const d = await api('/api/ai/diagram',{ docId:doc.id, diagramType:diagType }); setDiagR(d.result); }), [run, api, doc.id, diagType]);
  const doDoc        = useCallback(() => run(async () => { setLoadingMsg(`Generating ${docType}…`); setDocR(''); const d = await api('/api/ai/document',{ docId:doc.id, docType }); setDocR(d.result); }), [run, api, doc.id, docType]);

  React.useEffect(() => {
    if (!initialized.current) { initialized.current = true; doSummary(); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.id]);

  const handleTool = (t: Tool) => {
    setActiveTool(t); setError('');
    if (t === 'summary'    && !summary)         doSummary();
    if (t === 'keypoints'  && !keyPts)          doKeyPts();
    if (t === 'book-notes' && !bookR)           doBookNotes();
    if (t === 'flashcards' && flashcards.length===0) doFlashcards();
    if (t === 'quiz'       && quiz.length===0)  doQuiz();
  };

  const tools: { id: Tool; icon: string; label: string; color: string }[] = [
    { id:'summary',       icon:'📝', label:'Summary',       color:'#3b82f6' },
    { id:'search',        icon:'🔍', label:'Smart Search',  color:'#10b981' },
    { id:'keypoints',     icon:'🎯', label:'Key Points',    color:'#f59e0b' },
    { id:'deep-research', icon:'🔬', label:'Deep Research', color:'#8b5cf6' },
    { id:'book-notes',    icon:'📖', label:'Book Notes',    color:'#06b6d4' },
    { id:'quick-think',   icon:'⚡', label:'Quick Think',   color:'#f43f5e' },
    { id:'diagram',       icon:'🗺️', label:'Diagrams',      color:'#84cc16' },
    { id:'document',      icon:'📄', label:'Generate Docs', color:'#fb923c' },
    { id:'flashcards',    icon:'🃏', label:'Flashcards',    color:'#a855f7' },
    { id:'quiz',          icon:'🧠', label:'Quiz Me',       color:'#ec4899' },
  ];

  const score = submitted ? quiz.filter((q,i) => answers[i]===q.correct).length : 0;

  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', height:'100vh', overflow:'hidden' }}>
      {/* Doc header */}
      <div style={{ padding:'14px 24px', borderBottom:'1px solid var(--border)', background:'var(--bg-secondary)', display:'flex', alignItems:'center', gap:'12px', flexShrink:0 }}>
        <span style={{ fontSize:'22px' }}>{doc.name.endsWith('.pdf')?'📕':doc.name.endsWith('.docx')?'📘':'📄'}</span>
        <div style={{ flex:1, minWidth:0 }}>
          <h2 style={{ fontFamily:'var(--font-display)', fontSize:'15px', fontWeight:'700', color:'var(--text-primary)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{doc.name}</h2>
          <p style={{ fontSize:'11px', color:'var(--text-muted)' }}>{fmt(doc.size)}{doc.pageCount?` · ${doc.pageCount} pages`:''} · {(doc.textLength/1000).toFixed(1)}K chars</p>
        </div>
      </div>

      {/* Tool tabs — horizontal scroll */}
      <div style={{ padding:'10px 16px', borderBottom:'1px solid var(--border)', background:'var(--bg-secondary)', display:'flex', gap:'6px', overflowX:'auto', flexShrink:0, WebkitOverflowScrolling:'touch' }}>
        {tools.map(t => (
          <button key={t.id} onClick={() => handleTool(t.id)}
            style={{ padding:'7px 14px', borderRadius:'8px', fontSize:'12px', fontWeight:'600', cursor:'pointer', whiteSpace:'nowrap', fontFamily:'var(--font-body)', border:`1px solid ${activeTool===t.id ? t.color+'60' : 'transparent'}`, background: activeTool===t.id ? `${t.color}18` : 'transparent', color: activeTool===t.id ? t.color : 'var(--text-secondary)', transition:'all 0.15s' }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex:1, overflowY:'auto', padding:'20px 24px' }}>
        {error && (
          <div style={{ background:'rgba(244,63,94,0.1)', border:'1px solid rgba(244,63,94,0.3)', borderRadius:'10px', padding:'12px 16px', color:'#fb7185', fontSize:'13px', marginBottom:'16px' }}>⚠️ {error}</div>
        )}

        {/* SUMMARY */}
        {activeTool==='summary' && (loading ? <Spinner msg="Generating summary…" sub="Batch processing for large files" /> :
          summary ? <ResultBox badge="📝 AI Summary" badgeColor="#3b82f6" content={summary} onRegen={() => { setSummary(''); doSummary(); }} copyable /> : null)}

        {/* SEARCH */}
        {activeTool==='search' && (
          <div className="animate-fade-in">
            <div className="card" style={{ padding:'20px', marginBottom:'16px' }}>
              <p style={{ color:'var(--text-secondary)', fontSize:'13px', marginBottom:'12px' }}>🔍 Search any topic, keyword, or concept from your notes</p>
              <div style={{ display:'flex', gap:'10px' }}>
                <input className="input" placeholder="e.g. types of array, photosynthesis, Ohm's law…" value={searchQ} onChange={e=>setSearchQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&doSearch()} />
                <button className="btn-primary" onClick={doSearch} disabled={loading||!searchQ.trim()} style={{ whiteSpace:'nowrap' }}>Search</button>
              </div>
            </div>
            {loading && <Spinner msg={`Searching…`} sub="Finding all relevant content" />}
            {searchR && !loading && <ResultBox badge={`🔍 "${searchQ}"`} badgeColor="#10b981" content={searchR} copyable />}
          </div>
        )}

        {/* KEY POINTS */}
        {activeTool==='keypoints' && (loading ? <Spinner msg="Extracting key points…" /> :
          keyPts ? <ResultBox badge="🎯 Key Points" badgeColor="#f59e0b" content={keyPts} onRegen={() => { setKeyPts(''); doKeyPts(); }} copyable /> : null)}

        {/* DEEP RESEARCH */}
        {activeTool==='deep-research' && (
          <div className="animate-fade-in">
            <div className="card" style={{ padding:'20px', marginBottom:'16px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'10px' }}>
                <span className="badge badge-purple">🔬 Deep Research Mode</span>
              </div>
              <p style={{ color:'var(--text-secondary)', fontSize:'13px', marginBottom:'12px' }}>Enter any topic from your document for an exhaustive academic deep-dive</p>
              <div style={{ display:'flex', gap:'10px' }}>
                <input className="input" placeholder="e.g. Binary Search Trees, Mitosis, French Revolution…" value={deepTopic} onChange={e=>setDeepTopic(e.target.value)} onKeyDown={e=>e.key==='Enter'&&doDeepRes()} />
                <button className="btn-primary" onClick={doDeepRes} disabled={loading||!deepTopic.trim()} style={{ whiteSpace:'nowrap' }}>🔬 Research</button>
              </div>
              <div style={{ display:'flex', gap:'8px', marginTop:'10px', flexWrap:'wrap' }}>
                {['Core concept','Definitions','Examples','Applications','History'].map(s=>(
                  <button key={s} className="btn-ghost" style={{ padding:'4px 10px', fontSize:'11px' }} onClick={()=>setDeepTopic(s)}>{s}</button>
                ))}
              </div>
            </div>
            {loading && <Spinner msg="Deep researching…" sub="This may take 30–60 seconds for thorough analysis" />}
            {deepR && !loading && <ResultBox badge="🔬 Deep Research" badgeColor="#8b5cf6" content={deepR} onRegen={() => { setDeepR(''); doDeepRes(); }} copyable />}
          </div>
        )}

        {/* BOOK NOTES */}
        {activeTool==='book-notes' && (
          <div className="animate-fade-in">
            <div className="card" style={{ padding:'16px 20px', marginBottom:'16px', borderColor:'rgba(6,182,212,0.3)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                <span style={{ fontSize:'28px' }}>📖</span>
                <div>
                  <p style={{ fontWeight:'600', color:'var(--text-primary)', fontSize:'14px' }}>Deep Book Reading</p>
                  <p style={{ color:'var(--text-muted)', fontSize:'12px' }}>AI reads your entire book/chapter deeply and generates comprehensive notes so you don't have to re-read it</p>
                </div>
                {!bookR && <button className="btn-primary" style={{ marginLeft:'auto', whiteSpace:'nowrap' }} onClick={doBookNotes} disabled={loading}>📖 Deep Read</button>}
              </div>
            </div>
            {loading && <Spinner msg="Deep-reading your book…" sub="Analysing every section thoroughly — takes 30–90 seconds" />}
            {bookR && !loading && <ResultBox badge="📖 Deep Book Notes" badgeColor="#06b6d4" content={bookR} onRegen={() => { setBookR(''); doBookNotes(); }} copyable />}
          </div>
        )}

        {/* QUICK THINK */}
        {activeTool==='quick-think' && (
          <div className="animate-fade-in">
            <div className="card" style={{ padding:'20px', marginBottom:'16px', borderColor:'rgba(244,63,94,0.25)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'10px' }}>
                <span className="badge" style={{ background:'rgba(244,63,94,0.15)', color:'#fb7185', border:'1px solid rgba(244,63,94,0.3)' }}>⚡ Quick Think</span>
                <span style={{ fontSize:'12px', color:'var(--text-muted)' }}>Fast, confident answers from your notes</span>
              </div>
              <div style={{ display:'flex', gap:'10px' }}>
                <input className="input" placeholder="Ask anything about your notes… e.g. What is Big O notation?" value={qtQ} onChange={e=>setQtQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&doQuickThink()} />
                <button className="btn-primary" onClick={doQuickThink} disabled={loading||!qtQ.trim()} style={{ whiteSpace:'nowrap', background:'linear-gradient(135deg,#f43f5e,#e11d48)' }}>⚡ Think</button>
              </div>
            </div>
            {loading && <Spinner msg="Thinking fast…" sub="Scanning your notes for the best answer" />}
            {qtR && !loading && <ResultBox badge="⚡ Quick Answer" badgeColor="#f43f5e" content={qtR} onRegen={() => { setQtR(''); doQuickThink(); }} copyable />}
          </div>
        )}

        {/* DIAGRAM */}
        {activeTool==='diagram' && (
          <div className="animate-fade-in">
            <div className="card" style={{ padding:'20px', marginBottom:'16px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'14px' }}>
                <span className="badge" style={{ background:'rgba(132,204,22,0.15)', color:'#a3e635', border:'1px solid rgba(132,204,22,0.3)' }}>🗺️ Visual Diagrams</span>
              </div>
              <p style={{ color:'var(--text-secondary)', fontSize:'13px', marginBottom:'14px' }}>Choose a diagram type to visualise your study material</p>
              <div style={{ display:'flex', gap:'8px', flexWrap:'wrap', marginBottom:'14px' }}>
                {['Mind Map','Flowchart','Comparison Table','Timeline','Concept Map','Hierarchy Tree'].map(d=>(
                  <button key={d} onClick={()=>setDiagType(d)}
                    style={{ padding:'7px 14px', borderRadius:'8px', fontSize:'12px', fontWeight:'500', cursor:'pointer', fontFamily:'var(--font-body)', border:`1px solid ${diagType===d?'rgba(132,204,22,0.5)':'var(--border)'}`, background:diagType===d?'rgba(132,204,22,0.1)':'var(--bg-secondary)', color:diagType===d?'#a3e635':'var(--text-secondary)' }}>
                    {d}
                  </button>
                ))}
              </div>
              <button className="btn-primary" onClick={doDiagram} disabled={loading} style={{ background:'linear-gradient(135deg,#84cc16,#65a30d)' }}>
                🗺️ Generate {diagType}
              </button>
            </div>
            {loading && <Spinner msg={`Creating ${diagType}…`} sub="Building visual structure from your content" />}
            {diagR && !loading && <ResultBox badge={`🗺️ ${diagType}`} badgeColor="#84cc16" content={diagR} onRegen={() => { setDiagR(''); doDiagram(); }} copyable />}
          </div>
        )}

        {/* GENERATE DOCS */}
        {activeTool==='document' && (
          <div className="animate-fade-in">
            <div className="card" style={{ padding:'20px', marginBottom:'16px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'14px' }}>
                <span className="badge" style={{ background:'rgba(251,146,60,0.15)', color:'#fb923c', border:'1px solid rgba(251,146,60,0.3)' }}>📄 Generate Study Documents</span>
              </div>
              <p style={{ color:'var(--text-secondary)', fontSize:'13px', marginBottom:'14px' }}>Generate a professional study document you can copy, print, or share</p>
              <div style={{ display:'flex', gap:'8px', flexWrap:'wrap', marginBottom:'14px' }}>
                {['Revision Notes','Cheat Sheet','Study Guide','Cornell Notes'].map(d=>(
                  <button key={d} onClick={()=>setDocType(d)}
                    style={{ padding:'7px 14px', borderRadius:'8px', fontSize:'12px', fontWeight:'500', cursor:'pointer', fontFamily:'var(--font-body)', border:`1px solid ${docType===d?'rgba(251,146,60,0.5)':'var(--border)'}`, background:docType===d?'rgba(251,146,60,0.1)':'var(--bg-secondary)', color:docType===d?'#fb923c':'var(--text-secondary)' }}>
                    {d}
                  </button>
                ))}
              </div>
              <button className="btn-primary" onClick={doDoc} disabled={loading} style={{ background:'linear-gradient(135deg,#fb923c,#ea580c)' }}>
                📄 Generate {docType}
              </button>
            </div>
            {loading && <Spinner msg={`Generating ${docType}…`} sub="Creating a detailed, print-ready document" />}
            {docR && !loading && (
              <div>
                <ResultBox badge={`📄 ${docType}`} badgeColor="#fb923c" content={docR} onRegen={() => { setDocR(''); doDoc(); }} copyable />
                <div style={{ marginTop:'12px', padding:'12px 16px', background:'rgba(251,146,60,0.08)', borderRadius:'10px', border:'1px solid rgba(251,146,60,0.2)', fontSize:'13px', color:'var(--text-muted)' }}>
                  💡 Tip: Use the ⎘ Copy button above to paste into Word, Notion, or Google Docs
                </div>
              </div>
            )}
          </div>
        )}

        {/* FLASHCARDS */}
        {activeTool==='flashcards' && (
          <div className="animate-fade-in">
            {loading ? <Spinner msg="Creating flashcard deck…" /> : flashcards.length>0 ? (
              <div>
                <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'20px' }}>
                  <span className="badge badge-purple">🃏 {flashcards.length} Cards</span>
                  <span style={{ fontSize:'12px', color:'var(--text-muted)' }}>Click any card to flip</span>
                  <button className="btn-ghost" style={{ marginLeft:'auto', padding:'5px 12px', fontSize:'12px' }} onClick={() => { setFlashcards([]); setFlipped(null); doFlashcards(); }}>↺ New Deck</button>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:'14px' }}>
                  {flashcards.map((c,i) => (
                    <div key={i} onClick={()=>setFlipped(flipped===i?null:i)} style={{ background:flipped===i?'rgba(168,85,247,0.12)':'var(--bg-card)', border:`1px solid ${flipped===i?'rgba(168,85,247,0.4)':'var(--border)'}`, borderRadius:'14px', padding:'20px', cursor:'pointer', transition:'all 0.2s', minHeight:'140px', display:'flex', flexDirection:'column', justifyContent:'space-between' }}>
                      <div>
                        <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'10px' }}>
                          <span style={{ fontSize:'10px', fontWeight:'700', padding:'2px 8px', borderRadius:'20px', background:flipped===i?'rgba(168,85,247,0.2)':'rgba(59,130,246,0.15)', color:flipped===i?'#c084fc':'var(--accent-bright)', border:`1px solid ${flipped===i?'rgba(168,85,247,0.3)':'rgba(59,130,246,0.25)'}`, letterSpacing:'0.05em' }}>
                            {flipped===i?'ANSWER':'QUESTION'}
                          </span>
                          <span style={{ fontSize:'11px', color:'var(--text-muted)', marginLeft:'auto' }}>#{i+1}</span>
                        </div>
                        <p style={{ fontSize:'14px', color:flipped===i?'#c084fc':'var(--text-primary)', lineHeight:'1.6' }}>{flipped===i?c.answer:c.question}</p>
                      </div>
                      <p style={{ fontSize:'11px', color:'var(--text-muted)', marginTop:'12px' }}>
                        {flipped===i?'↩ See question':'↩ Reveal answer'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* QUIZ */}
        {activeTool==='quiz' && (
          <div className="animate-fade-in">
            {loading ? <Spinner msg="Building quiz…" /> : quiz.length>0 ? (
              <div>
                <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'20px', flexWrap:'wrap' }}>
                  <span className="badge badge-green">🧠 {quiz.length} Questions</span>
                  {submitted && <span className="badge" style={{ background:score>=quiz.length*0.7?'rgba(16,185,129,0.15)':'rgba(245,158,11,0.15)', color:score>=quiz.length*0.7?'#34d399':'#fbbf24', border:`1px solid ${score>=quiz.length*0.7?'rgba(16,185,129,0.3)':'rgba(245,158,11,0.3)'}` }}>Score: {score}/{quiz.length}</span>}
                  <button className="btn-ghost" style={{ marginLeft:'auto', padding:'5px 12px', fontSize:'12px' }} onClick={()=>{ setQuiz([]); setAnswers([]); setSubmitted(false); doQuiz(); }}>↺ New Quiz</button>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:'18px' }}>
                  {quiz.map((q,qi)=>(
                    <div key={qi} className="card" style={{ padding:'20px' }}>
                      <p style={{ fontWeight:'600', marginBottom:'14px', color:'var(--text-primary)', lineHeight:'1.5' }}>
                        <span style={{ color:'var(--accent)', marginRight:'8px' }}>Q{qi+1}.</span>{q.question}
                      </p>
                      <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
                        {q.options.map((opt,oi)=>{
                          const sel=answers[qi]===oi, ok=submitted&&oi===q.correct, bad=submitted&&sel&&oi!==q.correct;
                          return (
                            <div key={oi} onClick={()=>{ if(submitted)return; const n=[...answers]; n[qi]=oi; setAnswers(n); }}
                              style={{ padding:'10px 14px', borderRadius:'8px', border:`1px solid ${ok?'rgba(16,185,129,0.5)':bad?'rgba(244,63,94,0.5)':sel?'rgba(59,130,246,0.5)':'var(--border)'}`, background:ok?'rgba(16,185,129,0.1)':bad?'rgba(244,63,94,0.1)':sel?'rgba(59,130,246,0.1)':'var(--bg-secondary)', cursor:submitted?'default':'pointer', transition:'all 0.15s', fontSize:'14px', color:ok?'#34d399':bad?'#fb7185':sel?'var(--accent-bright)':'var(--text-secondary)', display:'flex', alignItems:'center', gap:'8px' }}>
                              <span style={{ opacity:0.6, fontSize:'12px', flexShrink:0 }}>{['A','B','C','D'][oi]}.</span>
                              {opt}
                              {ok&&<span style={{ marginLeft:'auto' }}>✓</span>}
                              {bad&&<span style={{ marginLeft:'auto' }}>✗</span>}
                            </div>
                          );
                        })}
                      </div>
                      {submitted&&q.explanation&&(
                        <div style={{ marginTop:'12px', padding:'10px 14px', background:'rgba(59,130,246,0.08)', borderRadius:'8px', fontSize:'13px', color:'var(--text-secondary)', borderLeft:'3px solid var(--accent)' }}>
                          💡 {q.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {!submitted
                  ? <button className="btn-primary" style={{ marginTop:'20px', padding:'12px 32px' }} onClick={()=>setSubmitted(true)} disabled={answers.some(a=>a===-1)}>Submit Answers</button>
                  : <div style={{ marginTop:'20px', padding:'20px', background:score>=quiz.length*0.7?'rgba(16,185,129,0.1)':'rgba(245,158,11,0.1)', border:`1px solid ${score>=quiz.length*0.7?'rgba(16,185,129,0.3)':'rgba(245,158,11,0.3)'}`, borderRadius:'12px', textAlign:'center' }}>
                      <p style={{ fontSize:'22px', fontWeight:'700', color:score>=quiz.length*0.7?'#34d399':'#fbbf24' }}>
                        {score>=quiz.length*0.7?'🎉':'📖'} {score}/{quiz.length} ({Math.round(score/quiz.length*100)}%)
                      </p>
                      <p style={{ color:'var(--text-muted)', fontSize:'13px', marginTop:'6px' }}>
                        {score>=quiz.length*0.7?'Excellent! You know this well.':'Review the explanations and try again.'}
                      </p>
                    </div>
                }
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
