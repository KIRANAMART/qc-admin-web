import { AuthBanner } from '@/features/auth/components/auth-banner';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { PanelActions } from '../../shared/components/panel-actions';
import { answerLabel, OWNER_LABELS, usedInText, valuesText } from '../lib/format';
import type { Attribute } from '../types';

/** Built in attributes can only be looked at: stock, cold chain and the veg mark depend on them. */
export function BuiltInDetails({
  attribute,
  onClose
}: {
  attribute: Attribute;
  onClose: () => void;
}) {
  const { type, values } = attribute;
  const listed = type === 'choice' || type === 'measure';
  return (
    <div className='flex flex-1 flex-col gap-5'>
      <AuthBanner tone='info'>
        <p>
          <strong>Built in.</strong> The shop needs this one, so it can only be looked at.
        </p>
      </AuthBanner>
      <InfoList
        rows={[
          ['Answer', answerLabel(attribute)],
          ['Belongs to', OWNER_LABELS[attribute.belongs_to]],
          ['Used in', usedInText(attribute)],
          ['Must be filled', attribute.required ? 'Yes' : 'No'],
          ...(listed ? [] : [['Values', valuesText(attribute)] as [string, string]])
        ]}
      />
      {listed && (
        <section aria-label='Values' className='flex flex-col gap-2'>
          <h3 className='text-sm font-medium'>{type === 'measure' ? 'Units' : 'Values'}</h3>
          <ul className='flex flex-wrap gap-2'>
            {values.map(({ id, label }) => (
              <li key={id} className='bg-muted rounded-md px-2.5 py-1 text-sm'>
                {label}
              </li>
            ))}
          </ul>
        </section>
      )}
      <PanelActions label='' savingLabel='' saving={false} disabled readOnly onCancel={onClose} />
    </div>
  );
}
