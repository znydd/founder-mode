import * as BlockConfig from '@/lib/block-config'
import * as Presets from '@/lib/presets'
import { err, ok, type Result } from '@/lib/result'
import * as UrlPattern from '@/lib/url-pattern'

export const STORAGE_KEYS = {
  blockedUrls: 'blockedUrls',
  enabledPresets: 'enabledPresets',
} as const

type WriteOperation = 'addCustomUrl' | 'removeCustomUrl' | 'enablePreset' | 'disablePreset'

export class StorageReadError extends Error {
  readonly _tag = 'StorageReadError' as const

  constructor(readonly cause: unknown) {
    super('Failed to load settings from browser storage')
    this.name = 'StorageReadError'
  }
}

export class StorageWriteError extends Error {
  readonly _tag = 'StorageWriteError' as const

  constructor(
    readonly operation: WriteOperation,
    readonly cause: unknown,
  ) {
    super('Failed to save, try again')
    this.name = 'StorageWriteError'
  }
}

function parseUniqueList<T>(
  raw: unknown,
  parseItem: (item: unknown) => Result<T, Error>,
): ReadonlyArray<T> {
  if (!Array.isArray(raw)) return []
  const seen = new Set<T>()
  const parsedItems: T[] = []

  for (const item of raw) {
    const parsed = parseItem(item)
    if (parsed._tag === 'ok' && !seen.has(parsed.value)) {
      seen.add(parsed.value)
      parsedItems.push(parsed.value)
    }
  }

  return parsedItems
}

function parseUrlItem(item: unknown): Result<UrlPattern.UrlPattern, UrlPattern.InvalidUrlPatternError> {
  if (typeof item !== 'string') return err(new UrlPattern.InvalidUrlPatternError(String(item)))
  return UrlPattern.parse(item)
}

export function parsePresetIds(raw: unknown): ReadonlyArray<Presets.PresetId> {
  return parseUniqueList(raw, Presets.parseId)
}

export async function loadBlockConfig(): Promise<
  Result<BlockConfig.BlockConfig, StorageReadError>
> {
  try {
    const raw = await chrome.storage.sync.get([
      STORAGE_KEYS.blockedUrls,
      STORAGE_KEYS.enabledPresets,
    ])
    return ok({
      customUrls: parseUniqueList(raw[STORAGE_KEYS.blockedUrls], parseUrlItem),
      enabledPresets: parsePresetIds(raw[STORAGE_KEYS.enabledPresets]),
    })
  } catch (cause) {
    return err(new StorageReadError(cause))
  }
}

async function updateBlockConfig<E extends Error>(
  operation: WriteOperation,
  transform: (config: BlockConfig.BlockConfig) => Result<BlockConfig.BlockConfig, E>,
): Promise<Result<BlockConfig.BlockConfig, E | StorageReadError | StorageWriteError>> {
  const loaded = await loadBlockConfig()
  if (loaded._tag === 'err') return loaded

  const updated = transform(loaded.value)
  if (updated._tag === 'err') return updated

  try {
    await chrome.storage.sync.set({
      [STORAGE_KEYS.blockedUrls]: [...updated.value.customUrls],
      [STORAGE_KEYS.enabledPresets]: [...updated.value.enabledPresets],
    })
    return ok(updated.value)
  } catch (cause) {
    return err(new StorageWriteError(operation, cause))
  }
}

export function addCustomUrl(pattern: UrlPattern.UrlPattern) {
  return updateBlockConfig('addCustomUrl', (config) =>
    BlockConfig.addCustomUrl(config, pattern),
  )
}

export function removeCustomUrl(pattern: UrlPattern.UrlPattern) {
  return updateBlockConfig('removeCustomUrl', (config) =>
    ok(BlockConfig.removeCustomUrl(config, pattern)),
  )
}

export function enablePreset(presetId: Presets.PresetId) {
  return updateBlockConfig('enablePreset', (config) =>
    ok(BlockConfig.enablePreset(config, presetId)),
  )
}

export function disablePreset(presetId: Presets.PresetId) {
  return updateBlockConfig('disablePreset', (config) =>
    ok(BlockConfig.disablePreset(config, presetId)),
  )
}
