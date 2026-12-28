import Link from 'next/link';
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
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { pricesHref } from '../../shared/lib/paths';
import type { PriceRuleLine } from '../../types';
import { priceText, roundingText, ruleFor, ruleTitle, ruleWhere } from '../lib/rule-text';

interface Props {
  rules: PriceRuleLine[];
  loading: boolean;
  /** Without the price list the number is only text. */
  linkPrices: boolean;
  menu: (rule: PriceRuleLine) => ReactNode;
}

/** PRC-W1.3 one line per rule; the same as cards on a phone. */
export function RulesTable(props: Props) {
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

function Rows({ rules, loading, linkPrices, menu }: Props) {
  return (
    <Table aria-label='Price rules' aria-busy={loading || undefined}>
      <TableHeader className='bg-muted'>
        <TableRow>
          <TableHead>For</TableHead>
          <TableHead>Where</TableHead>
          <TableHead>Price</TableHead>
          <TableHead>Rounded</TableHead>
          <TableHead>Used by</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>
            <span className='sr-only'>Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <SkeletonRows columns={7} rows={5} />
        ) : (
          rules.map((rule) => {
            const { name, kind } = ruleFor(rule);
            return (
              <TableRow key={rule.id}>
                <TableCell className='whitespace-normal'>
                  <span className='block font-medium'>{name}</span>
                  <span className='text-muted-foreground text-xs'>{kind}</span>
                </TableCell>
                <TableCell className='whitespace-normal'>{ruleWhere(rule)}</TableCell>
                <TableCell>{priceText(rule)}</TableCell>
                <TableCell className='text-muted-foreground'>{roundingText(rule)}</TableCell>
                <TableCell>
                  <UsedBy rule={rule} link={linkPrices} />
                </TableCell>
                <TableCell>
                  <RuleBadge active={rule.active} />
                </TableCell>
                <TableCell className='text-right'>{menu(rule)}</TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}

function Cards({ rules, loading, linkPrices, menu }: Props) {
  if (loading) return <SkeletonCards label='Loading price rules' />;
  return (
    <ul aria-label='Price rules' className='flex flex-col gap-2'>
      {rules.map((rule) => {
        const { name, kind } = ruleFor(rule);
        return (
          <li key={rule.id} className='flex items-start gap-2 rounded-lg border p-3 text-sm'>
            <div className='flex min-w-0 flex-1 flex-col gap-1'>
              <span className='flex items-center gap-2 font-semibold'>
                {name}
                {!rule.active && <RuleBadge active={false} />}
              </span>
              <span className='text-muted-foreground text-xs'>
                {kind} · {ruleWhere(rule)}
              </span>
              <span>{priceText(rule)}</span>
              <span className='text-muted-foreground text-xs'>{roundingText(rule)}</span>
              <span className='text-xs'>
                <UsedBy rule={rule} link={linkPrices} />
              </span>
            </div>
            {menu(rule)}
          </li>
        );
      })}
    </ul>
  );
}

const RuleBadge = ({ active }: { active: boolean }) => (
  <Badge variant={active ? 'success' : 'outline'}>{active ? 'On' : 'Off'}</Badge>
);

function UsedBy({ rule, link }: { rule: PriceRuleLine; link: boolean }) {
  if (rule.prices === 0) return <span className='text-muted-foreground'>None</span>;
  const text = countOf(rule.prices, 'price');
  return link ? (
    <Link
      href={pricesHref({ rule: rule.id })}
      aria-label={`${text} of ${ruleTitle(rule)}`}
      className='text-primary font-medium hover:underline'
    >
      {text}
    </Link>
  ) : (
    text
  );
}
