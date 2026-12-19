import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { api } from '../lib/api';
import { SHADOW_SENTENCES, REFLEX_QUESTIONS } from '../data/speaking';

type Mode = 'shadow' | 'reflex';

function speak(text: string, rate = 0.9) {
  if (!('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = rate;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === 'en-US');
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
  return true;
}

export function SpeakingPage() {
  const [mode, setMode] = useState<Mode>('shadow');
  const [index, setIndex] = useState(0);
  const [showSample, setShowSample] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const items = mode === 'shadow' ? SHADOW_SENTENCES : REFLEX_QUESTIONS;
  const current = items[index];
  const key = `${mode}:${current.id}`;

  async function loadCounts() {
    try {
      const rows = await api.listShadow();
      setCounts(Object.fromEntries(rows.map((r) => [r.key, r.times])));
    } catch {
      /* không bắt buộc */
    }
  }

  useEffect(() => {
    loadCounts();
  }, []);

  useEffect(() => {
    setShowSample(false);
    setAudioUrl(null);
    setError('');
  }, [mode, index]);

  async function startRecording() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => chunksRef.current.push(e.data);
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
    } catch {
      setError('Không mở được micro. Kiểm tra quyền truy cập micro của trình duyệt.');
    }
  }

  function stopRecording() {
    recorderRef.current?.stop();
    setRecording(false);
  }

  async function markDone() {
    try {
      await api.logShadow(key);
      await loadCounts();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function goTo(next: number) {
    if (next >= 0 && next < items.length) setIndex(next);
  }

  const timesDone = counts[key] ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={mode === 'shadow' ? 'default' : 'outline'} onClick={() => setMode('shadow')}>
          Shadowing
        </Button>
        <Button size="sm" variant={mode === 'reflex' ? 'default' : 'outline'} onClick={() => setMode('reflex')}>
          Phản xạ trả lời
        </Button>
      </div>

      <Card>
        <CardContent className="space-y-5 p-6">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Câu {index + 1} / {items.length}
            </span>
            <span>Đã luyện: {timesDone} lần</span>
          </div>

          {mode === 'shadow' ? (
            <div className="space-y-2">
              <p className="text-lg font-medium text-foreground">{current.en}</p>
              <p className="text-sm text-muted-foreground">{(current as typeof SHADOW_SENTENCES[number]).vi}</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Nghe câu hỏi, rồi trả lời bằng giọng của bạn.</p>
              <p className="text-lg font-medium text-foreground">{current.en}</p>
              <p className="text-sm text-muted-foreground">{current.vi}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => speak(current.en)}>
              {mode === 'shadow' ? 'Nghe mẫu' : 'Nghe câu hỏi'}
            </Button>
            {recording ? (
              <Button variant="destructive" onClick={stopRecording}>
                Dừng ghi âm
              </Button>
            ) : (
              <Button variant="outline" onClick={startRecording}>
                {mode === 'shadow' ? 'Ghi âm bản của tôi' : 'Ghi âm câu trả lời'}
              </Button>
            )}
            {mode === 'reflex' && (
              <Button variant="outline" onClick={() => setShowSample(!showSample)}>
                {showSample ? 'Ẩn gợi ý' : 'Xem câu trả lời mẫu'}
              </Button>
            )}
          </div>

          {mode === 'reflex' && showSample && (
            <div className="space-y-2 rounded-md bg-accent p-4">
              <p className="text-sm text-foreground">{(current as typeof REFLEX_QUESTIONS[number]).sample}</p>
              <Button size="sm" variant="ghost" onClick={() => speak((current as typeof REFLEX_QUESTIONS[number]).sample)}>
                Nghe câu mẫu
              </Button>
            </div>
          )}

          {audioUrl && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Bản ghi của bạn (chỉ nghe được trong phiên này):</p>
              <audio controls src={audioUrl} className="w-full" />
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
            <Button variant="ghost" onClick={() => goTo(index - 1)} disabled={index === 0}>
              Câu trước
            </Button>
            <Button variant="outline" onClick={markDone}>
              Đánh dấu đã luyện
            </Button>
            <Button variant="ghost" onClick={() => goTo(index + 1)} disabled={index === items.length - 1}>
              Câu sau
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}