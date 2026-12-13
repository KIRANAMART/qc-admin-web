// Feature flags read on the server (KAN-57). Release 2 modules stay hidden until FEATURE_R2=true.
import type { Release } from './modules';

export function enabledReleases(env: Record<string, string | undefined> = process.env): Release[] {
  return env.FEATURE_R2 === 'true' ? ['R1', 'R1-lite', 'R2'] : ['R1', 'R1-lite'];
}
