// Neshious plugin: .telegram <t.me post link> | .tgdl <t.me post link>
// Downloads the video from a PUBLIC Telegram channel/group post via its
// public embed page (t.me/<channel>/<id>?embed=1). No key, no login.
// Private channels (/c/ links) and posts Telegram hides from web preview
// cannot be fetched — the user gets a friendly explanation instead.
const { bot } = require('../lib/')
const https = require('https')

const MAX_BYTES = 16 * 1024 * 1024 // WhatsApp video limit ~16MB
const UA =
  'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36'

function fetchText(url, redirects) {
  return new Promise((resolve) => {
    let req
    try {
      req = https.get(url, { headers: { 'User-Agent': UA, Accept: 'text/html' } }, (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume()
          if ((redirects || 0) >= 3) return resolve(null)
          let next
          try {
            next = new URL(res.headers.location, url)
          } catch {
            return resolve(null)
          }
          if (next.protocol !== 'https:' || !/(^|\.)t\.me$/.test(next.hostname))
            return resolve(null)
          return resolve(fetchText(next.toString(), (redirects || 0) + 1))
        }
        if (res.statusCode !== 200) {
          res.resume()
          return resolve(null)
        }
        let data = ''
        res.on('data', (c) => {
          if (data.length < 1000000) data += c
        })
        res.on('end', () => resolve(data))
      })
    } catch {
      return resolve(null)
    }
    req.setTimeout(15000, () => {
      req.destroy()
      resolve(null)
    })
    req.on('error', () => resolve(null))
  })
}

// Returns size in bytes from a HEAD request, or null if unknown.
function headSize(url) {
  return new Promise((resolve) => {
    let u
    try {
      u = new URL(url)
    } catch {
      return resolve(null)
    }
    const req = https.request(
      u,
      { method: 'HEAD', headers: { 'User-Agent': UA } },
      (res) => {
        res.resume()
        const n = parseInt(res.headers['content-length'] || '', 10)
        resolve(Number.isFinite(n) && n > 0 ? n : null)
      }
    )
    req.setTimeout(10000, () => {
      req.destroy()
      resolve(null)
    })
    req.on('error', () => resolve(null))
    req.end()
  })
}

// Parse a Telegram post link. Returns { channel, id } | { private: true } | null
function parsePostLink(text) {
  const input = String(text || '').slice(0, 500)
  if (/t(?:elegram)?\.me\/(?:c\/|joinchat\/|\+)/i.test(input)) return { private: true }
  const m = input.match(
    /(?:https?:\/\/)?(?:www\.)?t(?:elegram)?\.me\/(?:s\/)?([A-Za-z][A-Za-z0-9_]{3,31})\/(\d{1,12})(?:[/?#\s]|$)/i
  )
  if (!m) return null
  return { channel: m[1], id: m[2] }
}

function decodeHtml(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

// Extract the direct video URL from an embed page, or null.
function extractVideoUrl(html) {
  if (!html) return null
  const patterns = [
    /<video[^>]*\ssrc="([^"]+)"/i,
    /<meta[^>]*property="og:video(?::secure_url)?"[^>]*content="([^"]+)"/i,
    /<meta[^>]*content="([^"]+)"[^>]*property="og:video(?::secure_url)?"/i,
  ]
  for (const re of patterns) {
    const m = html.match(re)
    if (!m) continue
    const url = decodeHtml(m[1]).trim()
    let u
    try {
      u = new URL(url)
    } catch {
      continue
    }
    // Only Telegram's own CDN hosts — never fetch arbitrary URLs from HTML.
    if (
      u.protocol === 'https:' &&
      /(^|\.)(telesco\.pe|telegram\.org|telegram\.me)$/.test(u.hostname)
    )
      return url
  }
  return null
}

async function handleTelegram(message, match) {
  const input = (match || message.reply_message?.text || '').trim()
  if (!input)
    return await message.send(
      '📥 Usage: *.telegram <t.me post link>*\nExample: .telegram https://t.me/channelname/123\nPublic channel/group posts only.'
    )
  const parsed = parsePostLink(input)
  if (parsed && parsed.private)
    return await message.send(
      '🔒 That is a *private* Telegram post — it can only be opened inside Telegram by members, so I cannot download it.'
    )
  if (!parsed)
    return await message.send(
      '❌ That does not look like a Telegram post link.\nSend it like: *.telegram https://t.me/channelname/123*'
    )

  const embedUrl = `https://t.me/${parsed.channel}/${parsed.id}?embed=1&mode=tme`
  const html = await fetchText(embedUrl, 0)
  if (!html)
    return await message.send(
      '❌ Could not open that Telegram post. Check the link is a public post and try again.'
    )
  const videoUrl = extractVideoUrl(html)
  if (!videoUrl)
    return await message.send(
      '❌ No downloadable video in that post. It may be a photo/text post, or Telegram hides this media from web preview — open it in the Telegram app and save it there.'
    )

  const size = await headSize(videoUrl)
  if (size && size > MAX_BYTES)
    return await message.send(
      `⚠️ That video is ${(size / 1048576).toFixed(1)}MB — too big for WhatsApp (16MB limit).\nDirect link (expires soon): ${videoUrl}`
    )

  try {
    return await message.sendFromUrl(videoUrl, { quoted: message.data })
  } catch {
    return await message.send(
      `❌ WhatsApp refused that video (too large or unsupported).\nDirect link (expires soon): ${videoUrl}`
    )
  }
}

bot(
  { pattern: 'telegram ?(.*)', desc: 'Download Telegram post video: .telegram <t.me link>', type: 'download' },
  handleTelegram
)
bot(
  { pattern: 'tgdl ?(.*)', desc: 'Download Telegram post video: .tgdl <t.me link>', type: 'download' },
  handleTelegram
)
