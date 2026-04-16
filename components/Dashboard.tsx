'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import DocumentList from './DocumentList';
import AIToolsPanel from './AIToolsPanel';
import WelcomeScreen from './WelcomeScreen';
import UploadModal from './UploadModal';

export interface Doc {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  pageCount?: number;
  textLength: number;
}

export default function Dashboard() {
  const { token } = useAuth();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(true);

  const fetchDocs = useCallback(async () => {
    try {
      const res = await fetch('/api/documents', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setDocs(data.documents || []);
      }
    } catch (e) { console.error(e); }
    finally { setLoadingDocs(false); }
  }, [token]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  const handleUploaded = (doc: Doc) => {
    setDocs((prev) => [doc, ...prev]);
    setSelectedDocId(doc.id);
    setShowUpload(false);
  };

  const handleDelete = async (docId: string) => {
    if (!confirm('Delete this document?')) return;
    try {
      await fetch('/api/documents', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ docId }),
      });
      setDocs((prev) => prev.filter((d) => d.id !== docId));
      if (selectedDocId === docId) setSelectedDocId(null);
    } catch (e) { console.error(e); }
  };

  const selectedDoc = docs.find((d) => d.id === selectedDocId) || null;

  if (loadingDocs) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '44px', height: '44px', border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
        <DocumentList
          docs={docs}
          selectedId={selectedDocId}
          onSelect={setSelectedDocId}
          onDelete={handleDelete}
          onUploadNew={() => setShowUpload(true)}
        />
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {selectedDoc
            ? <AIToolsPanel doc={selectedDoc} key={selectedDoc.id} />
            : <WelcomeScreen onUpload={() => setShowUpload(true)} />
          }
        </div>
      </div>
      {showUpload && (
        <UploadModal onUploaded={handleUploaded} onClose={() => setShowUpload(false)} />
      )}
    </>
  );
}
