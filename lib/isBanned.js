/**
 * EW,R HASAN - Banned User Check Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const fs = require('fs');
const path = require('path');
const config = require('../config');
const { buildComparableIds, lidToNumber } = require('./jidHelper');

const BANNED_FILE = path.join(__dirname, '../data/banned.json');

function isBanned(userId) {
    if (!userId) return false;

    try {
        if (!fs.existsSync(BANNED_FILE)) {
            return false;
        }

        const raw = fs.readFileSync(BANNED_FILE, 'utf8').trim();
        if (!raw) return false;

        const bannedUsers = JSON.parse(raw);
        if (!Array.isArray(bannedUsers) || bannedUsers.length === 0) {
            return false;
        }

        if (bannedUsers.includes(userId)) {
            return true;
        }

        const comparableIds = buildComparableIds(userId);
        const senderNum =
            lidToNumber(userId) ||
            String(userId).split(':')[0].split('@')[0].replace(/\D/g, '');

        return bannedUsers.some((entry) => {
            if (!entry) return false;
            if (entry === userId || comparableIds.includes(entry)) {
                return true;
            }
            const entryNum =
                lidToNumber(entry) ||
                String(entry).split(':')[0].split('@')[0].replace(/\D/g, '');
            return Boolean(senderNum && entryNum && senderNum === entryNum);
        });
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error checking banned status:`, error);
        return false;
    }
}

module.exports = { isBanned };
