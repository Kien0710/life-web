import { useState } from 'react';
import { MotionConfig } from 'motion/react';
import { ThemeProvider } from './components/ThemeContext';
import { AppLayout } from './components/AppLayout';
import { TodayPage } from './components/TodayPage';
import { EnglishPage } from './components/EnglishPage';
import { MusicPage } from './components/MusicPage';
import { ResourcesPage } from './components/ResourcesPage';
import { SettingsPage } from './components/SettingsPage';

export default function App() {
  const [view, setView] = useState('today');

  const renderView = () => {
    switch (view) {
      case 'english':
        return <EnglishPage />;
      case 'music':
        return <MusicPage />;
      case 'resources':
        return <ResourcesPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <TodayPage />;
    }
  };

  return (
    <ThemeProvider>
      {/* Người dùng tắt chuyển động trong hệ điều hành thì chỉ còn mờ/hiện */}
      <MotionConfig reducedMotion="user">
        <AppLayout currentView={view} onViewChange={setView}>
          {renderView()}
        </AppLayout>
      </MotionConfig>
    </ThemeProvider>
  );
}