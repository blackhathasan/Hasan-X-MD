/**
 * EW,R HASAN - Group Anti-Badword Guard Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const { setAntiBadword, getAntiBadword, removeAntiBadword, incrementWarningCount, resetWarningCount } = require('../lib/index');
const isAdmin = require('../lib/isAdmin');
const isOwnerOrSudo = require('../lib/isOwner');
const { findParticipant, lidToMention } = require('../lib/jidHelper');
const config = require('../config');
const fs = require('fs');
const path = require('path');

const WARN_LIMIT = Number(config.WARN_COUNT) || 3;

function getPrefix() {
    return global.prefix || config.PREFIX || '.';
}

function getBrandTag() {
    const botName = global.botname || config.BOT_NAME || 'EW,R HASAN';
    const ownerName = global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';
    return `${botName} • ${ownerName}`;
}

// Load antibadword config
function loadAntibadwordConfig(groupId) {
    try {
        const configPath = path.join(__dirname, '../data/userGroupData.json');
        if (!fs.existsSync(configPath)) {
            return {};
        }
        const raw = fs.readFileSync(configPath, 'utf8').trim();
        if (!raw) return {};
        const data = JSON.parse(raw);
        return data.antibadword?.[groupId] || {};
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error loading antibadword config:`, error.message);
        return {};
    }
}

async function handleAntiBadwordCommand(sock, chatId, message, match) {
    const p = getPrefix();
    const brand = getBrandTag();

    if (!match) {
        return sock.sendMessage(chatId, {
            text: `*ANTIBADWORD SETUP*\n\n*${p}antibadword on*\nTurn on antibadword\n\n*${p}antibadword set <action>*\nSet action: delete/kick/warn\n\n*${p}antibadword off*\nDisables antibadword in this group\n\n⚡ ${brand}`
        }, { quoted: message });
    }

    if (match === 'on') {
        const existingConfig = await getAntiBadword(chatId, 'on');
        if (existingConfig?.enabled) {
            return sock.sendMessage(chatId, { text: '*AntiBadword is already enabled for this group*' }, { quoted: message });
        }
        await setAntiBadword(chatId, 'on', 'delete');
        return sock.sendMessage(chatId, {
            text: `*AntiBadword has been enabled. Use ${p}antibadword set <action> to customize action*`
        }, { quoted: message });
    }

    if (match === 'off') {
        const antiCfg = await getAntiBadword(chatId, 'on');
        if (!antiCfg?.enabled) {
            return sock.sendMessage(chatId, { text: '*AntiBadword is already disabled for this group*' }, { quoted: message });
        }
        await removeAntiBadword(chatId);
        return sock.sendMessage(chatId, { text: '*AntiBadword has been disabled for this group*' }, { quoted: message });
    }

    if (match.startsWith('set')) {
        const action = match.trim().split(/\s+/)[1];
        if (!action || !['delete', 'kick', 'warn'].includes(action)) {
            return sock.sendMessage(chatId, { text: '*Invalid action. Choose: delete, kick, or warn*' }, { quoted: message });
        }
        await setAntiBadword(chatId, 'on', action);
        return sock.sendMessage(chatId, { text: `*AntiBadword action set to: ${action}*` }, { quoted: message });
    }

    return sock.sendMessage(chatId, { text: `*Invalid command. Use ${p}antibadword to see usage*` }, { quoted: message });
}

async function handleBadwordDetection(sock, chatId, message, userMessage, senderId) {
    const groupCfg = loadAntibadwordConfig(chatId);
    if (!groupCfg.enabled) return;

    // Skip if not group
    if (!chatId || !chatId.endsWith('@g.us')) return;

    // Skip if message is from bot
    if (message?.key?.fromMe) return;

    // Skip if sender is owner or sudo
    try {
        const ownerOrSudo = await isOwnerOrSudo(senderId, sock, chatId);
        if (ownerOrSudo) return;
    } catch (_) {}

    // Get antibadword config first
    const antiBadwordConfig = await getAntiBadword(chatId, 'on');
    if (!antiBadwordConfig?.enabled) {
        return;
    }

    if (!userMessage || typeof userMessage !== 'string') return;

    // Convert message to lowercase and clean it
    const cleanMessage = userMessage.toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (!cleanMessage) return;

    // List of bad words
    const badWords = [
        'gandu', 'madarchod', 'bhosdike', 'bsdk', 'fucker', 'bhosda',
        'lauda', 'laude', 'betichod', 'chutiya', 'maa ki chut', 'behenchod',
        'behen ki chut', 'tatto ke saudagar', 'machar ki jhant', 'jhant ka baal',
        'randi', 'chuchi', 'boobs', 'boobies', 'tits', 'idiot', 'nigga', 'fuck',
        'dick', 'bitch', 'bastard', 'asshole', 'asu', 'awyu', 'teri ma ki chut',
        'teri maa ki', 'lund', 'lund ke baal', 'mc', 'lodu', 'benchod',

        // Additional offensive words
        'shit', 'damn', 'hell', 'piss', 'crap', 'slut', 'whore', 'prick',
        'motherfucker', 'cock', 'cunt', 'pussy', 'twat', 'wanker', 'douchebag', 'jackass',
        'moron', 'retard', 'scumbag', 'skank', 'slutty', 'arse', 'bugger', 'sod off',

        'chut', 'laude ka baal', 'madar', 'behen ke lode', 'chodne', 'sala kutta',
        'harami', 'randi ki aulad', 'gaand mara', 'chodu', 'lund le', 'gandu saala',
        'kameena', 'haramzada', 'chamiya', 'chodne wala', 'chudai', 'chutiye ke baap',

        'fck', 'fckr', 'fcker', 'fuk', 'fukk', 'fcuk', 'btch', 'bch', 'f*ck', 'assclown',
        'a**hole', 'f@ck', 'b!tch', 'd!ck', 'n!gga', 'f***er', 's***head', 'a$$', 'l0du', 'lund69',

        'spic', 'chink', 'cracker', 'towelhead', 'gook', 'kike', 'paki', 'honky',
        'wetback', 'raghead', 'jungle bunny', 'sand nigger', 'beaner',

        'blowjob', 'handjob', 'cum', 'cumshot', 'jizz', 'deepthroat', 'fap',
        'hentai', 'milf', 'anal', 'orgasm', 'dildo', 'vibrator', 'gangbang',
        'threesome', 'porn', 'sex', 'xxx',

        'fag', 'faggot', 'dyke', 'tranny', 'homo', 'sissy', 'fairy', 'lesbo',

        'weed', 'pot', 'coke', 'heroin', 'meth', 'crack', 'dope', 'bong', 'kush',
        'hash', 'trip', 'rolling'
    ];

    // Split message into words
    const messageWords = cleanMessage.split(' ');
    let containsBadWord = false;

    for (const word of messageWords) {
        if (word.length < 2) continue;

        if (badWords.includes(word)) {
            containsBadWord = true;
            break;
        }

        for (const badWord of badWords) {
            if (badWord.includes(' ') && cleanMessage.includes(badWord)) {
                containsBadWord = true;
                break;
            }
        }
        if (containsBadWord) break;
    }

    if (!containsBadWord) return;

    // Check if bot is admin and sender is admin
    const groupMetadata = await sock.groupMetadata(chatId);
    const participants = groupMetadata.participants || [];
    const botParticipant = findParticipant(participants, [sock.user?.id, sock.user?.lid]);
    const isBotAdmin = Boolean(botParticipant && (botParticipant.admin === 'admin' || botParticipant.admin === 'superadmin'));
    if (!isBotAdmin) {
        return;
    }

    const { isSenderAdmin } = await isAdmin(sock, chatId, senderId);
    if (isSenderAdmin) {
        return;
    }

    // Delete message immediately
    try {
        await sock.sendMessage(chatId, {
            delete: message.key
        });
    } catch (err) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error deleting badword message:`, err);
        return;
    }

    const mentionInfo = lidToMention([message?.key?.participantAlt, senderId]);
    const mentionTarget = mentionInfo.jid || senderId;
    const tagText = mentionInfo.text || `@${String(senderId).split('@')[0].split(':')[0]}`;

    // Take action based on config
    switch (antiBadwordConfig.action) {
        case 'delete':
            await sock.sendMessage(chatId, {
                text: `*${tagText} bad words are not allowed here*`,
                mentions: [mentionTarget]
            });
            break;

        case 'kick':
            try {
                await sock.groupParticipantsUpdate(chatId, [senderId], 'remove');
                await sock.sendMessage(chatId, {
                    text: `*${tagText} has been kicked for using bad words*`,
                    mentions: [mentionTarget]
                });
            } catch (error) {
                console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error kicking user:`, error);
            }
            break;

        case 'warn': {
            const warningCount = await incrementWarningCount(chatId, senderId);
            if (warningCount >= WARN_LIMIT) {
                try {
                    await sock.groupParticipantsUpdate(chatId, [senderId], 'remove');
                    await resetWarningCount(chatId, senderId);
                    await sock.sendMessage(chatId, {
                        text: `*${tagText} has been kicked after ${WARN_LIMIT} warnings*`,
                        mentions: [mentionTarget]
                    });
                } catch (error) {
                    console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error kicking user after warnings:`, error);
                }
            } else {
                await sock.sendMessage(chatId, {
                    text: `*${tagText} warning ${warningCount}/${WARN_LIMIT} for using bad words*`,
                    mentions: [mentionTarget]
                });
            }
            break;
        }
    }
}

module.exports = {
    handleAntiBadwordCommand,
    handleBadwordDetection
};
