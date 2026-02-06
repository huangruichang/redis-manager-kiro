import Redis, { Cluster, RedisOptions, ClusterOptions } from 'ioredis';
import {
    ConnectionConfig,
    ConnectionMode,
    ConnectionStatus,
    ConnectionTestResult,
    ConnectionStatusInfo,
} from '../../types/connection.types';
import { validateConnectionConfig } from '../utils/validation';

/**
 * Connection Manager for managing Redis client instances
 */
export class ConnectionManager {
    private client: Redis | Cluster | null = null;
    private currentConfig: ConnectionConfig | null = null;
    private status: ConnectionStatus = ConnectionStatus.DISCONNECTED;
    private statusError: string | undefined;

    /**
     * Test a connection configuration
     */
    async testConnection(config: Partial<ConnectionConfig>): Promise<ConnectionTestResult> {
        try {
            // Validate configuration
            validateConnectionConfig(config);

            // Create temporary client
            const tempClient = this.createClient(config as ConnectionConfig);

            // Set timeout for connection test
            const timeoutPromise = new Promise<never>((_, reject) => {
                setTimeout(() => reject(new Error('Connection test timeout')), 5000);
            });

            // Test connection by pinging
            await Promise.race([tempClient.ping(), timeoutPromise]);

            // Get server info
            const info = await tempClient.info('server');
            const serverInfo = this.parseServerInfo(info);

            // Close temporary client
            await tempClient.quit();

            return {
                success: true,
                message: 'Connection successful',
                serverInfo,
            };
        } catch (error) {
            return {
                success: false,
                message: `Connection failed: ${(error as Error).message}`,
            };
        }
    }

    /**
     * Connect to Redis server
     */
    async connect(config: ConnectionConfig): Promise<void> {
        try {
            // Disconnect existing connection
            if (this.client) {
                await this.disconnect();
            }

            // Validate configuration
            validateConnectionConfig(config);

            // Update status
            this.status = ConnectionStatus.CONNECTING;
            this.currentConfig = config;
            this.statusError = undefined;

            // Create client
            this.client = this.createClient(config);

            // Wait for connection
            await this.client.ping();

            // Update status
            this.status = ConnectionStatus.CONNECTED;
        } catch (error) {
            this.status = ConnectionStatus.ERROR;
            this.statusError = (error as Error).message;
            this.client = null;
            this.currentConfig = null;
            throw new Error(`Failed to connect: ${(error as Error).message}`);
        }
    }

    /**
     * Disconnect from Redis server
     */
    async disconnect(): Promise<void> {
        if (this.client) {
            try {
                await this.client.quit();
            } catch (error) {
                console.error('Error disconnecting:', error);
            } finally {
                this.client = null;
                this.currentConfig = null;
                this.status = ConnectionStatus.DISCONNECTED;
                this.statusError = undefined;
            }
        }
    }

    /**
     * Get current connection status
     */
    getStatus(): ConnectionStatusInfo {
        return {
            status: this.status,
            config: this.currentConfig || undefined,
            error: this.statusError,
        };
    }

    /**
     * Get current Redis client
     */
    getClient(): Redis | Cluster | null {
        return this.client;
    }

    /**
     * Check if connected
     */
    isConnected(): boolean {
        return this.status === ConnectionStatus.CONNECTED && this.client !== null;
    }

    /**
     * Create Redis client based on configuration
     */
    private createClient(config: ConnectionConfig): Redis | Cluster {
        if (config.mode === ConnectionMode.CLUSTER) {
            // Create cluster client
            const nodes = config.clusterNodes || [];
            const options: ClusterOptions = {
                redisOptions: {
                    password: config.password,
                    db: config.database,
                    tls: config.ssl ? {} : undefined,
                },
                clusterRetryStrategy: (times) => {
                    if (times > 3) return null;
                    return Math.min(times * 100, 2000);
                },
            };

            return new Cluster(nodes, options);
        } else {
            // Create standalone client
            const options: RedisOptions = {
                host: config.host,
                port: config.port,
                password: config.password,
                db: config.database,
                tls: config.ssl ? {} : undefined,
                retryStrategy: (times) => {
                    if (times > 3) return null;
                    return Math.min(times * 100, 2000);
                },
            };

            return new Redis(options);
        }
    }

    /**
     * Parse server info from Redis INFO command
     */
    private parseServerInfo(info: string): {
        version: string;
        mode: string;
        uptime: number;
    } {
        const lines = info.split('\r\n');
        const result = {
            version: 'unknown',
            mode: 'standalone',
            uptime: 0,
        };

        for (const line of lines) {
            if (line.startsWith('redis_version:')) {
                result.version = line.split(':')[1];
            } else if (line.startsWith('redis_mode:')) {
                result.mode = line.split(':')[1];
            } else if (line.startsWith('uptime_in_seconds:')) {
                result.uptime = parseInt(line.split(':')[1], 10);
            }
        }

        return result;
    }
}
