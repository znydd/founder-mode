import {
  applyPresetToOpenTabs,
  removePresetFromOpenTabs,
  syncRegisteredContentScripts,
} from '@/background/preset-scripts'
import { checkSpaNavigation, syncDnrRules } from '@/background/url-blocker'
import { STORAGE_KEYS, loadBlockConfig, parsePresetIds } from '@/lib/storage'

// Serialize sync runs so rapid toggles cannot race dynamic script registration.
let syncQueue: Promise<void> = Promise.resolve()

function enqueueSync(task: () => Promise<void>): void {
  syncQueue = syncQueue.then(task).catch((error: unknown) => {
    console.error('Founder Mode: background sync error', { error })
  })
}

async function syncAll(): Promise<void> {
  const loaded = await loadBlockConfig()
  if (loaded._tag === 'err') {
    console.error('Founder Mode: failed to load block config', {
      errorTag: loaded.error._tag,
      cause: loaded.error.cause,
    })
    return
  }

  await Promise.all([
    syncDnrRules(loaded.value),
    syncRegisteredContentScripts(loaded.value.enabledPresets),
  ])
}

chrome.runtime.onInstalled.addListener(() => {
  enqueueSync(syncAll)
})

chrome.runtime.onStartup.addListener(() => {
  enqueueSync(syncAll)
})

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync') return

  const urlsChanged = Boolean(changes[STORAGE_KEYS.blockedUrls])
  const presetChange = changes[STORAGE_KEYS.enabledPresets]
  if (!urlsChanged && !presetChange) return

  enqueueSync(async () => {
    await syncAll()

    if (!presetChange) return
    const previous = new Set(parsePresetIds(presetChange.oldValue))
    const current = new Set(parsePresetIds(presetChange.newValue))

    const added = [...current].filter((id) => !previous.has(id))
    const removed = [...previous].filter((id) => !current.has(id))

    await Promise.all([
      ...added.map(applyPresetToOpenTabs),
      ...removed.map(removePresetFromOpenTabs),
    ])
  })
})

chrome.webNavigation.onHistoryStateUpdated.addListener((details) => {
  if (details.frameId === 0) {
    void checkSpaNavigation(details.tabId, details.url)
  }
})
