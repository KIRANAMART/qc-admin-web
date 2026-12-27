import { Badge } from '@kiranamart/ui-web';
import { fileStatus } from '../lib/file-status';
import type { FileJob } from '../types';

export function FileStatusBadge({ file }: { file: FileJob }) {
  const { label, tone } = fileStatus(file);
  return <Badge variant={tone}>{label}</Badge>;
}
