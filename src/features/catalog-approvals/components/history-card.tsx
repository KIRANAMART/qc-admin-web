import Link from 'next/link';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { outcomeLabel, rejectText } from '../lib/labels';
import { requestHref } from '../lib/paths';
import type { ProductRequest } from '../types';

interface Step {
  title: string;
  text: string;
  at: string;
}

function toSteps(request: ProductRequest): Step[] {
  const steps: Step[] = [
    {
      title: 'Sent',
      text: `by ${request.vendor.name} (${request.sent_by})`,
      at: request.sent_at
    }
  ];
  if (request.withdrawn_at) {
    steps.unshift({
      title: 'Withdrawn',
      text: `by ${request.withdrawn_by ?? 'the vendor'}`,
      at: request.withdrawn_at
    });
  }
  if (request.decided_at) {
    const by = `by ${request.decided_by ?? 'staff'}`;
    steps.unshift({
      title: outcomeLabel(request),
      text: request.product
        ? `${request.product.number}, ${by}`
        : [rejectText(request), by].filter(Boolean).join(' '),
      at: request.decided_at
    });
  }
  return steps;
}

/** What happened, newest first, and the requests for the same product before and after this one. */
export function HistoryCard({ request }: { request: ProductRequest }) {
  const { previous, next } = request;
  return (
    <InfoCard title='History'>
      <ol className='divide-y'>
        {toSteps(request).map(({ title, text, at }) => (
          <li key={title} className='flex flex-col gap-0.5 py-2 text-sm first:pt-0'>
            <span>
              <span className='font-medium'>{title}</span> {text}
            </span>
            <time dateTime={at} className='text-muted-foreground text-xs'>
              {formatDateTime(at)}
            </time>
          </li>
        ))}
      </ol>
      {previous && (
        <p className='mt-2 border-t pt-3 text-sm'>
          Sent before as <OtherRequest number={previous.number} />
          {previous.message && `: "${previous.message}"`}
        </p>
      )}
      {next && (
        <p className='mt-2 border-t pt-3 text-sm'>
          The vendor sent it again as <OtherRequest number={next.number} />
        </p>
      )}
    </InfoCard>
  );
}

const OtherRequest = ({ number }: { number: string }) => (
  <Link href={requestHref(number)} className='text-primary font-medium hover:underline'>
    {number}
  </Link>
);
