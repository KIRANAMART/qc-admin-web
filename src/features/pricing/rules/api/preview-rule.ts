import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { RuleBody } from '../../types';

/** POST /pricing/rules/preview: what a new or changed rule would do. Nothing is saved. */
export const previewRule = async (body: RuleBody, ruleId?: string) =>
  (
    await unwrap(
      browserApi().POST('/pricing/rules/preview', { body: { ...body, rule_id: ruleId ?? null } })
    )
  ).data;
