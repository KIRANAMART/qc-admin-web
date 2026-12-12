import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginForm } from './login-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() })
}));

describe('LoginForm', () => {
  it('shows validation errors and does not call the API for empty input', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<LoginForm next='/dashboard/overview' />);

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email or mobile number')).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
