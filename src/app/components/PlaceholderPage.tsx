import { Card, CardContent } from './ui/card';

export function PlaceholderPage({
  title,
  description,
  step,
}: {
  title: string;
  description: string;
  step: string;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 lg:p-8">
      <header>
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>
      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">
          Phần này sẽ làm ở {step} trong lộ trình SPEC.
        </CardContent>
      </Card>
    </div>
  );
}
