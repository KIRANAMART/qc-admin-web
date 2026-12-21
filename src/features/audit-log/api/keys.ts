export interface AuditListParams {
  actor: string | null;
  module: string | null;
  action: string | null;
  record: string;
  from?: string;
  to?: string;
  cursor: string | null;
}

export const auditKeys = {
  all: ['audit-log'] as const,
  list: (params: AuditListParams) => ['audit-log', 'list', params] as const,
  entry: (id: string) => ['audit-log', 'entry', id] as const,
  actors: ['audit-log', 'actors'] as const
};
