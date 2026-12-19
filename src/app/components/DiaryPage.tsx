import { useEffect, useState } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { api, DiarySummary } from '../lib/api';

const todayString = () => new Date().toLocaleDateString('en-CA');

const dateClass =
  'h-9 rounded-md border border-border bg-input-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring';

export function DiaryPage() {
  const [day, setDay] = useState(todayString());
  const [content, setContent] = useState('');
  const [feedback, setFeedback] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [history, setHistory] = useState<DiarySummary[]>([]);

  async function loadDay(d: string) {
    setError('');
    setStatus('');
    try {
      const entry = await api.getDiary(d);
      setContent(entry?.content ?? '');
      setFeedback(entry?.feedback ? entry.feedback.split('\n') : []);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function loadHistory() {
    try {
      setHistory(await api.listDiary());
    } catch {
      /* bỏ qua, danh sách lịch sử không bắt buộc */
    }
  }

  useEffect(() => {
    loadDay(day);
  }, [day]);

  useEffect(() => {
    loadHistory();
  }, []);

  async function save() {
    setError('');
    setStatus('');
    if (!content.trim()) {
      setError('Bài nhật ký đang trống');
      return;
    }
    try {
      const res = await api.saveDiary(day, content);
      setFeedback(res.feedback);
      setStatus('Đã lưu');
      loadHistory();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-xl font-semibold text-foreground">Nhật ký</h2>
        <p className="text-sm text-muted-foreground">Mỗi ngày một bài viết ngắn bằng tiếng Anh về những việc bạn đã làm.</p>
      </header>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input type="date" className={dateClass} value={day} onChange={(e) => setDay(e.target.value)} />
            <span className="text-xs text-muted-foreground">{wordCount} từ</span>
          </div>

          <Textarea
            rows={10}
            placeholder="Today I..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="bg-input-background text-foreground"
          />

          <div className="flex items-center justify-between gap-3">
            <div className="text-sm">
              {error && <span className="text-destructive">{error}</span>}
              {!error && status && <span className="text-green-600">{status}</span>}
            </div>
            <Button onClick={save}>Lưu nhật ký</Button>
          </div>
        </CardContent>
      </Card>

      {feedback.length > 0 && (
        <Card>
          <CardContent className="space-y-2 p-4">
            <p className="font-medium text-foreground">Góp ý</p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {feedback.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {history.length > 0 && (
        <Card>
          <CardContent className="space-y-2 p-4">
            <p className="font-medium text-foreground">Các bài đã viết</p>
            {history.map((h) => (
              <button
                key={h.day}
                onClick={() => setDay(h.day)}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-accent ${
                  h.day === day ? 'bg-accent' : ''
                }`}
              >
                <span className="shrink-0 font-medium text-foreground">{h.day}</span>
                <span className="truncate text-muted-foreground">{h.preview}</span>
              </button>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}