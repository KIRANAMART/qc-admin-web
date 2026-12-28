'use client';

import { useEffect, useRef } from 'react';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import type { SettingProblem } from '../hooks/use-setting-problem';

/** Above a form whose setting was not saved. Save is at the bottom, so it scrolls here. */
export function SettingProblemBanner({
  problem,
  what,
  now,
  loading,
  onLoad
}: {
  problem: SettingProblem | null;
  /** "these fees", "this rate" */
  what: string;
  /** The saved value in words, for after loading. */
  now: string;
  loading: boolean;
  onLoad: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // (jsdom can't scroll.)
    if (problem) ref.current?.scrollIntoView?.({ block: 'center' });
  }, [problem]);
  if (!problem) return null;
  return (
    <div ref={ref}>
      {problem.kind === 'conflict' && (
        <AuthBanner tone='warning'>
          <p>
            <strong>
              {problem.by ?? 'Someone else'} changed {what} a moment ago.
            </strong>{' '}
            Nothing you did was saved.{' '}
            <button
              type='button'
              className='font-medium underline'
              disabled={loading}
              onClick={onLoad}
            >
              {loading ? 'Loading…' : 'Load the new values'}
            </button>
          </p>
        </AuthBanner>
      )}
      {problem.kind === 'loaded' && (
        <AuthBanner tone='info'>
          <strong>Saved now: {now}.</strong> What you typed is still in the form. Check it, then
          save again.
        </AuthBanner>
      )}
      {problem.kind === 'refused' && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.text}
        </AuthBanner>
      )}
    </div>
  );
}
