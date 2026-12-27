/** One line of the values list in the form. */
export interface ValueInput {
  /** Stays the same while the list changes; a saved value has its id here. */
  key: string;
  /** Null for a value that is not saved yet. */
  id: string | null;
  label: string;
  /** Products that have this answer. Then it can be renamed, not removed. */
  products: number;
}

export const MIN_VALUES = 2;
export const MAX_VALUES = 100;
export const MAX_LABEL = 40;

let made = 0;
export const newValue = (label = ''): ValueInput => ({
  key: `new-${++made}`,
  id: null,
  label,
  products: 0
});

const clean = (label: string) => label.trim().replace(/\s+/g, ' ');

/** What is sent: new lines that were left empty don't count. */
export const filledValues = (values: ValueInput[]): ValueInput[] =>
  values
    .map((value) => ({ ...value, label: clean(value.label) }))
    .filter(({ id, label }) => id !== null || label !== '');

/** The first thing wrong with the list, and the lines to mark. Null = fine. */
export function valuesProblem(values: ValueInput[]): { message: string; keys: string[] } | null {
  const filled = filledValues(values);
  const empty = filled.filter(({ label }) => label === '');
  if (empty.length > 0) {
    return { message: 'A saved value needs a name', keys: empty.map(({ key }) => key) };
  }
  const seen = new Set<string>();
  for (const { key, label } of filled) {
    if (seen.has(label.toLowerCase())) return { message: `${label} is there twice`, keys: [key] };
    seen.add(label.toLowerCase());
  }
  if (filled.length < MIN_VALUES || filled.length > MAX_VALUES) {
    const blank = values.filter(({ label }) => clean(label) === '').map(({ key }) => key);
    return { message: `Enter ${MIN_VALUES} to ${MAX_VALUES} values`, keys: blank };
  }
  return null;
}
