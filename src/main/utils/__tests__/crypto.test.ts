import { encryptPassword, decryptPassword } from '../crypto';

describe('Crypto Utils', () => {
    describe('encryptPassword', () => {
        it('should encrypt a password', () => {
            const password = 'mySecretPassword123';
            const encrypted = encryptPassword(password);

            expect(encrypted).toBeDefined();
            expect(encrypted).not.toBe(password);
            expect(encrypted.split(':')).toHaveLength(3);
        });

        it('should produce different encrypted values for the same password', () => {
            const password = 'mySecretPassword123';
            const encrypted1 = encryptPassword(password);
            const encrypted2 = encryptPassword(password);

            expect(encrypted1).not.toBe(encrypted2);
        });
    });

    describe('decryptPassword', () => {
        it('should decrypt an encrypted password', () => {
            const password = 'mySecretPassword123';
            const encrypted = encryptPassword(password);
            const decrypted = decryptPassword(encrypted);

            expect(decrypted).toBe(password);
        });

        it('should handle special characters', () => {
            const password = 'p@ssw0rd!#$%^&*()';
            const encrypted = encryptPassword(password);
            const decrypted = decryptPassword(encrypted);

            expect(decrypted).toBe(password);
        });

        it('should throw error for invalid encrypted password format', () => {
            expect(() => decryptPassword('invalid')).toThrow('Invalid encrypted password format');
        });

        it('should throw error for corrupted encrypted password', () => {
            const password = 'mySecretPassword123';
            const encrypted = encryptPassword(password);
            const corrupted = encrypted.substring(0, encrypted.length - 5) + 'xxxxx';

            expect(() => decryptPassword(corrupted)).toThrow('Failed to decrypt password');
        });
    });
});
