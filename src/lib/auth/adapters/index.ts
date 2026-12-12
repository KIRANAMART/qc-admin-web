import { getAuthMode } from '../config';
import type { AuthAdapter } from '../types';
import { mockAuthAdapter } from './mock';

export function getAuthAdapter(): AuthAdapter {
  switch (getAuthMode()) {
    case 'mock':
      return mockAuthAdapter;
    case 'laravel':
      // Comes with the backend auth ticket: same interface, calls ADMIN_API_URL /admin/v1/auth/*.
      throw new Error('AUTH_MODE=laravel is not available yet (backend auth API not built).');
  }
}
