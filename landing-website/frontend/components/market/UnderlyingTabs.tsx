'use client'

export default function UnderlyingTabs({
  underlyings,
  value,
  onChange,
}: {
  underlyings: string[]
  value: string
  onChange: (next: string) => void
}) {
  return (
    <div className="inline-flex w-full max-w-full overflow-x-auto rounded-[24px] border border-white/10 bg-white/[0.03] p-1.5 backdrop-blur md:w-auto">
      {underlyings.map((underlying) => {
        const active = underlying === value
        return (
          <button
            key={underlying}
            type="button"
            onClick={() => onChange(underlying)}
            className={`shrink-0 rounded-[18px] px-5 py-3 text-sm font-semibold tracking-[0.04em] transition-all ${
              active
                ? 'bg-white text-black shadow-[0_10px_24px_rgba(255,255,255,0.18)]'
                : 'text-white/55 hover:bg-white/[0.04] hover:text-white'
            }`}
          >
            {underlying}
          </button>
        )
      })}
    </div>
  )
}
