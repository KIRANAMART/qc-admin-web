import type { VendorApplication, VendorApplicationDocument } from '../types';

/** "+919800000101" -> "+91 98000 00101"; a number the backend masked stays as it is. */
export const formatPhone = (phone: string) => phone.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');

/** "18, 4th Cross, Jayanagar, Bengaluru 560011" */
export function addressLine({
  building_street,
  area,
  city,
  pincode
}: Pick<VendorApplication['business'], 'building_street' | 'area' | 'city' | 'pincode'>) {
  const place = [city.name, pincode].filter(Boolean).join(' ');
  return [building_street, area, place].filter(Boolean).join(', ') || '-';
}

const FILE_KINDS: Record<string, string> = {
  'application/pdf': 'PDF',
  'image/jpeg': 'JPG',
  'image/png': 'PNG'
};

/** "PDF, 1.2 MB" */
export function fileInfo(document: VendorApplicationDocument): string {
  const kind = FILE_KINDS[document.mime_type] ?? 'File';
  const kb = Math.max(1, Math.round(document.size_bytes / 1024));
  return `${kind}, ${kb < 1024 ? `${kb} KB` : `${(kb / 1024).toFixed(1)} MB`}`;
}
