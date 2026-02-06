import { Redis, Cluster } from 'ioredis';

/**
 * Command execution result interface
 */
export interface CommandResult {
    command: string;
    result: unknown;
    error?: string;
    executionTime: number;
    timestamp: number;
}

/**
 * Terminal Service for Redis command execution
 */
export class TerminalService {
    constructor(private client: Redis | Cluster) { }

    /**
     * Execute a Redis command
     */
    async executeCommand(command: string): Promise<CommandResult> {
        const startTime = Date.now();
        const timestamp = Date.now();

        try {
            // Parse command into parts
            const parts = this.parseCommand(command);
            if (parts.length === 0) {
                throw new Error('Empty command');
            }

            // Execute command
            const [cmd, ...args] = parts;
            const result = await this.client.call(cmd, ...args);

            const executionTime = Date.now() - startTime;

            return {
                command,
                result,
                executionTime,
                timestamp,
            };
        } catch (error) {
            const executionTime = Date.now() - startTime;
            return {
                command,
                result: null,
                error: (error as Error).message,
                executionTime,
                timestamp,
            };
        }
    }

    /**
     * Parse command string into parts
     * Handles quoted strings properly
     */
    private parseCommand(command: string): string[] {
        const parts: string[] = [];
        let current = '';
        let inQuotes = false;
        let quoteChar = '';

        for (let i = 0; i < command.length; i++) {
            const char = command[i];

            if ((char === '"' || char === "'") && !inQuotes) {
                inQuotes = true;
                quoteChar = char;
            } else if (char === quoteChar && inQuotes) {
                inQuotes = false;
                quoteChar = '';
            } else if (char === ' ' && !inQuotes) {
                if (current) {
                    parts.push(current);
                    current = '';
                }
            } else {
                current += char;
            }
        }

        if (current) {
            parts.push(current);
        }

        return parts;
    }

    /**
     * Get command suggestions based on input
     */
    getCommandSuggestions(input: string): string[] {
        const commonCommands = [
            // String commands
            'GET', 'SET', 'APPEND', 'STRLEN', 'INCR', 'DECR', 'INCRBY', 'DECRBY',
            'GETRANGE', 'SETRANGE', 'GETSET', 'SETNX', 'SETEX', 'PSETEX', 'MGET', 'MSET',

            // List commands
            'LPUSH', 'RPUSH', 'LPOP', 'RPOP', 'LLEN', 'LRANGE', 'LINDEX', 'LSET',
            'LINSERT', 'LREM', 'LTRIM', 'BLPOP', 'BRPOP', 'RPOPLPUSH', 'BRPOPLPUSH',

            // Set commands
            'SADD', 'SREM', 'SMEMBERS', 'SISMEMBER', 'SCARD', 'SPOP', 'SRANDMEMBER',
            'SMOVE', 'SUNION', 'SINTER', 'SDIFF', 'SUNIONSTORE', 'SINTERSTORE', 'SDIFFSTORE',

            // Sorted Set commands
            'ZADD', 'ZREM', 'ZSCORE', 'ZINCRBY', 'ZCARD', 'ZCOUNT', 'ZRANGE', 'ZREVRANGE',
            'ZRANGEBYSCORE', 'ZREVRANGEBYSCORE', 'ZRANK', 'ZREVRANK', 'ZREMRANGEBYRANK',
            'ZREMRANGEBYSCORE', 'ZUNIONSTORE', 'ZINTERSTORE',

            // Hash commands
            'HSET', 'HGET', 'HMSET', 'HMGET', 'HGETALL', 'HDEL', 'HEXISTS', 'HINCRBY',
            'HINCRBYFLOAT', 'HKEYS', 'HVALS', 'HLEN', 'HSETNX',

            // Key commands
            'DEL', 'EXISTS', 'EXPIRE', 'EXPIREAT', 'TTL', 'PTTL', 'PERSIST', 'KEYS',
            'SCAN', 'RANDOMKEY', 'RENAME', 'RENAMENX', 'TYPE', 'DUMP', 'RESTORE',

            // Server commands
            'PING', 'ECHO', 'INFO', 'DBSIZE', 'FLUSHDB', 'FLUSHALL', 'SELECT',
            'SAVE', 'BGSAVE', 'LASTSAVE', 'SHUTDOWN', 'CONFIG', 'CLIENT',

            // Transaction commands
            'MULTI', 'EXEC', 'DISCARD', 'WATCH', 'UNWATCH',

            // Pub/Sub commands
            'PUBLISH', 'SUBSCRIBE', 'UNSUBSCRIBE', 'PSUBSCRIBE', 'PUNSUBSCRIBE',

            // Script commands
            'EVAL', 'EVALSHA', 'SCRIPT',
        ];

        const upperInput = input.toUpperCase();
        return commonCommands.filter(cmd => cmd.startsWith(upperInput));
    }

    /**
     * Get command help
     */
    getCommandHelp(command: string): string {
        const helps: Record<string, string> = {
            GET: 'GET key - Get the value of a key',
            SET: 'SET key value [EX seconds] [PX milliseconds] [NX|XX] - Set the string value of a key',
            DEL: 'DEL key [key ...] - Delete one or more keys',
            EXISTS: 'EXISTS key [key ...] - Determine if a key exists',
            EXPIRE: 'EXPIRE key seconds - Set a key\'s time to live in seconds',
            TTL: 'TTL key - Get the time to live for a key',
            KEYS: 'KEYS pattern - Find all keys matching the given pattern',
            SCAN: 'SCAN cursor [MATCH pattern] [COUNT count] - Incrementally iterate the keys space',
            TYPE: 'TYPE key - Determine the type stored at key',
            LPUSH: 'LPUSH key value [value ...] - Prepend one or multiple values to a list',
            RPUSH: 'RPUSH key value [value ...] - Append one or multiple values to a list',
            LRANGE: 'LRANGE key start stop - Get a range of elements from a list',
            SADD: 'SADD key member [member ...] - Add one or more members to a set',
            SMEMBERS: 'SMEMBERS key - Get all the members in a set',
            ZADD: 'ZADD key score member [score member ...] - Add one or more members to a sorted set',
            ZRANGE: 'ZRANGE key start stop [WITHSCORES] - Return a range of members in a sorted set',
            HSET: 'HSET key field value [field value ...] - Set the string value of a hash field',
            HGET: 'HGET key field - Get the value of a hash field',
            HGETALL: 'HGETALL key - Get all the fields and values in a hash',
            PING: 'PING [message] - Ping the server',
            INFO: 'INFO [section] - Get information and statistics about the server',
            DBSIZE: 'DBSIZE - Return the number of keys in the selected database',
            FLUSHDB: 'FLUSHDB [ASYNC] - Remove all keys from the current database',
            SELECT: 'SELECT index - Change the selected database for the current connection',
        };

        const upperCommand = command.toUpperCase();
        return helps[upperCommand] || `No help available for command: ${command}`;
    }
}
