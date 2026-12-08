/**
 * EW,R HASAN - Group Admin Check Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const config = require('../config');
const { buildComparableIds } = require('./jidHelper');

async function isAdmin(sock, chatId, senderId) {
    const botName = config.BOT_NAME || 'EW,R HASAN';

    try {
        if (!sock || !chatId || !senderId) {
            return { isSenderAdmin: false, isBotAdmin: false };
        }

        const metadata = await sock.groupMetadata(chatId);
        const participants = metadata.participants || [];

        const botId = sock.user?.id || '';
        const botLid = sock.user?.lid || '';
        const botNumber = botId.includes(':') ? botId.split(':')[0] : (botId.includes('@') ? botId.split('@')[0] : botId);
        const botIdWithoutSuffix = botId.includes('@') ? botId.split('@')[0] : botId;

        const botLidNumeric = botLid.includes(':') ? botLid.split(':')[0] : (botLid.includes('@') ? botLid.split('@')[0] : botLid);
        const botLidWithoutSuffix = botLid.includes('@') ? botLid.split('@')[0] : botLid;

        const botComparableIds = [
            ...buildComparableIds(botId),
            ...buildComparableIds(botLid)
        ];

        const senderNumber = senderId.includes(':') ? senderId.split(':')[0] : (senderId.includes('@') ? senderId.split('@')[0] : senderId);
        const senderIdWithoutSuffix = senderId.includes('@') ? senderId.split('@')[0] : senderId;
        const senderComparableIds = buildComparableIds(senderId);

        // Check if bot is admin
        const isBotAdmin = participants.some(p => {
            const pPhoneNumber = p.phoneNumber ? p.phoneNumber.split('@')[0] : '';
            const pId = p.id ? p.id.split('@')[0] : '';
            const pLid = p.lid ? p.lid.split('@')[0] : '';
            const pFullId = p.id || '';
            const pFullLid = p.lid || '';
            const pLidNumeric = pLid.includes(':') ? pLid.split(':')[0] : pLid;

            const pComparableIds = [
                ...buildComparableIds(pFullId),
                ...buildComparableIds(pFullLid),
                ...buildComparableIds(p.phoneNumber)
            ];

            const botMatches = (
                botId === pFullId ||
                botId === pFullLid ||
                botLid === pFullLid ||
                (botLidNumeric && pLidNumeric && botLidNumeric === pLidNumeric) ||
                (botLidWithoutSuffix && pLid && botLidWithoutSuffix === pLid) ||
                (botNumber && pPhoneNumber && botNumber === pPhoneNumber) ||
                (botNumber && pId && botNumber === pId) ||
                (botIdWithoutSuffix && pPhoneNumber && botIdWithoutSuffix === pPhoneNumber) ||
                (botIdWithoutSuffix && pId && botIdWithoutSuffix === pId) ||
                (botLid && botLid.split('@')[0].split(':')[0] === pLid) ||
                pComparableIds.some(id => botComparableIds.includes(id))
            );

            return botMatches && (p.admin === 'admin' || p.admin === 'superadmin');
        });

        // Check if sender is admin
        const isSenderAdmin = participants.some(p => {
            const pPhoneNumber = p.phoneNumber ? p.phoneNumber.split('@')[0] : '';
            const pId = p.id ? p.id.split('@')[0] : '';
            const pLid = p.lid ? p.lid.split('@')[0] : '';
            const pFullId = p.id || '';
            const pFullLid = p.lid || '';

            const pComparableIds = [
                ...buildComparableIds(pFullId),
                ...buildComparableIds(pFullLid),
                ...buildComparableIds(p.phoneNumber)
            ];

            const senderMatches = (
                senderId === pFullId ||
                senderId === pFullLid ||
                (senderNumber && pPhoneNumber && senderNumber === pPhoneNumber) ||
                (senderNumber && pId && senderNumber === pId) ||
                (senderIdWithoutSuffix && pPhoneNumber && senderIdWithoutSuffix === pPhoneNumber) ||
                (senderIdWithoutSuffix && pId && senderIdWithoutSuffix === pId) ||
                (pLid && senderIdWithoutSuffix && senderIdWithoutSuffix === pLid) ||
                pComparableIds.some(id => senderComparableIds.includes(id))
            );

            return senderMatches && (p.admin === 'admin' || p.admin === 'superadmin');
        });

        return { isSenderAdmin, isBotAdmin };
    } catch (err) {
        console.error(`❌ [${botName}] Error in isAdmin:`, err);
        return { isSenderAdmin: false, isBotAdmin: false };
    }
}

module.exports = isAdmin;
