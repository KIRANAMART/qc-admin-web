import { useState } from 'react';
import type { Movement } from '../../types';

interface Person {
  id: string;
  name: string;
}

/**
 * The people of the movements seen so far, for the filter "By": the names stay while the list is filtered by
 * one of them. There is no list of staff for this page, because most who open it may not see the staff users.
 */
export function usePeopleSeen(movements: Movement[]): Person[] {
  const [seen, setSeen] = useState<Person[]>([]);
  const known = new Set(seen.map(({ id }) => id));
  const added: Person[] = [];
  for (const { actor_id: id, actor_name: name } of movements) {
    if (id && name && !known.has(id)) {
      known.add(id);
      added.push({ id, name });
    }
  }
  // Adjusted during render, so the filter never misses a name for one frame.
  if (added.length > 0) {
    setSeen([...seen, ...added].toSorted((a, b) => a.name.localeCompare(b.name)));
  }
  return seen;
}
