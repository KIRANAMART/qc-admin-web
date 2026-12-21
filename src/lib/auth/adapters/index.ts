import { getAuthMode } from '../config';
import type { AuthAdapter } from '../types';
import { laravelAuthAdapter } from './laravel';
import { mockAuthAdapter } from './mock';

export function getAuthAdapter(): AuthAdapter {
  switch (getAuthMode()) {
    case 'mock':
      return mockAuthAdapter;
    case 'laravel':
      // qc-backend /admin/v1/auth at ADMIN_API_URL (KAN-164).
      return laravelAuthAdapter;
  }
}
