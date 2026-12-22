import { HintLine } from '@/features/vendor-applications/components/hint-line';
import { licenceText, licenceWarning } from '../lib/format';

/** "11226999000123, until 30 Jun 2028", with a warning from 30 days before the end. */
export function LicenceValue({
  number,
  validUntil
}: {
  number: string;
  validUntil: string | null;
}) {
  const warning = licenceWarning(validUntil);
  return (
    <span className='flex flex-col gap-0.5'>
      {licenceText(number, validUntil)}
      {warning && <HintLine hint={{ tone: 'warning', text: warning }} />}
    </span>
  );
}
