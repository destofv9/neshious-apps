// Neshious plugin: .crypto btc / .crypto top (CoinGecko free API, no key)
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

const COINS = {
  btc: 'bitcoin', eth: 'ethereum', sol: 'solana', xrp: 'ripple', doge: 'dogecoin',
  ada: 'cardano', bnb: 'binancecoin', usdt: 'tether', ton: 'the-open-network', trx: 'tron',
}
const fmt = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: n < 1 ? 6 : 2 })

bot(
  { pattern: 'crypto ?(.*)', desc: 'Crypto prices: .crypto btc or .crypto top', type: 'search' },
  async (message, match) => {
    const query = (match || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '') || 'top'
    if (query === 'top') {
      const ids = Object.values(COINS).slice(0, 6).join(',')
      const data = await getJson(
        `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd,kes&include_24hr_change=true`
      )
      if (!data || data.status) return await message.send('❌ Crypto prices unavailable right now (rate limit?). Try again in a minute.')
      let text = '🪙 *Top crypto*\n'
      for (const [sym, id] of Object.entries(COINS).slice(0, 6)) {
        const c = data[id]
        if (!c) continue
        const ch = c.usd_24h_change
        text += `\n*${sym.toUpperCase()}* $${fmt(c.usd)} (KSh ${fmt(c.kes)}) ${ch >= 0 ? '📈' : '📉'} ${ch.toFixed(2)}%`
      }
      return await message.send(text)
    }
    const id = COINS[query] || query
    const data = await getJson(
      `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=usd,kes&include_24hr_change=true&include_market_cap=true`
    )
    const c = data && data[id]
    if (!c) return await message.send(`❌ Coin not found: "${query}". Try .crypto btc or .crypto top`)
    return await message.send(
      `🪙 *${query.toUpperCase()}*\n💵 $${fmt(c.usd)}\n🇰🇪 KSh ${fmt(c.kes)}\n${c.usd_24h_change >= 0 ? '📈' : '📉'} 24h: ${c.usd_24h_change.toFixed(2)}%`
    )
  }
)
