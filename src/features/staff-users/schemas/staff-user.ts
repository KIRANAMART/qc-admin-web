import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import type { StaffUser } from '../types';

/** IAM-W2.2 create / edit staff user. One schema for both (shared form). */
export const staffUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the full name')
    .min(2, 'Name must be 2-80 characters')
    .max(80, 'Name must be 2-80 characters')
    .regex(/^[\p{L} .'-]+$/u, "Use letters, spaces and . ' - only"),
  email: z.string().trim().min(1, 'Enter a work email').pipe(z.email('Enter a valid email')),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number starting 6-9'),
  roleIds: z.array(z.string()).min(1, 'Pick at least one role')
});

export type StaffUserInput = z.infer<typeof staffUserSchema>;

export const emptyStaffUser: StaffUserInput = { name: '', email: '', mobile: '', roleIds: [] };

/** Form values for editing an existing user. */
export function staffUserToInput(user: StaffUser): StaffUserInput {
  return {
    name: user.name,
    email: user.email,
    mobile: (user.phone ?? '').replace(/^\+91/, ''),
    roleIds: user.roles.map((role) => role.id)
  };
}

type ProfileBody = components['schemas']['UpdateStaffUserRequest'];

/** Body for POST/PATCH /access/users: trimmed, email lower case, mobile as +91XXXXXXXXXX. */
export function toProfileBody(input: StaffUserInput): ProfileBody {
  return {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: `+91${input.mobile.trim()}`
  };
}

/** Backend field names -> form field names, for 422 errors. */
export const SERVER_FIELD: Record<string, keyof StaffUserInput> = {
  name: 'name',
  email: 'email',
  phone: 'mobile',
  role_ids: 'roleIds'
};
