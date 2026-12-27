/** "22021000" -> "2202 10 00", the way HSN codes are printed. */
export const formatHsn = (code: string) =>
  code.replace(/^(\d{4})(\d{2})?(\d{2})?$/, (_, ...parts) =>
    parts.slice(0, 3).filter(Boolean).join(' ')
  );

export const plainHsn = (text: string) => text.replace(/\s+/g, '');

/** "2202 10" searches for 220210; the space in "Toilet soap" stays. */
export const searchText = (text: string) => (/^[\d\s]+$/.test(text) ? plainHsn(text) : text.trim());
