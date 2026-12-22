/** The made-up streets behind both test maps. */
export function FakeStreets() {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 400 200'
      preserveAspectRatio='xMidYMid slice'
      className='stroke-background pointer-events-none absolute inset-0 size-full'
    >
      <path
        d='M-10 60L410 95M-10 160L410 130M90 -10L130 210M250 -10L235 210M340 -10L370 210'
        strokeWidth='9'
        fill='none'
      />
      <rect x='150' y='20' width='70' height='42' rx='4' className='fill-success/20 stroke-none' />
    </svg>
  );
}
