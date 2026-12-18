export type Mesure = {
  context: number | null
  tokens: number
  window: number
  seuil: number | null // tokens où l'auto-compaction se lance ; null si elle est coupée
  h5: number | null
  j7: number | null
}

export type Tests = { total: number; echecs: number }

declare module 'claude-code' {
  interface PluginState {
    'claude-toolbelt': { usage: Mesure | null; tests: Tests | null; replie: boolean }
  }
}
