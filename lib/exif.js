/**
 * EW,R HASAN - WebP & Sticker EXIF Metadata Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const fs = require('fs')
const { tmpdir } = require("os")
const Crypto = require("crypto")
const ff = require('fluent-ffmpeg')
const webp = require("node-webpmux")
const path = require("path")
const config = require("../config")

function getPackId() {
    return config.TG_GROUP_LINK || 'https://t.me/+YofJ2wovWg80NTE9'
}

function getDefaultPackname(metadata = {}) {
    return metadata.packname || config.BOT_NAME || 'EW,R HASAN'
}

function getDefaultAuthor(metadata = {}) {
    return metadata.author || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0'
}

async function imageToWebp(media) {
    const tmpFileOut = path.join(tmpdir(), `${Crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.webp`)
    const tmpFileIn = path.join(tmpdir(), `${Crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.jpg`)

    fs.writeFileSync(tmpFileIn, media)

    await new Promise((resolve, reject) => {
        ff(tmpFileIn)
            .on("error", reject)
            .on("end", () => resolve(true))
            .addOutputOptions([
                "-vcodec",
                "libwebp",
                "-vf",
                "scale='min(320,iw)':min'(320,ih)':force_original_aspect_ratio=decrease,fps=15, pad=320:320:-1:-1:color=white@0.0, split [a][b]; [a] palettegen=reserve_transparent=on:transparency_color=ffffff [p]; [b][p] paletteuse"
            ])
            .toFormat("webp")
            .save(tmpFileOut)
    })

    const buff = fs.readFileSync(tmpFileOut)
    try { fs.unlinkSync(tmpFileOut) } catch {}
    try { fs.unlinkSync(tmpFileIn) } catch {}
    return buff
}

async function videoToWebp(media) {
    const tmpFileOut = path.join(tmpdir(), `${Crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.webp`)
    const tmpFileIn = path.join(tmpdir(), `${Crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.mp4`)

    fs.writeFileSync(tmpFileIn, media)

    await new Promise((resolve, reject) => {
        ff(tmpFileIn)
            .on("error", reject)
            .on("end", () => resolve(true))
            .addOutputOptions([
                "-vcodec",
                "libwebp",
                "-vf",
                "scale='min(320,iw)':min'(320,ih)':force_original_aspect_ratio=decrease,fps=15, pad=320:320:-1:-1:color=white@0.0, split [a][b]; [a] palettegen=reserve_transparent=on:transparency_color=ffffff [p]; [b][p] paletteuse",
                "-loop",
                "0",
                "-ss",
                "00:00:00",
                "-t",
                "00:00:05",
                "-preset",
                "default",
                "-an",
                "-vsync",
                "0"
            ])
            .toFormat("webp")
            .save(tmpFileOut)
    })

    const buff = fs.readFileSync(tmpFileOut)
    try { fs.unlinkSync(tmpFileOut) } catch {}
    try { fs.unlinkSync(tmpFileIn) } catch {}
    return buff
}

async function applyExif(wMedia, metadata = {}) {
    const tmpFileIn = path.join(tmpdir(), `${Crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.webp`)
    const tmpFileOut = path.join(tmpdir(), `${Crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.webp`)
    fs.writeFileSync(tmpFileIn, wMedia)

    const packname = getDefaultPackname(metadata)
    const author = getDefaultAuthor(metadata)

    const img = new webp.Image()
    const json = {
        "sticker-pack-id": getPackId(),
        "sticker-pack-name": packname,
        "sticker-pack-publisher": author,
        "emojis": metadata.categories ? metadata.categories : [""]
    }
    const exifAttr = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00])
    const jsonBuff = Buffer.from(JSON.stringify(json), "utf-8")
    const exif = Buffer.concat([exifAttr, jsonBuff])
    exif.writeUIntLE(jsonBuff.length, 14, 4)
    await img.load(tmpFileIn)
    try { fs.unlinkSync(tmpFileIn) } catch {}
    img.exif = exif
    await img.save(tmpFileOut)
    return tmpFileOut
}

async function writeExifImg(media, metadata = {}) {
    const wMedia = await imageToWebp(media)
    return applyExif(wMedia, metadata)
}

async function writeExifVid(media, metadata = {}) {
    const wMedia = await videoToWebp(media)
    return applyExif(wMedia, metadata)
}

async function writeExif(media, metadata = {}) {
    let wMedia = /webp/.test(media.mimetype)
        ? media.data
        : /image/.test(media.mimetype)
            ? await imageToWebp(media.data)
            : /video/.test(media.mimetype)
                ? await videoToWebp(media.data)
                : ""
    return applyExif(wMedia, metadata)
}

module.exports = { imageToWebp, videoToWebp, writeExifImg, writeExifVid, writeExif }
