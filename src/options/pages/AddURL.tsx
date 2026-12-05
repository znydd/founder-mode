import { useId, useState } from 'react'
import { Check, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import * as Presets from '@/lib/presets'
import { addCustomUrl, enablePreset } from '@/lib/storage'
import * as UrlPattern from '@/lib/url-pattern'
import { PresetSummary } from '@/options/components/PresetSummary'
import { useBlockConfig } from '@/options/hooks/useBlockConfig'

export interface AddURLProps {
  readonly onNavigateToRemove: () => void
}

export default function AddURL({ onNavigateToRemove }: AddURLProps) {
  const customUrlInputId = useId()
  const [urlInput, setUrlInput] = useState('')
  const { config, error, setError, applyUpdate } = useBlockConfig()

  const handleEnablePreset = async (presetId: Presets.PresetId): Promise<void> => {
    await applyUpdate(enablePreset(presetId))
  }

  const handleAddCustomUrl = async (): Promise<void> => {
    if (!urlInput.trim()) return

    const parsed = UrlPattern.parse(urlInput)
    if (parsed._tag === 'err') {
      setError(parsed.error.message)
      return
    }

    if (await applyUpdate(addCustomUrl(parsed.value))) {
      setUrlInput('')
    }
  }

  const enabledPresetIds = new Set(config.enabledPresets)

  return (
    <div className="min-h-dvh flex flex-col font-mono">
      <div className="flex-1 flex items-start justify-center pt-16 pb-8">
        <div className="flex flex-col gap-8 w-120">
          <h1 className="text-3xl font-bold text-center">
            <span className="text-red-600">*</span>Founder Mode
          </h1>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-medium">Short-Form Feeds</h2>
              <span className="text-xs text-muted-foreground">1-click vanish</span>
            </div>
            <div className="border rounded-md divide-y">
              {Presets.PRESETS.map((preset) => {
                const isEnabled = enabledPresetIds.has(preset.id)
                return (
                  <div
                    key={preset.id}
                    className="flex items-start justify-between gap-3 px-4 py-3"
                  >
                    <PresetSummary preset={preset} />
                    {isEnabled ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 mt-0.5 text-muted-foreground"
                        onClick={onNavigateToRemove}
                      >
                        <Check className="size-3.5" />
                        Vanished
                        <Lock className="size-3" />
                      </Button>
                    ) : (
                      <Button
                        variant="default"
                        size="sm"
                        className="shrink-0 mt-0.5"
                        onClick={() => void handleEnablePreset(preset.id)}
                      >
                        Vanish
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor={customUrlInputId} className="text-base font-medium mb-2 block">
                Custom URLs
              </label>
              <div className="flex gap-2">
                <Input
                  id={customUrlInputId}
                  className="text-base h-11"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value)
                    setError('')
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleAddCustomUrl()
                  }}
                  placeholder="twitter.com/*"
                />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Add custom URL"
                  className="size-11 text-lg"
                  onClick={() => void handleAddCustomUrl()}
                >
                  +
                </Button>
              </div>
              {error && <p className="text-destructive text-sm mt-1">{error}</p>}
            </div>

            <div className="border rounded-md divide-y min-h-32">
              {config.customUrls.length === 0 ? (
                <p className="text-muted-foreground text-sm p-4">No custom URLs added yet</p>
              ) : (
                config.customUrls.map((pattern) => (
                  <div key={pattern} className="px-4 py-3 text-base">
                    {pattern}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end p-6">
        <Button variant="destructive" onClick={onNavigateToRemove}>
          Unblock
        </Button>
      </div>
    </div>
  )
}
