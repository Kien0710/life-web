import { useEffect, useRef, useState } from 'react';
import { Play, Trash2, Upload } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { api, MusicTrack } from '../lib/api';

export function MusicPage() {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    try {
      setTracks(await api.listMusic());
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploading(true);
    setError('');
    const failed: string[] = [];
    for (const f of files) {
      try {
        await api.uploadMusic(f);
      } catch (err) {
        failed.push(`${f.name}: ${(err as Error).message}`);
      }
    }
    if (failed.length) setError(failed.join(' | '));
    setUploading(false);
    load();
  }

  async function remove(name: string) {
    if (!window.confirm('Xóa bài hát này khỏi web?')) return;
    try {
      await api.deleteMusic(name);
      if (current === name) setCurrent(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const currentIndex = tracks.findIndex((t) => t.name === current);
  const currentTrack = currentIndex >= 0 ? tracks[currentIndex] : null;

  function playNext() {
    if (tracks.length === 0) return;
    const next = tracks[(currentIndex + 1) % tracks.length];
    setCurrent(next.name);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Nghe nhạc</h1>
          <p className="text-sm text-muted-foreground">Bài hát bạn tải lên (định dạng .m4a) để luyện nghe</p>
        </div>
        <Button onClick={() => fileRef.current?.click()} disabled={uploading}>
          <Upload className="mr-2 h-4 w-4" />
          {uploading ? 'Đang tải...' : 'Tải nhạc lên'}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".m4a,audio/mp4"
          multiple
          className="hidden"
          onChange={handleUpload}
        />
      </header>

      {currentTrack && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <p className="font-medium text-foreground">{currentTrack.title}</p>
            <audio
              key={currentTrack.name}
              controls
              autoPlay
              src={`/api/music/${encodeURIComponent(currentTrack.name)}/file`}
              className="w-full"
              onEnded={playNext}
            />
          </CardContent>
        </Card>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Card>
        <CardContent className="space-y-1 p-2">
          {tracks.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Chưa có bài nào. Bấm "Tải nhạc lên" để thêm file .m4a.
            </p>
          )}
          {tracks.map((t) => (
            <div
              key={t.name}
              className={`flex items-center gap-3 rounded-md px-3 py-2 ${t.name === current ? 'bg-accent' : ''}`}
            >
              <Button size="sm" variant="ghost" onClick={() => setCurrent(t.name)} aria-label="Phát bài này">
                <Play className="h-4 w-4" />
              </Button>
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">{t.title}</span>
              <span className="text-xs text-muted-foreground">{t.size_mb} MB</span>
              <Button size="sm" variant="ghost" onClick={() => remove(t.name)} aria-label="Xóa bài này">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}