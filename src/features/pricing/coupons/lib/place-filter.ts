/** "city:<id>" or "store:<id>" from the address -> what the API filters by. */
export function placeFilter(where: string | null): { city_id?: string; store_id?: string } {
  const [kind, id] = where?.split(':') ?? [];
  if (!id) return {};
  return kind === 'store' ? { store_id: id } : kind === 'city' ? { city_id: id } : {};
}
