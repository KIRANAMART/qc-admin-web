import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { TemplateButton } from './template-button';

export function ImportTips() {
  return (
    <InfoCard title='Before you start' action={<TemplateButton variant='link' />}>
      <ul className='flex list-disc flex-col gap-1.5 pl-5 text-sm'>
        <li>Start from the template, or export products and edit that file.</li>
        <li>One row is one pack size. Rows with the same name and brand become one product.</li>
        <li>Brands, categories and tax classes must exist already.</li>
        <li>
          Photos: upload them in the Media library first, then write the file names in the column
          image_files.
        </li>
      </ul>
    </InfoCard>
  );
}
