// Neshious plugin: .football [epl|laliga|ucl|seriea|bundesliga] (ESPN public scoreboard, no key)
const { bot } = require('../lib/')
const https = require('https')

function getJson(url) {
  return new Promise((resolve) => {
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', Accept: 'application/json' } }, (res) => {
      let data = ''
      res.on('data', (c) => { if (data.length < 4000000) data += c })
      res.on('end', () => { try { resolve(JSON.parse(data)) } catch { resolve(null) } })
    })
    req.setTimeout(15000, () => { req.destroy(); resolve(null) })
    req.on('error', () => resolve(null))
  })
}

const LEAGUES = {
  epl: ['eng.1', 'Premier League'],
  laliga: ['esp.1', 'La Liga'],
  ucl: ['uefa.champions', 'Champions League'],
  seriea: ['ita.1', 'Serie A'],
  bundesliga: ['ger.1', 'Bundesliga'],
  ligue1: ['fra.1', 'Ligue 1'],
}

bot(
  { pattern: '(?:football|scores) ?(.*)', desc: 'Football scores: .football epl', type: 'search' },
  async (message, match) => {
    const key = (match || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'epl'
    const league = LEAGUES[key]
    if (!league)
      return await message.send('⚽ Usage: *.football epl* (also laliga, ucl, seriea, bundesliga, ligue1)')
    const data = await getJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league[0]}/scoreboard`)
    const events = data && Array.isArray(data.events) ? data.events : []
    if (!events.length) return await message.send(`⚽ No ${league[1]} matches on the board right now.`)
    let text = `⚽ *${league[1]}*\n`
    for (const ev of events.slice(0, 12)) {
      const comp = (ev.competitions || [])[0] || {}
      const teams = comp.competitors || []
      const home = teams.find((t) => t.homeAway === 'home') || teams[0] || {}
      const away = teams.find((t) => t.homeAway === 'away') || teams[1] || {}
      const status = (ev.status && ev.status.type && (ev.status.type.shortDetail || ev.status.type.detail)) || ''
      const name = (t) => (t.team && (t.team.shortDisplayName || t.team.displayName)) || '?'
      text += `\n${name(home)} ${home.score ?? '-'} - ${away.score ?? '-'} ${name(away)}  _${status}_`
    }
    return await message.send(text.slice(0, 3000))
  }
)
