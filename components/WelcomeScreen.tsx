'use client';
import React from 'react';
import { useAuth } from '@/context/AuthContext';

interface Props { onUpload: () => void; }

export default function WelcomeScreen({ onUpload }: Props) {
  const { user } = useAuth();
  const features = [
    { icon:'📝', title:'AI Summary',      desc:'Comprehensive exam-ready summaries',       color:'#3b82f6', badge:'Auto' },
    { icon:'🔍', title:'Smart Search',    desc:'Find any concept instantly in your notes', color:'#10b981', badge:'Fast' },
    { icon:'🎯', title:'Key Points',      desc:'Must-know facts & definitions extracted',  color:'#f59e0b', badge:'Exam' },
    { icon:'🔬', title:'Deep Research',   desc:'Exhaustive academic deep-dive on any topic',color:'#8b5cf6', badge:'Pro' },
    { icon:'📖', title:'Book Notes',      desc:'Deep-reads entire books — skip re-reading', color:'#06b6d4', badge:'New' },
    { icon:'⚡', title:'Quick Think',     desc:'Fast, confident Q&A from your notes',       color:'#f43f5e', badge:'Fast' },
    { icon:'🗺️', title:'Diagrams',        desc:'Mind maps, flowcharts, timelines & more',   color:'#84cc16', badge:'Visual' },
    { icon:'📄', title:'Generate Docs',   desc:'Cheat sheets, Cornell notes, study guides', color:'#fb923c', badge:'Export' },
    { icon:'🃏', title:'Flashcards',      desc:'Auto-generated flip cards for revision',    color:'#a855f7', badge:'Practice' },
    { icon:'🧠', title:'Quiz Mode',       desc:'MCQ quiz with scoring & explanations',      color:'#ec4899', badge:'Test' },
  ];

  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'40px 24px', background:'var(--bg-primary)', position:'relative', overflowY:'auto' }} className="grid-bg">
      <div style={{ position:'absolute', top:'25%', left:'50%', transform:'translate(-50%,-50%)', width:'700px', height:'400px', background:'radial-gradient(ellipse,rgba(59,130,246,0.08) 0%,transparent 70%)', pointerEvents:'none' }} />
      <div className="animate-fade-in" style={{ maxWidth:'780px', width:'100%', position:'relative', textAlign:'center' }}>
        <div style={{ marginBottom:'10px' }}>
          <span className="badge badge-blue">✨ AI-Powered · 10 Study Tools</span>
        </div>
        <h1 style={{ fontFamily:'var(--font-display)', fontSize:'clamp(26px,4vw,44px)', fontWeight:'800', lineHeight:'1.15', marginBottom:'14px', background:'linear-gradient(135deg,#f0f6ff 0%,#60a5fa 50%,#a78bfa 100%)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p style={{ color:'var(--text-secondary)', fontSize:'15px', marginBottom:'32px', lineHeight:'1.6' }}>
          Upload lecture notes, textbooks, or any study material.<br/>
          Get AI summaries, deep research, flashcards, quizzes, diagrams & more.
        </p>
        <button className="btn-primary animate-pulse-glow" onClick={onUpload} style={{ fontSize:'15px', padding:'13px 36px', marginBottom:'48px' }}>
          📄 Upload Your Document
        </button>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:'10px', textAlign:'left' }}>
          {features.map(f=>(
            <div key={f.title} className="card" style={{ padding:'14px', borderColor:`${f.color}20` }}>
              <div style={{ display:'flex', alignItems:'flex-start', gap:'10px' }}>
                <div style={{ width:'34px', height:'34px', background:`${f.color}18`, borderRadius:'9px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'17px', border:`1px solid ${f.color}30`, flexShrink:0 }}>{f.icon}</div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'3px' }}>
                    <p style={{ fontWeight:'600', fontSize:'12px', color:'var(--text-primary)' }}>{f.title}</p>
                    <span style={{ fontSize:'9px', fontWeight:'700', padding:'1px 6px', borderRadius:'10px', background:`${f.color}20`, color:f.color, border:`1px solid ${f.color}30`, letterSpacing:'0.04em' }}>{f.badge}</span>
                  </div>
                  <p style={{ fontSize:'11px', color:'var(--text-muted)', lineHeight:'1.4' }}>{f.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        <p style={{ marginTop:'28px', fontSize:'12px', color:'var(--text-muted)' }}>
          Supports PDF · DOCX · TXT · Up to 100MB · Batch processing for large files
        </p>
      </div>
    </div>
  );
}
