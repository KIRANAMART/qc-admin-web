export const attributeKeys = {
  lists: ['catalog', 'attributes', 'list'] as const,
  detail: (id: string) => ['catalog', 'attributes', 'detail', id] as const
};
