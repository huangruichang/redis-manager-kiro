import { Redis, Cluster } from 'ioredis';

/**
 * Key information interface
 */
export interface KeyInfo {
    key: string;
    type: string;
    ttl: number; // -1 = no expiry, -2 = key doesn't exist
    size: number; // memory usage or length
}

/**
 * Key details interface
 */
export interface KeyDetails extends KeyInfo {
    value: unknown;
    encoding?: string;
}

/**
 * Search result interface
 */
export interface SearchKeysResult {
    keys: KeyInfo[];
    cursor: string;
    hasMore: boolean;
}

/**
 * Data Browser Service for Redis data operations
 */
export class DataBrowserService {
    constructor(private client: Redis | Cluster) { }

    /**
     * Search keys with pattern (using SCAN for better performance)
     */
    async searchKeys(pattern: string = '*', cursor: string = '0', count: number = 100): Promise<SearchKeysResult> {
        try {
            const [nextCursor, keys] = await this.client.scan(
                cursor,
                'MATCH',
                pattern,
                'COUNT',
                count
            );

            // Get key info for each key
            const keyInfos: KeyInfo[] = [];
            for (const key of keys) {
                try {
                    const [type, ttl] = await Promise.all([
                        this.client.type(key),
                        this.client.ttl(key),
                    ]);

                    // Get size based on type
                    let size = 0;
                    switch (type) {
                        case 'string':
                            size = await this.client.strlen(key);
                            break;
                        case 'list':
                            size = await this.client.llen(key);
                            break;
                        case 'set':
                            size = await this.client.scard(key);
                            break;
                        case 'zset':
                            size = await this.client.zcard(key);
                            break;
                        case 'hash':
                            size = await this.client.hlen(key);
                            break;
                    }

                    keyInfos.push({
                        key,
                        type,
                        ttl,
                        size,
                    });
                } catch (error) {
                    console.error(`Error getting info for key ${key}:`, error);
                }
            }

            return {
                keys: keyInfos,
                cursor: nextCursor,
                hasMore: nextCursor !== '0',
            };
        } catch (error) {
            throw new Error(`Failed to search keys: ${(error as Error).message}`);
        }
    }

    /**
     * Get key details including value
     */
    async getKeyDetails(key: string): Promise<KeyDetails> {
        try {
            // Check if key exists
            const exists = await this.client.exists(key);
            if (!exists) {
                throw new Error(`Key "${key}" does not exist`);
            }

            // Get basic info
            const [type, ttl] = await Promise.all([
                this.client.type(key),
                this.client.ttl(key),
            ]);

            // Try to get encoding (may not be available in all Redis versions)
            let encoding: string | undefined;
            try {
                encoding = await (this.client as any).call('OBJECT', 'ENCODING', key);
            } catch (error) {
                // Encoding not available, ignore
            }

            // Get value based on type
            let value: unknown;
            let size = 0;

            switch (type) {
                case 'string':
                    value = await this.client.get(key);
                    size = await this.client.strlen(key);
                    break;

                case 'list':
                    value = await this.client.lrange(key, 0, -1);
                    size = await this.client.llen(key);
                    break;

                case 'set':
                    value = await this.client.smembers(key);
                    size = await this.client.scard(key);
                    break;

                case 'zset':
                    value = await this.client.zrange(key, 0, -1, 'WITHSCORES');
                    size = await this.client.zcard(key);
                    // Convert flat array to array of [member, score] pairs
                    const zsetArray = value as string[];
                    const zsetPairs: Array<{ member: string; score: number }> = [];
                    for (let i = 0; i < zsetArray.length; i += 2) {
                        zsetPairs.push({
                            member: zsetArray[i],
                            score: parseFloat(zsetArray[i + 1]),
                        });
                    }
                    value = zsetPairs;
                    break;

                case 'hash':
                    value = await this.client.hgetall(key);
                    size = await this.client.hlen(key);
                    break;

                default:
                    throw new Error(`Unsupported key type: ${type}`);
            }

            return {
                key,
                type,
                ttl,
                size,
                value,
                encoding,
            };
        } catch (error) {
            throw new Error(`Failed to get key details: ${(error as Error).message}`);
        }
    }

    /**
     * Update key value
     */
    async updateKey(key: string, value: unknown, type: string): Promise<void> {
        try {
            // Delete old key first
            await this.client.del(key);

            // Set new value based on type
            switch (type) {
                case 'string':
                    await this.client.set(key, value as string);
                    break;

                case 'list':
                    const listValues = value as string[];
                    if (listValues.length > 0) {
                        await this.client.rpush(key, ...listValues);
                    }
                    break;

                case 'set':
                    const setValues = value as string[];
                    if (setValues.length > 0) {
                        await this.client.sadd(key, ...setValues);
                    }
                    break;

                case 'zset':
                    const zsetValues = value as Array<{ member: string; score: number }>;
                    if (zsetValues.length > 0) {
                        const zsetArgs: Array<number | string> = [];
                        zsetValues.forEach(({ score, member }) => {
                            zsetArgs.push(score, member);
                        });
                        await this.client.zadd(key, ...zsetArgs);
                    }
                    break;

                case 'hash':
                    const hashValue = value as Record<string, string>;
                    const hashEntries = Object.entries(hashValue);
                    if (hashEntries.length > 0) {
                        await this.client.hset(key, hashValue);
                    }
                    break;

                default:
                    throw new Error(`Unsupported key type: ${type}`);
            }
        } catch (error) {
            throw new Error(`Failed to update key: ${(error as Error).message}`);
        }
    }

    /**
     * Delete key
     */
    async deleteKey(key: string): Promise<void> {
        try {
            const result = await this.client.del(key);
            if (result === 0) {
                throw new Error(`Key "${key}" does not exist`);
            }
        } catch (error) {
            throw new Error(`Failed to delete key: ${(error as Error).message}`);
        }
    }

    /**
     * Rename key
     */
    async renameKey(oldKey: string, newKey: string): Promise<void> {
        try {
            // Check if old key exists
            const exists = await this.client.exists(oldKey);
            if (!exists) {
                throw new Error(`Key "${oldKey}" does not exist`);
            }

            // Check if new key already exists
            const newExists = await this.client.exists(newKey);
            if (newExists) {
                throw new Error(`Key "${newKey}" already exists`);
            }

            await this.client.rename(oldKey, newKey);
        } catch (error) {
            throw new Error(`Failed to rename key: ${(error as Error).message}`);
        }
    }

    /**
     * Set TTL for key
     */
    async setTTL(key: string, ttl: number): Promise<void> {
        try {
            // Check if key exists
            const exists = await this.client.exists(key);
            if (!exists) {
                throw new Error(`Key "${key}" does not exist`);
            }

            if (ttl === -1) {
                // Remove expiration
                await this.client.persist(key);
            } else if (ttl > 0) {
                // Set expiration in seconds
                await this.client.expire(key, ttl);
            } else {
                throw new Error('TTL must be -1 (no expiry) or positive number');
            }
        } catch (error) {
            throw new Error(`Failed to set TTL: ${(error as Error).message}`);
        }
    }

    /**
     * Get database info
     */
    async getDatabaseInfo(): Promise<{
        keyCount: number;
        expires: number;
        avgTTL: number;
    }> {
        try {
            const info = await this.client.info('keyspace');
            const lines = info.split('\r\n');

            let keyCount = 0;
            let expires = 0;
            let avgTTL = 0;

            for (const line of lines) {
                if (line.startsWith('db')) {
                    // Parse: db0:keys=10,expires=2,avg_ttl=1000
                    const match = line.match(/keys=(\d+),expires=(\d+),avg_ttl=(\d+)/);
                    if (match) {
                        keyCount += parseInt(match[1], 10);
                        expires += parseInt(match[2], 10);
                        avgTTL = parseInt(match[3], 10);
                    }
                }
            }

            return {
                keyCount,
                expires,
                avgTTL,
            };
        } catch (error) {
            throw new Error(`Failed to get database info: ${(error as Error).message}`);
        }
    }
}
