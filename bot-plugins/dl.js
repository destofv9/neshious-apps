// Neshious plugin: .dl <link> — one command for every download link.
// TikTok / Instagram / Facebook / Twitter already have built-in Levanter
// downloaders, so .dl detects the platform and replies with the exact
// ready-to-send built-in command (it never shadows them). Telegram uses
// the companion telegram.js plugin (.telegram / .tgdl).
const { bot } = require('../lib/')

const ROUTES = [
  {
    name: 'TikTok',
    test: /(?:^|\.)tiktok\.com\//i,
    command: (url) => `.tiktok ${url}`,
  },
  {
    name: 'Instagram',
    test: /(?:^|\.)instagram\.com\//i,
    command: (url) => `.insta ${url}`,
  },
  {
    name: 'Facebook',
    test: /(?:^|\.)(?:facebook\.com|fb\.watch|fb\.com)\//i,
    command: (url) => `.fb ${url}`,
  },
  {
    name: 'Twitter/X',
    test: /(?:^|\.)(?:twitter\.com|x\.com)\//i,
    command: (url) => `.twitter ${url}`,
  },
  {
    name: 'Telegram',
    test: /(?:^|\.)t(?:elegram)?\.me\//i,
    command: (url) => `.telegram ${url}`,
  },
]

function extractUrl(text) {
  const m = String(text || '').slice(0, 500).match(/https?:\/\/[^\s]+/i)
  if (m) return m[0].replace(/[)\]}>.,]+$/, '')
  // Bare domain links from share sheets, e.g. vm.tiktok.com/abc or t.me/chan/1
  const bare = String(text || '')
    .slice(0, 500)
    .match(/(?:[\w-]+\.)+(?:com|me|watch)\/[^\s]+/i)
  return bare ? `https://${bare[0].replace(/[)\]}>.,]+$/, '')}` : null
}

function routeFor(url) {
  if (!url) return null
  let host
  try {
    host = new URL(url).hostname
  } catch {
    return null
  }
  return ROUTES.find((r) => r.test.test(`${host}/`)) || null
}

bot(
  { pattern: 'dl ?(.*)', desc: 'Download any link: .dl <tiktok/insta/fb/twitter/telegram link>', type: 'download' },
  async (message, match) => {
    const input = (match || message.reply_message?.text || '').trim()
    const url = extractUrl(input)
    if (!url)
      return await message.send(
        '📥 Usage: *.dl <link>*\nWorks with TikTok, Instagram, Facebook, Twitter/X and Telegram links.\nExample: .dl https://t.me/channelname/123'
      )
    const route = routeFor(url)
    if (!route)
      return await message.send(
        '❌ I do not recognise that site.\nSupported: TikTok, Instagram, Facebook, Twitter/X, Telegram.'
      )
    return await message.send(
      `📥 *${route.name}* link detected. Send this command:\n\n${route.command(url)}`
    )
  }
)
