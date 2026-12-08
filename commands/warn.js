/**
 * EW,R HASAN - Group Warn & Auto-Kick Command Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const fs = require('fs');
const path = require('path');
const isAdmin = require('../lib/isAdmin');
const { channelInfo } = require('../lib/messageConfig');
const { lidToMention } = require('../lib/jidHelper');
const config = require('../config');

const WARN_LIMIT = Number(config.WARN_COUNT) || 3;

// Define paths
const databaseDir = path.join(process.cwd(), 'data');
const warningsPath = path.join(databaseDir, 'warnings.json');

// Initialize warnings file if it doesn't exist
function initializeWarningsFile() {
    if (!fs.existsSync(databaseDir)) {
        fs.mkdirSync(databaseDir, { recursive: true });
    }

    if (!fs.existsSync(warningsPath)) {
        fs.writeFileSync(warningsPath, JSON.stringify({}, null, 2), 'utf8');
    }
}

async function warnCommand(sock, chatId, senderId, mentionedJids, message) {
    const botName = global.botname || config.BOT_NAME || 'EW,R HASAN';
    const ownerName = global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';

    try {
        initializeWarningsFile();

        if (!chatId.endsWith('@g.us')) {
            await sock.sendMessage(chatId, {
                text: 'This command can only be used in groups!',
                ...channelInfo
            }, { quoted: message });
            return;
        }

        try {
            const { isSenderAdmin, isBotAdmin } = await isAdmin(sock, chatId, senderId);

            if (!isBotAdmin) {
                await sock.sendMessage(chatId, {
                    text: '❌ Error: Please make the bot an admin first to use this command.',
                    ...channelInfo
                }, { quoted: message });
                return;
            }

            if (!isSenderAdmin) {
                await sock.sendMessage(chatId, {
                    text: '❌ Error: Only group admins can use the warn command.',
                    ...channelInfo
                }, { quoted: message });
                return;
            }
        } catch (adminError) {
            console.error(`[${botName}] Error checking admin status:`, adminError);
            await sock.sendMessage(chatId, {
                text: '❌ Error: Please make sure the bot is an admin of this group.',
                ...channelInfo
            }, { quoted: message });
            return;
        }

        const contextInfo =
            message.message?.extendedTextMessage?.contextInfo ||
            message.message?.imageMessage?.contextInfo ||
            message.message?.videoMessage?.contextInfo ||
            {};

        let userToWarn;

        if (Array.isArray(mentionedJids) && mentionedJids.length > 0) {
            userToWarn = mentionedJids[0];
        } else if (Array.isArray(contextInfo.mentionedJid) && contextInfo.mentionedJid.length > 0) {
            userToWarn = contextInfo.mentionedJid[0];
        } else if (contextInfo.participant) {
            userToWarn = contextInfo.participant;
        }

        if (!userToWarn) {
            await sock.sendMessage(chatId, {
                text: '❌ Error: Please mention the user or reply to their message to warn!',
                ...channelInfo
            }, { quoted: message });
            return;
        }

        await new Promise((resolve) => setTimeout(resolve, 1000));

        try {
            let warnings = {};
            try {
                const raw = fs.readFileSync(warningsPath, 'utf8').trim();
                warnings = raw ? JSON.parse(raw) : {};
            } catch {
                warnings = {};
            }

            if (!warnings[chatId] || typeof warnings[chatId] !== 'object') {
                warnings[chatId] = {};
            }
            if (typeof warnings[chatId][userToWarn] !== 'number') {
                warnings[chatId][userToWarn] = 0;
            }

            warnings[chatId][userToWarn]++;
            fs.writeFileSync(warningsPath, JSON.stringify(warnings, null, 2), 'utf8');

            const targetMention = lidToMention([userToWarn]);
            const targetJid = targetMention.jid || userToWarn;
            const targetTag = targetMention.text || `@${String(userToWarn).split('@')[0].split(':')[0]}`;

            const actorMention = lidToMention([senderId]);
            const actorJid = actorMention.jid || senderId;
            const actorTag = actorMention.text || `@${String(senderId).split('@')[0].split(':')[0]}`;

            const mentions = [...new Set([targetJid, actorJid].filter(Boolean))];

            const warningMessage =
                `*『 WARNING ALERT 』*\n\n` +
                `👤 *Warned User:* ${targetTag}\n` +
                `⚠️ *Warning Count:* ${warnings[chatId][userToWarn]}/${WARN_LIMIT}\n` +
                `👑 *Warned By:* ${actorTag}\n\n` +
                `📅 *Date:* ${new Date().toLocaleString()}\n\n` +
                `⚡ *${botName} • ${ownerName}*`;

            await sock.sendMessage(chatId, {
                text: warningMessage,
                mentions,
                ...channelInfo
            });

            if (warnings[chatId][userToWarn] >= WARN_LIMIT) {
                await new Promise((resolve) => setTimeout(resolve, 1000));

                await sock.groupParticipantsUpdate(chatId, [userToWarn], 'remove');
                delete warnings[chatId][userToWarn];
                fs.writeFileSync(warningsPath, JSON.stringify(warnings, null, 2), 'utf8');

                const kickMessage =
                    `*『 AUTO-KICK 』*\n\n` +
                    `${targetTag} has been removed from the group after receiving ${WARN_LIMIT} warnings! ⚠️\n\n` +
                    `⚡ *${botName} • ${ownerName}*`;

                await sock.sendMessage(chatId, {
                    text: kickMessage,
                    mentions: [targetJid],
                    ...channelInfo
                });
            }
        } catch (error) {
            console.error(`[${botName}] Error in warn command:`, error);
            await sock.sendMessage(chatId, {
                text: '❌ Failed to warn user!',
                ...channelInfo
            }, { quoted: message });
        }
    } catch (error) {
        console.error(`[${botName}] Error in warn command:`, error);
        if (error?.data === 429) {
            await new Promise((resolve) => setTimeout(resolve, 2000));
            try {
                await sock.sendMessage(chatId, {
                    text: '❌ Rate limit reached. Please try again in a few seconds.',
                    ...channelInfo
                });
            } catch (retryError) {
                console.error(`[${botName}] Error sending retry message:`, retryError);
            }
        } else {
            try {
                await sock.sendMessage(chatId, {
                    text: '❌ Failed to warn user. Make sure the bot is admin and has sufficient permissions.',
                    ...channelInfo
                });
            } catch (sendError) {
                console.error(`[${botName}] Error sending error message:`, sendError);
            }
        }
    }
}

module.exports = warnCommand;
