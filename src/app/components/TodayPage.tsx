import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { api, Task, Priority, PRIORITIES, CATEGORIES, REPEATS, Shortcut } from '../lib/api';

// Nhắc việc theo SPEC: Khẩn trước 3 giờ, Cao trước 1 ngày
const LEAD_MS: Record<string, number> = {
  Khẩn: 3 * 60 * 60 * 1000,
  Cao: 24 * 60 * 60 * 1000,
};

const PRIORITY_STYLE: Record<Priority, string> = {
  Khẩn: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
  Cao: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
  Vừa: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300',
  Thấp: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
};

const inputClass =
  'h-9 w-full rounded-md border border-border bg-input-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring';

function formatTime(value: string) {
  return new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

export function TodayPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [shortcuts, setShortcuts] = useState<Shortcut[]>([]);
  const [showDone, setShowDone] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState<Priority>('Vừa');
  const [category, setCategory] = useState('cá nhân');
  const [repeat, setRepeat] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const [closingId, setClosingId] = useState<number | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  );
  const notified = useRef<Set<number>>(new Set());

  function checkReminders(list: Task[]) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const now = Date.now();
    for (const t of list) {
      const ref = t.deadline || t.start_time;
      const lead = LEAD_MS[t.priority];
      if (!ref || !lead || t.done || notified.current.has(t.id)) continue;
      const diff = new Date(ref).getTime() - now;
      if (diff > 0 && diff <= lead) {
        new Notification('Sắp đến hạn', { body: t.name });
        notified.current.add(t.id);
      }
    }
  }

  const load = useCallback(async () => {
    try {
      const list = await api.listTasks();
      setTasks(list);
      setShortcuts(await api.listShortcuts());
      checkReminders(list);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
    // Kiểm tra nhắc việc mỗi phút khi web đang mở
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setStartTime('');
    setDeadline('');
    setPriority('Vừa');
    setCategory('cá nhân');
    setRepeat('');
  }

  function startEdit(t: Task) {
    setEditingId(t.id);
    setName(t.name);
    setStartTime(t.start_time ?? '');
    setDeadline(t.deadline ?? '');
    setPriority(t.priority);
    setCategory(t.category);
    setRepeat(t.repeat ?? '');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Thiếu tên việc');
      return;
    }
    const payload = {
      name: name.trim(),
      start_time: startTime || null,
      deadline: deadline || null,
      priority,
      category,
      repeat: repeat || null,
    };
    try {
      if (editingId != null) {
        await api.updateTask(editingId, payload);
      } else {
        await api.addTask(payload);
      }
      resetForm();
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function toggle(id: number) {
    if (closingId != null) return;
    // Tick và gạch tên ngay, chờ người dùng kịp thấy rồi mới đưa việc ra khỏi danh sách
    const finishing = tasks.some((t) => t.id === id && !t.done);
    if (finishing) setClosingId(id);
    try {
      const [res] = await Promise.all([
        api.toggleDone(id),
        new Promise((resolve) => setTimeout(resolve, finishing ? 450 : 0)),
      ]);
      notified.current.delete(id);
      setNotice(res.rolled ? 'Đã xong. Việc lặp lại được dời sang lần kế tiếp.' : '');
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setClosingId(null);
    }
  }

  async function remove(id: number) {
    if (!window.confirm('Xóa việc này?')) return;
    try {
      await api.deleteTask(id);
      if (editingId === id) resetForm();
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function enableReminders() {
    setPermission(await Notification.requestPermission());
  }

  const pending = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);
  const linkByTask = new Map<number, string>();
  for (const s of shortcuts) {
    if (s.task_id != null && !linkByTask.has(s.task_id)) linkByTask.set(s.task_id, s.url);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 lg:p-8">
      <header>
        <h1 className="text-2xl font-semibold text-foreground">Việc hôm nay</h1>
        <p className="text-sm text-muted-foreground">{pending.length} việc cần làm</p>
      </header>

      {permission === 'default' && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 text-sm">
          <span className="text-muted-foreground">Bật nhắc việc để không bỏ lỡ hạn chót.</span>
          <Button size="sm" variant="outline" onClick={enableReminders}>
            <Bell className="mr-2 h-4 w-4" />
            Bật nhắc việc
          </Button>
        </div>
      )}

      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-2">
            <input
              className={`${inputClass} sm:col-span-2`}
              placeholder="Tên việc"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Giờ làm
              <input type="datetime-local" className={inputClass} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Hạn chót
              <input type="datetime-local" className={inputClass} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </label>
            <select className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {PRIORITIES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select className={inputClass} value={repeat} onChange={(e) => setRepeat(e.target.value)}>
              <option value="">Không lặp</option>
              {REPEATS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <p className="text-xs text-muted-foreground">
                {category === 'học tập' ? 'Việc học tập cần hạn chót hoặc giờ làm.' : ''}
              </p>
              <div className="flex gap-2">
                {editingId != null && (
                  <Button type="button" variant="ghost" onClick={resetForm}>
                    Hủy
                  </Button>
                )}
                <Button type="submit">{editingId != null ? 'Lưu thay đổi' : 'Thêm việc'}</Button>
              </div>
            </div>
            {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
            {notice && !error && <p className="text-sm text-green-600 sm:col-span-2">{notice}</p>}
          </form>
        </CardContent>
      </Card>

      <section className="space-y-2">
        {pending.length === 0 && (
          <p className="py-8 text-center text-muted-foreground">Không còn việc nào. Nghỉ ngơi một chút nhé.</p>
        )}
        <AnimatePresence mode="popLayout">
          {pending.map((t) => (
            <motion.div
              key={t.id}
              layout="position"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <TaskRow
                task={t}
                closing={closingId === t.id}
                link={linkByTask.get(t.id)}
                onToggle={toggle}
                onEdit={startEdit}
                onDelete={remove}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </section>

      {done.length > 0 && (
        <section className="space-y-2">
          <Button variant="ghost" size="sm" onClick={() => setShowDone(!showDone)}>
            {showDone ? 'Ẩn việc đã xong' : `Hiện việc đã xong (${done.length})`}
          </Button>
          {showDone &&
            done.map((t) => (
              <TaskRow key={t.id} task={t} link={linkByTask.get(t.id)} onToggle={toggle} onEdit={startEdit} onDelete={remove} />
            ))}
        </section>
      )}
    </div>
  );
}

function TaskRow({
  task,
  closing = false,
  link,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task;
  closing?: boolean;
  link?: string;
  onToggle: (id: number) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: number) => void;
}) {
  const when = task.deadline
    ? `Hạn: ${formatTime(task.deadline)}`
    : task.start_time
      ? `Giờ làm: ${formatTime(task.start_time)}`
      : null;
  const checked = task.done || closing;

  return (
    <Card className={task.done ? 'opacity-60' : ''}>
      <CardContent className="flex items-center gap-3 p-4">
        <button
          onClick={() => onToggle(task.id)}
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
            checked ? 'border-green-600 bg-green-600 text-white' : 'border-muted-foreground/60 hover:border-foreground'
          }`}
          role="checkbox"
          aria-checked={!!checked}
          aria-label={`Hoàn thành: ${task.name}`}
        >
          {/* Dấu tick tự vẽ, theo ý tưởng React Bits SpringCheck (https://www.reactbits.dev) */}
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <motion.path
              d="M3.5 8.5l3 3 6-7"
              initial={false}
              animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
              transition={{ pathLength: { duration: 0.25, ease: 'easeOut' }, opacity: { duration: 0.05 } }}
            />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <p className={`truncate font-medium text-foreground ${checked ? 'line-through' : ''}`}>{task.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge className={PRIORITY_STYLE[task.priority]}>{task.priority}</Badge>
            <span>{task.category}</span>
            {when && <span>· {when}</span>}
            {task.repeat && <span>· {task.repeat}</span>}
          </div>
        </div>
        {link && (
          <Button size="sm" variant="outline" onClick={() => window.open(link, '_blank', 'noopener')} aria-label="Mở trang học">
            <ExternalLink className="mr-2 h-4 w-4" />
            Mở
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => onEdit(task)} aria-label="Sửa việc">
          <Pencil className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onDelete(task.id)} aria-label="Xóa việc">
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}