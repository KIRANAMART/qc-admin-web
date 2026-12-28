import type { GoodsReceipt, GoodsReceiptDetail, GoodsReceiptLine } from '../../types';

const kept = ({ came, refused }: GoodsReceiptLine) => (came ?? 0) - refused;

/** The delivery with one product counted again, before the server is asked for all of them. */
export function withLine(
  detail: GoodsReceiptDetail | undefined,
  line: GoodsReceiptLine
): GoodsReceiptDetail | undefined {
  if (!detail) return detail;
  const lines = detail.lines.map((one) => (one.id === line.id ? line : one));
  return {
    receipt: {
      ...detail.receipt,
      counted_products: lines.filter(({ came }) => came !== null).length,
      pieces: lines.reduce((sum, one) => sum + kept(one), 0),
      refused_pieces: lines.reduce((sum, one) => sum + one.refused, 0)
    },
    lines
  };
}

export const withReceipt = (
  detail: GoodsReceiptDetail | undefined,
  receipt: GoodsReceipt
): GoodsReceiptDetail | undefined => detail && { ...detail, receipt };
