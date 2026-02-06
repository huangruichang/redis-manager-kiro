import React, { useState, useEffect } from 'react';
import { App, Spin } from 'antd';
import { ConnectionList } from '../components/ConnectionList/ConnectionList';
import { ConnectionForm } from '../components/ConnectionForm/ConnectionForm';
import { useConnectionStore } from '../store/connectionStore';
import { connectionApi } from '../api/connectionApi';
import { ConnectionConfig } from '../../types/connection.types';
import './ConnectionPage.css';

export const ConnectionPage: React.FC = () => {
    const { message } = App.useApp();
    const {
        connections,
        activeConnectionId,
        connectionStatus,
        loading,
        setConnections,
        setActiveConnection,
        setConnectionStatus,
        setLoading,
    } = useConnectionStore();

    const [formVisible, setFormVisible] = useState(false);
    const [editingConnection, setEditingConnection] = useState<ConnectionConfig | undefined>();

    // Load connections on mount
    useEffect(() => {
        loadConnections();
        loadConnectionStatus();
    }, []);

    const loadConnections = async () => {
        try {
            setLoading(true);
            const allConnections = await connectionApi.getAllConnections();
            setConnections(allConnections);

            // Load last active connection
            const lastActiveId = await connectionApi.getLastActive();
            if (lastActiveId) {
                setActiveConnection(lastActiveId);
            }
        } catch (error: any) {
            message.error(error.message || 'Failed to load connections');
        } finally {
            setLoading(false);
        }
    };

    const loadConnectionStatus = async () => {
        try {
            const status = await connectionApi.getStatus();
            setConnectionStatus(status);
            if (status.connectionId) {
                setActiveConnection(status.connectionId);
            }
        } catch (error) {
            // Ignore error if no active connection
        }
    };

    const handleAdd = () => {
        setEditingConnection(undefined);
        setFormVisible(true);
    };

    const handleEdit = (connection: ConnectionConfig) => {
        setEditingConnection(connection);
        setFormVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            // Disconnect if deleting active connection
            if (id === activeConnectionId) {
                await connectionApi.disconnect();
                setActiveConnection(null);
                setConnectionStatus(null);
            }

            await connectionApi.deleteConnection(id);
            message.success('Connection deleted successfully');
            await loadConnections();
        } catch (error: any) {
            message.error(error.message || 'Failed to delete connection');
        }
    };

    const handleConnect = async (id: string) => {
        try {
            setLoading(true);
            await connectionApi.connect(id);
            setActiveConnection(id);
            await loadConnectionStatus();
            message.success('Connected successfully');
        } catch (error: any) {
            message.error(error.message || 'Failed to connect');
            await loadConnectionStatus();
        } finally {
            setLoading(false);
        }
    };

    const handleDisconnect = async () => {
        try {
            setLoading(true);
            await connectionApi.disconnect();
            setActiveConnection(null);
            setConnectionStatus(null);
            message.success('Disconnected successfully');
        } catch (error: any) {
            message.error(error.message || 'Failed to disconnect');
        } finally {
            setLoading(false);
        }
    };

    const handleFormSuccess = async () => {
        await loadConnections();
    };

    return (
        <div className="connection-page">
            <Spin spinning={loading} tip="Loading...">
                <ConnectionList
                    connections={connections}
                    activeConnectionId={activeConnectionId}
                    connectionStatus={connectionStatus?.status || null}
                    onAdd={handleAdd}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onConnect={handleConnect}
                    onDisconnect={handleDisconnect}
                />
            </Spin>

            <ConnectionForm
                visible={formVisible}
                connection={editingConnection}
                onClose={() => setFormVisible(false)}
                onSuccess={handleFormSuccess}
            />
        </div>
    );
};
