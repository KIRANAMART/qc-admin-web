'use client';

import { useState } from 'react';

/**
 * What a form was filled from, next to live data that keeps refreshing. A newer version from the
 * server replaces it only while nothing is changed on the screen, so typed work is never lost and
 * the form always saves the version it shows.
 */
export function useEditBase<T>(live: T, versionOf: (data: T) => number | null) {
  const [base, setBase] = useState({ data: live, key: 0 });
  const [dirty, setDirty] = useState(false);

  if (!dirty && versionOf(live) !== versionOf(base.data)) {
    setBase({ data: live, key: base.key + 1 });
  }

  return {
    base: base.data,
    /** Use it as the React key of the form: a new base starts the form again. */
    key: base.key,
    dirty,
    setDirty,
    /** Start again from this data, for example after a save or Reload. */
    restart: (data: T) => {
      setDirty(false);
      setBase({ data, key: base.key + 1 });
    }
  };
}
