'use client';

import { useState } from 'react';
import { FormSkeleton } from '../../shared/components/form-skeleton';
import { MasterPanel } from '../../shared/components/master-panel';
import { PanelProblem } from '../../shared/components/panel-problem';
import { useAttribute } from '../api/use-attribute';
import { NEW } from '../lib/url-state';
import type { Attribute } from '../types';
import { AttributeForm } from './attribute-form';
import { BuiltInDetails } from './built-in-details';

/** CAT-W1.3 side panel: add, edit, or only look at an attribute. */
export function AttributePanel({
  selected,
  attributes,
  canEdit,
  canViewHistory,
  onClose
}: {
  /** Code, NEW, or null while the panel is closed. */
  selected: string | null;
  attributes: Attribute[];
  canEdit: boolean;
  canViewHistory: boolean;
  onClose: () => void;
}) {
  const isNew = selected === NEW;
  const attribute = attributes.find(({ code }) => code === selected);
  const readOnly = !canEdit || attribute?.built_in === true;
  const title = isNew
    ? 'Add attribute'
    : attribute
      ? `${readOnly ? '' : 'Edit '}${attribute.name}`
      : 'Attribute';

  const content = () => {
    if (isNew) return <AttributeForm others={attributes} onClose={onClose} />;
    if (!attribute) {
      return (
        <PanelProblem what='attribute' error={null} onRetry={() => undefined} onClose={onClose} />
      );
    }
    if (attribute.built_in) return <BuiltInDetails attribute={attribute} onClose={onClose} />;
    return (
      <Saved
        key={attribute.id}
        id={attribute.id}
        others={attributes}
        readOnly={readOnly}
        canViewHistory={canViewHistory}
        onClose={onClose}
      />
    );
  };

  return (
    <MasterPanel
      open={selected !== null}
      title={title}
      description='A question the product form asks.'
      onClose={onClose}
    >
      {content()}
    </MasterPanel>
  );
}

function Saved({
  id,
  others,
  readOnly,
  canViewHistory,
  onClose
}: {
  id: string;
  others: Attribute[];
  readOnly: boolean;
  canViewHistory: boolean;
  onClose: () => void;
}) {
  const query = useAttribute(id);
  // The form keeps the values it started with; a new key starts it again after a reload.
  const [reloads, setReloads] = useState(0);
  if (query.data) {
    return (
      <AttributeForm
        key={reloads}
        attribute={query.data}
        others={others}
        readOnly={readOnly}
        canViewHistory={canViewHistory}
        onReload={async () => {
          if ((await query.refetch()).isSuccess) setReloads((n) => n + 1);
        }}
        onClose={onClose}
      />
    );
  }
  if (query.isError) {
    return (
      <PanelProblem
        what='attribute'
        error={query.error}
        onRetry={() => void query.refetch()}
        onClose={onClose}
      />
    );
  }
  return <FormSkeleton label='Loading attribute' fields={5} />;
}
