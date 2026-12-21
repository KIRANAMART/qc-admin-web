import type { StaffStatus } from '../types';

export interface StaffUserListParams {
  page: number;
  perPage: number;
  search: string;
  status: StaffStatus | null;
  roleId: string | null;
}

export const staffUserKeys = {
  all: ['staff-users'] as const,
  list: (params: StaffUserListParams) => ['staff-users', 'list', params] as const,
  detail: (id: string) => ['staff-users', 'detail', id] as const,
  roles: ['staff-users', 'role-options'] as const
};
