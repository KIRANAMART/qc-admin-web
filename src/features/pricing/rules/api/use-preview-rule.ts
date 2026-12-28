'use client';

import { useMutation } from '@tanstack/react-query';
import type { RuleBody } from '../../types';
import { previewRule } from './preview-rule';

/** Counts what saving would change, for the question before it. */
export const usePreviewRule = () =>
  useMutation({
    mutationFn: ({ body, ruleId }: { body: RuleBody; ruleId?: string }) =>
      previewRule(body, ruleId),
    // The caller shows its own errors.
    meta: { handlesOwnErrors: true }
  });
