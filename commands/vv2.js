/**
 * EW,R HASAN - View-Once to DM Command Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { channelInfo } = require('../lib/messageConfig');
const { buildComparableIds } = require('../lib/jidHelper');
const config = require('../config');

function normalizeUserJid(jid) {
  if (!jid) return '';
  const str = String(jid).trim();
  if (str.endsWith('@lid')) {
    return str.replace(/:\d+@lid$/, '@lid');
  }
  const num = str.split('@')[0].split(':')[0];
  return num ? `${num}@s.whatsapp.net` : str.replace(/:\d+@/, '@');
}

function dmJid(message, senderId) {
  let jid = senderId || message?.key?.participant || message?.key?.remoteJid || '';
  if (String(jid).endsWith('@g.us')) {
    jid = message?.key?.participant || senderId || '';
  }
  const candidates = buildComparableIds(jid);
  const sNet = candidates.find((c) => c.endsWith('@s.whatsapp.net'));
  const lid = candidates.find((c) => c.endsWith('@lid'));
  return normalizeUserJid(sNet || lid || jid);
}

async function vv2Command(sock, chatId, message, senderId) {
  const botName = global.botname || config.BOT_NAME || 'EW,R HASAN';
  const ownerName = global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';
  const fail = (text) =>
    sock.sendMessage(chatId, { text: `${text}\n\n⚡ *${botName} • ${ownerName}*`, ...channelInfo }, { quoted: message });

  try {
    const ctx =
      message.message?.extendedTextMessage?.contextInfo ||
      message.message?.imageMessage?.contextInfo ||
      message.message?.videoMessage?.contextInfo ||
      message.message?.buttonsResponseMessage?.contextInfo ||
      message.message?.listResponseMessage?.contextInfo;

    if (!ctx?.quotedMessage) {
      return fail('🗑️ Reply to a *view-once* message.\nIt will be sent to your DM.');
    }

    const quotedMsg = ctx.quotedMessage;
    const hasViewOnce =
      !!quotedMsg.viewOnceMessageV2 ||
      !!quotedMsg.viewOnceMessageV2Extension ||
      !!quotedMsg.viewOnceMessage ||
      !!quotedMsg.viewOnce ||
      !!quotedMsg?.imageMessage?.viewOnce ||
      !!quotedMsg?.videoMessage?.viewOnce ||
      !!quotedMsg?.audioMessage?.viewOnce;

    if (!hasViewOnce) {
      return fail('❌ This is not a view-once message!');
    }

    let actualMsg = null;
    let mtype = null;

    if (quotedMsg.viewOnceMessageV2Extension?.message) {
      actualMsg = quotedMsg.viewOnceMessageV2Extension.message;
      mtype = Object.keys(actualMsg)[0];
    } else if (quotedMsg.viewOnceMessageV2?.message) {
      actualMsg = quotedMsg.viewOnceMessageV2.message;
      mtype = Object.keys(actualMsg)[0];
    } else if (quotedMsg.viewOnceMessage?.message) {
      actualMsg = quotedMsg.viewOnceMessage.message;
      mtype = Object.keys(actualMsg)[0];
    } else if (quotedMsg.imageMessage?.viewOnce) {
      actualMsg = { imageMessage: quotedMsg.imageMessage };
      mtype = 'imageMessage';
    } else if (quotedMsg.videoMessage?.viewOnce) {
      actualMsg = { videoMessage: quotedMsg.videoMessage };
      mtype = 'videoMessage';
    } else if (quotedMsg.audioMessage?.viewOnce) {
      actualMsg = { audioMessage: quotedMsg.audioMessage };
      mtype = 'audioMessage';
    }

    if (!actualMsg || !mtype || !actualMsg[mtype]) {
      return fail('❌ Unsupported view-once message type.');
    }

    const dest = dmJid(message, senderId);
    if (!dest || dest.endsWith('@g.us') || dest.endsWith('@broadcast')) {
      return fail('❌ Could not find your DM.');
    }

    const downloadType =
      mtype === 'imageMessage' ? 'image' : mtype === 'videoMessage' ? 'video' : 'audio';

    const mediaStream = await downloadContentFromMessage(actualMsg[mtype], downloadType);
    let buffer = Buffer.from([]);
    for await (const chunk of mediaStream) {
      buffer = Buffer.concat([buffer, chunk]);
    }

    const rawCaption = actualMsg[mtype]?.caption || '';
    const caption = rawCaption
      ? `${rawCaption}\n\n⚡ *${botName} • ${ownerName}*`
      : `⚡ *${botName} • ${ownerName}*`;

    const payload = /video/.test(mtype)
      ? { video: buffer, caption, mimetype: 'video/mp4', ...channelInfo }
      : /image/.test(mtype)
        ? { image: buffer, caption, mimetype: 'image/jpeg', ...channelInfo }
        : { audio: buffer, ptt: true, mimetype: 'audio/ogg; codecs=opus', ...channelInfo };

    await sock.sendMessage(dest, payload);

    if (dest !== chatId) {
      await sock.sendMessage(
        chatId,
        { text: `✅ Sent to your DM.\n\n⚡ *${botName} • ${ownerName}*`, ...channelInfo },
        { quoted: message }
      );
    }
  } catch (error) {
    console.error(`[${botName} - vv2]`, error?.message || error);
    await fail('❌ Error processing view-once message: ' + (error.message || 'Unknown error'));
  }
}

module.exports = vv2Command;
