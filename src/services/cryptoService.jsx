import CryptoJS from 'crypto-js';

// A simple secret part to make dictionary attacks harder. In a real-world app, this should be handled more securely.
const SECRET_KEY_PART = 'ai-notes-app-secret-pepper';

/**
 * Encrypts the note content using AES.
 * @param {string} content - The note content to encrypt.
 * @param {string} password - The user-provided password.
 * @returns {string} - The encrypted content as a string.
 */
export const encryptContent = (content, password) => {
    // We combine the password with a static secret part to create a more robust key.
    const key = CryptoJS.SHA256(password + SECRET_KEY_PART).toString();
    const encrypted = CryptoJS.AES.encrypt(content, key);
    return encrypted.toString();
};

/**
 * Decrypts the note content.
 * @param {string} encryptedContent - The encrypted content string.
 * @param {string} password - The user-provided password.
 * @returns {string|null} - The decrypted content, or null if decryption fails (e.g., wrong password).
 */
export const decryptContent = (encryptedContent, password) => {
    try {
        const key = CryptoJS.SHA256(password + SECRET_KEY_PART).toString();
        const decryptedBytes = CryptoJS.AES.decrypt(encryptedContent, key);
        const decryptedText = decryptedBytes.toString(CryptoJS.enc.Utf8);
        
        // If the password is wrong, the decrypted text will be empty.
        if (!decryptedText) {
            return null;
        }
        return decryptedText;
    } catch (error) {
        console.error("Decryption failed:", error);
        return null;
    }
};
