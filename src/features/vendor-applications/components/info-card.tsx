import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@kiranamart/ui-web';

/** One titled card of the details. */
export function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
