import type { ReactNode } from 'react';
import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { wholeRupees } from '../../settings/lib/text';
import type { CodSetting } from '../../types';
import { cityHint, cityName, codKey } from '../lib/cod-text';

interface Props {
  cities: CodSetting[];
  /** Null for a city this admin can't change. */
  action: (city: CodSetting) => ReactNode;
}

/** PRC-W2.4 one line per city; the same as cards on a phone. */
export function CodTable(props: Props) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Rows {...props} />
      </div>
      <div className='md:hidden'>
        <Cards {...props} />
      </div>
    </>
  );
}

export const CashBadge = ({ on }: { on: boolean }) => (
  <Badge variant={on ? 'success' : 'outline'}>{on ? 'On' : 'Off'}</Badge>
);

const Rows = ({ cities, action }: Props) => (
  <Table aria-label='Cash on delivery in the cities'>
    <TableHeader className='bg-muted'>
      <TableRow>
        <TableHead>City</TableHead>
        <TableHead>Cash</TableHead>
        <TableHead>Most to pay</TableHead>
        <TableHead>Comes from</TableHead>
        <TableHead>
          <span className='sr-only'>Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {cities.map((city) => (
        <TableRow key={codKey(city)}>
          <TableCell className='whitespace-normal'>
            <span className='block font-medium'>{cityName(city)}</span>
            <span className='text-muted-foreground text-xs'>{cityHint(city)}</span>
          </TableCell>
          <TableCell>
            <CashBadge on={city.enabled} />
          </TableCell>
          <TableCell className='tabular-nums'>
            {city.enabled ? (
              wholeRupees(city.max_order_paise)
            ) : (
              <span className='text-muted-foreground'>Only online</span>
            )}
          </TableCell>
          <TableCell>
            {city.own ? (
              <>
                <span className='block'>Own setting</span>
                <span className='text-muted-foreground text-xs'>
                  Since {formatDate(city.changed_at)}
                </span>
              </>
            ) : (
              <span className='text-muted-foreground'>Uses the default</span>
            )}
          </TableCell>
          <TableCell className='text-right'>{action(city)}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

const Cards = ({ cities, action }: Props) => (
  <ul aria-label='Cash on delivery in the cities' className='flex flex-col gap-2'>
    {cities.map((city) => (
      <li key={codKey(city)} className='flex items-center gap-2 rounded-lg border p-3 text-sm'>
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
          <span className='font-semibold'>{cityName(city)}</span>
          <span className='flex items-center gap-2'>
            <CashBadge on={city.enabled} />
            {city.enabled ? `Up to ${wholeRupees(city.max_order_paise)}` : 'Only online payment'}
          </span>
          <span className='text-muted-foreground text-xs'>
            {city.own ? `Own setting, since ${formatDate(city.changed_at)}` : 'Uses the default'}
          </span>
        </div>
        {action(city)}
      </li>
    ))}
  </ul>
);
