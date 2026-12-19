import { useEffect, useRef, useState } from 'react';
import { ExternalLink, FileText, Trash2 } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { api, Resource, Shortcut, Task } from '../lib/api';

const inputClass =
  'h-9 w-full rounded-md border border-border bg-input-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring';

export function ResourcesPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 p-4 lg:p-8">
      <header>
        <h1 className="text-2xl font-semibold text-foreground">Tài liệu</h1>
        <p className="text-sm text-muted-foreground">Đường tắt đến trang học và tài liệu tham khảo</p>
      </header>
      <ShortcutsSection />
      <ResourcesSection />
    </div>
  );
}

function ShortcutsSection() {
  const [items, setItems] = useState<Shortcut[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [taskId, setTaskId] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      setItems(await api.listShortcuts());
      setTasks(await api.listTasks());
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.addShortcut({ name: name.trim(), url: url.trim(), task_id: taskId ? Number(taskId) : null });
      setName('');
      setUrl('');
      setTaskId('');
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function remove(id: number) {
    await api.deleteShortcut(id);
    load();
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">Đường tắt</h2>
      <Card>
        <CardContent className="p-4">
          <form onSubmit={add} className="grid gap-3 sm:grid-cols-2">
            <input className={inputClass} placeholder="Tên, ví dụ: WSE – Dashboard" value={name} onChange={(e) => setName(e.target.value)} required />
            <input className={inputClass} placeholder="https://..." value={url} onChange={(e) => setUrl(e.target.value)} required />
            <select className={`${inputClass} sm:col-span-2`} value={taskId} onChange={(e) => setTaskId(e.target.value)}>
              <option value="">Không gắn với việc nào</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <span className="text-sm text-destructive">{error}</span>
              <Button type="submit">Thêm đường tắt</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {items.map((s) => (
        <Card key={s.id}>
          <CardContent className="flex items-center gap-3 p-3">
            <span className="min-w-0 flex-1 truncate font-medium text-foreground">{s.name}</span>
            {s.task_name && <Badge variant="outline">{s.task_name}</Badge>}
            <Button size="sm" variant="outline" onClick={() => window.open(s.url, '_blank', 'noopener')}>
              <ExternalLink className="mr-2 h-4 w-4" />
              Mở
            </Button>
            <Button size="sm" variant="ghost" onClick={() => remove(s.id)} aria-label="Xóa đường tắt">
              <Trash2 className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

function ResourcesSection() {
  const [items, setItems] = useState<Resource[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [tags, setTags] = useState('');
  const [taskId, setTaskId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    try {
      setItems(await api.listResources(search));
      setTasks(await api.listTasks());
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, [search]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    const form = new FormData();
    form.append('title', title.trim());
    form.append('url', url.trim());
    form.append('note', note.trim());
    form.append('tags', tags);
    if (taskId) form.append('task_id', taskId);
    if (file) form.append('file', file);
    try {
      await api.addResource(form);
      setTitle('');
      setUrl('');
      setNote('');
      setTags('');
      setTaskId('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm('Xóa tài liệu này?')) return;
    await api.deleteResource(id);
    load();
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">Tài liệu tham khảo</h2>

      <Card>
        <CardContent className="p-4">
          <form onSubmit={add} className="grid gap-3 sm:grid-cols-2">
            <input className={`${inputClass} sm:col-span-2`} placeholder="Tiêu đề" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <input className={inputClass} placeholder="Link (không bắt buộc)" value={url} onChange={(e) => setUrl(e.target.value)} />
            <input className={inputClass} placeholder="Thẻ, cách nhau bằng dấu phẩy" value={tags} onChange={(e) => setTags(e.target.value)} />
            <textarea
              className={`${inputClass} h-20 py-2 sm:col-span-2`}
              placeholder="Ghi chú tóm tắt, ví dụ: 12:30–12:45 đoạn nói về tính cách"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <select className={inputClass} value={taskId} onChange={(e) => setTaskId(e.target.value)}>
              <option value="">Không gắn với việc nào</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,image/*"
              className="text-sm text-muted-foreground"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <span className="text-sm text-destructive">{error}</span>
              <Button type="submit" disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu tài liệu'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <input
        className={inputClass}
        placeholder="Tìm theo tiêu đề, ghi chú hoặc thẻ"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {items.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Chưa có tài liệu nào.</p>}

      {items.map((r) => {
        const tagList = r.tags ? r.tags.split(',') : [];
        return (
          <Card key={r.id}>
            <CardContent className="space-y-2 p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">{r.title}</p>
                  {r.task_name && <p className="text-xs text-muted-foreground">Việc: {r.task_name}</p>}
                </div>
                {r.url && (
                  <Button size="sm" variant="outline" onClick={() => window.open(r.url!, '_blank', 'noopener')}>
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Mở link
                  </Button>
                )}
                {r.file_name && (
                  <Button size="sm" variant="outline" onClick={() => window.open(api.resourceFileUrl(r.id), '_blank')}>
                    <FileText className="mr-2 h-4 w-4" />
                    Mở file
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => remove(r.id)} aria-label="Xóa tài liệu">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              {r.note && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{r.note}</p>}
              {tagList.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {tagList.map((t) => (
                    <Badge key={t} variant="secondary">
                      {t}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}