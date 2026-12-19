import { useRef, useState } from 'react';
import { Download, Moon, Sun, Upload } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { useTheme } from './ThemeContext';

export function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!window.confirm('Nhập dữ liệu sẽ thay toàn bộ dữ liệu hiện có (việc, nhật ký, thẻ, tài liệu…). Bạn có chắc không?')) return;
    try {
      const text = await file.text();
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: text,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Nhập thất bại');
      setIsError(false);
      setMessage(`Đã nhập ${data.count} việc, ${data.diary_count} bài nhật ký. Tải lại trang để xem.`);
    } catch (err) {
      setIsError(true);
      setMessage((err as Error).message);
    }
  }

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
        <CardContent className="flex items-center justify-between gap-4 p-6">
          <div>
            <p className="font-medium text-foreground">Xuất dữ liệu</p>
            <p className="text-sm text-muted-foreground">Tải toàn bộ dữ liệu (việc, nhật ký, thẻ ôn, tài liệu, chat) về máy dạng file JSON để sao lưu. File nhạc và file đính kèm nằm trong thư mục music/ và resources/.</p>
          </div>
          <Button variant="outline" onClick={() => (window.location.href = '/api/export')}>
            <Download className="mr-2 h-4 w-4" />
            Xuất dữ liệu
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-foreground">Nhập dữ liệu</p>
              <p className="text-sm text-muted-foreground">Chọn file JSON đã xuất trước đó. Dữ liệu hiện có sẽ bị thay thế.</p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImport}
            />
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" />
              Nhập dữ liệu
            </Button>
          </div>
          {message && (
            <p className={isError ? 'text-sm text-destructive' : 'text-sm text-green-600'}>{message}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}