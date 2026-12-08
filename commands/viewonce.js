/**
 * EW,R HASAN - View-Once Media Reveal Command Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { channelInfo } = require('../lib/messageConfig');
const config = require('../config');

function unwrapQuotedMessage(message) {
    const ctx =
        message.message?.extendedTextMessage?.contextInfo ||
        message.message?.imageMessage?.contextInfo ||
        message.message?.videoMessage?.contextInfo ||
        {};
    const quoted = ctx.quotedMessage || {};
    return (
        quoted.viewOnceMessageV2Extension?.message ||
        quoted.viewOnceMessageV2?.message ||
        quoted.viewOnceMessage?.message ||
        quoted
    );
}

async function viewonceCommand(sock, chatId, message) {
    const botName = global.botname || config.BOT_NAME || 'EW,R HASAN';
    const ownerName = global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';
    const brandFooter = `\n\n⚡ *${botName} • ${ownerName}*`;

    try {
        const targetMsg = unwrapQuotedMessage(message);
        const quotedImage = targetMsg?.imageMessage;
        const quotedVideo = targetMsg?.videoMessage;

        if (quotedImage && quotedImage.viewOnce) {
            const stream = await downloadContentFromMessage(quotedImage, 'image');
            let buffer = Buffer.from([]);
            for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
            const caption = (quotedImage.caption || '') + brandFooter;
            await sock.sendMessage(
                chatId,
                { image: buffer, fileName: 'media.jpg', caption: caption.trim(), ...channelInfo },
                { quoted: message }
            );
        } else if (quotedVideo && quotedVideo.viewOnce) {
            const stream = await downloadContentFromMessage(quotedVideo, 'video');
            let buffer = Buffer.from([]);
            for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
            const caption = (quotedVideo.caption || '') + brandFooter;
            await sock.sendMessage(
                chatId,
                { video: buffer, fileName: 'media.mp4', caption: caption.trim(), ...channelInfo },
                { quoted: message }
            );
        } else {
            await sock.sendMessage(
                chatId,
                { text: `❌ Please reply to a view-once image or video.${brandFooter}`, ...channelInfo },
                { quoted: message }
            );
        }
    } catch (error) {
        console.error(`[${botName}] Error in viewonce command:`, error);
        await sock.sendMessage(
            chatId,
            { text: `❌ Failed to open view-once media.${brandFooter}`, ...channelInfo },
            { quoted: message }
        );
    }
}

module.exports = viewonceCommand;
