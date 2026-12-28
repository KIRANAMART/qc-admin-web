import { todayInIst } from '@/features/audit-log/lib/url-state';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import type { useInvoiceForm } from '../hooks/use-invoice-form';
import { firstInvoiceDay, INVOICE_NUMBER_MAX } from '../schemas/invoice';

/** Asked first, while the driver waits. */
export function InvoiceCard({
  invoice: { form, formRef, problem, onLeave }
}: {
  invoice: ReturnType<typeof useInvoiceForm>;
}) {
  return (
    <form
      ref={formRef}
      noValidate
      aria-label='Invoice'
      className='flex flex-col gap-3'
      onSubmit={(e) => {
        e.preventDefault();
        onLeave();
      }}
    >
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      <div className='grid gap-4 md:grid-cols-3'>
        <form.AppField name='number'>
          {(field) => (
            <field.TextField
              label='Invoice number'
              required
              autoComplete='off'
              maxLength={INVOICE_NUMBER_MAX}
              placeholder='For example ND/26-27/4418'
              description='On the paper from the driver'
            />
          )}
        </form.AppField>
        <form.AppField name='date'>
          {(field) => (
            <field.TextField
              label='Invoice date'
              required
              type='date'
              min={firstInvoiceDay()}
              max={todayInIst()}
            />
          )}
        </form.AppField>
        <form.AppField name='total'>
          {(field) => (
            <field.TextField
              label='Invoice total'
              inputMode='decimal'
              autoComplete='off'
              maxLength={14}
              placeholder='0.00'
              description='With GST, helps to find mistakes'
            />
          )}
        </form.AppField>
      </div>
    </form>
  );
}
