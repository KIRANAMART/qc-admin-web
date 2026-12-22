import { Icons } from '@/components/icons';

export function ReadyStep({ done, title, text }: { done: boolean; title: string; text: string }) {
  const Icon = done ? Icons.circleCheck : Icons.warning;
  return (
    <li className='flex items-center gap-3 text-sm'>
      <Icon
        role='img'
        aria-label={done ? 'Done' : 'Missing'}
        className={done ? 'text-success size-5 shrink-0' : 'text-warning size-5 shrink-0'}
      />
      <div className='min-w-0 flex-1'>
        <p className='font-medium'>{title}</p>
        <p className='text-muted-foreground'>{text}</p>
      </div>
    </li>
  );
}
