import { Moon, Sun } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { useTheme } from './ThemeContext';

export function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 lg:p-8">
      <header>
        <h1 className="text-2xl font-semibold text-foreground">Cài đặt</h1>
        <p className="text-sm text-muted-foreground">Tùy chỉnh giao diện và dữ liệu</p>
      </header>

      <Card>
        <CardContent className="flex items-center justify-between gap-4 p-6">
          <div>
            <p className="font-medium text-foreground">Giao diện</p>
            <p className="text-sm text-muted-foreground">Hiện tại: {theme === 'light' ? 'Sáng' : 'Tối'}</p>
          </div>
          <Button variant="outline" onClick={toggleTheme}>
            {theme === 'light' ? <Moon className="mr-2 h-4 w-4" /> : <Sun className="mr-2 h-4 w-4" />}
            Đổi sang {theme === 'light' ? 'tối' : 'sáng'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">
          Xuất và nhập dữ liệu JSON sẽ được thêm ở bước 2 trong lộ trình.
        </CardContent>
      </Card>
    </div>
  );
}
