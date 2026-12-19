// Neshious plugin: .define <word> (dictionaryapi.dev, free, no key)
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
  { pattern: 'define ?(.*)', desc: 'Dictionary meaning: .define serendipity', type: 'search' },
  async (message, match) => {
    const word = (match || '').trim().toLowerCase().replace(/[^a-z'-]/g, '').slice(0, 40)
    if (!word) return await message.send('📖 Usage: *.define <word>*\nExample: .define serendipity')
    const data = await getJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`)
    const entry = Array.isArray(data) ? data[0] : null
    if (!entry) return await message.send(`❌ No definition found for "${word}".`)
    const phonetic = entry.phonetic || (entry.phonetics || []).map((p) => p.text).find(Boolean) || ''
    let text = `📖 *${entry.word}* ${phonetic}\n`
    for (const meaning of (entry.meanings || []).slice(0, 3)) {
      text += `\n_${meaning.partOfSpeech}_\n`
      for (const def of (meaning.definitions || []).slice(0, 2)) {
        text += `• ${def.definition}\n`
        if (def.example) text += `  _"${def.example}"_\n`
      }
    }
    return await message.send(text.slice(0, 3000).trim())
  }
)
