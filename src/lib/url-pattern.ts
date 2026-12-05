import { err, ok, type Brand, type Result } from '@/lib/result'

const DOMAIN_PATTERN = /^([a-z0-9-]+\.)+[a-z]{2,}/

export type UrlPattern = Brand<string, 'UrlPattern'>

export class InvalidUrlPatternError extends Error {
  readonly _tag = 'InvalidUrlPatternError' as const

  constructor(readonly rawInput: string) {
    super('Enter a valid pattern e.g. youtube.com/shorts/*')
    this.name = 'InvalidUrlPatternError'
  }
}

export function parse(input: string): Result<UrlPattern, InvalidUrlPatternError> {
  const stripped = input
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .toLowerCase()

  if (!stripped || !DOMAIN_PATTERN.test(stripped)) {
    return err(new InvalidUrlPatternError(input))
  }

  const normalized = stripped.endsWith('/*')
    ? stripped
    : `${stripped.replace(/\/+$/, '')}/*`

  // SAFETY: validated against DOMAIN_PATTERN and normalized to end with `/*`.
  return ok(normalized as UrlPattern)
}

export function toDnrUrlFilter(pattern: UrlPattern): string {
  const base = pattern.endsWith('/*') ? pattern.slice(0, -2) : pattern
  return `||${base}^`
}

export function matchesUrl(pattern: UrlPattern, targetUrl: string): boolean {
  const hasTrailingWildcard = pattern.endsWith('/*')
  const core = hasTrailingWildcard ? pattern.slice(0, -2) : pattern
  const escaped = core
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
  const suffix = hasTrailingWildcard ? '([/?#].*)?$' : '$'
  const regex = new RegExp(`^https?://([a-z0-9-]+\\.)?${escaped}${suffix}`, 'i')
  return regex.test(targetUrl)
}

export function toRuleId(pattern: UrlPattern): number {
  let hash = 0
  for (let i = 0; i < pattern.length; i++) {
    hash = ((hash << 5) - hash + pattern.charCodeAt(i)) | 0
  }
  return Math.abs(hash) || 1
}
