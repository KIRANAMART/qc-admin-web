/** The one or two numbers a panel is about. */
export function BigNumbers({ numbers }: { numbers: [label: string, value: string][] }) {
  return (
    <dl className='flex flex-wrap gap-8'>
      {numbers.map(([label, value]) => (
        <div key={label}>
          <dt className='text-muted-foreground text-sm'>{label}</dt>
          <dd className='text-xl font-semibold tabular-nums'>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
