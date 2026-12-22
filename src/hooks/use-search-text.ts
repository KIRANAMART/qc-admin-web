import { useEffect, useState } from 'react';

const SEARCH_DELAY_MS = 300;

/**
 * Text of a search box whose real value lives in the URL: calls `onSearch` 300 ms after typing
 * stops, and follows the URL when it changes elsewhere (Clear filters, back button).
 */
export function useSearchText(search: string, onSearch: (search: string) => void) {
  const [text, setText] = useState(search);
  // Adjust during render, so the box never shows one stale frame.
  const [committed, setCommitted] = useState(search);
  if (committed !== search) {
    setCommitted(search);
    setText(search);
  }

  useEffect(() => {
    if (text === search) return;
    const timer = setTimeout(() => onSearch(text), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, search, onSearch]);

  return [text, setText] as const;
}
