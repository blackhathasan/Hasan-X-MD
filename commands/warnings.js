/**
 * EW,R HASAN - Warnings Check Command Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const fs = require('fs');
const path = require('path');
const { channelInfo } = require('../lib/messageConfig');
const { buildComparableIds } = require('../lib/jidHelper');
const config = require('../config');

const warningsDirPath = path.join(__dirname, '../data');
const warningsFilePath = path.join(warningsDirPath, 'warnings.json');

function loadWarnings() {
    try {
        if (!fs.existsSync(warningsDirPath)) {
            fs.mkdirSync(warningsDirPath, { recursive: true });
        }
        if (!fs.existsSync(warningsFilePath)) {
            fs.writeFileSync(warningsFilePath, JSON.stringify({}, null, 2), 'utf8');
        }
        const raw = fs.readFileSync(warningsFilePath, 'utf8').trim();
        return raw ? JSON.parse(raw) : {};
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error loading warnings.json:`, error);
        return {};
    }
}

function resolveWarningCount(warningsObj, userJid) {
    if (!warningsObj || typeof warningsObj !== 'object') return 0;
    if (typeof warningsObj[userJid] === 'number') return warningsObj[userJid];

    const targetIds = buildComparableIds(userJid);
    for (const [key, val] of Object.entries(warningsObj)) {
        if (typeof val !== 'number') continue;
        const keyIds = buildComparableIds(key);
        if (key === userJid || keyIds.some((id) => targetIds.includes(id))) {
            return val;
        }
    }
    return 0;
}

async function warningsCommand(sock, chatId, mentionedJidList = []) {
    const botName = global.botname || config.BOT_NAME || 'EW,R HASAN';
    const ownerName = global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';
    const warnings = loadWarnings();

    if (!Array.isArray(mentionedJidList) || mentionedJidList.length === 0) {
        await sock.sendMessage(chatId, {
            text: `Please mention a user to check warnings.\n\n⚡ *${botName} • ${ownerName}*`,
            ...channelInfo
        });
        return;
    }

    const userToCheck = mentionedJidList[0];
    const warningCount = resolveWarningCount(warnings, userToCheck);

    await sock.sendMessage(chatId, {
        text: `⚠️ *Warnings Check*\n• User: @${String(userToCheck).split('@')[0].split(':')[0]}\n• Warnings: *${warningCount}*\n\n⚡ *${botName} • ${ownerName}*`,
        mentions: [userToCheck],
        ...channelInfo
    });
}

module.exports = warningsCommand;
