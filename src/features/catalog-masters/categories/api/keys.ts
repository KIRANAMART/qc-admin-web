export const categoryKeys = {
  all: ['catalog', 'categories'] as const,
  list: ['catalog', 'categories', 'list'] as const,
  detail: (id: string) => ['catalog', 'categories', 'detail', id] as const
};
