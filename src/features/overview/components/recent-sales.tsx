'use client';

import { Icons } from '@/components/icons';
import { Button } from '@kiranamart/ui-web';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@kiranamart/ui-web';

import { SalesList } from './widgets';

export function RecentSales() {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>Recent sales</CardTitle>
        <CardDescription>265 sales this month</CardDescription>
        <CardAction>
          <Button variant='ghost' size='sm'>
            View all
            <Icons.arrowRight />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <SalesList />
      </CardContent>
    </Card>
  );
}
