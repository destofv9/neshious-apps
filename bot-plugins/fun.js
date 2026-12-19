// Neshious plugin: .joke .fact .quote (JokeAPI safe-mode, uselessfacts, zenquotes — free, no key)
const { bot } = require('../lib/')
const https = require('https')

function getJson(url) {
  return new Promise((resolve) => {
    const req = https.get(url, { headers: { 'User-Agent': 'NeshiousBot/1.0' } }, (res) => {
      let data = ''
      res.on('data', (c) => { if (data.length < 200000) data += c })
      res.on('end', () => { try { resolve(JSON.parse(data)) } catch { resolve(null) } })
    })
    req.setTimeout(15000, () => { req.destroy(); resolve(null) })
    req.on('error', () => resolve(null))
  })
}

bot({ pattern: 'joke ?(.*)', desc: 'Random clean joke', type: 'fun' }, async (message) => {
  const data = await getJson('https://v2.jokeapi.dev/joke/Any?safe-mode')
  if (!data || data.error) return await message.send('❌ No joke right now, try again.')
  const text = data.type === 'twopart' ? `${data.setup}\n\n${data.delivery}` : data.joke
  return await message.send(`😂 ${text}`.slice(0, 1500))
})

bot({ pattern: 'fact ?(.*)', desc: 'Random interesting fact', type: 'fun' }, async (message) => {
  const data = await getJson('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en')
  if (!data || !data.text) return await message.send('❌ No fact right now, try again.')
  return await message.send(`🤯 *Did you know?*\n${data.text}`.slice(0, 1500))
})

bot({ pattern: 'quote ?(.*)', desc: 'Random inspirational quote', type: 'fun' }, async (message) => {
  const data = await getJson('https://zenquotes.io/api/random')
  const q = Array.isArray(data) ? data[0] : null
  if (!q || !q.q) return await message.send('❌ No quote right now, try again.')
  return await message.send(`💬 _"${q.q}"_\n— *${q.a}*`.slice(0, 1500))
})
