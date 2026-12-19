import { useState } from 'react';
import { Button } from './ui/button';
import { DiaryPage } from './DiaryPage';
import { SpeakingPage } from './SpeakingPage';
import { ChatPage } from './ChatPage';
import { VocabPage } from './VocabPage';

const SECTIONS = [
  { id: 'diary', label: 'Nhật ký', hint: 'Viết mỗi ngày một bài ngắn bằng tiếng Anh.' },
  { id: 'speaking', label: 'Nói và shadowing', hint: 'Nghe câu mẫu giọng Mỹ và lặp lại theo.' },
  { id: 'chat', label: 'Chat AI', hint: 'Trò chuyện với AI ở mức A2.' },
  { id: 'vocab', label: 'Từ vựng và ngữ pháp', hint: 'Ôn theo lịch lặp lại.' },
];

export function EnglishPage() {
  const [active, setActive] = useState('diary');

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 lg:p-8">
      <header>
        <h1 className="text-2xl font-semibold text-foreground">Học tiếng Anh</h1>
        <p className="text-sm text-muted-foreground">Mức hiện tại: Wall Street English level 6 (A2)</p>
      </header>

      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <Button
            key={s.id}
            size="sm"
            variant={s.id === active ? 'default' : 'outline'}
            onClick={() => setActive(s.id)}
          >
            {s.label}
          </Button>
        ))}
      </div>

      {active === 'diary' && <DiaryPage />}
      {active === 'speaking' && <SpeakingPage />}
      {active === 'chat' && <ChatPage />}
      {active === 'vocab' && <VocabPage />}
    </div>
  );
}