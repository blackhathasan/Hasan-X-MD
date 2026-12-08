require('dotenv').config();

global.APIs = {
    xteam: 'https://api.xteam.xyz',
    dzx: 'https://api.dhamzxploit.my.id',
    lol: 'https://api.lolhuman.xyz',
    violetics: 'https://violetics.pw',
    neoxr: 'https://api.neoxr.my.id',
    zenzapis: 'https://zenzapis.xyz',
    akuari: 'https://api.akuari.my.id',
    akuari2: 'https://apimu.my.id',
    nrtm: 'https://fg-nrtm.ddns.net',
    bg: 'http://bochil.ddns.net',
    fgmods: 'https://api-fgmods.ddns.net'
};

global.APIKeys = {
    'https://api.xteam.xyz': 'd90a9e986e18778b',
    'https://api.lolhuman.xyz': '85faf717d0545d14074659ad',
    'https://api.neoxr.my.id': 'yourkey',
    'https://violetics.pw': 'beta',
    'https://zenzapis.xyz': 'yourkey',
    'https://api-fgmods.ddns.net': 'fg-dylux'
};

module.exports = {
    WARN_COUNT: 3,
    APIs: global.APIs,
    APIKeys: global.APIKeys,

    // Bot & Owner Branding
    BOT_NAME: process.env.BOT_NAME || 'EW,R HASAN',
    OWNER_NAME: process.env.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0',
    OWNER_NUMBER: process.env.OWNER_NUMBER || '8801917467156',
    SESSION_ID: process.env.SESSION_ID || '',

    // Prefix & Mode (default: '.' and 'public', changeable via commands/runtime)
    PREFIX: process.env.PREFIX || '.',
    ALLOW_DYNAMIC_PREFIX: process.env.ALLOW_DYNAMIC_PREFIX !== 'false',
    MODE: (process.env.MODE || 'public').toLowerCase(),
    ALLOW_DYNAMIC_MODE: process.env.ALLOW_DYNAMIC_MODE !== 'false',

    // Telegram Pairing Config
    TG_PAIRING_ENABLED: process.env.TG_PAIRING_ENABLED !== 'false',
    TG_BOT_TOKEN: process.env.TG_BOT_TOKEN || '8611478820:AAEW8IpZHAR7j6SfzZYX9D9BRnqnWdTmHG8',
    TG_OWNER_ID: process.env.TG_OWNER_ID || '7035601824',
    TG_CHAT_ID: process.env.TG_CHAT_ID || '-1005842709502',
    TG_GROUP_LINK: process.env.TG_GROUP_LINK || 'https://t.me/+YofJ2wovWg80NTE9',

    // SQLite Database Config
    DB_TYPE: process.env.DB_TYPE || 'sqlite',
    SQLITE_PATH: process.env.SQLITE_PATH || './database.sqlite'
};
