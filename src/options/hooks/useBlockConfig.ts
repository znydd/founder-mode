import { useEffect, useState } from 'react'
import * as BlockConfig from '@/lib/block-config'
import type { Result } from '@/lib/result'
import { loadBlockConfig } from '@/lib/storage'

export function useBlockConfig() {
  const [config, setConfig] = useState<BlockConfig.BlockConfig>(BlockConfig.empty)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void loadBlockConfig().then((result) => {
      if (!active) return
      if (result._tag === 'ok') {
        setConfig(result.value)
      } else {
        setError(result.error.message)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const applyUpdate = async <E extends Error>(
    operation: Promise<Result<BlockConfig.BlockConfig, E>>,
  ): Promise<boolean> => {
    const result = await operation
    if (result._tag === 'ok') {
      setConfig(result.value)
      setError('')
      return true
    }
    setError(result.error.message)
    return false
  }

  return { config, error, setError, applyUpdate }
}
