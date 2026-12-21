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
const CUPS = { epl: [[4482,'FA Cup'],[4570,'EFL Cup']], laliga: [[4483,'Copa del Rey']], seriea: [[4506,'Coppa Italia']], bundesliga: [[4485,'DFB-Pokal']], ligue1: [[4484,'Coupe de France']], eredivisie: [[4902,'KNVB Cup']], portugal: [[4510,'Taca de Portugal']], ucl: [[4481,'Europa League']] }
const USAGE = '⚽ Usage:\n*.football epl* — live, results, next fixtures + cups\n*.football epl results* — recent results\n*.football epl fixtures* — upcoming matches\n*.football epl table* — league table\n*.football epl scorers* / *.football epl assists*\nLeagues: epl, laliga, ucl, seriea, bundesliga, ligue1, eredivisie, portugal'

const eatDay = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', weekday: 'short', day: 'numeric', month: 'short' }).format(d)
const eatTime = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
const yyyymmdd = (d) => d.toISOString().slice(0, 10).replace(/-/g, '')

async function fetchDays(code, offsets) {
  const days = offsets.map((o) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + o); return d })
  const first = await getJsonOnce(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${yyyymmdd(days[0])}`,0)
  if (!first) return []
  const boards = [first, ...await Promise.all(days.slice(1).map((d) =>
    getJsonOnce(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${yyyymmdd(d)}`,0)))]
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

const seasonStr=()=>{const n=new Date();const y=n.getUTCMonth()>=6?n.getUTCFullYear():n.getUTCFullYear()-1;return `${y}-${y+1}`}
async function tsdb(ep){const d=await getJsonOnce(`https://www.thesportsdb.com/api/v1/json/123/${ep}`,0);return (d&&d.events)||[]}
function tsdbLine(e){
 const when=new Date((e.strTimestamp||`${e.dateEvent}T${e.strTime||'00:00:00'}`)+'Z')
 const home=e.strHomeTeam||'?',away=e.strAwayTeam||'?'
 if(e.intHomeScore!=null&&e.intAwayScore!=null) return `${home} ${e.intHomeScore} - ${e.intAwayScore} ${away}  _${e.strStatus&&e.strStatus!=='FT'?e.strStatus:'FT'} · ${eatDay(when)}_`
 return `${home} vs ${away} — ${eatDay(when)} ${eatTime(when)} EAT`
}
async function tsdbRoundEvents(id){
 const [next,past]=await Promise.all([tsdb(`eventsnextleague.php?id=${id}`),tsdb(`eventspastleague.php?id=${id}`)])
 const round=Number((next[0]&&next[0].intRound)||(past[0]&&past[0].intRound))
 let events=[...past,...next]
 if(Number.isFinite(round)&&round>0){
  for(const ev of await Promise.all([round-1,round,round+1].filter(r=>r>=1).map(r=>tsdb(`eventsround.php?id=${id}&r=${r}&s=${seasonStr()}`))))events.push(...ev)
 }
 const seen=new Set();return events.filter(e=>{const k=e.idEvent||e.strEvent+e.dateEvent;if(seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>new Date(a.strTimestamp||a.dateEvent)-new Date(b.strTimestamp||b.dateEvent))
}
function tsdbSection(title,events,cap){if(!events.length)return '';let t=`\n\n*${title}*`;for(const e of events.slice(0,cap))t+=`\n${tsdbLine(e)}`;if(events.length>cap)t+=`\n_+${events.length-cap} more_`;return t}
const isDone=e=>e.intHomeScore!=null&&e.intAwayScore!=null
async function cupText(key,mode){
 let t=''
 for(const [id,name] of CUPS[key]||[]){
  const [next,past]=await Promise.all([tsdb(`eventsnextleague.php?id=${id}`),tsdb(`eventspastleague.php?id=${id}`)])
  if(mode!=='results'&&next.length)t+=`\n🏆 *${name} next:* ${tsdbLine(next[0])}`
  if(mode!=='fixtures'&&past.length)t+=`\n🏆 *${name} last:* ${tsdbLine(past[0])}`
 }
 return t?'\n'+t:''
}
async function tsdbOverview(league,key){
 const events=await tsdbRoundEvents(league[2]);const today=new Date().toISOString().slice(0,10)
 const todays=await tsdb(`eventsday.php?d=${today}&l=${league[2]}`)
 const done=events.filter(isDone).slice(-10);const next=events.filter(e=>!isDone(e)).slice(0,10)
 let text=`⚽ *${league[1]}*`
 text+=tsdbSection('📅 Today',todays,10);text+=tsdbSection('✅ Results',done,10);text+=tsdbSection('📅 Next fixtures',next,10)
 text+=await cupText(key,'overview')
 return (done.length||next.length||todays.length)?capText(text):null
}
async function leaders(league,mode){
 const cat=mode==='scorers'?'goalsLeaders':'assistsLeaders'
 for(const host of ['site.api.espn.com','site.web.api.espn.com']){
  const d=await getJsonOnce(`https://${host}/apis/site/v2/sports/soccer/${league[0]}/statistics?region=us&lang=en&contentorigin=espn`,0)
  const c=d&&(d.stats||[]).find(x=>x.name===cat)
  if(c&&(c.leaders||[]).length){
   let t=`⚽ *${league[1]} top ${mode==='scorers'?'scorers':'assists'}*`
   c.leaders.slice(0,10).forEach((l,i)=>{t+=`\n${i+1}. ${(l.athlete&&l.athlete.displayName)||'?'} — *${l.value}* _(${l.displayValue||''})_`})
   return capText(t)
  }
 }
 return `⚽ ${league[1]} ${mode} unavailable right now. Try again.`
}

async function overview(league,key) {
  const events = await fetchDays(league[0], [-1, 0, 1, 2, 3])
  const state = (ev) => ev.status && ev.status.type && ev.status.type.state
  const live = events.filter((ev) => state(ev) === 'in')
  const done = events.filter((ev) => state(ev) === 'post').slice(-10)
  const next = events.filter((ev) => state(ev) === 'pre').slice(0, 10)
  if (!live.length && !done.length && !next.length)
    return (await tsdbOverview(league,key))||`⚽ No ${league[1]} matches found around today. Try *.football ${key} table*`
  let text = `⚽ *${league[1]}*`
  text += section('🔴 LIVE now', live, false, 10)
  text += section('✅ Results', done, true, 10)
  text += section('📅 Next fixtures', next, true, 10)
  text += await cupText(key,'overview')
  return capText(text)
}

async function results(league,key) {
  const events = await fetchDays(league[0], [-14,-13,-12,-11,-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,0])
  const done = events.filter((ev) => ev.status && ev.status.type && ev.status.type.state === 'post')
  if (!done.length) { const ev=(await tsdbRoundEvents(league[2])).filter(isDone).slice(-20); if(!ev.length) return `⚽ No ${league[1]} results found.`; return capText(`⚽ *${league[1]} — recent results*`+tsdbSection('✅ Played',ev,20)+await cupText(key,'results')) }
  return capText(`⚽ *${league[1]} — recent results*` + section('✅ Played', done.slice(-20), true, 20) + await cupText(key,'results'))
}

async function fixtures(league,key) {
  const events = await fetchDays(league[0], [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14])
  const next = events.filter((ev) => ev.status && ev.status.type && ev.status.type.state === 'pre')
  if (!next.length) { const ev=(await tsdbRoundEvents(league[2])).filter(e=>!isDone(e)).slice(0,20); if(!ev.length) return `⚽ No ${league[1]} fixtures found.`; return capText(`⚽ *${league[1]} — next fixtures (EAT)*`+tsdbSection('📅 Upcoming',ev,20)+await cupText(key,'fixtures')) }
  return capText(`⚽ *${league[1]} — next fixtures (EAT)*` + section('📅 Upcoming', next.slice(0, 20), true, 20) + await cupText(key,'fixtures'))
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
  const raw=(match||'').trim().toLowerCase()
  const parts=raw.replace(/[^a-z0-9 ]/g,'').split(/\s+/).filter(Boolean)
  let key=null;let mode=forceMode||'overview'
  if(/scorer|topscorer|goals/.test(raw.replace(/ /g,'')))mode='scorers'
  else if(/assist/.test(raw))mode='assists'
  else if(/nextfixture|upcoming|fixture/.test(raw.replace(/ /g,'')))mode='fixtures'
  else if(/recentresult|result|played|previous/.test(raw.replace(/ /g,'')))mode='results'
  else if(/table|standing/.test(raw))mode='table'
  for(const p of parts){if(LEAGUES[p])key=p;else if(ALIASES[p])key=ALIASES[p]}
  const known=['results','result','played','scores','fixtures','fixture','upcoming','next','nextfixtures','recent','table','standings','standing','live','ongoing','now','scorers','scorer','topscorers','assists','assist','top','goals','previous']
  return {league:LEAGUES[key||'epl'],key:key||'epl',mode,valid:!parts.length||!!key||parts.every(p=>known.includes(p))}
}

async function handle(message, match, forceMode) {
  const { league, key, mode, valid } = parse(match, forceMode)
  if (!valid) return await message.send(USAGE)
  try {
    const text = mode === 'table' ? await table(league)
      : mode === 'results' ? await results(league,key)
      : mode === 'fixtures' ? await fixtures(league,key)
      : (mode==='scorers'||mode==='assists') ? await leaders(league,mode)
      : await overview(league,key)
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
