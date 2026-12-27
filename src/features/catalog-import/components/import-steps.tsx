import { StepperNav, type StepState } from '@kiranamart/ui-web';

const STEPS = [
  { id: 'file', title: 'File' },
  { id: 'check', title: 'Check' },
  { id: 'import', title: 'Import' }
];

/** Where the import is; 4 = all three are done. */
export function ImportSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  const stateOf = (id: string): StepState => {
    const step = STEPS.findIndex((one) => one.id === id) + 1;
    if (step === current) return 'current';
    return step < current ? 'complete' : 'pending';
  };
  return <StepperNav steps={STEPS} stateOf={stateOf} aria-label='Steps of the import' />;
}
