import { CalendarCheck, Languages, Music, Bookmark, Settings } from 'lucide-react';
import { Button } from './ui/button';
import { useTheme } from './ThemeContext';
import { Moon, Sun } from 'lucide-react';

interface AppLayoutProps {
  children: React.ReactNode;
  currentView: string;
  onViewChange: (view: string) => void;
}

const navigationItems = [
  { id: 'today', label: 'Hôm nay', icon: CalendarCheck },
  { id: 'english', label: 'Tiếng Anh', icon: Languages },
  { id: 'music', label: 'Nhạc', icon: Music },
  { id: 'resources', label: 'Tài liệu', icon: Bookmark },
  { id: 'settings', label: 'Cài đặt', icon: Settings },
];

export function AppLayout({ children, currentView, onViewChange }: AppLayoutProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sidebar máy tính */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-border bg-card lg:flex">
        <div className="flex items-center justify-between px-5 py-5">
          <span className="text-lg font-semibold">Life Web</span>
          <Button variant="ghost" size="sm" onClick={toggleTheme} aria-label="Đổi giao diện">
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </Button>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = currentView === item.id;
            return (
              <Button
                key={item.id}
                variant={active ? 'default' : 'ghost'}
                className="w-full justify-start"
                onClick={() => onViewChange(item.id)}
              >
                <Icon className="mr-3 h-5 w-5" />
                {item.label}
              </Button>
            );
          })}
        </nav>
      </aside>

      <main className="pb-24 lg:pb-8 lg:pl-60">{children}</main>

      {/* Thanh điều hướng điện thoại */}
      <nav className="fixed inset-x-0 bottom-0 grid grid-cols-5 gap-1 border-t border-border bg-card p-2 lg:hidden">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const active = currentView === item.id;
          return (
            <Button
              key={item.id}
              variant="ghost"
              size="sm"
              className={`flex h-auto flex-col py-2 ${active ? 'text-primary' : 'text-muted-foreground'}`}
              onClick={() => onViewChange(item.id)}
            >
              <Icon className="mb-1 h-5 w-5" />
              <span className="text-xs">{item.label}</span>
            </Button>
          );
        })}
      </nav>
    </div>
  );
}
