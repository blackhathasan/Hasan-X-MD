/**
 * EW,R HASAN - Antilink Settings Helper
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const fs = require('fs');
const path = require('path');
const config = require('../config');

const dataDir = path.join(__dirname, '../data');
const antilinkFilePath = path.join(dataDir, 'antilinkSettings.json');

function ensureDataDir() {
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
}

function loadAntilinkSettings() {
    try {
        if (fs.existsSync(antilinkFilePath)) {
            const raw = fs.readFileSync(antilinkFilePath, 'utf8').trim();
            return raw ? JSON.parse(raw) : {};
        }
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error loading antilink settings:`, error);
    }
    return {};
}

function saveAntilinkSettings(settings) {
    try {
        ensureDataDir();
        fs.writeFileSync(antilinkFilePath, JSON.stringify(settings, null, 2));
        return true;
    } catch (error) {
        console.error(`[${config.BOT_NAME || 'EW,R HASAN'}] Error saving antilink settings:`, error);
        return false;
    }
}

function setAntilinkSetting(groupId, type) {
    const settings = loadAntilinkSettings();
    settings[groupId] = type;
    return saveAntilinkSettings(settings);
}

function getAntilinkSetting(groupId) {
    const settings = loadAntilinkSettings();
    return settings[groupId] || 'off';
}

module.exports = {
    setAntilinkSetting,
    getAntilinkSetting
};
