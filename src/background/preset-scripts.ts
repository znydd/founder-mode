import { redirectTabToBlockedPage } from '@/background/url-blocker'
import * as Presets from '@/lib/presets'
import { casesHandled } from '@/lib/result'
import * as UrlPattern from '@/lib/url-pattern'

function buildRegisteredScript(
  preset: Presets.Preset,
): chrome.scripting.RegisteredContentScript {
  const base = {
    id: preset.id,
    matches: [...preset.matches],
    runAt: 'document_start' as const,
    persistAcrossSessions: true,
  }

  switch (preset.injection._tag) {
    case 'css-only':
      return { ...base, css: [preset.injection.cssFile] }
    case 'css-and-freeze-videos':
      return { ...base, css: [preset.injection.cssFile], js: [preset.injection.jsFile] }
    default:
      return casesHandled(preset.injection)
  }
}

export async function syncRegisteredContentScripts(
  enabledPresets: ReadonlyArray<Presets.PresetId>,
): Promise<void> {
  const existing = await chrome.scripting.getRegisteredContentScripts()
  const existingPresetIds = existing
    .map((script) => Presets.parseId(script.id))
    .filter((parsed) => parsed._tag === 'ok')
    .map((parsed) => parsed.value)

  if (existingPresetIds.length > 0) {
    await chrome.scripting.unregisterContentScripts({ ids: existingPresetIds })
  }

  if (enabledPresets.length > 0) {
    const scripts = enabledPresets.map((id) => buildRegisteredScript(Presets.getById(id)))
    await chrome.scripting.registerContentScripts(scripts)
  }
}

async function applyPresetToTab(preset: Presets.Preset, tab: chrome.tabs.Tab): Promise<void> {
  if (tab.id === undefined) return
  const tabId = tab.id

  if (tab.url) {
    const tabUrl = tab.url
    const matchedPattern = preset.urls.find((pattern) => UrlPattern.matchesUrl(pattern, tabUrl))
    if (matchedPattern) {
      await redirectTabToBlockedPage(tabId, matchedPattern).catch((error: unknown) => {
        console.warn('Founder Mode: failed to redirect open tab', {
          presetId: preset.id,
          tabId,
          error,
        })
      })
      return
    }
  }

  await chrome.scripting
    .insertCSS({ target: { tabId }, files: [preset.injection.cssFile] })
    .catch((error: unknown) => {
      console.warn('Founder Mode: failed to insert preset CSS', {
        presetId: preset.id,
        tabId,
        error,
      })
    })

  if (preset.injection._tag === 'css-and-freeze-videos') {
    await chrome.scripting
      .executeScript({ target: { tabId }, files: [preset.injection.jsFile] })
      .catch((error: unknown) => {
        console.warn('Founder Mode: failed to execute freeze script', {
          presetId: preset.id,
          tabId,
          error,
        })
      })
  }
}

async function removePresetFromTab(preset: Presets.Preset, tab: chrome.tabs.Tab): Promise<void> {
  if (tab.id === undefined) return
  const tabId = tab.id

  // MV3 removeCSS only clears CSS added via insertCSS; tabs loaded via registerContentScripts restore on reload.
  await chrome.scripting
    .removeCSS({ target: { tabId }, files: [preset.injection.cssFile] })
    .catch(() => undefined)

  if (preset.injection._tag === 'css-and-freeze-videos') {
    await chrome.scripting
      .executeScript({
        target: { tabId },
        func: () => {
          window.__fmUnfreeze?.()
        },
      })
      .catch((error: unknown) => {
        console.warn('Founder Mode: failed to unfreeze videos in open tab', {
          presetId: preset.id,
          tabId,
          error,
        })
      })
  }
}

export async function applyPresetToOpenTabs(presetId: Presets.PresetId): Promise<void> {
  const preset = Presets.getById(presetId)
  const tabs = await chrome.tabs.query({ url: [...preset.matches] })
  await Promise.all(tabs.map((tab) => applyPresetToTab(preset, tab)))
}

export async function removePresetFromOpenTabs(presetId: Presets.PresetId): Promise<void> {
  const preset = Presets.getById(presetId)
  const tabs = await chrome.tabs.query({ url: [...preset.matches] })
  await Promise.all(tabs.map((tab) => removePresetFromTab(preset, tab)))
}
