'use client';

import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/use-debounce';
import type { RuleBody } from '../../types';
import { previewRule } from './preview-rule';

/** Up to three real products with the price the rule would give, while the form is filled in. */
export function useRuleExamples(body: RuleBody | null, ruleId?: string) {
  // As text, so typing the same rule again is no new question.
  const asked = useDebounce(body === null ? null : JSON.stringify(body), 500);
  return useQuery({
    queryKey: ['pricing', 'rule-examples', asked, ruleId ?? null],
    queryFn: asked === null ? skipToken : () => previewRule(JSON.parse(asked) as RuleBody, ruleId),
    placeholderData: asked === null ? undefined : keepPreviousData,
    retry: false,
    // Only a help: without it the form works too.
    meta: { handlesOwnErrors: true }
  });
}
