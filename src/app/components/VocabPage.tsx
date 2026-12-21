import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MoreHorizontal, Trash2, Volume2 } from 'lucide-react';
import { Card as UICard, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { FlashCard } from './FlashCard';
import { api, Card, CardKind, CardStats, Deck } from '../lib/api';

type Mode = 'review' | 'add' | 'list';

const KIND_LABEL: Record<CardKind, string> = { vocab: 'Từ vựng', grammar: 'Ngữ pháp' };

const inputClass =
  'h-9 w-full rounded-md border border-border bg-input-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring';

// Nhớ thì thẻ đi sang phải, Quên thì đi sang trái (về cuối hàng)
const cardMotion = {
  enter: { opacity: 0, scale: 0.97 },
  center: { opacity: 1, scale: 1, x: 0 },
  exit: (result: 'good' | 'again') => ({ opacity: 0, x: result === 'good' ? 80 : -80 }),
};

function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

function formatDay(day: string) {
  return new Date(`${day}T00:00`).toLocaleDateString('vi-VN');
}

export function VocabPage() {
  const [mode, setMode] = useState<Mode>('review');
  const [queue, setQueue] = useState<Card[]>([]);
  const [all, setAll] = useState<Card[]>([]);
  const [stats, setStats] = useState<CardStats | null>(null);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [remembered, setRemembered] = useState(0);
  const [lastResult, setLastResult] = useState<'good' | 'again'>('good');
  const answering = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showMenu, setShowMenu] = useState(false);

  const [kind, setKind] = useState<CardKind>('vocab');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [example, setExample] = useState('');
  const [topic, setTopic] = useState('');

  const load = useCallback(async () => {
    try {
      const [due, everything, st, dk] = await Promise.all([
        api.listCards(true),
        api.listCards(),
        api.cardStats(),
        api.listDecks(),
      ]);
      setQueue(due);
      setAll(everything);
      setStats(st);
      setDecks(dk);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setError('');
    setMessage('');
    setShowMenu(false);
  }, [mode]);

  const current = queue[0];

  async function answer(result: 'good' | 'again') {
    // Bấm hai lần liền (hoặc giữ phím) chỉ tính một lượt
    if (!current || answering.current) return;
    answering.current = true;
    try {
      await api.reviewCard(current.id, result);
      setLastResult(result);
      if (result === 'good') setRemembered((n) => n + 1);
      setRevealed(false);
      setReviewed((n) => n + 1);
      // Quên thì đưa thẻ về cuối hàng để ôn lại ngay trong buổi này
      setQueue((q) => (result === 'again' ? [...q.slice(1), current] : q.slice(1)));
      setStats(await api.cardStats());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      answering.current = false;
    }
  }

  // Nút vừa bấm biến mất sau mỗi bước, nên đưa focus về thẻ để phím tắt và phím Tab chạy tiếp từ đó
  useEffect(() => {
    if (!showMenu) cardRef.current?.focus({ preventScroll: true });
  }, [mode, current?.id, reviewed, revealed]);

  useEffect(() => {
    if (mode !== 'review' || !current) return;
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || el.closest('input, select, textarea')) return;
      if (e.key === ' ' && !el.closest('button, a')) {
        e.preventDefault();
        setRevealed((r) => !r);
      } else if (revealed && (e.key === '1' || e.key === '2')) {
        answer(e.key === '1' ? 'again' : 'good');
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  async function addDeck(name: string) {
    setShowMenu(false);
    try {
      const res = await api.addDeck(name);
      setMessage(res.added ? `Đã thêm ${res.added} thẻ chủ đề "${name}".` : 'Chủ đề này đã có đủ thẻ.');
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.addCard({ kind, front, back, example, topic });
      setFront('');
      setBack('');
      setExample('');
      setMessage('Đã thêm thẻ. Thẻ mới sẽ có trong lượt ôn hôm nay.');
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function remove(id: number) {
    if (!window.confirm('Xóa thẻ này?')) return;
    await api.deleteCard(id);
    await load();
  }

  const pendingDecks = decks.filter((d) => d.added < d.size);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant={mode === 'review' ? 'default' : 'outline'} onClick={() => setMode('review')}>
          Ôn hôm nay{stats ? ` (${queue.length})` : ''}
        </Button>
        <Button size="sm" variant={mode === 'add' ? 'default' : 'outline'} onClick={() => setMode('add')}>
          Thêm thẻ
        </Button>
        <Button size="sm" variant={mode === 'list' ? 'default' : 'outline'} onClick={() => setMode('list')}>
          Tất cả thẻ
        </Button>
        {decks.length > 0 && (
          <div className="relative ml-auto">
            <Button size="sm" variant="ghost" onClick={() => setShowMenu(!showMenu)} aria-label="Thêm bộ thẻ theo chủ đề">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
            {showMenu && (
              <div className="absolute right-0 z-10 mt-1 w-64 rounded-md border border-border bg-popover p-1 shadow-md">
                <p className="px-3 py-2 text-xs text-muted-foreground">Thêm bộ thẻ theo chủ đề lớp</p>
                {decks.map((d) => (
                  <button
                    key={d.topic}
                    className="w-full rounded px-3 py-2 text-left text-sm text-foreground hover:bg-accent disabled:opacity-50"
                    disabled={d.added >= d.size}
                    onClick={() => addDeck(d.topic)}
                  >
                    {d.topic} ({d.added}/{d.size})
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {message && <p className="text-sm text-green-600">{message}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}

      {mode === 'review' && (
        <UICard>
          <CardContent className="space-y-5 p-6">
            {!current ? (
              <div className="space-y-3 py-6 text-center">
                <p className="font-medium text-foreground">
                  {stats?.total ? 'Hôm nay đã ôn xong.' : 'Chưa có thẻ nào.'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {stats?.total
                    ? `Đã ôn ${reviewed} lượt trong buổi này. ${stats.learned}/${stats.total} thẻ đã nhớ lâu.`
                    : 'Thêm thẻ tự viết, hoặc thêm bộ thẻ theo chủ đề lớp.'}
                </p>
                {!stats?.total && pendingDecks[0] && (
                  <Button onClick={() => addDeck(pendingDecks[0].topic)}>Thêm bộ "{pendingDecks[0].topic}"</Button>
                )}
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Còn {queue.length} thẻ</span>
                    <Badge variant="outline">{KIND_LABEL[current.kind]}</Badge>
                  </div>
                  <div
                    className="h-1 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-label="Tiến độ buổi ôn"
                    aria-valuemin={0}
                    aria-valuemax={remembered + queue.length}
                    aria-valuenow={remembered}
                  >
                    <motion.div
                      className="h-full origin-left bg-primary"
                      initial={false}
                      animate={{ scaleX: remembered / (remembered + queue.length) }}
                    />
                  </div>
                </div>
                <div ref={cardRef} tabIndex={-1} className="overflow-x-clip outline-none">
                  <AnimatePresence mode="wait" initial={false} custom={lastResult}>
                    <motion.div
                      key={`${current.id}-${reviewed}`}
                      custom={lastResult}
                      variants={cardMotion}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.16 }}
                    >
                      <FlashCard
                        flipped={revealed}
                        onFlip={() => setRevealed((r) => !r)}
                        front={
                          <>
                            <p className="text-2xl font-semibold text-foreground">{current.front}</p>
                            {current.kind === 'vocab' && (
                              <Button size="sm" variant="ghost" onClick={() => speak(current.front)} aria-label="Nghe phát âm">
                                <Volume2 className="h-4 w-4" />
                              </Button>
                            )}
                          </>
                        }
                        back={
                          <>
                            <p className="text-sm text-muted-foreground">{current.front}</p>
                            <p className="text-xl font-medium text-foreground">{current.back}</p>
                            {current.example && (
                              <button className="text-sm italic text-muted-foreground" onClick={() => speak(current.example!)}>
                                {current.example}
                              </button>
                            )}
                          </>
                        }
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>
                <div className="flex justify-center gap-2">
                  {revealed ? (
                    <>
                      <Button variant="outline" onClick={() => answer('again')}>
                        Quên
                      </Button>
                      <Button onClick={() => answer('good')}>Nhớ</Button>
                    </>
                  ) : (
                    <Button onClick={() => setRevealed(true)}>Xem đáp án</Button>
                  )}
                </div>
                <p className="hidden text-center text-xs text-muted-foreground [@media(hover:hover)]:block">
                  Phím cách: lật thẻ · 1: Quên · 2: Nhớ
                </p>
              </>
            )}
          </CardContent>
        </UICard>
      )}

      {mode === 'add' && (
        <UICard>
          <CardContent className="p-4">
            <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-2">
              <select className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as CardKind)}>
                <option value="vocab">Từ vựng</option>
                <option value="grammar">Ngữ pháp</option>
              </select>
              <input className={inputClass} placeholder="Chủ đề (không bắt buộc)" value={topic} onChange={(e) => setTopic(e.target.value)} />
              <input
                className={inputClass}
                placeholder={kind === 'vocab' ? 'Từ tiếng Anh' : 'Điểm ngữ pháp'}
                value={front}
                onChange={(e) => setFront(e.target.value)}
              />
              <input
                className={inputClass}
                placeholder={kind === 'vocab' ? 'Nghĩa tiếng Việt' : 'Cách dùng'}
                value={back}
                onChange={(e) => setBack(e.target.value)}
              />
              <input
                className={`${inputClass} sm:col-span-2`}
                placeholder="Câu ví dụ (không bắt buộc)"
                value={example}
                onChange={(e) => setExample(e.target.value)}
              />
              <div className="flex justify-end sm:col-span-2">
                <Button type="submit">Thêm thẻ</Button>
              </div>
            </form>
          </CardContent>
        </UICard>
      )}

      {mode === 'list' && (
        <section className="space-y-2">
          {all.length === 0 && <p className="py-8 text-center text-muted-foreground">Chưa có thẻ nào.</p>}
          {all.map((c) => (
            <UICard key={c.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">
                    {c.front} <span className="font-normal text-muted-foreground">— {c.back}</span>
                  </p>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">{KIND_LABEL[c.kind]}</Badge>
                    {c.topic && <span>{c.topic}</span>}
                    <span>· Ôn tiếp: {formatDay(c.due)}</span>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => remove(c.id)} aria-label="Xóa thẻ">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </UICard>
          ))}
        </section>
      )}
    </div>
  );
}
