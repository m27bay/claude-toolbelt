import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderElement, RenderInput, SessionUsage } from 'claude-code'

import type { Mesure, Tests } from '../types'

// Clé « usage » : les anciennes clés gardaient un autre format.
const mesure = atom({ plugin: 'claude-toolbelt', key: 'usage' } as const, null)
const tests = atom({ plugin: 'claude-toolbelt', key: 'tests' } as const, null)
const replie = atom({ plugin: 'claude-toolbelt', key: 'replie' } as const, false)

// Vert < 70, orange 70-90, rouge > 90 (comme statusline.js).
const couleur = (p: number) => (p > 90 ? 'red' : p >= 70 ? 'yellow' : 'green')
// Le Svg est dessiné en image : pas de variables CSS, des couleurs fixes.
const HEX = { green: '#1D9E75', yellow: '#BA7517', red: '#E24B4A' } as const
const GRIS = '#88878066'

const lire = (u: Pick<SessionUsage, 'context' | 'rateLimits'>): Mesure => {
  const taux = (kind: string) => u.rateLimits.find(r => r.kind === kind)?.percentUsed ?? null
  return {
    context: u.context.percent ?? null,
    tokens: u.context.tokens ?? 0,
    window: u.context.window,
    seuil: u.context.breakdown?.autoCompactThreshold ?? null,
    h5: taux('five_hour'),
    j7: taux('seven_day'),
  }
}
// `summary` : estimation locale, aucune requête envoyée.
const mesurer = async ($: EngineInterface) => lire(await $.session.usage({ breakdown: 'summary' }))

const compte = (s: string, mot: string) => Number(new RegExp(`(\\d+) ${mot}`).exec(s)?.[1] ?? 0)

// Résumés reconnus : unittest, dotnet test (anglais ou français, un résumé par projet), pytest, jest, vitest, cargo test.
export const lireTests = (brut: string): Tests | null => {
  const sortie = brut.replace(/\x1b\[[0-9;]*m/g, '')

  // unittest : « Ran 123 tests in 1.2s » puis « OK » ou « FAILED (failures=1, errors=2) ».
  const ran = /Ran (\d+) tests?/.exec(sortie)
  if (ran) {
    const echec = /FAILED \(([^)]*)\)/.exec(sortie)?.[1] ?? ''
    const n = (k: string) => Number(new RegExp(`${k}=(\\d+)`).exec(echec)?.[1] ?? 0)
    return { total: Number(ran[1]), echecs: n('failures') + n('errors') }
  }

  // dotnet test : « Passed! - Failed: 0, Passed: 10, Skipped: 0, Total: 10, Duration: 1 s ».
  const dotnet = [...sortie.matchAll(/-\s*(?:Failed|[ÉE]chec)\s*:\s*(\d+),\s*(?:Passed|R[ée]ussi\w*)\s*:\s*\d+,\s*(?:Skipped|Ignor[ée]\w*(?:\(s\))?)\s*:\s*\d+,\s*Total\s*:\s*(\d+)/gi)]
  if (dotnet.length) {
    return {
      total: dotnet.reduce((s, m) => s + Number(m[2]), 0),
      echecs: dotnet.reduce((s, m) => s + Number(m[1]), 0),
    }
  }

  // cargo test : « test result: ok. 5 passed; 0 failed; 1 ignored; ... » (un par binaire de test).
  const cargo = [...sortie.matchAll(/test result: \w+\. (\d+) passed; (\d+) failed; (\d+) ignored/g)]
  if (cargo.length) {
    return {
      total: cargo.reduce((s, m) => s + Number(m[1]) + Number(m[2]) + Number(m[3]), 0),
      echecs: cargo.reduce((s, m) => s + Number(m[2]), 0),
    }
  }

  // jest : « Tests: 1 failed, 5 passed, 6 total » ; vitest : « Tests  1 failed | 5 passed (6) ».
  const js = /^\s*Tests:?\s+([^\n]*?)(?:(\d+) total|\((\d+)\))\s*$/m.exec(sortie)
  if (js) return { total: Number(js[2] ?? js[3]), echecs: compte(js[1], 'failed') }

  // pytest : « 1 failed, 5 passed, 2 skipped in 0.12s » (entre « === » en mode normal).
  const py = /^[= ]*((?:\d+ (?:failed|passed|skipped|errors?|xfailed|xpassed|deselected|warnings?)(?:, )?)+) in [\d.]+s/m.exec(sortie)
  if (py) {
    const s = py[1]
    const echecs = compte(s, 'failed') + compte(s, 'errors?')
    return { total: echecs + compte(s, 'passed') + compte(s, 'skipped') + compte(s, 'xfailed') + compte(s, 'xpassed'), echecs }
  }
  return null
}

// Commandes qui lancent des tests (le résumé est ensuite lu dans la sortie).
const COMMANDE_TESTS = /\b(unittest|dotnet\s+test|pytest|jest|vitest|mocha|cargo\s+(?:test|nextest)|(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?test)\b/

// Le résultat arrive typé `unknown` : on ne lit que stdout / stderr s'ils sont là.
const noterTests = async ($: EngineInterface, commande: string, sortie: unknown) => {
  if (!COMMANDE_TESTS.test(commande) || typeof sortie !== 'object' || sortie === null) return
  const { stdout = '', stderr = '' } = sortie as { stdout?: string; stderr?: string }
  const t = lireTests(`${stdout}\n${stderr}`)
  if (t) await update($, tests, () => t)
}

const anneau = (p: number) => {
  const r = 7
  const c = 2 * Math.PI * r
  return `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="${r}" fill="none" stroke="${GRIS}" stroke-width="3"/><circle cx="10" cy="10" r="${r}" fill="none" stroke="${HEX[couleur(p)]}" stroke-width="3" stroke-dasharray="${((c * Math.min(p, 100)) / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 10 10)"/></svg>`
}
const C = '#D85A30'
const MASCOTTE = `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="40" viewBox="0 0 14 10" shape-rendering="crispEdges"><g fill="${C}"><rect x="2" y="1" width="10" height="6"/><rect x="0" y="3" width="2" height="2"/><rect x="12" y="3" width="2" height="2"/><rect x="3" y="7" width="1" height="2"/><rect x="5" y="7" width="1" height="2"/><rect x="8" y="7" width="1" height="2"/><rect x="10" y="7" width="1" height="2"/></g><g fill="#2C2C2A"><rect x="4" y="3" width="1" height="2"/><rect x="9" y="3" width="1" height="2"/></g></svg>`
const OK = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="none" stroke="${HEX.green}" stroke-width="1.5"/><path d="M5 8.2l2 2 4-4.2" fill="none" stroke="${HEX.green}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const KO = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="none" stroke="${HEX.red}" stroke-width="1.5"/><path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" stroke="${HEX.red}" stroke-width="1.5" stroke-linecap="round"/></svg>`

// Journal de diagnostic (« /clear fait disparaître la bande ») : les 40 derniers faits, gardés entre sessions.
let dessinee = false
const noter = ($: EngineInterface, fait: string) =>
  $.store
    .get('journal')
    .then(j => $.store.set('journal', [...((j as string[] | undefined) ?? []), `${new Date().toISOString()} ${fait}`].slice(-40)))
    .catch(() => {})

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    dessinee = false
    void noter($, `session.start ${e.surface}`)
    const tic = async () => {
      const m = await mesurer($)
      await update($, mesure, () => m)
    }
    await tic()
    $.clock.every(30_000, tic)

    return r
  })

  on('session.end', async ($, e, next) => {
    dessinee = false
    await noter($, `session.end ${e.reason}`)
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    // session.measure ne porte pas de breakdown : on garde le dernier seuil connu.
    const m = lire(e)
    await update($, mesure, av => ({ ...m, seuil: av?.seuil ?? null }))

    return next(e)
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const r = await next(e)
    await noterTests($, e.command, r.result).catch(() => {})
    return r
  })
  on('tool.call', { tool: 'PowerShell' }, async ($, e, next) => {
    const r = await next(e)
    await noterTests($, e.command, r.result).catch(() => {})
    return r
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    try {
      const bande = await dessiner($, e, next)
      if (!dessinee) void noter($, `bande dessinée (${e.surface})`)
      dessinee = true
      return bande
    } catch (err) {
      void noter($, `bande en échec (${e.surface}) : ${err}`)
      throw err
    }
  })
}

type Bande = RenderInput<'AbovePrompt'>
const dessiner = async ($: EngineInterface, e: Bande, next: (e: Bande) => Promise<RenderElement>) => {
  {
    if (e.props.hasSurvey) return next(e)
    // Après un /clear, $.state repart vide et session.start ne revient pas : on relit l'usage.
    const m = (await read($, mesure)) ?? (await mesurer($))

    const t = await read($, tests)
    const estReplie = await read($, replie)
    const els = $.ui.resolve(e)
    const { Box, Text, Button } = els
    const terminal = e.surface === 'terminal'
    const Svg = 'Svg' in els ? els.Svg : null

    const etat =
      t === null ? (
        <Text dimColor>Tests pas encore lancés</Text>
      ) : t.echecs === 0 ? (
        <Text color="green">{t.total} tests réussis</Text>
      ) : (
        <Text>
          <Text color="red" bold>{t.echecs} échec{t.echecs > 1 ? 's' : ''}</Text>
          <Text dimColor> sur {t.total} tests</Text>
        </Text>
      )
    const icone = Svg && t !== null ? <Svg source={t.echecs === 0 ? OK : KO} alt="" width={16} height={16} /> : null

    const chiffres = (
      [
        [m.context, 'contexte'],
        [m.context !== null && m.seuil ? (m.tokens / m.seuil) * 100 : null, 'autocompact'],
        [m.h5, '5 heures'],
        [m.j7, 'semaine'],
      ] as const
    ).flatMap(([p, lbl]) =>
      p === null
        ? []
        : [
            <Box key={lbl} columnGap={1} alignItems="center">
              {Svg && !terminal ? <Svg source={anneau(p)} alt="" width={20} height={20} /> : null}
              <Text>
                <Text color={couleur(p)} bold>{Math.round(p)}%</Text> {lbl}
              </Text>
            </Box>,
          ],
    )

    return (
      <Box columnGap={2} alignItems="center">
        {Svg && !terminal ? <Svg source={MASCOTTE} alt="Mascotte" width={56} height={40} /> : null}
        <Button
          key="replier"
          label={estReplie ? '▸' : '▾'}
          onPress={() => update($, replie, v => !v)}
        />
        <Box flexDirection="column">
          <Box columnGap={1} alignItems="center">
            <Text bold>Utilisation</Text>
            {terminal ? null : icone}
            {etat}
          </Box>
          {estReplie ? null : <Box columnGap={3} flexWrap="wrap">{chiffres}</Box>}
        </Box>
      </Box>
    )
  }
}
