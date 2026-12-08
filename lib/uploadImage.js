/**
 * EW,R HASAN - Image Uploader Helper
 * Owner: 𝗕𝗛- 𝗛𝗔𝗦𝗔𝗡 𝗫 -𝗠𝗗2.0
 */
const fetch = require('node-fetch');
const FormData = require('form-data');
const FileType = require('file-type');
const fs = require('fs');
const path = require('path');
const config = require('../config');

/**
 * Upload file to qu.ax (with Telegraph fallback)
 * Supported mimetypes:
 * - `image/jpeg`
 * - `image/jpg`
 * - `image/png`
 * @param {Buffer} buffer File Buffer
 * @return {Promise<string>}
 */
async function uploadImage(buffer) {
    let tempFile = null;
    try {
        const tmpDir = path.join(process.cwd(), 'tmp');
        if (!fs.existsSync(tmpDir)) {
            fs.mkdirSync(tmpDir, { recursive: true });
        }

        const fileType = await FileType.fromBuffer(buffer);
        const { ext, mime } = fileType || { ext: 'png', mime: 'image/png' };
        tempFile = path.join(tmpDir, `temp_${Date.now()}.${ext}`);

        fs.writeFileSync(tempFile, buffer);

        const form = new FormData();
        form.append('files[]', fs.createReadStream(tempFile));

        const response = await fetch('https://qu.ax/upload.php', {
            method: 'POST',
            body: form,
            headers: form.getHeaders()
        });

        if (fs.existsSync(tempFile)) {
            fs.unlinkSync(tempFile);
            tempFile = null;
        }

        const result = await response.json();
        if (result && result.success && result.files?.[0]?.url) {
            return result.files[0].url;
        }

        // Fallback to Telegraph if qu.ax fails
        const telegraphForm = new FormData();
        telegraphForm.append('file', buffer, {
            filename: `upload.${ext}`,
            contentType: mime
        });

        const telegraphResponse = await fetch('https://telegra.ph/upload', {
            method: 'POST',
            body: telegraphForm
        });

        const img = await telegraphResponse.json();
        if (img?.[0]?.src) {
            return 'https://telegra.ph' + img[0].src;
        }

        throw new Error(`[${config.BOT_NAME || 'EW,R HASAN'}] Failed to upload image to both services`);
    } catch (error) {
        if (tempFile && fs.existsSync(tempFile)) {
            try { fs.unlinkSync(tempFile); } catch {}
        }
        console.error('Upload error:', error);
        throw error;
    }
}

module.exports = { uploadImage };
