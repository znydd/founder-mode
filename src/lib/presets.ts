import { err, ok, shouldNeverHappen, type Result } from '@/lib/result'
import * as UrlPattern from '@/lib/url-pattern'

export type PresetId = 'facebook-reels' | 'instagram-reels' | 'youtube-shorts'

export class InvalidPresetIdError extends Error {
  readonly _tag = 'InvalidPresetIdError' as const

  constructor(readonly rawInput: unknown) {
    super(`Unknown preset identifier: ${String(rawInput)}`)
    this.name = 'InvalidPresetIdError'
  }
}

export type PresetInjection =
  | {
      readonly _tag: 'css-only'
      readonly cssFile: string
    }
  | {
      readonly _tag: 'css-and-freeze-videos'
      readonly cssFile: string
      readonly jsFile: string
    }

export type Preset = {
  readonly id: PresetId
  readonly name: string
  readonly description: string
  readonly urls: ReadonlyArray<UrlPattern.UrlPattern>
  readonly matches: ReadonlyArray<string>
  readonly injection: PresetInjection
}

function mustParsePresetUrl(literal: string): UrlPattern.UrlPattern {
  const parsed = UrlPattern.parse(literal)
  if (parsed._tag === 'err') {
    shouldNeverHappen(`Invalid hardcoded preset URL literal "${literal}": ${parsed.error.message}`)
  }
  return parsed.value
}

export const PRESETS: ReadonlyArray<Preset> = [
  {
    id: 'facebook-reels',
    name: 'Facebook Reels',
    description: 'Hides Reels & freezes videos',
    urls: [
      mustParsePresetUrl('facebook.com/reels/*'),
      mustParsePresetUrl('facebook.com/reel/*'),
    ],
    matches: ['https://*.facebook.com/*'],
    injection: {
      _tag: 'css-and-freeze-videos',
      cssFile: 'hide/facebook.css',
      jsFile: 'hide/freeze-videos.js',
    },
  },
  {
    id: 'instagram-reels',
    name: 'Instagram Reels',
    description: 'Hides Reels & freezes videos',
    urls: [
      mustParsePresetUrl('instagram.com/reels/*'),
      mustParsePresetUrl('instagram.com/reel/*'),
    ],
    matches: ['https://*.instagram.com/*'],
    injection: {
      _tag: 'css-and-freeze-videos',
      cssFile: 'hide/instagram.css',
      jsFile: 'hide/freeze-videos.js',
    },
  },
  {
    id: 'youtube-shorts',
    name: 'YouTube Shorts',
    description: 'Hides Shorts shelves & nav',
    urls: [mustParsePresetUrl('youtube.com/shorts/*')],
    matches: ['https://*.youtube.com/*'],
    injection: {
      _tag: 'css-only',
      cssFile: 'hide/youtube.css',
    },
  },
]

const PRESETS_BY_ID: ReadonlyMap<PresetId, Preset> = new Map(
  PRESETS.map((preset) => [preset.id, preset]),
)

export function parseId(input: unknown): Result<PresetId, InvalidPresetIdError> {
  if (
    input === 'facebook-reels' ||
    input === 'instagram-reels' ||
    input === 'youtube-shorts'
  ) {
    return ok(input)
  }
  return err(new InvalidPresetIdError(input))
}

export function getById(id: PresetId): Preset {
  const preset = PRESETS_BY_ID.get(id)
  if (!preset) {
    shouldNeverHappen(`Preset missing from registry for id "${id}"`)
  }
  return preset
}

export function getUrlsForEnabled(
  enabledIds: ReadonlyArray<PresetId>,
): ReadonlyArray<UrlPattern.UrlPattern> {
  const seen = new Set<UrlPattern.UrlPattern>()
  const result: UrlPattern.UrlPattern[] = []

  for (const id of enabledIds) {
    for (const url of getById(id).urls) {
      if (!seen.has(url)) {
        seen.add(url)
        result.push(url)
      }
    }
  }

  return result
}

export function findActivePresetForUrl(
  pattern: UrlPattern.UrlPattern,
  enabledIds: ReadonlyArray<PresetId>,
): Preset | undefined {
  for (const id of enabledIds) {
    const preset = getById(id)
    if (preset.urls.includes(pattern)) {
      return preset
    }
  }
  return undefined
}
