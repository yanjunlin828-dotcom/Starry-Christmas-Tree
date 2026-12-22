// Keep the bundled illustrations separate from the browser's local photos.
export function albumFrame(photos, examples, index) {
  const items = photos.length ? photos : examples
  return { items, show: Math.max(-1, Math.min(index, items.length - 1)) }
}

export async function storage() {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('starry-noel-local-v1', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('photos')
    req.onsuccess = () => resolve(req.result)
    req.onerror = req.onblocked = () => reject(new Error('storage'))
  })
  function transact(data, expected) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('photos', data ? 'readwrite' : 'readonly')
      const table = tx.objectStore('photos')
      // Check and write in one transaction. An older tab must not silently
      // overwrite photos added or removed from another window.
      const req = table.get('tree')
      let conflict = false
      if (data)
        req.onsuccess = () => {
          const existing = req.result || []
          if (
            existing.length !== expected.length ||
            existing.some((src, i) => src !== expected[i].src)
          ) {
            conflict = true
            tx.abort()
            return
          }
          table.put(data, 'tree')
        }
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = tx.onabort = () => reject(conflict ? new Error('stale album') : tx.error)
    })
  }
  return transact
}
