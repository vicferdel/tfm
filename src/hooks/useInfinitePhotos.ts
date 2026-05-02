import { useEffect, useMemo, useRef, useState } from 'react'

export function useInfinitePhotos<T>(
  items: T[],
  initialCount = 18,
  batchSize = 12,
) {
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const [visibleCount, setVisibleCount] = useState(initialCount)

  useEffect(() => {
    setVisibleCount(initialCount)
  }, [initialCount, items])

  useEffect(() => {
    const target = sentinelRef.current

    if (!target) {
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries

        if (entry?.isIntersecting) {
          setVisibleCount((current) => Math.min(current + batchSize, items.length))
        }
      },
      {
        rootMargin: '480px 0px',
      },
    )

    observer.observe(target)

    return () => {
      observer.disconnect()
    }
  }, [batchSize, items.length])

  const visibleItems = useMemo(
    () => items.slice(0, visibleCount),
    [items, visibleCount],
  )

  return {
    visibleItems,
    hasMore: visibleCount < items.length,
    sentinelRef,
  }
}
