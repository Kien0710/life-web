import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { api, ChatMessage } from '../lib/api';

export function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      setMessages(await api.getChat());
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setError('');
    setInput('');
    try {
      await api.sendChat(text);
      await load();
    } catch (err) {
      setError((err as Error).message);
      setInput(text);
      await load();
    } finally {
      setSending(false);
    }
  }

  async function clear() {
    if (!window.confirm('Xóa toàn bộ hội thoại?')) return;
    await api.clearChat();
    await load();
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Trò chuyện bằng tiếng Anh. AI sẽ sửa lỗi nhẹ nhàng sau mỗi lượt.</p>
          <Button size="sm" variant="ghost" onClick={clear}>
            Xóa hội thoại
          </Button>
        </div>

        <div className="h-[420px] space-y-3 overflow-y-auto rounded-md border border-border bg-background p-3">
          {messages.length === 0 && !sending && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Hãy bắt đầu. Ví dụ: "Hi! Can you tell me about your best friend?"
            </p>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${
                  m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-accent text-foreground'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {sending && <p className="text-xs text-muted-foreground">AI đang trả lời...</p>}
          <div ref={bottomRef} />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <form onSubmit={send} className="flex items-end gap-2">
          <Textarea
            rows={2}
            placeholder="Viết tin nhắn bằng tiếng Anh (Enter để gửi, Shift+Enter để xuống dòng)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            className="bg-input-background text-foreground"
          />
          <Button type="submit" disabled={sending || !input.trim()}>
            Gửi
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}