/**
 * EW,R HASAN - YouTube Video Downloader Command Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const yts = require('yt-search');
const config = require('../config');
const APIs = require('../lib/api');
const { fetchWhatsAppVideo } = require('../lib/waVideo');
const { channelInfo } = require('../lib/messageConfig');

let settings = {};
try {
  settings = require('../settings');
} catch {
  settings = {};
}

function getPrefix() {
  return global.prefix || config.PREFIX || '.';
}

function getBotName() {
  return global.botname || config.BOT_NAME || settings.botName || 'EW,R HASAN';
}

function getOwnerName() {
  return global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';
}

function isYouTubeUrl(text) {
  return /youtube\.com|youtu\.be/i.test(text);
}

function extractUrl(text) {
  const match = String(text || '').match(/https?:\/\/[^\s]+/i);
  return match ? match[0] : String(text || '').trim();
}

function formatInfo(video) {
  const views = Number(video.views || 0).toLocaleString('en-US');
  return `🎬 *${video.title}*\n⏱ Duration: ${video.timestamp || '—'}\n👀 Views: ${views}`;
}

async function resolveVideo(videoUrl) {
  const steps = [
    ['Primary', () => APIs.knightVideoDownload(videoUrl)],
    ['Secondary', () => APIs.princeVideoDownload(videoUrl)],
    ['Tertiary', () => APIs.hectorVideoDownload(videoUrl)],
    ['Backup-1', () => APIs.getEliteProTechVideoByUrl(videoUrl)],
    ['Backup-2', () => APIs.getYupraVideoByUrl(videoUrl)],
    ['Backup-3', () => APIs.getOkatsuVideoByUrl(videoUrl)],
  ];

  let lastError;
  for (const [name, run] of steps) {
    try {
      const result = await run();
      const download = result.download || result.dl_url || result.dl;
      if (!download || !/^https?:\/\//i.test(download)) throw new Error('No download URL');
      console.log(`[${getBotName()} - video] OK via ${name}`);
      return { title: result.title || 'Video', download, sourceUrl: result.sourceUrl || videoUrl };
    } catch (err) {
      lastError = err;
      console.log(`[${getBotName()} - video] ${name} failed:`, err?.message || err);
    }
  }
  throw lastError || new Error('All download sources failed');
}

async function videoCommand(sock, chatId, message) {
  const botName = getBotName();
  const ownerName = getOwnerName();
  const tgLink = config.TG_GROUP_LINK || 'https://t.me/+YofJ2wovWg80NTE9';
  const p = getPrefix();

  try {
    const text =
      message.message?.conversation ||
      message.message?.extendedTextMessage?.text ||
      message.message?.imageMessage?.caption ||
      message.message?.videoMessage?.caption ||
      '';
    const query = text.replace(/^[.!/#]?(?:video|ytmp4|ytv|ytvid)\s*/i, '').trim();

    if (!query) {
      return sock.sendMessage(
        chatId,
        {
          text: `Usage: *${p}video <name or YouTube URL>*\n\n⚡ *${botName} • ${ownerName}*`,
          ...channelInfo,
        },
        { quoted: message }
      );
    }

    let preview;
    let videoUrl;

    if (isYouTubeUrl(query)) {
      videoUrl = extractUrl(query);
      const ytId = (videoUrl.match(/(?:youtu\.be\/|v=|shorts\/)([a-zA-Z0-9_-]{11})/) || [])[1];
      preview = {
        title: 'YouTube Video',
        thumbnail: ytId ? `https://i.ytimg.com/vi/${ytId}/sddefault.jpg` : null,
      };
    } else {
      const search = await yts(query);
      preview = search?.videos?.[0];
      if (!preview) {
        return sock.sendMessage(
          chatId,
          { text: `❌ No results found.\n\n⚡ *${botName} • ${ownerName}*`, ...channelInfo },
          { quoted: message }
        );
      }
      videoUrl = preview.url;
    }

    if (preview.thumbnail) {
      try {
        await sock.sendMessage(
          chatId,
          {
            image: { url: preview.thumbnail },
            caption: `${formatInfo(preview)}\n\nDownloading...\n\n⚡ *${botName} • ${ownerName}*`,
            ...channelInfo,
          },
          { quoted: message }
        );
      } catch {
        await sock.sendMessage(
          chatId,
          {
            text: `${formatInfo(preview)}\n\nDownloading...\n\n⚡ *${botName} • ${ownerName}*`,
            ...channelInfo,
          },
          { quoted: message }
        );
      }
    }

    const dl = await resolveVideo(videoUrl);
    const video = await fetchWhatsAppVideo(dl.download);
    const title = dl.title || preview.title || 'Video';
    const fileName = `${title.replace(/[^\w\s-]/g, '').trim() || 'video'}.mp4`;

    await sock.sendMessage(
      chatId,
      {
        video,
        mimetype: 'video/mp4',
        fileName,
        caption: `*${title}*\n\n> *_Downloaded by ${botName} • ${ownerName}_*\n> *TG Pair:* ${tgLink}`,
        ...channelInfo,
      },
      { quoted: message }
    );
  } catch (err) {
    console.error(`[${botName} - video]`, err?.message || err);
    await sock.sendMessage(
      chatId,
      {
        text: `❌ Download failed: ${err?.message || 'Unknown error'}\n\n⚡ *${botName} • ${ownerName}*`,
        ...channelInfo,
      },
      { quoted: message }
    );
  }
}

module.exports = videoCommand;
