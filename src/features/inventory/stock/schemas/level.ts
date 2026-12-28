import { z } from 'zod';
import { levelText, readPieces } from '../../shared/schemas/pieces';
import type { SetLevelBody, StockItem } from '../../types';

export const levelSchema = z.object({ level: levelText, where: z.enum(['this', 'city']) });

export type LevelInput = z.infer<typeof levelSchema>;

export const toLevelInput = ({
  reorder_level: level
}: Pick<StockItem, 'reorder_level'>): LevelInput => ({
  level: level === null ? '' : String(level),
  where: 'this'
});

export const toLevelBody = (
  { level, where }: LevelInput,
  { level_version: version }: Pick<StockItem, 'level_version'>
): SetLevelBody => ({
  reorder_level: readPieces(level),
  version,
  ...(where === 'city' ? { all_city_stores: true } : {})
});
