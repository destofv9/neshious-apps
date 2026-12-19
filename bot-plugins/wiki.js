// Neshious plugin: .wiki <topic> (Wikipedia REST summary, free, no key)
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
  { pattern: 'wiki ?(.*)', desc: 'Wikipedia summary: .wiki Nairobi', type: 'search' },
  async (message, match) => {
    const topic = (match || '').trim().slice(0, 100)
    if (!topic) return await message.send('🌍 Usage: *.wiki <topic>*\nExample: .wiki Nairobi')
    const data = await getJson(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic.replace(/\s+/g, '_'))}`
    )
    if (!data || !data.extract) return await message.send(`❌ No Wikipedia page found for "${topic}".`)
    let text = `🌍 *${data.title}*\n\n${data.extract}`
    const url = data.content_urls && data.content_urls.desktop && data.content_urls.desktop.page
    if (url) text += `\n\n🔗 ${url}`
    return await message.send(text.slice(0, 3000))
  }
)
