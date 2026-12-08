/**
 * EW,R HASAN - Message Context Configuration
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const config = require('../config');

const botName = config.BOT_NAME || 'EW,R HASAN';
const ownerName = config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';
const tgGroupLink = config.TG_GROUP_LINK || 'https://t.me/+YofJ2wovWg80NTE9';

const channelInfo = {
    contextInfo: {
        forwardingScore: 1,
        isForwarded: true,
        externalAdReply: {
            title: `${botName} | ${ownerName}`,
            body: `TG Pair Group: ${tgGroupLink}`,
            mediaType: 1,
            renderLargerThumbnail: false,
            sourceUrl: tgGroupLink
        }
    }
};

module.exports = {
    channelInfo
};
