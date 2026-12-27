/**
 * The record that already uses a name or code, for the "Open Britannia" link. The backend's message
 * names it; the list has its id. Undefined when it can't be found: then there is only the message.
 */
export async function findTaken<T extends { name: string }>(
  messages: string[] | undefined,
  pattern: RegExp,
  search: (name: string) => Promise<T[]>
): Promise<T | undefined> {
  const name = messages?.map((text) => pattern.exec(text)?.[1]).find(Boolean);
  if (!name) return undefined;
  const found = await search(name).catch(() => []);
  return found.find((record) => record.name === name);
}
