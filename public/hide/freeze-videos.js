(() => {
  if (typeof window.__fmUnfreeze === 'function') return

  const freeze = (video) => {
    video.pause()
    video.autoplay = false
  }

  document.querySelectorAll('video').forEach(freeze)

  const onPlay = (event) => {
    if (event.target instanceof HTMLVideoElement) {
      freeze(event.target)
    }
  }

  const blockVideoClick = (event) => {
    const target = event.target
    if (
      target instanceof Element &&
      target.closest('button[aria-label*="Next"], button[aria-label*="Previous"]')
    ) {
      return
    }

    const videos = document.querySelectorAll('video')
    for (const video of videos) {
      const rect = video.getBoundingClientRect()
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      ) {
        event.preventDefault()
        event.stopImmediatePropagation()
        freeze(video)
        return
      }
    }
  }

  document.addEventListener('play', onPlay, true)
  document.addEventListener('playing', onPlay, true)
  document.addEventListener('click', blockVideoClick, true)
  document.addEventListener('auxclick', blockVideoClick, true)

  window.__fmUnfreeze = () => {
    document.removeEventListener('play', onPlay, true)
    document.removeEventListener('playing', onPlay, true)
    document.removeEventListener('click', blockVideoClick, true)
    document.removeEventListener('auxclick', blockVideoClick, true)
    delete window.__fmUnfreeze
  }
})()
