/**
 * EW,R HASAN - Wasted Overlay Command Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const axios = require('axios');
const { channelInfo } = require('../lib/messageConfig');
const { lidToMention } = require('../lib/jidHelper');
const config = require('../config');

async function wastedCommand(sock, chatId, message) {
    const botName = global.botname || config.BOT_NAME || 'EW,R HASAN';
    const ownerName = global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';

    const contextInfo =
        message.message?.extendedTextMessage?.contextInfo ||
        message.message?.imageMessage?.contextInfo ||
        message.message?.videoMessage?.contextInfo ||
        {};

    let userToWaste;

    // Check for mentioned users
    if (Array.isArray(contextInfo.mentionedJid) && contextInfo.mentionedJid.length > 0) {
        userToWaste = contextInfo.mentionedJid[0];
    }
    // Check for replied message
    else if (contextInfo.participant) {
        userToWaste = contextInfo.participant;
    }

    if (!userToWaste) {
        await sock.sendMessage(chatId, {
            text: 'Please mention someone or reply to their message to waste them!',
            ...channelInfo
        }, { quoted: message });
        return;
    }

    try {
        // Get user's profile picture
        let profilePic;
        try {
            profilePic = await sock.profilePictureUrl(userToWaste, 'image');
        } catch {
            profilePic = 'https://i.imgur.com/2wzGhpF.jpeg'; // Default image if no profile pic
        }

        // Get the wasted effect image
        const wastedResponse = await axios.get(
            `https://some-random-api.com/canvas/overlay/wasted?avatar=${encodeURIComponent(profilePic)}`,
            { responseType: 'arraybuffer', timeout: 30000 }
        );

        const mentionInfo = lidToMention([userToWaste]);
        const targetJid = mentionInfo.jid || userToWaste;
        const targetLabel = mentionInfo.text || `@${String(userToWaste).split('@')[0].split(':')[0]}`;
        const mentions = mentionInfo.mentions.length ? mentionInfo.mentions : [targetJid];

        // Send the wasted image
        await sock.sendMessage(chatId, {
            image: Buffer.from(wastedResponse.data),
            caption: `⚰️ *Wasted* : ${targetLabel} 💀\n\nRest in pieces!\n\n⚡ *${botName} • ${ownerName}*`,
            mentions,
            ...channelInfo
        });
    } catch (error) {
        console.error(`[${botName}] Error in wasted command:`, error);
        await sock.sendMessage(chatId, {
            text: 'Failed to create wasted image! Try again later.',
            ...channelInfo
        }, { quoted: message });
    }
}

module.exports = wastedCommand;
