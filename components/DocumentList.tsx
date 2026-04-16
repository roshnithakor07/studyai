'use client';
import React from 'react';
import { useAuth } from '@/context/AuthContext';

interface Doc {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  pageCount?: number;
  textLength: number;
}

interface Props {
  docs: Doc[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onUploadNew: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getFileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return '📕';
  if (ext === 'docx') return '📘';
  return '📄';
}

export default function DocumentList({ docs, selectedId, onSelect, onDelete, onUploadNew }: Props) {
  const { user, logout } = useAuth();

  return (
    <div style={{
      width: '280px',
      minWidth: '280px',
      background: 'var(--bg-secondary)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      position: 'sticky',
      top: 0,
    }}>
      {/* Header */}
      <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            flexShrink: 0,
          }}>📚</div>
          <span style={{
            fontFamily: 'var(--font-display)',
            fontSize: '18px',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #f0f6ff, #60a5fa)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>StudyAI</span>
        </div>

        <button
          className="btn-primary"
          onClick={onUploadNew}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
        >
          <span>+</span> Upload Document
        </button>
      </div>

      {/* Docs list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 8px' }}>
        <p style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600', letterSpacing: '0.08em', textTransform: 'uppercase', padding: '0 8px', marginBottom: '8px' }}>
          Your Documents ({docs.length})
        </p>

        {docs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>📂</div>
            <p style={{ fontSize: '13px' }}>No documents yet</p>
            <p style={{ fontSize: '12px', marginTop: '4px' }}>Upload your first file above</p>
          </div>
        ) : (
          docs.map((doc) => (
            <div
              key={doc.id}
              onClick={() => onSelect(doc.id)}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                cursor: 'pointer',
                background: selectedId === doc.id ? 'rgba(59,130,246,0.12)' : 'transparent',
                border: `1px solid ${selectedId === doc.id ? 'rgba(59,130,246,0.3)' : 'transparent'}`,
                marginBottom: '4px',
                transition: 'all 0.15s ease',
                position: 'relative',
                
              }}
              onMouseEnter={(e) => {
                if (selectedId !== doc.id) {
                  (e.currentTarget as HTMLDivElement).style.background = 'var(--bg-card)';
                }
              }}
              onMouseLeave={(e) => {
                if (selectedId !== doc.id) {
                  (e.currentTarget as HTMLDivElement).style.background = 'transparent';
                }
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <span style={{ fontSize: '20px', flexShrink: 0 }}>{getFileIcon(doc.name)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontSize: '13px',
                    fontWeight: '500',
                    color: selectedId === doc.id ? 'var(--accent-bright)' : 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    marginBottom: '3px',
                  }}>{doc.name}</p>
                  <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {formatBytes(doc.size)}
                    {doc.pageCount ? ` • ${doc.pageCount} pages` : ''}
                    {' • '}{formatDate(doc.uploadedAt)}
                  </p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(doc.id); }}
                  title="Delete"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: '14px',
                    padding: '2px 4px',
                    borderRadius: '4px',
                    flexShrink: 0,
                    opacity: 0.6,
                    transition: 'opacity 0.15s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                  onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.6')}
                >
                  🗑
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* User info */}
      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}>
        <div style={{
          width: '32px',
          height: '32px',
          background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '14px',
          fontWeight: '700',
          color: 'white',
          flexShrink: 0,
        }}>
          {user?.name?.[0]?.toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</p>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email}</p>
        </div>
        <button
          onClick={logout}
          title="Sign out"
          style={{
            background: 'none',
            border: '1px solid var(--border)',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            fontSize: '12px',
            padding: '4px 8px',
            borderRadius: '6px',
            transition: 'all 0.15s',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--accent-rose)'; (e.currentTarget as HTMLButtonElement).style.color = '#fb7185'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)'; }}
        >
          Out
        </button>
      </div>
    </div>
  );
}
