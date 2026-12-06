import * as Presets from '@/lib/presets'
import { err, ok, type Result } from '@/lib/result'
import type { UrlPattern } from '@/lib/url-pattern'

export type BlockConfig = {
  readonly customUrls: ReadonlyArray<UrlPattern>
  readonly enabledPresets: ReadonlyArray<Presets.PresetId>
}

export class DuplicateCustomUrlError extends Error {
  readonly _tag = 'DuplicateCustomUrlError' as const

  constructor(readonly pattern: UrlPattern) {
    super('This pattern is already in the list')
    this.name = 'DuplicateCustomUrlError'
  }
}

export class CoveredByActivePresetError extends Error {
  readonly _tag = 'CoveredByActivePresetError' as const

  constructor(
    readonly pattern: UrlPattern,
    readonly preset: Presets.Preset,
  ) {
    super(`Already blocked by ${preset.name}`)
    this.name = 'CoveredByActivePresetError'
  }
}

export function empty(): BlockConfig {
  return { customUrls: [], enabledPresets: [] }
}

export function addCustomUrl(
  config: BlockConfig,
  pattern: UrlPattern,
): Result<BlockConfig, DuplicateCustomUrlError | CoveredByActivePresetError> {
  const owningPreset = Presets.findActivePresetForUrl(pattern, config.enabledPresets)
  if (owningPreset) {
    return err(new CoveredByActivePresetError(pattern, owningPreset))
  }

  if (config.customUrls.includes(pattern)) {
    return err(new DuplicateCustomUrlError(pattern))
  }

  return ok({
    ...config,
    customUrls: [...config.customUrls, pattern],
  })
}

export function removeCustomUrl(config: BlockConfig, pattern: UrlPattern): BlockConfig {
  return {
    ...config,
    customUrls: config.customUrls.filter((existing) => existing !== pattern),
  }
}

export function enablePreset(config: BlockConfig, presetId: Presets.PresetId): BlockConfig {
  const presetUrls = new Set(Presets.getById(presetId).urls)
  const enabledPresets = config.enabledPresets.includes(presetId)
    ? config.enabledPresets
    : [...config.enabledPresets, presetId]

  return {
    customUrls: config.customUrls.filter((url) => !presetUrls.has(url)),
    enabledPresets,
  }
}

export function disablePreset(config: BlockConfig, presetId: Presets.PresetId): BlockConfig {
  return {
    ...config,
    enabledPresets: config.enabledPresets.filter((id) => id !== presetId),
  }
}

export function effectiveBlockedUrls(config: BlockConfig): ReadonlyArray<UrlPattern> {
  return Array.from(
    new Set([...config.customUrls, ...Presets.getUrlsForEnabled(config.enabledPresets)]),
  )
}
