import Store from 'electron-store';
import { randomUUID } from 'crypto';
import { ConnectionConfig } from '../../types/connection.types';
import { encryptPassword, decryptPassword } from '../utils/crypto';

interface StoreSchema {
    connections: ConnectionConfig[];
    lastActiveConnectionId: string | null;
}

/**
 * Connection store for persisting connection configurations
 */
export class ConnectionStore {
    private store: Store<StoreSchema>;

    constructor() {
        this.store = new Store<StoreSchema>({
            name: 'connections',
            defaults: {
                connections: [],
                lastActiveConnectionId: null,
            },
        });
    }

    /**
     * Save a new connection configuration
     */
    saveConnection(config: Omit<ConnectionConfig, 'id' | 'createdAt' | 'updatedAt'>): ConnectionConfig {
        const connections = this.store.get('connections');

        // Check for duplicate name
        if (connections.some((conn) => conn.name === config.name)) {
            throw new Error(`Connection with name "${config.name}" already exists`);
        }

        const newConnection: ConnectionConfig = {
            ...config,
            id: randomUUID(),
            password: config.password ? encryptPassword(config.password) : undefined,
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };

        connections.push(newConnection);
        this.store.set('connections', connections);

        return this.decryptConnection(newConnection);
    }

    /**
     * Get all connection configurations
     */
    getConnections(): ConnectionConfig[] {
        const connections = this.store.get('connections');
        return connections.map((conn) => this.decryptConnection(conn));
    }

    /**
     * Get a connection by ID
     */
    getConnection(id: string): ConnectionConfig | undefined {
        const connections = this.store.get('connections');
        const connection = connections.find((conn) => conn.id === id);
        return connection ? this.decryptConnection(connection) : undefined;
    }

    /**
     * Update an existing connection configuration
     */
    updateConnection(
        id: string,
        updates: Partial<Omit<ConnectionConfig, 'id' | 'createdAt' | 'updatedAt'>>
    ): ConnectionConfig {
        const connections = this.store.get('connections');
        const index = connections.findIndex((conn) => conn.id === id);

        if (index === -1) {
            throw new Error(`Connection with ID "${id}" not found`);
        }

        // Check for duplicate name if name is being updated
        if (updates.name && updates.name !== connections[index].name) {
            if (connections.some((conn) => conn.id !== id && conn.name === updates.name)) {
                throw new Error(`Connection with name "${updates.name}" already exists`);
            }
        }

        const updatedConnection: ConnectionConfig = {
            ...connections[index],
            ...updates,
            password: updates.password ? encryptPassword(updates.password) : connections[index].password,
            updatedAt: Date.now(),
        };

        connections[index] = updatedConnection;
        this.store.set('connections', connections);

        return this.decryptConnection(updatedConnection);
    }

    /**
     * Delete a connection configuration
     */
    deleteConnection(id: string): void {
        const connections = this.store.get('connections');
        const filteredConnections = connections.filter((conn) => conn.id !== id);

        if (filteredConnections.length === connections.length) {
            throw new Error(`Connection with ID "${id}" not found`);
        }

        this.store.set('connections', filteredConnections);

        // Clear last active if it was deleted
        if (this.store.get('lastActiveConnectionId') === id) {
            this.store.set('lastActiveConnectionId', null);
        }
    }

    /**
     * Get the last active connection ID
     */
    getLastActiveConnectionId(): string | null {
        return this.store.get('lastActiveConnectionId');
    }

    /**
     * Set the last active connection ID
     */
    setLastActiveConnectionId(id: string | null): void {
        this.store.set('lastActiveConnectionId', id);
    }

    /**
     * Get the last active connection configuration
     */
    getLastActiveConnection(): ConnectionConfig | null {
        const id = this.getLastActiveConnectionId();
        if (!id) return null;

        const connection = this.getConnection(id);
        return connection || null;
    }

    /**
     * Decrypt password in connection config
     */
    private decryptConnection(config: ConnectionConfig): ConnectionConfig {
        return {
            ...config,
            password: config.password ? decryptPassword(config.password) : undefined,
        };
    }
}
