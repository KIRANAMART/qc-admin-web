import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { useLeaveQuestion } from './use-leave-question';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

// A plain link on purpose: the hook has to catch every link on the page.
const ORDERS = '/dashboard/orders?tab=1';

function Page({ dirty }: { dirty: boolean }) {
  const { question } = useLeaveQuestion({
    isDirty: () => dirty,
    children: 'Your changes are lost.'
  });
  return (
    <>
      <a href={ORDERS}>Orders</a>
      <a href={ORDERS} target='_blank' rel='noreferrer'>
        New tab
      </a>
      {question}
    </>
  );
}

it('asks on a link of the page, and only then goes there', async () => {
  // jsdom can't follow links.
  const follow = vi.fn((e: Event) => e.preventDefault());
  window.addEventListener('click', follow);
  const { rerender } = render(<Page dirty={false} />);
  await userEvent.click(screen.getByRole('link', { name: 'Orders' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  rerender(<Page dirty />);
  await userEvent.click(screen.getByRole('link', { name: 'New tab' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Orders' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Keep editing' }));
  expect(router.push).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('link', { name: 'Orders' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Leave' }));
  expect(router.push).toHaveBeenCalledWith(ORDERS);
  window.removeEventListener('click', follow);
});

it('the browser asks when the tab is closed', () => {
  render(<Page dirty />);
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
});
