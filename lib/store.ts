// In-memory store — replace with a real database (PostgreSQL, MongoDB, etc.) in production
import { v4 as uuidv4 } from 'uuid';

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
  documents: DocumentMeta[];
}

export interface DocumentMeta {
  id: string;
  name: string;
  uploadedAt: string;
  size: number;
  pageCount?: number;
  textLength: number;
}

// Global store (persists per server process)
declare global {
  // eslint-disable-next-line no-var
  var __userStore: Map<string, User> | undefined;
  // eslint-disable-next-line no-var
  var __documentTextStore: Map<string, string> | undefined;
}

if (!global.__userStore) global.__userStore = new Map<string, User>();
if (!global.__documentTextStore) global.__documentTextStore = new Map<string, string>();

export const userStore = global.__userStore;
export const documentTextStore = global.__documentTextStore;

export function createUser(email: string, name: string, passwordHash: string): User {
  const user: User = {
    id: uuidv4(),
    email,
    name,
    passwordHash,
    createdAt: new Date().toISOString(),
    documents: [],
  };
  userStore.set(user.id, user);
  return user;
}

export function getUserByEmail(email: string): User | undefined {
  for (const user of userStore.values()) {
    if (user.email === email) return user;
  }
  return undefined;
}

export function getUserById(id: string): User | undefined {
  return userStore.get(id);
}

export function addDocumentToUser(userId: string, doc: DocumentMeta, text: string): void {
  const user = userStore.get(userId);
  if (user) {
    user.documents.push(doc);
    documentTextStore.set(doc.id, text);
  }
}

export function getDocumentText(docId: string): string | undefined {
  return documentTextStore.get(docId);
}

export function getDocumentMeta(userId: string, docId: string): DocumentMeta | undefined {
  const user = userStore.get(userId);
  return user?.documents.find((d) => d.id === docId);
}

export function deleteDocument(userId: string, docId: string): void {
  const user = userStore.get(userId);
  if (user) {
    user.documents = user.documents.filter((d) => d.id !== docId);
    documentTextStore.delete(docId);
  }
}
