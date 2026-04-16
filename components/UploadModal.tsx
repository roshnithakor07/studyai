'use client';
import React from 'react';
import FileUpload from './FileUpload';

interface Doc {
  uploadedAt: string;
  id: string;
  name: string;
  size: number;
  pageCount?: number;
  textLength: number;
}

interface Props {
  onUploaded: (doc: Doc) => void;
  onClose: () => void;
}

export default function UploadModal({ onUploaded, onClose }: Props) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '24px',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="card animate-fade-in"
        style={{ width: '100%', maxWidth: '500px', padding: '28px', position: 'relative' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: '700' }}>
            Upload Study Material
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              color: 'var(--text-muted)',
              width: '30px',
              height: '30px',
              cursor: 'pointer',
              fontSize: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s',
            }}
          >×</button>
        </div>

        <FileUpload onUploaded={(doc) => { onUploaded(doc); onClose(); }} />

        <div style={{ marginTop: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {['PDF', 'DOCX', 'TXT'].map((fmt) => (
            <span key={fmt} className="badge badge-blue">{fmt}</span>
          ))}
          <span className="badge badge-green">Up to 100MB</span>
          <span className="badge badge-amber">Batch Processing</span>
        </div>
      </div>
    </div>
  );
}
