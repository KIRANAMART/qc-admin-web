'use client';

import { useQueryStates } from 'nuqs';
import { useCallback, useState } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { handleApiError } from '@/lib/api/handle-api-error';
import { DeleteDialog } from '../../shared/components/delete-dialog';
import { ListFilters } from '../../shared/components/list-filters';
import { MasterRowMenu } from '../../shared/components/master-row-menu';
import type { CatalogAbilities } from '../../shared/types';
import { useAttributeList } from '../api/use-attribute-list';
import { useDeleteAttribute } from '../api/use-delete-attribute';
import { useUpdateAttribute } from '../api/use-update-attribute';
import { hideText, summary } from '../lib/format';
import { attributeUrlState, NEW } from '../lib/url-state';
import { attributeToInput } from '../schemas/attribute';
import type { Attribute } from '../types';
import { AttributeCards } from './attribute-cards';
import { AttributePanel } from './attribute-panel';
import { AttributesTable } from './attributes-table';

const KIND_OPTIONS = [
  { value: 'built_in' as const, label: 'Built in' },
  { value: 'own' as const, label: 'Your own' }
];

/** CAT-W1.3 attributes: list, and add / edit in a side panel. All of it is in the URL. */
export function AttributesView({ abilities }: { abilities: CatalogAbilities }) {
  const [url, setUrl] = useQueryStates(attributeUrlState, { history: 'replace' });
  const list = useAttributeList();
  const update = useUpdateAttribute();
  const remove = useDeleteAttribute();
  const [toHide, setToHide] = useState<Attribute | null>(null);
  const [toDelete, setToDelete] = useState<Attribute | null>(null);

  const all = list.data ?? [];
  const needle = url.q.trim().toLowerCase();
  const attributes = all.filter(
    ({ name, built_in: builtIn }) =>
      name.toLowerCase().includes(needle) &&
      (url.type === null || builtIn === (url.type === 'built_in'))
  );

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null }), [setUrl]);
  const clear = () => void setUrl({ q: null, type: null });
  // The Back button closes the panel.
  const open = (code: string) => void setUrl({ attribute: code }, { history: 'push' });
  const close = () => void setUrl({ attribute: null });

  const { canCreate, canEdit, canDelete, canViewHistory } = abilities;
  // The panel needs the list: it finds the attribute by its code there. Without the right to add,
  // ?attribute=new shows only the list.
  const selected =
    !list.data || (url.attribute === NEW && !canCreate) ? null : url.attribute || null;

  async function switchStatus(attribute: Attribute) {
    const status = attribute.status === 'active' ? 'hidden' : 'active';
    try {
      await update.mutateAsync({ attribute, input: { ...attributeToInput(attribute), status } });
      toast.success(
        status === 'hidden' ? `${attribute.name} is hidden` : `${attribute.name} is active again`
      );
    } catch (error) {
      void handleApiError(error, undefined, 'mutation');
    }
    setToHide(null);
  }

  const menu = (attribute: Attribute) => {
    const own = !attribute.built_in;
    return (
      <MasterRowMenu
        record={attribute}
        open={{
          label: own && canEdit ? 'Edit' : 'View',
          onClick: () => open(attribute.code)
        }}
        canViewHistory={canViewHistory}
        switchLabel={attribute.status === 'active' ? 'Hide' : 'Show'}
        onSwitch={
          own && canEdit
            ? () => {
                if (attribute.status === 'active' && attribute.products > 0) setToHide(attribute);
                else void switchStatus(attribute);
              }
            : undefined
        }
        onDelete={own && canDelete ? () => setToDelete(attribute) : undefined}
      />
    );
  };

  const results = () => {
    if (list.isError && !list.data) {
      return <LoadError what='attributes' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (list.data && attributes.length === 0) {
      return (
        <EmptyPanel title='No attributes match' text='Try another name or clear the filters.'>
          <Button variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </EmptyPanel>
      );
    }
    const parts = {
      attributes,
      loading: list.isPending,
      onOpen: ({ code }: Attribute) => open(code),
      menu
    };
    return (
      <>
        <div className='hidden md:block'>
          <AttributesTable {...parts} />
        </div>
        <div className='md:hidden'>
          <AttributeCards {...parts} />
        </div>
        <p className='text-muted-foreground text-sm' aria-live='polite'>
          {list.isPending ? 'Loading…' : summary(attributes)}
        </p>
      </>
    );
  };

  return (
    <PageContainer
      pageTitle='Attributes'
      pageDescription='What the product form asks for, and how pack sizes differ.'
      pageHeaderAction={
        canCreate ? (
          <Button data-mobile-full='' className='max-md:w-full' onClick={() => open(NEW)}>
            + Add attribute
          </Button>
        ) : undefined
      }
    >
      <div className='flex flex-col gap-4'>
        <ListFilters
          what='attributes'
          placeholder='Search attributes'
          search={url.q}
          active={url.type === null ? 0 : 1}
          onSearch={onSearch}
          onClear={clear}
        >
          {(className) => (
            <FilterSelect
              label='Type'
              value={url.type}
              options={KIND_OPTIONS}
              onChange={(type) => void setUrl({ type })}
              className={className}
            />
          )}
        </ListFilters>
        {results()}
      </div>

      <AttributePanel
        selected={selected}
        attributes={all}
        canEdit={canEdit}
        canViewHistory={canViewHistory}
        onClose={close}
      />
      <ConfirmDialog
        open={toHide !== null}
        title={`Hide ${toHide?.name ?? ''}?`}
        confirmLabel='Hide attribute'
        destructive
        saving={update.isPending}
        onConfirm={() => toHide && void switchStatus(toHide)}
        onCancel={() => setToHide(null)}
      >
        {toHide && hideText(toHide)}
      </ConfirmDialog>
      <DeleteDialog
        what='attribute'
        target={
          toDelete && {
            name: toDelete.name,
            question:
              'No product uses it. It leaves this list and the product form. The change history stays.',
            blocked: null,
            products: null
          }
        }
        onDelete={() => remove.mutateAsync(toDelete!.id)}
        onClose={() => setToDelete(null)}
      />
    </PageContainer>
  );
}
