import { expect, test } from 'claude-code/testing'

const BANDE = {
  plugin: 'claude-toolbelt',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 3, bodyColumns: 120 },
} as const

const USAGE = {
  startedAt: 0,
  context: { percent: 42, tokens: 84_000, window: 200_000, breakdown: { autoCompactThreshold: 168_000 } },
  rateLimits: [
    { kind: 'five_hour', percentUsed: 75 },
    { kind: 'seven_day', percentUsed: 20 },
  ],
}

const demarrer = async ($: any, on: any, stderr?: string, commande = 'python -m unittest') => {
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: USAGE }))
  on('clock.every', () => ({ value: { cancel: () => {} } }))
  on('tool.call', () => ({ result: { stdout: '', stderr: stderr ?? '', interrupted: false } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  if (stderr !== undefined) await $.tool.call({ tool: 'Bash', command })
}

test('la carte montre les chiffres sur chaque surface, sans cache', async ($, on) => {
  await demarrer($, on)
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BANDE, surface })
    expect(await ui.find({ type: 'Text', text: 'Utilisation' })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: 'Tests pas encore lancés' })).toBeTruthy()
    expect((await ui.find({ type: 'Text', text: /contexte/ }))?.text).toContain('42%')
    expect((await ui.find({ type: 'Text', text: /autocompact/ }))?.text).toContain('50%')
    expect(await ui.find({ type: 'Text', text: /Cache/ })).toBeFalsy()
    await ui.unmount()
  }
})

test('des tests en échec sont comptés', async ($, on) => {
  await demarrer($, on, 'Ran 123 tests in 1s\n\nFAILED (failures=1, errors=1)')
  const ui = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /échecs/ }))?.text).toBe('2 échecs sur 123 tests')
  await ui.unmount()
})

test('des tests réussis sont annoncés', async ($, on) => {
  await demarrer($, on, 'Ran 123 tests in 1s\n\nOK')
  const ui = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: '123 tests réussis' })).toBeTruthy()
  await ui.unmount()
})

const AUTRES: [string, string, string, string][] = [
  ['dotnet test', 'dotnet test', 'Failed!  - Failed:     2, Passed:    10, Skipped:     0, Total:    12, Duration: 1 s', '2 échecs sur 12 tests'],
  ['dotnet test (français)', 'dotnet test', 'Réussi!  - Échec :     0, Réussi :    10, Ignoré :     0, Total :    10, Durée : 1 s', '10 tests réussis'],
  ['dotnet test (français, SDK récent)', 'dotnet test', 'Réussi!  - échec :     0, réussite :   692, ignorée(s) :     0, total :   692, durée : 639 ms - Sqelto.Tests.dll (net10.0)', '692 tests réussis'],
  ['pytest', 'pytest -q', '\x1b[31m=== 1 failed, 5 passed, 1 skipped in 0.12s ===\x1b[0m', '1 échec sur 7 tests'],
  ['jest', 'npm test', 'Tests:       5 passed, 5 total', '5 tests réussis'],
  ['vitest', 'npx vitest run', ' Tests  1 failed | 4 passed (5)', '1 échec sur 5 tests'],
  ['cargo test', 'cargo test', 'test result: ok. 3 passed; 0 failed; 0 ignored\ntest result: FAILED. 1 passed; 1 failed; 0 ignored', '1 échec sur 5 tests'],
]
for (const [nom, commande, sortie, attendu] of AUTRES) {
  test(`${nom} est reconnu`, async ($, on) => {
    await demarrer($, on, sortie, commande)
    const ui = await $.ui.mount({ ...BANDE, surface: 'desktop' })
    expect(await ui.find({ type: 'Text', text: attendu })).toBeTruthy()
    await ui.unmount()
  })
}

test('la flèche replie les chiffres', async ($, on) => {
  await demarrer($, on)
  const ui = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  await ui.press({ key: 'replier' })
  expect(await ui.find({ type: 'Text', text: /contexte/ })).toBeFalsy()
  await ui.unmount()
})

test('la bande reste visible sans état, comme après un /clear', async ($, on) => {
  on('session.usage', () => ({ value: USAGE }))
  const ui = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /contexte/ }))?.text).toContain('42%')
  await ui.unmount()
})
