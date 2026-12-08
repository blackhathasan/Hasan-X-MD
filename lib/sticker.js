/**
 * EW,R HASAN - Sticker & WebP EXIF Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { spawn } = require('child_process')
const { fileTypeFromBuffer } = require('file-type')
const webp = require('node-webpmux')
const fetch = require('node-fetch')
const ffmpeg = require('fluent-ffmpeg')
const { writeExifImg } = require('./exif')
const { TelegraPh } = require('./uploader')
const config = require('../config')

const tmp = path.join(__dirname, '../tmp')
if (!fs.existsSync(tmp)) {
  fs.mkdirSync(tmp, { recursive: true })
}

function getDefaultPackname() {
  return config.BOT_NAME || 'EW,R HASAN'
}

function getDefaultAuthor() {
  return config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0'
}

/**
 * Image to Sticker
 * @param {Buffer} img Image Buffer
 * @param {String} url Image URL
 */
function sticker2(img, url) {
  return new Promise(async (resolve, reject) => {
    try {
      if (url) {
        let res = await fetch(url)
        if (res.status !== 200) throw new Error(await res.text())
        img = await res.buffer()
      }
      let inp = path.join(tmp, `${Date.now()}_${crypto.randomBytes(3).toString('hex')}.jpeg`)
      await fs.promises.writeFile(inp, img)
      let ff = spawn('ffmpeg', [
        '-y',
        '-i', inp,
        '-vf', 'scale=512:512:flags=lanczos:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1',
        '-f', 'png',
        '-'
      ])
      ff.on('error', reject)
      ff.on('close', async () => {
        try { await fs.promises.unlink(inp) } catch {}
      })
      let bufs = []
      const [_spawnprocess, ..._spawnargs] = [...(module.exports.support.gm ? ['gm'] : module.exports.magick ? ['magick'] : []), 'convert', 'png:-', 'webp:-']
      let im = spawn(_spawnprocess, _spawnargs)
      im.on('error', reject)
      im.stdout.on('data', chunk => bufs.push(chunk))
      ff.stdout.pipe(im.stdin)
      im.on('exit', (code) => {
        if (code === 0) resolve(Buffer.concat(bufs))
        else reject(new Error(`ImageMagick/GM exited with code ${code}`))
      })
    } catch (e) {
      reject(e)
    }
  })
}

/**
 * Image/Video to Sticker via XTeam WM API
 * @param {Buffer} img Image/Video Buffer
 * @param {String} url Image/Video URL
 * @param {String} packname EXIF Packname
 * @param {String} author EXIF Author
 */
async function sticker3(img, url, packname, author) {
  let mediaUrl = url
  if (!mediaUrl && img) {
    const tempFile = path.join(tmp, `up_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.jpg`)
    await fs.promises.writeFile(tempFile, img)
    try {
      mediaUrl = await TelegraPh(tempFile)
    } finally {
      try { await fs.promises.unlink(tempFile) } catch {}
    }
  }
  const finalPack = packname || getDefaultPackname()
  const finalAuthor = author || getDefaultAuthor()
  let res = await fetch('https://api.xteam.xyz/sticker/wm?' + new URLSearchParams(Object.entries({
    url: mediaUrl,
    packname: finalPack,
    author: finalAuthor
  })))
  return await res.buffer()
}

/**
 * Image to Sticker
 * @param {Buffer} img Image/Video Buffer
 * @param {String} url Image/Video URL
 */
async function sticker4(img, url) {
  if (url) {
    let res = await fetch(url)
    if (res.status !== 200) throw new Error(await res.text())
    img = await res.buffer()
  }
  return await ffmpeg(img, [
    '-vf', 'scale=512:512:flags=lanczos:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1'
  ], 'jpeg', 'webp')
}

async function sticker5(img, url, packname, author, categories = [''], extra = {}) {
  const { Sticker } = await import('wa-sticker-formatter')
  const stickerMetadata = {
    type: 'default',
    pack: packname || getDefaultPackname(),
    author: author || getDefaultAuthor(),
    categories,
    ...extra
  }
  return (new Sticker(img || url, stickerMetadata)).toBuffer()
}

/**
 * Convert using fluent-ffmpeg
 * @param {Buffer|string} img
 * @param {string} url
 */
function sticker6(img, url) {
  return new Promise(async (resolve, reject) => {
    try {
      if (url) {
        let res = await fetch(url)
        if (res.status !== 200) throw new Error(await res.text())
        img = await res.buffer()
      }
      const type = await fileTypeFromBuffer(img) || {
        mime: 'application/octet-stream',
        ext: 'bin'
      }
      if (type.ext === 'bin') return reject(img)
      const inp = path.join(tmp, `${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${type.ext}`)
      const out = `${inp}.webp`
      await fs.promises.writeFile(inp, img)
      let cmd = /video/i.test(type.mime) ? ffmpeg(inp).inputFormat(type.ext) : ffmpeg(inp).input(inp)
      cmd
        .on('error', async function (err) {
          console.error(err)
          try { await fs.promises.unlink(inp) } catch {}
          reject(err)
        })
        .on('end', async function () {
          try {
            const buf = await fs.promises.readFile(out)
            try { await fs.promises.unlink(inp) } catch {}
            try { await fs.promises.unlink(out) } catch {}
            resolve(buf)
          } catch (readErr) {
            reject(readErr)
          }
        })
        .addOutputOptions([
          `-vcodec`, `libwebp`, `-vf`,
          `scale='min(320,iw)':min'(320,ih)':force_original_aspect_ratio=decrease,fps=15, pad=320:320:-1:-1:color=white@0.0, split [a][b]; [a] palettegen=reserve_transparent=on:transparency_color=ffffff [p]; [b][p] paletteuse`
        ])
        .toFormat('webp')
        .save(out)
    } catch (e) {
      reject(e)
    }
  })
}

/**
 * Add WhatsApp JSON Exif Metadata
 * @param {Buffer} webpSticker
 * @param {String} packname
 * @param {String} author
 * @param {String[]} categories
 * @param {Object} extra
 */
async function addExif(webpSticker, packname, author, categories = [''], extra = {}) {
  const img = new webp.Image()
  const stickerPackId = crypto.randomBytes(32).toString('hex')
  const json = {
    'sticker-pack-id': stickerPackId,
    'sticker-pack-name': packname || getDefaultPackname(),
    'sticker-pack-publisher': author || getDefaultAuthor(),
    'emojis': categories,
    ...extra
  }
  let exifAttr = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00])
  let jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8')
  let exif = Buffer.concat([exifAttr, jsonBuffer])
  exif.writeUIntLE(jsonBuffer.length, 14, 4)
  await img.load(webpSticker)
  img.exif = exif
  return await img.save(null)
}

/**
 * Convert media to WebP and add metadata
 * @param {boolean} isImage
 * @param {String} url Image URL
 * @param {String} packname EXIF Packname
 * @param {String} author EXIF Author
 */
async function sticker(isImage, url, packname, author) {
  try {
    const response = await fetch(url)
    const buffer = await response.buffer()

    const stickerBuffer = await writeExifImg(buffer, {
      packname: packname || getDefaultPackname(),
      author: author || getDefaultAuthor()
    })

    return stickerBuffer
  } catch (error) {
    console.error('Error in sticker creation:', error)
    return null
  }
}

const support = {
  ffmpeg: true,
  ffprobe: true,
  ffmpegWebp: true,
  convert: true,
  magick: false,
  gm: false,
  find: false
}

module.exports = {
  sticker,
  sticker2,
  sticker3,
  sticker4,
  sticker5,
  sticker6,
  addExif,
  support
}
