import { StepperNav, type StepState } from '@kiranamart/ui-web';

const STEPS = [
  { id: 'file', title: 'File' },
  { id: 'check', title: 'Check' },
  { id: 'save', title: 'Save' }
];

/** Where the file is; 4 = all three are done. */
export function FileSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  const stateOf = (id: string): StepState => {
    const step = STEPS.findIndex((one) => one.id === id) + 1;
    if (step === current) return 'current';
    return step < current ? 'complete' : 'pending';
  };
  return <StepperNav steps={STEPS} stateOf={stateOf} aria-label='Steps of the price file' />;
}
