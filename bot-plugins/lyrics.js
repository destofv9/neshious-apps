// Neshious plugin: .lyrics <song, artist or lyrics words> (LRCLIB, free, no key)
const { bot } = require('../lib/')
const https = require('https')

function getJson(url) {
  return new Promise((resolve) => {
    const req = https.get(url, { headers: { 'User-Agent': 'NeshiousBot/1.0' } }, (res) => {
      let data = ''
      res.on('data', (c) => { if (data.length < 500000) data += c })
      res.on('end', () => { try { resolve(JSON.parse(data)) } catch { resolve(null) } })
    })
    req.setTimeout(15000, () => { req.destroy(); resolve(null) })
    req.on('error', () => resolve(null))
  })
}

bot(
  { pattern: 'lyrics ?(.*)', desc: 'Search song lyrics: .lyrics essence wizkid', type: 'search' },
  async (message, match) => {
    const query = (match || '').trim().slice(0, 120)
    if (!query) return await message.send('🎵 Usage: *.lyrics <song / artist / lyrics words>*\nExample: .lyrics essence wizkid')
    const results = await getJson(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`)
    const hit = Array.isArray(results) ? results.find((r) => r.plainLyrics) : null
    if (!hit) return await message.send(`❌ No lyrics found for "${query}". Try the song title + artist.`)
    let text = `🎵 *${hit.trackName || hit.name}* — ${hit.artistName}\n\n${hit.plainLyrics.trim()}`
    if (text.length > 3500) text = text.slice(0, 3500) + '\n\n…(trimmed)'
    return await message.send(text)
  }
)
