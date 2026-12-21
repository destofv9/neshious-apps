// Neshious plugin: .ttdl <TikTok link> — separate TikTok downloader.
// Uses Levanter's own built-in tiktok extractor from ../lib/ (same engine as
// the built-in .tiktok command, no key/login), under a distinct command so
// it never shadows the built-in. Public posts only.
const { bot, tiktok } = require('../lib/')
const https = require('https')

const MAX_BYTES = 16 * 1024 * 1024 // WhatsApp video limit ~16MB
const HOSTS = ['tiktok.com']

function extractUrl(text) {
  const s = String(text || '').slice(0, 1000)
  const m = s.match(/https?:\/\/[^\s]+/i)
  if (m) return m[0].replace(/[)\]}>.,]+$/, '')
  const bare = s.match(/(?:[\w-]+\.)+(?:com|watch|be)\/[^\s]+/i)
  return bare ? 'https://' + bare[0].replace(/[)\]}>.,]+$/, '') : null
}

function validUrl(url) {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
    const host = u.hostname.toLowerCase()
    return HOSTS.some((h) => host === h || host.endsWith('.' + h))
  } catch { return false }
}

function headSize(url) {
  return new Promise((resolve) => {
    let req
    try {
      req = https.request(url, { method: 'HEAD', headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
        res.resume()
        const n = parseInt(res.headers['content-length'] || '', 10)
        resolve(Number.isFinite(n) && n > 0 ? n : null)
      })
    } catch { return resolve(null) }
    req.setTimeout(10000, () => { req.destroy(); resolve(null) })
    req.on('error', () => resolve(null))
    req.end()
  })
}

// Normalise extractor results: string | string[] | {url,quality}[]
function mediaUrls(result) {
  if (!result) return []
  if (typeof result === 'string') return [result]
  if (!Array.isArray(result)) return result.url ? [result.url] : []
  return result.map((e) => (typeof e === 'string' ? e : e && e.url)).filter(Boolean)
}

bot(
  { pattern: 'ttdl ?(.*)', desc: 'Download TikTok video: .ttdl <link>', type: 'download' },
  async (message, match) => {
    const input = (match || message.reply_message?.text || '').trim()
    const url = extractUrl(input)
    if (!url)
      return await message.send('📥 Usage: *.ttdl <TikTok link>*\nExample: .ttdl https://www.tiktok.com/@user/video/123')
    if (!validUrl(url))
      return await message.send('❌ That is not a TikTok link. Send a TikTok video link, or use *.dl <link>* for other sites.')

    let urls = []
    try {
      urls = mediaUrls(await tiktok(url))
    } catch { urls = [] }
    if (!urls.length)
      return await message.send('❌ Could not download that TikTok video — it may be private, removed, or TikTok blocked it. Try the built-in command:\n*.tiktok ' + url + '*')

    // Send best (first) result; note extra qualities/media if any.
    const target = urls[0]
    const size = await headSize(target)
    if (size && size > MAX_BYTES)
      return await message.send('⚠️ That video is ' + (size / 1048576).toFixed(1) + 'MB — too big for WhatsApp (16MB limit).\nDirect link (expires soon): ' + target)
    try {
      await message.sendFromUrl(target, { quoted: message.data })
      if (urls.length > 1)
        await message.send('ℹ️ ' + urls.length + ' versions found — sent the first. Built-in *.tiktok* lets you pick quality.')
    } catch {
      return await message.send('❌ WhatsApp refused that video (too large or unsupported). Try *.tiktok ' + url + '*')
    }
  }
)
