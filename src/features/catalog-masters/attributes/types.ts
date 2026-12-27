import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
export type Attribute = components['schemas']['AttributeResource'];
export type AttributeType = components['schemas']['AttributeType'];
export type AttributeOwner = components['schemas']['AttributeOwner'];

/** "Number with unit" is only for the built in pack size. */
export type OwnAttributeType = Exclude<AttributeType, 'measure'>;
