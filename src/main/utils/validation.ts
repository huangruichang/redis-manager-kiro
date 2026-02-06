import { ConnectionConfig, ConnectionMode, ClusterNode } from '../../types/connection.types';

/**
 * Validation error
 */
export class ValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'ValidationError';
    }
}

/**
 * Validate port number
 */
export function validatePort(port: number): void {
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new ValidationError('Port must be an integer between 1 and 65535');
    }
}

/**
 * Validate database index
 */
export function validateDatabase(database: number): void {
    if (!Number.isInteger(database) || database < 0 || database > 15) {
        throw new ValidationError('Database index must be an integer between 0 and 15');
    }
}

/**
 * Validate connection name
 */
export function validateName(name: string): void {
    if (!name || name.trim().length === 0) {
        throw new ValidationError('Connection name is required');
    }

    if (name.length > 100) {
        throw new ValidationError('Connection name must be less than 100 characters');
    }
}

/**
 * Validate host
 */
export function validateHost(host: string): void {
    if (!host || host.trim().length === 0) {
        throw new ValidationError('Host is required');
    }
}

/**
 * Validate cluster nodes
 */
export function validateClusterNodes(nodes?: ClusterNode[]): void {
    if (!nodes || nodes.length === 0) {
        throw new ValidationError('At least one cluster node is required for cluster mode');
    }

    nodes.forEach((node, index) => {
        try {
            validateHost(node.host);
            validatePort(node.port);
        } catch (error) {
            throw new ValidationError(
                `Invalid cluster node at index ${index}: ${(error as Error).message}`
            );
        }
    });
}

/**
 * Validate connection configuration
 */
export function validateConnectionConfig(
    config: Partial<ConnectionConfig>,
    isUpdate = false
): void {
    // Validate required fields for new connections
    if (!isUpdate) {
        if (!config.name) {
            throw new ValidationError('Connection name is required');
        }
        if (!config.host) {
            throw new ValidationError('Host is required');
        }
        if (config.port === undefined) {
            throw new ValidationError('Port is required');
        }
        if (config.database === undefined) {
            throw new ValidationError('Database index is required');
        }
        if (!config.mode) {
            throw new ValidationError('Connection mode is required');
        }
    }

    // Validate fields if provided
    if (config.name !== undefined) {
        validateName(config.name);
    }

    if (config.host !== undefined) {
        validateHost(config.host);
    }

    if (config.port !== undefined) {
        validatePort(config.port);
    }

    if (config.database !== undefined) {
        validateDatabase(config.database);
    }

    // Validate cluster nodes for cluster mode
    if (config.mode === ConnectionMode.CLUSTER) {
        validateClusterNodes(config.clusterNodes);
    }
}
