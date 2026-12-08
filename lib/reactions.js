/**
 * EW,R HASAN - Command Auto-Reaction Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const fs = require('fs');
const path = require('path');
const config = require('../config');

// List of emojis for command reactions
const commandEmojis = ['⏳'];

// Path for storing auto-reaction state
const DATA_DIR = path.join(__dirname, '../data');
const USER_GROUP_DATA = path.join(DATA_DIR, 'userGroupData.json');

function getPrefix() {
    return global.prefix || config.PREFIX || '.';
}

function getBrandTag() {
    const botName = global.botname || config.BOT_NAME || 'EW,R HASAN';
    const ownerName = global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';
    return `${botName} • ${ownerName}`;
}

function ensureDataFile() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(USER_GROUP_DATA)) {
        fs.writeFileSync(USER_GROUP_DATA, JSON.stringify({ groups: [], chatbot: {}, autoReaction: false }, null, 2));
    }
}

// Load auto-reaction state from file
function loadAutoReactionState() {
    try {
        ensureDataFile();
        const data = JSON.parse(fs.readFileSync(USER_GROUP_DATA, 'utf8'));
        return Boolean(data.autoReaction);
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error loading auto-reaction state:`, error);
    }
    return false;
}

// Save auto-reaction state to file
function saveAutoReactionState(state) {
    try {
        ensureDataFile();
        let data = { groups: [], chatbot: {} };
        try {
            data = JSON.parse(fs.readFileSync(USER_GROUP_DATA, 'utf8'));
        } catch {
            data = { groups: [], chatbot: {} };
        }

        data.autoReaction = Boolean(state);
        fs.writeFileSync(USER_GROUP_DATA, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error saving auto-reaction state:`, error);
    }
}

// Store auto-reaction state
let isAutoReactionEnabled = loadAutoReactionState();

function getRandomEmoji() {
    return commandEmojis[0];
}

// Function to add reaction to a command message
async function addCommandReaction(sock, message) {
    try {
        if (!isAutoReactionEnabled || !message?.key?.id) return;

        const emoji = getRandomEmoji();
        await sock.sendMessage(message.key.remoteJid, {
            react: {
                text: emoji,
                key: message.key
            }
        });
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error adding command reaction:`, error);
    }
}

// Function to handle areact command
async function handleAreactCommand(sock, chatId, message, isOwner) {
    const p = getPrefix();
    const brand = getBrandTag();

    try {
        if (!isOwner) {
            await sock.sendMessage(chatId, {
                text: `❌ This command is only available for the owner!\n\n⚡ ${brand}`,
                quoted: message
            });
            return;
        }

        const body =
            message.message?.conversation ||
            message.message?.extendedTextMessage?.text ||
            '';
        const args = body.trim().split(/\s+/);
        const action = args[1]?.toLowerCase();

        if (action === 'on') {
            isAutoReactionEnabled = true;
            saveAutoReactionState(true);
            await sock.sendMessage(chatId, {
                text: `✅ Auto-reactions have been enabled globally.\n\n⚡ ${brand}`,
                quoted: message
            });
        } else if (action === 'off') {
            isAutoReactionEnabled = false;
            saveAutoReactionState(false);
            await sock.sendMessage(chatId, {
                text: `✅ Auto-reactions have been disabled globally.\n\n⚡ ${brand}`,
                quoted: message
            });
        } else {
            const currentState = isAutoReactionEnabled ? 'enabled' : 'disabled';
            await sock.sendMessage(chatId, {
                text: `Auto-reactions are currently *${currentState}* globally.\n\nUse:\n*${p}areact on* - Enable auto-reactions\n*${p}areact off* - Disable auto-reactions\n\n⚡ ${brand}`,
                quoted: message
            });
        }
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error handling areact command:`, error);
        await sock.sendMessage(chatId, {
            text: `❌ Error controlling auto-reactions.\n\n⚡ ${brand}`,
            quoted: message
        });
    }
}

module.exports = {
    addCommandReaction,
    handleAreactCommand
};
