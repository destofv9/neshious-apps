// Neshious plugin: .bible John 3:16 / .bible random (bible-api.com, free, no key)
const { bot } = require('../lib/')
const https = require('https')

function getJson(url) {
  return new Promise((resolve) => {
    const req = https.get(url, { headers: { 'User-Agent': 'NeshiousBot/1.0' } }, (res) => {
      let data = ''
      res.on('data', (c) => { if (data.length < 300000) data += c })
      res.on('end', () => { try { resolve(JSON.parse(data)) } catch { resolve(null) } })
    })
    req.setTimeout(15000, () => { req.destroy(); resolve(null) })
    req.on('error', () => resolve(null))
  })
}

bot(
  { pattern: 'bible ?(.*)', desc: 'Bible verse: .bible John 3:16 or .bible random', type: 'misc' },
  async (message, match) => {
    const query = (match || '').trim().slice(0, 60)
    if (!query || query.toLowerCase() === 'random') {
      const data = await getJson('https://bible-api.com/data/web/random')
      const v = data && data.random_verse
      if (!v) return await message.send('❌ Could not fetch a verse right now. Try again.')
      return await message.send(`📖 *${v.book} ${v.chapter}:${v.verse}*\n\n${v.text.trim()}`)
    }
    const data = await getJson(`https://bible-api.com/${encodeURIComponent(query)}`)
    if (!data || !data.text) return await message.send(`❌ Verse not found: "${query}". Example: .bible John 3:16`)
    let text = `📖 *${data.reference}*\n\n${data.text.trim()}`
    if (text.length > 3000) text = text.slice(0, 3000) + '…'
    return await message.send(text)
  }
)
