/** Brings a field on the screen and puts the cursor in it. Its control has the field name as id. */
export function focusField(name: string) {
  requestAnimationFrame(() => {
    const element = document.getElementById(name);
    element?.scrollIntoView?.({ block: 'center' });
    element?.focus({ preventScroll: true });
  });
}

/** After a refused save: the first wrong field, once the messages are on the screen. */
export const focusFirstProblem = (form: HTMLFormElement | null) =>
  requestAnimationFrame(() => {
    const first = form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-problem="true"]');
    first?.scrollIntoView?.({ block: 'center' });
    first?.focus({ preventScroll: true });
  });
