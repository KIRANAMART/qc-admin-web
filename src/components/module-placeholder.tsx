import { Badge } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { StatusPage } from '@/components/status-page';
import type { ModuleEntry } from '@/config/modules';

/** Shown for a registry route whose screen is not built yet (KAN-57). */
export function ModulePlaceholder({
  moduleTitle,
  entry
}: {
  moduleTitle: string;
  entry: ModuleEntry;
}) {
  return (
    <PageContainer pageTitle={entry.title} pageDescription={moduleTitle}>
      <StatusPage
        className='py-16'
        title='Coming soon'
        description={
          <>
            This screen is planned and will be built in its module ticket. You can see it because
            your role has the <code>{entry.permission}</code> permission.
          </>
        }
        footer={
          <div className='flex justify-center gap-2'>
            <Badge variant='secondary'>{entry.code}</Badge>
            <Badge variant='outline'>{entry.release}</Badge>
          </div>
        }
      />
    </PageContainer>
  );
}
