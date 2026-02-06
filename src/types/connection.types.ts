/**
 * Redis connection mode
 */
export const ConnectionMode = {
    STANDALONE: 'standalone',
    CLUSTER: 'cluster',
} as const;

export type ConnectionMode = (typeof ConnectionMode)[keyof typeof ConnectionMode];

/**
 * Redis connection status
 */
export const ConnectionStatus = {
    DISCONNECTED: 'disconnected',
    CONNECTING: 'connecting',
    CONNECTED: 'connected',
    ERROR: 'error',
} as const;

export type ConnectionStatus = (typeof ConnectionStatus)[keyof typeof ConnectionStatus];

/**
 * Cluster node configuration
 */
export interface ClusterNode {
    host: string;
    port: number;
}

/**
 * Redis connection configuration
 */
export interface ConnectionConfig {
    id: string;
    name: string;
    host: string;
    port: number;
    password?: string;
    database: number;
    mode: ConnectionMode;
    clusterNodes?: ClusterNode[];
    ssl?: boolean;
    createdAt: number;
    updatedAt: number;
}

/**
 * Connection test result
 */
export interface ConnectionTestResult {
    success: boolean;
    message: string;
    serverInfo?: {
        version: string;
        mode: string;
        uptime: number;
    };
}

/**
 * Connection status info
 */
export interface ConnectionStatusInfo {
    status: ConnectionStatus;
    config?: ConnectionConfig;
    error?: string;
}
