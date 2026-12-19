export type Priority = 'Khẩn' | 'Cao' | 'Vừa' | 'Thấp';

export const PRIORITIES: Priority[] = ['Khẩn', 'Cao', 'Vừa', 'Thấp'];
export const CATEGORIES = ['học tập', 'cá nhân', 'nội dung', 'sức khỏe', 'tài chính'];
export const REPEATS = ['hằng ngày', 'hằng tuần'];

export interface Task {
  id: number;
  name: string;
  start_time: string | null;
  deadline: string | null;
  priority: Priority;
  category: string;
  repeat: string | null;
  done: number;
}

export interface NewTask {
  name: string;
  start_time: string | null;
  deadline: string | null;
  priority: Priority;
  category: string;
  repeat: string | null;
}

export interface DiaryEntry {
  day: string;
  content: string;
  feedback: string | null;
  updated_at: string | null;
}

export interface DiarySummary {
  day: string;
  preview: string;
}

export interface ShadowCount {
  key: string;
  last_day: string;
  times: number;
}

export interface ChatMessage {
  id: number;
  role: 'user' | 'model';
  content: string;
  created_at: string;
}

export interface MusicTrack {
  name: string;
  title: string;
  size_mb: number;
}

export interface Shortcut {
  id: number;
  name: string;
  url: string;
  task_id: number | null;
  task_name: string | null;
}

export interface Resource {
  id: number;
  title: string;
  url: string | null;
  note: string | null;
  tags: string | null;
  task_id: number | null;
  task_name: string | null;
  file_name: string | null;
  created_at: string;
}

export type CardKind = 'vocab' | 'grammar';

export interface Card {
  id: number;
  kind: CardKind;
  topic: string | null;
  front: string;
  back: string;
  example: string | null;
  box: number;
  due: string;
  last_review: string | null;
}

export interface CardStats {
  total: number;
  due: number;
  learned: number;
}

export interface Deck {
  topic: string;
  size: number;
  added: number;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Lỗi kết nối tới máy chủ');
  }
  return data as T;
}

export const api = {
  listTasks: () => request<Task[]>('/api/tasks'),
  addTask: (task: NewTask) =>
    request<{ ok: boolean }>('/api/tasks', { method: 'POST', body: JSON.stringify(task) }),
  updateTask: (id: number, task: NewTask) =>
    request<{ ok: boolean }>(`/api/tasks/${id}`, { method: 'PUT', body: JSON.stringify(task) }),
  toggleDone: (id: number) =>
    request<{ ok: boolean; rolled: boolean }>(`/api/tasks/${id}/done`, { method: 'POST' }),
  deleteTask: (id: number) =>
    request<{ ok: boolean }>(`/api/tasks/${id}`, { method: 'DELETE' }),

  listDiary: () => request<DiarySummary[]>('/api/diary'),
  getDiary: (day: string) => request<DiaryEntry | null>(`/api/diary/${day}`),
  saveDiary: (day: string, content: string) =>
    request<{ ok: boolean; feedback: string[] }>(`/api/diary/${day}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    }),

  listShadow: () => request<ShadowCount[]>('/api/shadow'),
  logShadow: (key: string) =>
    request<{ ok: boolean }>('/api/shadow', { method: 'POST', body: JSON.stringify({ key }) }),

  getChat: () => request<ChatMessage[]>('/api/chat'),
  sendChat: (message: string) =>
    request<{ ok: boolean; reply: string }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  clearChat: () => request<{ ok: boolean }>('/api/chat', { method: 'DELETE' }),

  listMusic: () => request<MusicTrack[]>('/api/music'),
  uploadMusic: async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/music', { method: 'POST', body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Tải lên thất bại');
    }
    return data as { ok: boolean; name: string };
  },

  listShortcuts: () => request<Shortcut[]>('/api/shortcuts'),
  addShortcut: (data: { name: string; url: string; task_id: number | null }) =>
    request<{ ok: boolean }>('/api/shortcuts', { method: 'POST', body: JSON.stringify(data) }),
  deleteShortcut: (id: number) => request<{ ok: boolean }>(`/api/shortcuts/${id}`, { method: 'DELETE' }),

  listResources: (q = '') =>
    request<Resource[]>(`/api/resources${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  addResource: async (form: FormData) => {
    const res = await fetch('/api/resources', { method: 'POST', body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Lưu tài liệu thất bại');
    }
    return data as { ok: boolean; id: number };
  },
  deleteResource: (id: number) => request<{ ok: boolean }>(`/api/resources/${id}`, { method: 'DELETE' }),
  resourceFileUrl: (id: number) => `/api/resources/${id}/file`,

  listCards: (dueOnly = false) => request<Card[]>(`/api/cards${dueOnly ? '?due=1' : ''}`),
  cardStats: () => request<CardStats>('/api/cards/stats'),
  addCard: (card: { kind: CardKind; front: string; back: string; example: string; topic: string }) =>
    request<{ ok: boolean }>('/api/cards', { method: 'POST', body: JSON.stringify(card) }),
  deleteCard: (id: number) => request<{ ok: boolean }>(`/api/cards/${id}`, { method: 'DELETE' }),
  reviewCard: (id: number, result: 'good' | 'again') =>
    request<{ ok: boolean; box: number; due: string }>(`/api/cards/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ result }),
    }),
  listDecks: () => request<Deck[]>('/api/decks'),
  addDeck: (topic: string) =>
    request<{ ok: boolean; added: number }>('/api/decks/add', { method: 'POST', body: JSON.stringify({ topic }) }),

  deleteMusic: (name: string) =>
    request<{ ok: boolean }>(`/api/music/${encodeURIComponent(name)}`, { method: 'DELETE' }),
};