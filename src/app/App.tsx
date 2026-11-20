import { useState } from 'react';
import { ThemeProvider } from './components/ThemeContext';
import { AppLayout } from './components/AppLayout';
import { TodayPage } from './components/TodayPage';
import { EnglishPage } from './components/EnglishPage';
import { PlaceholderPage } from './components/PlaceholderPage';
import { SettingsPage } from './components/SettingsPage';

export default function App() {
  const [view, setView] = useState('today');

  const renderView = () => {
    switch (view) {
      case 'english':
        return <EnglishPage />;
      case 'music':
        return (
          <PlaceholderPage
            title="Nghe nhạc"
            description="Phát các bài hát bạn đã upload"
            step="bước 6"
          />
        );
      case 'resources':
        return (
          <PlaceholderPage
            title="Tài liệu"
            description="Tài liệu tham khảo và đường tắt"
            step="bước 7"
          />
        );
      case 'settings':
        return <SettingsPage />;
      default:
        return <TodayPage />;
    }
  };

  return (
    <ThemeProvider>
      <AppLayout currentView={view} onViewChange={setView}>
        {renderView()}
      </AppLayout>
    </ThemeProvider>
  );
}
