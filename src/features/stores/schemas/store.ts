import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { latitude, longitude, metresBetween, parsePoint } from '@/features/maps/lib/coordinates';
import type { MapPoint } from '@/features/maps/types';
import { STORE_TYPES } from '../lib/format';
import type { Store } from '../types';

export const MAX_KM_FROM_CITY_CENTRE = 50;
export const TOO_FAR = `Pin is more than ${MAX_KM_FROM_CITY_CENTRE} km from the city centre`;

const text = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, message);

interface StoreSchemaContext {
  /** Centre of the picked city, for the 50 km rule; null = the backend checks it alone. */
  centreOf: (cityId: string) => MapPoint | null;
  /** A pin that was not moved is not checked again, also when the city centre moved. */
  savedPin?: MapPoint | null;
}

/** STR-W2.2 create / edit store, one schema for both (same rules as the backend's StoreRequest). */
export const storeSchema = ({ centreOf, savedPin = null }: StoreSchemaContext) =>
  z
    .object({
      name: text(2, 60, 'Enter 2 to 60 letters')
        // Empty is fine here: the length rule above already has a message for it.
        .regex(
          /^$|^(?=.*\p{L})[\p{L}\p{N}][\p{L}\p{M}\p{N} .\-'&()]*$/u,
          "Use letters, numbers, spaces and . - ' & ( ) only"
        ),
      cityId: z.string().min(1, 'Pick a city'),
      type: z.enum(STORE_TYPES),
      partner: z.string(),
      buildingStreet: text(5, 160, 'Enter the building and street'),
      area: text(2, 60, 'Enter the area'),
      pincode: z
        .string()
        .trim()
        .regex(/^[1-9]\d{5}$/, 'Use 6 digits'),
      landmark: z.string().trim().max(80, 'Use up to 80 letters'),
      latitude,
      longitude,
      contactName: text(2, 120, 'Enter a name'),
      phone: z
        .string()
        .trim()
        .regex(/^[6-9]\d{9}$/, 'Enter a 10 digit mobile'),
      email: z
        .string()
        .trim()
        .refine(
          (value) => value === '' || z.email().safeParse(value).success,
          'Enter a valid email'
        )
    })
    .superRefine((input, ctx) => {
      if (input.type === 'franchise') {
        const partner = text(2, 120, 'Enter the legal name of the partner').safeParse(
          input.partner
        );
        if (!partner.success) {
          ctx.addIssue({
            code: 'custom',
            path: ['partner'],
            message: partner.error.issues[0]!.message
          });
        }
      }
      const pin = parsePoint(input);
      const centre = centreOf(input.cityId);
      if (!pin || !centre) return;
      if (savedPin && metresBetween(savedPin, pin) === 0) return;
      if (metresBetween(centre, pin) > MAX_KM_FROM_CITY_CENTRE * 1000) {
        ctx.addIssue({ code: 'custom', path: ['latitude'], message: TOO_FAR });
      }
    });

export type StoreInput = z.infer<ReturnType<typeof storeSchema>>;

export const emptyStore: StoreInput = {
  name: '',
  cityId: '',
  type: 'company',
  partner: '',
  buildingStreet: '',
  area: '',
  pincode: '',
  landmark: '',
  latitude: '',
  longitude: '',
  contactName: '',
  phone: '',
  email: ''
};

export function storeToInput(store: Store): StoreInput {
  return {
    name: store.name,
    cityId: store.city.id,
    type: store.type,
    partner: store.franchise_partner ?? '',
    buildingStreet: store.building_street,
    area: store.area,
    pincode: store.pincode,
    landmark: store.landmark ?? '',
    latitude: String(store.latitude),
    longitude: String(store.longitude),
    contactName: store.contact_name,
    phone: store.contact_phone.replace(/^\+91/, ''),
    email: store.contact_email ?? ''
  };
}

const orNull = (value: string) => value.trim() || null;

type StoreBody = Omit<components['schemas']['CreateStoreRequest'], 'city_id'>;

/** The fields create and update share. The city goes with create only: it can't change later. */
export function toStoreBody(input: StoreInput): StoreBody {
  return {
    name: input.name.trim(),
    type: input.type,
    franchise_partner: input.type === 'franchise' ? orNull(input.partner) : null,
    building_street: input.buildingStreet.trim(),
    area: input.area.trim(),
    pincode: input.pincode.trim(),
    landmark: orNull(input.landmark),
    latitude: Number(input.latitude),
    longitude: Number(input.longitude),
    contact_name: input.contactName.trim(),
    contact_phone: `+91${input.phone.trim()}`,
    contact_email: orNull(input.email)?.toLowerCase() ?? null
  };
}

/** Backend field names -> form field names, for validation errors. */
export const SERVER_FIELD: Partial<Record<string, keyof StoreInput>> = {
  name: 'name',
  city_id: 'cityId',
  type: 'type',
  franchise_partner: 'partner',
  building_street: 'buildingStreet',
  area: 'area',
  pincode: 'pincode',
  landmark: 'landmark',
  latitude: 'latitude',
  longitude: 'longitude',
  contact_name: 'contactName',
  contact_phone: 'phone',
  contact_email: 'email'
};
