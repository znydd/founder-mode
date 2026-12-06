import type * as Presets from '@/lib/presets'

export interface PresetSummaryProps {
  readonly preset: Presets.Preset
}

export function PresetSummary({ preset }: PresetSummaryProps) {
  return (
    <div className="min-w-0 space-y-1.5">
      <div>
        <p className="text-sm font-semibold">{preset.name}</p>
        <p className="text-xs text-muted-foreground">{preset.description}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {preset.urls.map((pattern) => (
          <span
            key={pattern}
            className="inline-block rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground"
          >
            {pattern}
          </span>
        ))}
      </div>
    </div>
  )
}
