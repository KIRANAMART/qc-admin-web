'use client';

import { useRouter } from 'next/navigation';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { pricesHref } from '../../shared/lib/paths';
import type { PriceRuleLine, PricingAbilities } from '../../types';
import { ruleTitle } from '../lib/rule-text';

export function RuleRowMenu({
  rule,
  abilities,
  onOpen,
  onSwitch,
  onDelete
}: {
  rule: PriceRuleLine;
  abilities: PricingAbilities;
  onOpen: () => void;
  onSwitch: () => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const busy = rule.progress !== null;
  const canEdit = abilities.canEditRules && rule.can_change;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant='outline' size='icon' aria-label={`Actions for ${ruleTitle(rule)}`} />
        }
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-52'>
        <DropdownMenuItem onClick={onOpen}>{canEdit ? 'Edit' : 'Open'}</DropdownMenuItem>
        {abilities.canViewPrices && (
          <DropdownMenuItem onClick={() => router.push(pricesHref({ rule: rule.id }))}>
            Show its prices
          </DropdownMenuItem>
        )}
        {canEdit && (
          <DropdownMenuItem disabled={busy} onClick={onSwitch}>
            {rule.active ? 'Switch off' : 'Switch on'}
          </DropdownMenuItem>
        )}
        {abilities.canDeleteRules && rule.can_change && (
          <DropdownMenuItem variant='destructive' disabled={busy} onClick={onDelete}>
            Delete
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
