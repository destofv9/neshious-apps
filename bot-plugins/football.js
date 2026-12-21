// Neshious plugin: .football epl | .football epl results | .football epl fixtures | .football epl table | .table epl (ESPN public API, no key)
const { bot } = require('../lib/')
const https = require('https')

function getJsonOnce(url, redirects) {
  return new Promise((resolve) => {
    let req
    try {
      req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', Accept: 'application/json', 'Accept-Encoding': 'identity' } }, (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume()
          if ((redirects || 0) >= 3) return resolve(null)
          let next
          try { next = new URL(res.headers.location, url) } catch { return resolve(null) }
          if (next.protocol !== 'https:' || !/(^|\.)(espn\.com|thesportsdb\.com)$/.test(next.hostname)) return resolve(null)
          return resolve(getJsonOnce(next.toString(), (redirects || 0) + 1))
        }
        if (res.statusCode !== 200) { res.resume(); return resolve(null) }
        let data = ''
        res.on('data', (c) => { if (data.length < 4000000) data += c })
        res.on('end', () => { try { resolve(JSON.parse(data)) } catch { resolve(null) } })
        res.on('error', () => resolve(null))
      })
    } catch { return resolve(null) }
    req.setTimeout(15000, () => { req.destroy(); resolve(null) })
    req.on('error', () => resolve(null))
  })
}

// ESPN occasionally drops/blocks a single request from hosted IPs; retry.
async function getJson(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const data = await getJsonOnce(url, 0)
    if (data) return data
    if (attempt < 2) await new Promise((r) => setTimeout(r, 600 * (attempt + 1)))
  }
  return null
}

const LEAGUES = {
  epl: ['eng.1', 'Premier League', 4328],
  laliga: ['esp.1', 'La Liga', 4335],
  ucl: ['uefa.champions', 'Champions League', 4480],
  seriea: ['ita.1', 'Serie A', 4332],
  bundesliga: ['ger.1', 'Bundesliga', 4331],
  ligue1: ['fra.1', 'Ligue 1', 4334],
  eredivisie: ['ned.1', 'Eredivisie', 4337],
  portugal: ['por.1', 'Primeira Liga', 4344],
}
const ALIASES = { premierleague: 'epl', england: 'epl', spain: 'laliga', italy: 'seriea', germany: 'bundesliga', france: 'ligue1', championsleague: 'ucl', champions: 'ucl', holland: 'eredivisie', netherlands: 'eredivisie' }
const USAGE = '⚽ Usage:\n*.football epl* — live, results & next fixtures\n*.football epl results* — recent results\n*.football epl fixtures* — upcoming matches\n*.football epl table* — league table\nLeagues: epl, laliga, ucl, seriea, bundesliga, ligue1, eredivisie, portugal'

const eatDay = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', weekday: 'short', day: 'numeric', month: 'short' }).format(d)
const eatTime = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
const yyyymmdd = (d) => d.toISOString().slice(0, 10).replace(/-/g, '')

async function fetchDays(code, offsets) {
  const days = offsets.map((o) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + o); return d })
  const boards = await Promise.all(days.map((d) =>
    getJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${yyyymmdd(d)}`)))
  const seen = new Set(); const events = []
  for (const b of boards) for (const ev of (b && b.events) || []) {
    if (ev.id && seen.has(ev.id)) continue
    if (ev.id) seen.add(ev.id)
    events.push(ev)
  }
  return events.sort((a, b) => new Date(a.date) - new Date(b.date))
}

function matchLine(ev, showDay) {
  const comp = (ev.competitions || [])[0] || {}
  const teams = comp.competitors || []
  const home = teams.find((t) => t.homeAway === 'home') || teams[0] || {}
  const away = teams.find((t) => t.homeAway === 'away') || teams[1] || {}
  const name = (t) => (t.team && (t.team.shortDisplayName || t.team.displayName)) || '?'
  const type = (ev.status && ev.status.type) || {}
  const when = new Date(ev.date)
  if (type.state === 'pre') return `${name(home)} vs ${name(away)} — ${showDay ? eatDay(when) + ' ' : ''}${eatTime(when)} EAT`
  const score = `${name(home)} ${home.score ?? '-'} - ${away.score ?? '-'} ${name(away)}`
  if (type.state === 'in') return `🔴 ${score}  _${type.shortDetail || 'LIVE'}_`
  return `${score}  _${type.shortDetail || 'FT'}${showDay ? ' · ' + eatDay(when) : ''}_`
}

function section(title, events, showDay, cap) {
  if (!events.length) return ''
  let text = `\n\n*${title}*`
  for (const ev of events.slice(0, cap)) text += `\n${matchLine(ev, showDay)}`
  if (events.length > cap) text += `\n_+${events.length - cap} more_`
  return text
}

function capText(text) {
  if (text.length <= 3500) return text
  const lines = text.slice(0, 3450).split('\n')
  lines.pop()
  return lines.join('\n') + '\n_…more matches not shown_'
}

async function overview(league) {
  const events = await fetchDays(league[0], [-1, 0, 1, 2, 3])
  const state = (ev) => ev.status && ev.status.type && ev.status.type.state
  const live = events.filter((ev) => state(ev) === 'in')
  const done = events.filter((ev) => state(ev) === 'post').slice(-10)
  const next = events.filter((ev) => state(ev) === 'pre').slice(0, 10)
  if (!live.length && !done.length && !next.length)
    return `⚽ No ${league[1]} matches found around today. Try *.football ${Object.keys(LEAGUES).find((k) => LEAGUES[k] === league)} table*`
  let text = `⚽ *${league[1]}*`
  text += section('🔴 LIVE now', live, false, 10)
  text += section('✅ Results', done, true, 10)
  text += section('📅 Next fixtures', next, true, 10)
  return capText(text)
}

async function results(league) {
  const events = await fetchDays(league[0], [-14,-13,-12,-11,-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,0])
  const done = events.filter((ev) => ev.status && ev.status.type && ev.status.type.state === 'post')
  if (!done.length) return `⚽ No ${league[1]} results in the last 14 days.`
  return capText(`⚽ *${league[1]} — recent results*` + section('✅ Played', done.slice(-20), true, 20))
}

async function fixtures(league) {
  const events = await fetchDays(league[0], [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14])
  const next = events.filter((ev) => ev.status && ev.status.type && ev.status.type.state === 'pre')
  if (!next.length) return `⚽ No ${league[1]} fixtures in the next 14 days.`
  return capText(`⚽ *${league[1]} — next fixtures (EAT)*` + section('📅 Upcoming', next.slice(0, 20), true, 20))
}

async function table(league) {
  let data = await getJson(`https://site.api.espn.com/apis/v2/sports/soccer/${league[0]}/standings`)
  let child = data && (data.children || []).find((c) => c.standings && (c.standings.entries || []).length)
  if (!child) {
    data = await getJson(`https://site.web.api.espn.com/apis/v2/sports/soccer/${league[0]}/standings?region=us&lang=en&contentorigin=espn`)
    child = data && (data.children || []).find((c) => c.standings && (c.standings.entries || []).length)
  }
  const entries = child ? child.standings.entries : []
  if (!entries.length) return tableFallback(league)
  const stat = (e, n) => { const s = (e.stats || []).find((x) => x.name === n); return s ? s.displayValue : '-' }
  let text = `🏆 *${league[1]} table*\n_Pos Team P W-D-L GD Pts_`
  let lastZone = ''
  entries.forEach((e, i) => {
    const zone = (e.note && e.note.description) || ''
    if (zone && zone !== lastZone && i > 0) text += `\n_— ${zone} below —_`
    if (zone) lastZone = zone
    const team = (e.team && (e.team.shortDisplayName || e.team.displayName)) || '?'
    text += `\n${stat(e, 'rank') === '-' ? i + 1 : stat(e, 'rank')}. ${team} ${stat(e, 'gamesPlayed')} ${stat(e, 'wins')}-${stat(e, 'ties')}-${stat(e, 'losses')} ${stat(e, 'pointDifferential')} *${stat(e, 'points')}*`
  })
  return capText(text)
}

// TheSportsDB fallback (free test key) when ESPN standings is blocked from
// the host. Note: test key returns top 5 rows only — still beats unavailable.
async function tableFallback(league) {
  if (!league[2]) return `⚽ ${league[1]} table unavailable right now. Try again.`
  const now = new Date()
  const startYear = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1
  for (const y of [startYear, startYear - 1]) {
    const data = await getJson(`https://www.thesportsdb.com/api/v1/json/123/lookuptable.php?l=${league[2]}&s=${y}-${y + 1}`)
    const rows = (data && data.table) || []
    if (!rows.length) continue
    let text = `🏆 *${league[1]} table*${rows.length <= 5 ? ' _(top 5)_' : ''}\n_Pos Team P W-D-L GD Pts_`
    let lastZone = ''
    rows.forEach((r, i) => {
      const zone = r.strDescription || ''
      if (zone && zone !== lastZone && i > 0) text += `\n_— ${zone} below —_`
      if (zone) lastZone = zone
      const gd = Number(r.intGoalDifference)
      text += `\n${r.intRank || i + 1}. ${r.strTeam || '?'} ${r.intPlayed ?? '-'} ${r.intWin ?? '-'}-${r.intDraw ?? '-'}-${r.intLoss ?? '-'} ${Number.isFinite(gd) && gd > 0 ? '+' + gd : r.intGoalDifference ?? '-'} *${r.intPoints ?? '-'}*`
    })
    return capText(text)
  }
  return `⚽ ${league[1]} table unavailable right now. Try again.`
}

function parse(match, forceMode) {
  const parts = (match || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean)
  let key = null; let mode = forceMode || 'overview'
  for (const p of parts) {
    if (LEAGUES[p]) key = p
    else if (ALIASES[p]) key = ALIASES[p]
    else if (['results', 'result', 'played', 'scores'].includes(p)) mode = 'results'
    else if (['fixtures', 'fixture', 'upcoming', 'next'].includes(p)) mode = 'fixtures'
    else if (['table', 'standings', 'standing'].includes(p)) mode = 'table'
    else if (['live', 'ongoing', 'now'].includes(p)) mode = 'overview'
  }
  return { league: LEAGUES[key || 'epl'], mode, valid: !parts.length || !!key || parts.every((p) => ['results', 'fixtures', 'table', 'standings', 'live'].includes(p)) }
}

async function handle(message, match, forceMode) {
  const { league, mode, valid } = parse(match, forceMode)
  if (!valid) return await message.send(USAGE)
  try {
    const text = mode === 'table' ? await table(league)
      : mode === 'results' ? await results(league)
      : mode === 'fixtures' ? await fixtures(league)
      : await overview(league)
    return await message.send(text)
  } catch {
    return await message.send('⚽ Could not fetch football data right now. Try again in a minute.')
  }
}

bot(
  { pattern: '(?:football|scores) ?(.*)', desc: 'Football live/results/fixtures/table: .football epl table', type: 'search' },
  async (message, match) => handle(message, match)
)

bot(
  { pattern: 'table ?(.*)', desc: 'League table: .table epl', type: 'search' },
  async (message, match) => handle(message, match, 'table')
)
