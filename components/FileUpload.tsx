'use client';
import React, { useState, useRef, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';

interface Props {
  onUploaded: (doc: { id: string; name: string; size: number; uploadedAt: string; pageCount?: number; textLength: number }) => void;
}

export default function FileUpload({ onUploaded }: Props) {
  const { token } = useAuth();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setError('');
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
      setError('File must be under 100MB');
      return;
    }

    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!allowed.includes(file.type) && !['pdf', 'docx', 'txt'].includes(ext || '')) {
      setError('Only PDF, DOCX, and TXT files supported');
      return;
    }

    setUploading(true);
    setProgress('Reading file...');

    try {
      const formData = new FormData();
      formData.append('file', file);

      if (file.size > 10 * 1024 * 1024) {
        setProgress('Processing large file (this may take a moment)...');
      } else {
        setProgress('Uploading and extracting text...');
      }

      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setProgress('');
      onUploaded(data.document);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      setProgress('');
    }
  }, [token, onUploaded]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div>
      <div
        onClick={() => !uploading && fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        style={{
          border: `2px dashed ${dragging ? 'var(--accent)' : uploading ? 'var(--border-bright)' : 'var(--border)'}`,
          borderRadius: '16px',
          padding: '48px 24px',
          textAlign: 'center',
          cursor: uploading ? 'not-allowed' : 'pointer',
          background: dragging ? 'var(--accent-glow)' : 'var(--bg-secondary)',
          transition: 'all 0.2s ease',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {dragging && (
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(59,130,246,0.05)',
            pointerEvents: 'none',
          }} />
        )}

        {uploading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              border: '3px solid var(--border)',
              borderTopColor: 'var(--accent)',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }} />
            <div>
              <p style={{ color: 'var(--text-primary)', fontWeight: '600', marginBottom: '4px' }}>Processing...</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{progress}</p>
            </div>
          </div>
        ) : (
          <>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>
              {dragging ? '📂' : '📄'}
            </div>
            <p style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '16px', marginBottom: '8px' }}>
              {dragging ? 'Drop your file here' : 'Upload Study Material'}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '16px' }}>
              Drag & drop or click to select • PDF, DOCX, TXT • Up to 100MB
            </p>
            <button className="btn-primary" style={{ pointerEvents: 'none' }}>
              Choose File
            </button>
          </>
        )}
      </div>

      {error && (
        <div style={{
          marginTop: '12px',
          background: 'rgba(244,63,94,0.1)',
          border: '1px solid rgba(244,63,94,0.3)',
          borderRadius: '8px',
          padding: '10px 14px',
          color: '#fb7185',
          fontSize: '13px',
        }}>
          ⚠️ {error}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.txt"
        style={{ display: 'none' }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
      />
    </div>
  );
}
