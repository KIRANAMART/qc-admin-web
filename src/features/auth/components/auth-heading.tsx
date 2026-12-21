/** Title and subtitle at the top of every sign-in screen. */
export function AuthHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className='flex flex-col gap-1'>
      <h1 className='text-2xl font-semibold tracking-tight'>{title}</h1>
      {subtitle && <p className='text-muted-foreground text-sm'>{subtitle}</p>}
    </div>
  );
}
