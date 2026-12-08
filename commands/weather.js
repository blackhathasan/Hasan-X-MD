/**
 * EW,R HASAN - Weather Forecast Command Module
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const axios = require('axios');
const { channelInfo } = require('../lib/messageConfig');
const config = require('../config');

let settings = {};
try {
    settings = require('../settings');
} catch {
    settings = {};
}

function getPrefix() {
    return global.prefix || config.PREFIX || '.';
}

function getWeatherApiKey() {
    return (
        process.env.OPENWEATHER_API_KEY ||
        config.OPENWEATHER_API_KEY ||
        settings.openWeatherApiKey ||
        '4902c0f2550f58298ad4146a92b65e10'
    );
}

module.exports = async function (sock, chatId, message, city) {
    const botName = global.botname || config.BOT_NAME || 'EW,R HASAN';
    const ownerName = global.ownername || config.OWNER_NAME || '𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0';
    const p = getPrefix();

    const queryCity = String(city || '').trim();
    if (!queryCity) {
        await sock.sendMessage(
            chatId,
            {
                text: `Please provide a city name. Example: *${p}weather Dhaka*\n\n⚡ *${botName} • ${ownerName}*`,
                ...channelInfo
            },
            { quoted: message }
        );
        return;
    }

    try {
        const apiKey = getWeatherApiKey();
        const response = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
            params: {
                q: queryCity,
                appid: apiKey,
                units: 'metric'
            },
            timeout: 20000
        });

        const weather = response.data;
        const weatherText =
            `🌦️ *Weather in ${weather.name}*\n` +
            `• Condition: ${weather.weather[0].description}\n` +
            `• Temperature: ${weather.main.temp}°C\n` +
            `• Feels Like: ${weather.main.feels_like}°C\n` +
            `• Humidity: ${weather.main.humidity}%\n\n` +
            `⚡ *${botName} • ${ownerName}*`;

        await sock.sendMessage(chatId, { text: weatherText, ...channelInfo }, { quoted: message });
    } catch (error) {
        console.error(`[${botName}] Error fetching weather:`, error);
        await sock.sendMessage(
            chatId,
            {
                text: 'Sorry, I could not fetch the weather right now.',
                ...channelInfo
            },
            { quoted: message }
        );
    }
};
