// Browser storage can throw in private windows, so every call is guarded.
const memory = new Map()

function make(kind) {
  return {
    get(key) {
      try {
        return window[kind].getItem(key) ?? memory.get(key) ?? null
      } catch {
        return memory.get(key) ?? null
      }
    },
    set(key, value) {
      memory.set(key, value)
      try { window[kind].setItem(key, value) } catch { /* memory only */ }
    },
    remove(key) {
      memory.delete(key)
      try { window[kind].removeItem(key) } catch { /* memory only */ }
    },
  }
}

const local = make('localStorage')
const session = make('sessionStorage')

export const speakerToken = {
  get: () => local.get('rv.speaker'),
  set: (t) => local.set('rv.speaker', t),
  clear: () => local.remove('rv.speaker'),
}

export const adminToken = {
  get: () => session.get('rv.admin'),
  set: (t) => session.set('rv.admin', t),
  clear: () => session.remove('rv.admin'),
}
