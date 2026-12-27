import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@kiranamart/ui-web';

export function OpeningHoursCard({ children }: { children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Opening hours</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
