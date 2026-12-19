// Neshious plugin: .currency 100 USD KES (open.er-api.com, free, no key)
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

const fmt = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })

bot(
  { pattern: '(?:currency|convert) ?(.*)', desc: 'Convert currency: .currency 100 USD KES', type: 'misc' },
  async (message, match) => {
    const parts = (match || '').trim().toUpperCase().split(/\s+/).filter(Boolean)
    const amount = parseFloat(parts[0])
    const from = /^[A-Z]{3}$/.test(parts[1] || '') ? parts[1] : 'USD'
    const to = /^[A-Z]{3}$/.test(parts[2] || '') ? parts[2] : 'KES'
    if (!Number.isFinite(amount) || amount <= 0)
      return await message.send('💱 Usage: *.currency 100 USD KES*\nCodes: KES, USD, EUR, GBP, NGN, TZS, UGX, ZAR…')
    const data = await getJson(`https://open.er-api.com/v6/latest/${from}`)
    const rate = data && data.rates ? data.rates[to] : null
    if (!rate) return await message.send(`❌ Could not convert ${from} → ${to}. Check the currency codes.`)
    return await message.send(
      `💱 *${fmt(amount)} ${from} = ${fmt(amount * rate)} ${to}*\nRate: 1 ${from} = ${fmt(rate)} ${to}`
    )
  }
)
