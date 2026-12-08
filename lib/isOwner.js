/**
 * EW,R HASAN - Owner & Sudo Permission Resolver
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const config = require('../config');
const { isSudo } = require('./index');
const { buildComparableIds, lidToNumber } = require('./jidHelper');

let settings = {};
try {
    settings = require('../settings');
} catch {
    settings = {};
}

function getOwnerNumber() {
    const raw =
        global.ownerNumber ||
        config.OWNER_NUMBER ||
        settings.ownerNumber ||
        '8801917467156';
    return String(raw).split(':')[0].split('@')[0].replace(/\D/g, '') || '8801917467156';
}

async function isOwnerOrSudo(senderId, sock = null, chatId = null) {
    if (!senderId) return false;

    const ownerNumberClean = getOwnerNumber();
    const ownerJid = `${ownerNumberClean}@s.whatsapp.net`;
    const botName = config.BOT_NAME || 'EW,R HASAN';

    // Direct JID or LID mapping match
    if (senderId === ownerJid) {
        return true;
    }

    const comparableSenderIds = buildComparableIds(senderId);
    if (comparableSenderIds.includes(ownerJid)) {
        return true;
    }

    // Extract sender's numeric parts
    const senderIdClean = String(senderId).split(':')[0].split('@')[0];
    const senderLidNumeric = String(senderId).includes('@lid') ? senderIdClean : '';
    const mappedSenderNumber = lidToNumber(senderId);

    // Check if sender's phone number matches owner number
    if (senderIdClean === ownerNumberClean || mappedSenderNumber === ownerNumberClean) {
        return true;
    }

    // In groups, check if sender's LID matches bot's LID or group participant metadata
    if (sock && chatId && chatId.endsWith('@g.us') && String(senderId).includes('@lid')) {
        try {
            const botLid = sock.user?.lid || '';
            const botLidNumeric = botLid.includes(':')
                ? botLid.split(':')[0]
                : (botLid.includes('@') ? botLid.split('@')[0] : botLid);

            if (senderLidNumeric && botLidNumeric && senderLidNumeric === botLidNumeric) {
                return true;
            }

            const metadata = await sock.groupMetadata(chatId);
            const participants = metadata.participants || [];

            const participant = participants.find(p => {
                const pLid = p.lid || '';
                const pLidNumeric = pLid.includes(':')
                    ? pLid.split(':')[0]
                    : (pLid.includes('@') ? pLid.split('@')[0] : pLid);
                const pId = p.id || '';
                const pIdClean = pId.split(':')[0].split('@')[0];

                return (
                    p.lid === senderId ||
                    p.id === senderId ||
                    (senderLidNumeric && pLidNumeric === senderLidNumeric) ||
                    pIdClean === senderIdClean ||
                    pIdClean === ownerNumberClean
                );
            });

            if (participant) {
                const participantId = participant.id || '';
                const participantLid = participant.lid || '';
                const participantIdClean = participantId.split(':')[0].split('@')[0];
                const participantLidNumeric = participantLid.includes(':')
                    ? participantLid.split(':')[0]
                    : (participantLid.includes('@') ? participantLid.split('@')[0] : participantLid);

                if (
                    participantId === ownerJid ||
                    participantIdClean === ownerNumberClean ||
                    (botLidNumeric && participantLidNumeric === botLidNumeric)
                ) {
                    return true;
                }
            }
        } catch (e) {
            console.error(`❌ [${botName} - isOwner] Error checking participant data:`, e);
        }
    }

    // Check if sender ID contains owner number (fallback)
    if (String(senderId).includes(ownerNumberClean)) {
        return true;
    }

    // Check sudo status
    try {
        return Boolean(await isSudo(senderId));
    } catch (e) {
        console.error(`❌ [${botName} - isOwner] Error checking sudo:`, e);
        return false;
    }
}

module.exports = isOwnerOrSudo;
