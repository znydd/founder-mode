import * as BlockConfig from '@/lib/block-config'
import { loadBlockConfig } from '@/lib/storage'
import * as UrlPattern from '@/lib/url-pattern'

function urlToRule(pattern: UrlPattern.UrlPattern): chrome.declarativeNetRequest.Rule {
  return {
    id: UrlPattern.toRuleId(pattern),
    priority: 1,
    action: {
      type: chrome.declarativeNetRequest.RuleActionType.REDIRECT,
      redirect: {
        extensionPath: `/src/blocked/index.html?url=${encodeURIComponent(pattern)}`,
      },
    },
    condition: {
      urlFilter: UrlPattern.toDnrUrlFilter(pattern),
      resourceTypes: [chrome.declarativeNetRequest.ResourceType.MAIN_FRAME],
    },
  }
}

export async function syncDnrRules(config: BlockConfig.BlockConfig): Promise<void> {
  const newRules = BlockConfig.effectiveBlockedUrls(config).map(urlToRule)
  const existingRules = await chrome.declarativeNetRequest.getDynamicRules()

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existingRules.map((rule) => rule.id),
    addRules: newRules,
  })
}

export async function redirectTabToBlockedPage(
  tabId: number,
  pattern: UrlPattern.UrlPattern,
): Promise<void> {
  const blockedPage = chrome.runtime.getURL(
    `src/blocked/index.html?url=${encodeURIComponent(pattern)}`,
  )

  await chrome.scripting.executeScript({
    target: { tabId },
    func: (nextUrl: string) => {
      if (window.location.href !== nextUrl) {
        window.location.replace(nextUrl)
      }
    },
    args: [blockedPage],
  })
}

export async function checkSpaNavigation(tabId: number, url: string): Promise<void> {
  const loaded = await loadBlockConfig()
  if (loaded._tag === 'err') return

  const matchedPattern = BlockConfig.effectiveBlockedUrls(loaded.value).find((pattern) =>
    UrlPattern.matchesUrl(pattern, url),
  )

  if (matchedPattern) {
    await redirectTabToBlockedPage(tabId, matchedPattern).catch((error: unknown) => {
      console.warn('Founder Mode: failed to redirect SPA navigation', { tabId, error })
    })
  }
}
