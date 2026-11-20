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
  toggleDone: (id: number) =>
    request<{ ok: boolean }>(`/api/tasks/${id}/done`, { method: 'POST' }),
  deleteTask: (id: number) =>
    request<{ ok: boolean }>(`/api/tasks/${id}`, { method: 'DELETE' }),
};
