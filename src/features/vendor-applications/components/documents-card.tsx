import { Badge, Card, CardAction, CardContent, CardHeader, CardTitle } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { documentOf } from '../lib/application';
import { fileInfo } from '../lib/format';
import { DOCUMENT_LABELS } from '../lib/labels';
import type { VendorApplication } from '../types';
import { DocumentMarkBadge } from './document-mark-badge';

/** The files this business must send. Locked for staff who may only look at the application. */
export function DocumentsCard({
  application,
  selectedId,
  onSelect
}: {
  application: VendorApplication;
  /** The file in the viewer beside the list; null on phones. */
  selectedId: string | null;
  onSelect: (documentId: string) => void;
}) {
  const locked = application.private_masked;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Documents</CardTitle>
        <CardAction className='text-muted-foreground text-sm'>
          {application.documents_ok} of {application.required_documents.length} OK
        </CardAction>
      </CardHeader>
      <CardContent className='flex flex-col gap-3'>
        <ul className='flex flex-col gap-2'>
          {application.required_documents.map((type) => {
            const document = documentOf(application, type);
            const selected = document !== undefined && document.id === selectedId;
            const Icon = locked ? Icons.lock : Icons.page;
            return (
              <li key={type}>
                <button
                  type='button'
                  disabled={locked || !document}
                  aria-current={selected || undefined}
                  onClick={() => document && onSelect(document.id)}
                  className={cn(
                    'flex min-h-12 w-full items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-left',
                    'focus-visible:border-ring focus-visible:ring-ring/50 outline-none focus-visible:ring-3',
                    selected ? 'border-primary bg-accent' : 'enabled:hover:bg-muted/50'
                  )}
                >
                  <Icon className='text-muted-foreground size-4.5 shrink-0' aria-hidden='true' />
                  <span className='flex min-w-0 flex-1 flex-col'>
                    <span className='text-sm font-medium'>{DOCUMENT_LABELS[type]}</span>
                    <span className='text-muted-foreground text-xs'>
                      {document ? fileInfo(document) : 'Not sent'}
                    </span>
                  </span>
                  {document ? (
                    <DocumentMarkBadge application={application} document={document} />
                  ) : (
                    <Badge variant='warning'>Missing</Badge>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {locked && (
          <p className='text-muted-foreground text-xs'>
            Only staff who can approve vendors can open these files.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
