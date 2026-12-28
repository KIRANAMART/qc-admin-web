'use client';

import { useState, type ReactNode, type RefObject } from 'react';
import { Button } from '@kiranamart/ui-web';
import { SettingProblemBanner } from '../../settings/components/setting-problem-banner';
import { changedLines, type ChangeLine } from '../../settings/lib/text';
import { useSettingProblem } from '../../settings/hooks/use-setting-problem';
import type { FeeKind, PlaceFees } from '../../types';
import type { FeeEditor } from '../hooks/use-fee-editor';
import { hasOwn } from '../lib/places';
import { FeeNotices } from './fee-notices';
import { OwnPlacesCard } from './own-places-card';
import { RemoveOwnDialog } from './remove-own-dialog';
import { SaveFeesDialog } from './save-fees-dialog';

export interface FeeFormProps {
  places: PlaceFees[];
  place: PlaceFees;
  /** The newest fees of this place; null when they can't be loaded. */
  onReload: () => Promise<PlaceFees | null>;
  /** Another place; null = all cities. */
  onOpen: (code: string | null) => void;
  /** The own fees are gone, or someone else changed them: the form has to start again. */
  onRemoved: () => void | Promise<void>;
  /** Asked before another tab or place is opened. */
  dirtyRef: RefObject<() => boolean>;
}

/** Everything around the fields of a fee form: notices, example, save bar and the questions. */
export function FeeFormShell<Fees>({
  formRef,
  kind,
  editor,
  fields,
  bill,
  warning,
  dirty,
  changed,
  wrong,
  linesTo,
  textOf,
  exampleOf,
  onSubmit,
  onDiscard,
  onSaved,
  places,
  place,
  onOpen,
  onRemoved
}: Omit<FeeFormProps, 'onReload' | 'dirtyRef'> & {
  formRef: RefObject<HTMLFormElement | null>;
  kind: FeeKind;
  editor: FeeEditor<Fees>;
  fields: ReactNode;
  bill: ReactNode;
  /** Allowed, but mostly a mistake. */
  warning: ReactNode;
  dirty: boolean;
  /** "the delivery fee", "2 fees"; null while nothing changed. */
  changed: string | null;
  /** Boxes that need a correction, counted after the first try to save. */
  wrong: number;
  linesTo: (fees: Fees) => ChangeLine[];
  textOf: (fees: Fees) => string;
  exampleOf: (fees: Fees) => string | null;
  onSubmit: () => void;
  onDiscard: () => void;
  onSaved: (fees: Fees) => void;
}) {
  const [removing, setRemoving] = useState(false);
  const notRemoved = useSettingProblem('The own fees were');
  const { asked, saving, editing, starting } = editor;
  const showBar = editing && (dirty || starting);
  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label={kind === 'delivery' ? 'Delivery fee' : 'Small cart and handling fee'}
        className='flex flex-col gap-4'
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <SettingProblemBanner
          problem={editor.problem}
          what='these fees'
          now={textOf(editor.saved.fees)}
          loading={editor.loading}
          onLoad={() => void editor.load()}
        />
        <SettingProblemBanner
          problem={notRemoved.problem}
          what='these fees'
          now=''
          loading={false}
          // The form starts again with the new values.
          onLoad={() => void onRemoved()}
        />
        <FeeNotices
          places={places}
          place={place}
          kind={kind}
          inherited={editor.inherited}
          starting={starting}
          onStart={editor.start}
          onOpen={onOpen}
        />
        {warning}
        <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]'>
          <div className='flex min-w-0 flex-col gap-4'>
            {fields}
            {!showBar && (
              <OwnPlacesCard places={places} place={place} kind={kind} onOpen={onOpen} />
            )}
            {!showBar && place.may_edit && hasOwn(place, kind) && (
              <div>
                <Button type='button' variant='outline' onClick={() => setRemoving(true)}>
                  Remove own fees
                </Button>
              </div>
            )}
          </div>
          {bill}
        </div>
        {showBar && (
          <div className='bg-background sticky bottom-0 z-10 flex flex-col gap-3 border-t py-4 md:flex-row md:items-center'>
            <p role='status' className='flex-1 text-sm'>
              {wrong > 0 ? (
                <strong>
                  {wrong === 1
                    ? '1 thing needs a correction.'
                    : `${wrong} things need a correction.`}
                </strong>
              ) : saving ? (
                'Saving…'
              ) : (
                <>
                  <strong>
                    {changed === null
                      ? 'These are the fees that counted until now.'
                      : `You changed ${changed}.`}
                  </strong>{' '}
                  Customers see it after you save.
                </>
              )}
            </p>
            <div className='flex gap-3 max-md:flex-row-reverse max-md:justify-end'>
              <Button type='button' variant='outline' disabled={saving} onClick={onDiscard}>
                Cancel
              </Button>
              <Button
                type='submit'
                loading={saving}
                disabled={saving || editor.outdated || wrong > 0}
              >
                {saving ? 'Saving…' : 'Save fees'}
              </Button>
            </div>
          </div>
        )}
      </form>
      {asked && (
        <SaveFeesDialog
          places={places}
          place={place}
          kind={kind}
          first={editor.inherited}
          lines={linesTo(asked)}
          example={changedLines(linesTo(asked)).length > 0 ? exampleOf(asked) : null}
          saving={saving}
          onConfirm={(note) =>
            void editor.confirm(note).then((fees) => {
              if (fees) onSaved(fees);
            })
          }
          onCancel={editor.back}
        />
      )}
      {removing && (
        <RemoveOwnDialog
          places={places}
          place={place}
          kind={kind}
          onDone={() => void onRemoved()}
          onRefused={(error) => {
            setRemoving(false);
            notRemoved.show(error);
          }}
          onCancel={() => setRemoving(false)}
        />
      )}
    </>
  );
}
