import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const SALT = 'redis-manager-salt'; // In production, use a more secure salt
const KEY_LENGTH = 32;

/**
 * Get encryption key
 */
function getKey(): Buffer {
    return scryptSync(SALT, 'salt', KEY_LENGTH);
}

/**
 * Encrypt a password
 */
export function encryptPassword(password: string): string {
    const key = getKey();
    const iv = randomBytes(16);
    const cipher = createCipheriv(ALGORITHM, key, iv);

    let encrypted = cipher.update(password, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    // Return iv:authTag:encrypted
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt a password
 */
export function decryptPassword(encryptedPassword: string): string {
    try {
        const key = getKey();
        const parts = encryptedPassword.split(':');

        if (parts.length !== 3) {
            throw new Error('Invalid encrypted password format');
        }

        const iv = Buffer.from(parts[0], 'hex');
        const authTag = Buffer.from(parts[1], 'hex');
        const encrypted = parts[2];

        const decipher = createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(authTag);

        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        return decrypted;
    } catch (error) {
        console.error('Failed to decrypt password:', error);
        throw new Error('Failed to decrypt password');
    }
}

/**
 * Clear sensitive data from memory
 */
export function clearSensitiveData(data: string): void {
    // Overwrite the string in memory (best effort)
    if (data) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (data as any) = '\0'.repeat(data.length);
    }
}
