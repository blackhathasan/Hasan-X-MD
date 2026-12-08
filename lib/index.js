/**
 * EW,R HASAN - Core Data, SQLite & Group State Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const fs = require('fs');
const path = require('path');
const config = require('../config');

const DATA_DIR = path.join(__dirname, '../data');
const DATA_PATH = path.join(DATA_DIR, 'userGroupData.json');
const SQLITE_PATH = path.join(DATA_DIR, 'bot_data.sqlite');

const DEFAULT_DATA = {
    antibadword: {},
    antilink: {},
    antitag: {},
    welcome: {},
    goodbye: {},
    chatbot: {},
    warnings: {},
    sudo: [],
    meta: {
        botName: config.BOT_NAME || 'EW,R HASAN',
        ownerName: config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0',
        ownerNumber: config.OWNER_NUMBER || '8801917467156',
        prefix: config.PREFIX || '.',
        mode: config.MODE || 'public',
        tgGroupLink: config.TG_GROUP_LINK || 'https://t.me/+YofJ2wovWg80NTE9',
        sessionConfigured: Boolean(config.SESSION_ID || process.env.SESSION_ID)
    }
};

let sqliteDb = null;
let sqliteReady = false;

function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
}

function initSqlite() {
    if (sqliteReady) return sqliteDb;
    sqliteReady = true;

    try {
        ensureDataDir();
        const sqlite3 = require('sqlite3');
        sqliteDb = new sqlite3.Database(SQLITE_PATH);
        sqliteDb.serialize(() => {
            sqliteDb.run(
                `CREATE TABLE IF NOT EXISTS bot_state (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL,
                    updated_at INTEGER NOT NULL
                )`
            );
        });
    } catch {
        sqliteDb = null;
    }

    return sqliteDb;
}

function readJsonFileSafe() {
    try {
        ensureDataDir();
        if (!fs.existsSync(DATA_PATH)) {
            const fresh = JSON.parse(JSON.stringify(DEFAULT_DATA));
            fs.writeFileSync(DATA_PATH, JSON.stringify(fresh, null, 2));
            return fresh;
        }
        const raw = fs.readFileSync(DATA_PATH, 'utf8').trim();
        if (!raw) {
            return JSON.parse(JSON.stringify(DEFAULT_DATA));
        }
        const parsed = JSON.parse(raw);
        return {
            ...JSON.parse(JSON.stringify(DEFAULT_DATA)),
            ...parsed,
            meta: {
                ...DEFAULT_DATA.meta,
                ...(parsed.meta || {})
            }
        };
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error loading user group data:`, error);
        return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
}

function writeJsonFileSafe(data) {
    try {
        ensureDataDir();
        const merged = {
            ...JSON.parse(JSON.stringify(DEFAULT_DATA)),
            ...data,
            meta: {
                ...DEFAULT_DATA.meta,
                ...(data.meta || {}),
                tgGroupLink: config.TG_GROUP_LINK || 'https://t.me/+YofJ2wovWg80NTE9',
                sessionConfigured: Boolean(config.SESSION_ID || process.env.SESSION_ID)
            }
        };
        fs.writeFileSync(DATA_PATH, JSON.stringify(merged, null, 2));
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error saving user group data:`, error);
        return false;
    }
}

function syncSqliteState(data) {
    const db = initSqlite();
    if (!db) return;

    try {
        const serialized = JSON.stringify(data);
        const now = Date.now();
        db.run(
            `INSERT INTO bot_state (key, value, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
            ['userGroupData', serialized, now]
        );
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] SQLite sync warning:`, error.message);
    }
}

// Function to load user and group data
function loadUserGroupData() {
    const jsonData = readJsonFileSafe();
    initSqlite();
    return jsonData;
}

// Function to save user and group data
function saveUserGroupData(data) {
    const saved = writeJsonFileSafe(data);
    if (saved) {
        syncSqliteState(data);
    }
    return saved;
}

// Antilink helpers
async function setAntilink(groupId, type, action) {
    try {
        const data = loadUserGroupData();
        if (!data.antilink) data.antilink = {};
        if (!data.antilink[groupId]) data.antilink[groupId] = {};

        data.antilink[groupId] = {
            enabled: type === 'on',
            action: action || 'delete'
        };

        return saveUserGroupData(data);
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error setting antilink:`, error);
        return false;
    }
}

async function getAntilink(groupId, type) {
    try {
        const data = loadUserGroupData();
        if (!data.antilink || !data.antilink[groupId]) return null;

        return type === 'on' ? data.antilink[groupId] : null;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error getting antilink:`, error);
        return null;
    }
}

async function removeAntilink(groupId, type) {
    try {
        const data = loadUserGroupData();
        if (data.antilink && data.antilink[groupId]) {
            delete data.antilink[groupId];
            saveUserGroupData(data);
        }
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error removing antilink:`, error);
        return false;
    }
}

// Antitag helpers
async function setAntitag(groupId, type, action) {
    try {
        const data = loadUserGroupData();
        if (!data.antitag) data.antitag = {};
        if (!data.antitag[groupId]) data.antitag[groupId] = {};

        data.antitag[groupId] = {
            enabled: type === 'on',
            action: action || 'delete'
        };

        return saveUserGroupData(data);
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error setting antitag:`, error);
        return false;
    }
}

async function getAntitag(groupId, type) {
    try {
        const data = loadUserGroupData();
        if (!data.antitag || !data.antitag[groupId]) return null;

        return type === 'on' ? data.antitag[groupId] : null;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error getting antitag:`, error);
        return null;
    }
}

async function removeAntitag(groupId, type) {
    try {
        const data = loadUserGroupData();
        if (data.antitag && data.antitag[groupId]) {
            delete data.antitag[groupId];
            saveUserGroupData(data);
        }
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error removing antitag:`, error);
        return false;
    }
}

// Warning system helpers
async function incrementWarningCount(groupId, userId) {
    try {
        const data = loadUserGroupData();
        if (!data.warnings) data.warnings = {};
        if (!data.warnings[groupId]) data.warnings[groupId] = {};
        if (!data.warnings[groupId][userId]) data.warnings[groupId][userId] = 0;

        data.warnings[groupId][userId]++;
        saveUserGroupData(data);
        return data.warnings[groupId][userId];
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error incrementing warning count:`, error);
        return 0;
    }
}

async function resetWarningCount(groupId, userId) {
    try {
        const data = loadUserGroupData();
        if (data.warnings && data.warnings[groupId] && data.warnings[groupId][userId]) {
            data.warnings[groupId][userId] = 0;
            saveUserGroupData(data);
        }
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error resetting warning count:`, error);
        return false;
    }
}

// Sudo check function
async function isSudo(userId) {
    try {
        const data = loadUserGroupData();
        return Array.isArray(data.sudo) && data.sudo.includes(userId);
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error checking sudo:`, error);
        return false;
    }
}

// Manage sudo users
async function addSudo(userJid) {
    try {
        const data = loadUserGroupData();
        if (!data.sudo) data.sudo = [];
        if (!data.sudo.includes(userJid)) {
            data.sudo.push(userJid);
            saveUserGroupData(data);
        }
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error adding sudo:`, error);
        return false;
    }
}

async function removeSudo(userJid) {
    try {
        const data = loadUserGroupData();
        if (!data.sudo) data.sudo = [];
        const idx = data.sudo.indexOf(userJid);
        if (idx !== -1) {
            data.sudo.splice(idx, 1);
            saveUserGroupData(data);
        }
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error removing sudo:`, error);
        return false;
    }
}

async function getSudoList() {
    try {
        const data = loadUserGroupData();
        return Array.isArray(data.sudo) ? data.sudo : [];
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error getting sudo list:`, error);
        return [];
    }
}

// Welcome helpers
async function addWelcome(jid, enabled, message) {
    try {
        const data = loadUserGroupData();
        if (!data.welcome) data.welcome = {};

        const botName = global.botname || config.BOT_NAME || 'EW,R HASAN';
        const ownerName = global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';
        const tgLink = config.TG_GROUP_LINK || 'https://t.me/+YofJ2wovWg80NTE9';

        data.welcome[jid] = {
            enabled: Boolean(enabled),
            message:
                message ||
                `╔═⚔️ WELCOME ⚔️═╗\n║ 🛡️ User: {user}\n║ 🏰 Group: {group}\n╠═══════════════╣\n║ 📜 Info:\n║ {description}\n╠═══════════════╣\n║ 🔗 TG Pair: ${tgLink}\n║ ⚡ ${botName} • ${ownerName}\n╚═══════════════╝`
        };

        return saveUserGroupData(data);
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error in addWelcome:`, error);
        return false;
    }
}

async function delWelcome(jid) {
    try {
        const data = loadUserGroupData();
        if (data.welcome && data.welcome[jid]) {
            delete data.welcome[jid];
            saveUserGroupData(data);
        }
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error in delWelcome:`, error);
        return false;
    }
}

async function isWelcomeOn(jid) {
    try {
        const data = loadUserGroupData();
        return Boolean(data.welcome && data.welcome[jid] && data.welcome[jid].enabled);
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error in isWelcomeOn:`, error);
        return false;
    }
}

async function addGoodbye(jid, enabled, message) {
    try {
        const data = loadUserGroupData();
        if (!data.goodbye) data.goodbye = {};

        const botName = global.botname || config.BOT_NAME || 'EW,R HASAN';
        const ownerName = global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';
        const tgLink = config.TG_GROUP_LINK || 'https://t.me/+YofJ2wovWg80NTE9';

        data.goodbye[jid] = {
            enabled: Boolean(enabled),
            message:
                message ||
                `╔═⚔️ GOODBYE ⚔️═╗\n║ 🛡️ User: {user}\n║ 🏰 Group: {group}\n╠═══════════════╣\n║ 👋 See you around!\n║ 🔗 TG Pair: ${tgLink}\n║ ⚡ ${botName} • ${ownerName}\n╚═══════════════╝`
        };

        return saveUserGroupData(data);
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error in addGoodbye:`, error);
        return false;
    }
}

async function delGoodBye(jid) {
    try {
        const data = loadUserGroupData();
        if (data.goodbye && data.goodbye[jid]) {
            delete data.goodbye[jid];
            saveUserGroupData(data);
        }
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error in delGoodBye:`, error);
        return false;
    }
}

async function isGoodByeOn(jid) {
    try {
        const data = loadUserGroupData();
        return Boolean(data.goodbye && data.goodbye[jid] && data.goodbye[jid].enabled);
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error in isGoodByeOn:`, error);
        return false;
    }
}

async function getWelcome(jid) {
    try {
        const data = loadUserGroupData();
        return data.welcome && data.welcome[jid] ? data.welcome[jid].message : null;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error in getWelcome:`, error);
        return null;
    }
}

async function getGoodbye(jid) {
    try {
        const data = loadUserGroupData();
        return data.goodbye && data.goodbye[jid] ? data.goodbye[jid].message : null;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error in getGoodbye:`, error);
        return null;
    }
}

// Anti-badword helpers
async function setAntiBadword(groupId, type, action) {
    try {
        const data = loadUserGroupData();
        if (!data.antibadword) data.antibadword = {};
        if (!data.antibadword[groupId]) data.antibadword[groupId] = {};

        data.antibadword[groupId] = {
            enabled: type === 'on',
            action: action || 'delete'
        };

        return saveUserGroupData(data);
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error setting antibadword:`, error);
        return false;
    }
}

async function getAntiBadword(groupId, type) {
    try {
        const data = loadUserGroupData();
        if (!data.antibadword || !data.antibadword[groupId]) {
            return null;
        }

        const rule = data.antibadword[groupId];
        return type === 'on' ? rule : null;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error getting antibadword:`, error);
        return null;
    }
}

async function removeAntiBadword(groupId, type) {
    try {
        const data = loadUserGroupData();
        if (data.antibadword && data.antibadword[groupId]) {
            delete data.antibadword[groupId];
            saveUserGroupData(data);
        }
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error removing antibadword:`, error);
        return false;
    }
}

// Chatbot helpers
async function setChatbot(groupId, enabled) {
    try {
        const data = loadUserGroupData();
        if (!data.chatbot) data.chatbot = {};

        data.chatbot[groupId] = {
            enabled: Boolean(enabled)
        };

        return saveUserGroupData(data);
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error setting chatbot:`, error);
        return false;
    }
}

async function getChatbot(groupId) {
    try {
        const data = loadUserGroupData();
        return data.chatbot?.[groupId] || null;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error getting chatbot:`, error);
        return null;
    }
}

async function removeChatbot(groupId) {
    try {
        const data = loadUserGroupData();
        if (data.chatbot && data.chatbot[groupId]) {
            delete data.chatbot[groupId];
            saveUserGroupData(data);
        }
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error removing chatbot:`, error);
        return false;
    }
}

module.exports = {
    loadUserGroupData,
    saveUserGroupData,
    setAntilink,
    getAntilink,
    removeAntilink,
    setAntitag,
    getAntitag,
    removeAntitag,
    incrementWarningCount,
    resetWarningCount,
    isSudo,
    addSudo,
    removeSudo,
    getSudoList,
    addWelcome,
    delWelcome,
    isWelcomeOn,
    getWelcome,
    addGoodbye,
    delGoodBye,
    isGoodByeOn,
    getGoodbye,
    setAntiBadword,
    getAntiBadword,
    removeAntiBadword,
    setChatbot,
    getChatbot,
    removeChatbot
};
