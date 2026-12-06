import { useId, useState } from 'react'
import { ArrowLeft, RotateCcw, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import * as Presets from '@/lib/presets'
import { disablePreset, removeCustomUrl } from '@/lib/storage'
import type { UrlPattern } from '@/lib/url-pattern'
import { PresetSummary } from '@/options/components/PresetSummary'
import { useBlockConfig } from '@/options/hooks/useBlockConfig'

export interface RemoveURLProps {
  readonly onNavigateToAdd: () => void
}

export default function RemoveURL({ onNavigateToAdd }: RemoveURLProps) {
  const searchInputId = useId()
  const [search, setSearch] = useState('')
  const { config, error, applyUpdate } = useBlockConfig()

  const handleDisablePreset = async (presetId: Presets.PresetId): Promise<void> => {
    await applyUpdate(disablePreset(presetId))
  }

  const handleRemoveUrl = async (pattern: UrlPattern): Promise<void> => {
    await applyUpdate(removeCustomUrl(pattern))
  }

  const enabledPresetIds = new Set(config.enabledPresets)
  const activePresets = Presets.PRESETS.filter((preset) => enabledPresetIds.has(preset.id))
  const normalizedQuery = search.trim().toLowerCase()
  const filteredUrls = config.customUrls.filter((pattern) =>
    pattern.includes(normalizedQuery),
  )

  return (
    <div className="min-h-dvh flex flex-col font-mono">
      <div className="flex-1 flex items-start justify-center pt-16 pb-8">
        <div className="flex flex-col gap-6 w-120">
          <Button variant="success" className="w-full h-11 text-base" onClick={onNavigateToAdd}>
            <ArrowLeft className="size-4" />
            Go Back
          </Button>

          {error && <p className="text-destructive text-sm">{error}</p>}

          <div>
            <h2 className="text-base font-medium mb-2">Vanished Short-Form Feeds</h2>
            <div className="border rounded-md divide-y">
              {activePresets.length === 0 ? (
                <p className="text-muted-foreground text-sm p-4">No vanished feeds active</p>
              ) : (
                activePresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="flex items-start justify-between gap-3 px-4 py-3"
                  >
                    <PresetSummary preset={preset} />
                    <Button
                      variant="destructive"
                      size="sm"
                      className="shrink-0 mt-0.5"
                      onClick={() => void handleDisablePreset(preset.id)}
                    >
                      <RotateCcw className="size-3.5" />
                      Restore
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor={searchInputId} className="text-base font-medium mb-2 block">
                Custom URLs
              </label>
              <div className="flex gap-2">
                <Input
                  id={searchInputId}
                  className="text-base h-11"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search URLs..."
                />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Search URLs"
                  className="size-11 text-lg"
                  disabled
                >
                  <Search className="size-4" />
                </Button>
              </div>
            </div>

            <div className="border rounded-md divide-y min-h-32">
              {filteredUrls.length === 0 ? (
                <p className="text-muted-foreground text-sm p-4">
                  {config.customUrls.length === 0
                    ? 'No custom URLs added yet'
                    : 'No matching URLs'}
                </p>
              ) : (
                filteredUrls.map((pattern) => (
                  <div
                    key={pattern}
                    className="group flex items-center justify-between px-4 py-3 text-base hover:bg-muted transition-colors"
                  >
                    <span>{pattern}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${pattern}`}
                      onClick={() => void handleRemoveUrl(pattern)}
                      className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity text-destructive hover:text-destructive/80 cursor-pointer"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
