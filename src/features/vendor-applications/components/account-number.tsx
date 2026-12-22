import { Button } from '@kiranamart/ui-web';

/** The bank account number on the page: hidden until someone asks for it, then the same everywhere. */
export interface AccountNumberState {
  /** The full number after "Show". */
  full: string | null;
  loading: boolean;
  /** Left out for staff who may not see it. */
  onShow?: () => void;
}

export function AccountNumber({
  masked,
  state
}: {
  masked: string | null;
  state: AccountNumberState;
}) {
  if (!masked) return '-';
  if (state.full) return <span className='tabular-nums'>{state.full}</span>;
  return (
    <span className='inline-flex flex-wrap items-center gap-x-2'>
      {masked}
      {state.onShow && (
        <Button
          variant='link'
          size='xs'
          className='px-0'
          aria-label='Show the account number'
          loading={state.loading}
          onClick={state.onShow}
        >
          Show
        </Button>
      )}
    </span>
  );
}
