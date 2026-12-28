/** Rounded down, so nobody is promised more than they get. Null while there is nothing to compare. */
export function percentOff(mrpPaise: number | null, pricePaise: number | null): number | null {
  if (mrpPaise === null || pricePaise === null || mrpPaise <= 0 || pricePaise > mrpPaise)
    return null;
  return Math.floor(((mrpPaise - pricePaise) * 100) / mrpPaise);
}

/** "8% off MRP", "Same as MRP"; null while the price is no price. */
export function offText(mrpPaise: number | null, pricePaise: number | null): string | null {
  const percent = percentOff(mrpPaise, pricePaise);
  if (percent === null) return null;
  if (mrpPaise === pricePaise) return 'Same as MRP';
  return percent === 0 ? 'Less than 1% off MRP' : `${percent}% off MRP`;
}
