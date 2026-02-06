import React from 'react';
import { List, Button, Tag, Space, Popconfirm, Tooltip } from 'antd';
import {
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
    LinkOutlined,
    DisconnectOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
} from '@ant-design/icons';
import { ConnectionConfig, ConnectionMode, ConnectionStatus } from '../../../types/connection.types';
import './ConnectionList.css';

interface ConnectionListProps {
    connections: ConnectionConfig[];
    activeConnectionId: string | null;
    connectionStatus: ConnectionStatus | null;
    onAdd: () => void;
    onEdit: (connection: ConnectionConfig) => void;
    onDelete: (id: string) => void;
    onConnect: (id: string) => void;
    onDisconnect: () => void;
}

export const ConnectionList: React.FC<ConnectionListProps> = ({
    connections,
    activeConnectionId,
    connectionStatus,
    onAdd,
    onEdit,
    onDelete,
    onConnect,
    onDisconnect,
}) => {
    const getStatusIcon = (connectionId: string) => {
        if (connectionId !== activeConnectionId) {
            return null;
        }

        if (connectionStatus === ConnectionStatus.CONNECTED) {
            return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
        } else if (connectionStatus === ConnectionStatus.CONNECTING) {
            return <CheckCircleOutlined style={{ color: '#faad14' }} spin />;
        } else if (connectionStatus === ConnectionStatus.ERROR) {
            return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />;
        }
        return null;
    };

    const isConnected = (connectionId: string) => {
        return connectionId === activeConnectionId && connectionStatus === ConnectionStatus.CONNECTED;
    };

    return (
        <div className="connection-list">
            <div className="connection-list-header">
                <h3>Connections</h3>
                <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>
                    New Connection
                </Button>
            </div>

            <List
                className="connection-list-items"
                dataSource={connections}
                locale={{ emptyText: 'No connections yet. Click "New Connection" to add one.' }}
                renderItem={(connection) => (
                    <List.Item
                        key={connection.id}
                        className={`connection-item ${connection.id === activeConnectionId ? 'active' : ''}`}
                        actions={[
                            <Tooltip title={isConnected(connection.id) ? 'Disconnect' : 'Connect'}>
                                <Button
                                    type="text"
                                    icon={
                                        isConnected(connection.id) ? (
                                            <DisconnectOutlined />
                                        ) : (
                                            <LinkOutlined />
                                        )
                                    }
                                    onClick={() =>
                                        isConnected(connection.id)
                                            ? onDisconnect()
                                            : onConnect(connection.id)
                                    }
                                />
                            </Tooltip>,
                            <Tooltip title="Edit">
                                <Button
                                    type="text"
                                    icon={<EditOutlined />}
                                    onClick={() => onEdit(connection)}
                                />
                            </Tooltip>,
                            <Popconfirm
                                title="Delete Connection"
                                description="Are you sure you want to delete this connection?"
                                onConfirm={() => onDelete(connection.id)}
                                okText="Yes"
                                cancelText="No"
                            >
                                <Tooltip title="Delete">
                                    <Button type="text" danger icon={<DeleteOutlined />} />
                                </Tooltip>
                            </Popconfirm>,
                        ]}
                    >
                        <List.Item.Meta
                            avatar={getStatusIcon(connection.id)}
                            title={
                                <Space>
                                    <span>{connection.name}</span>
                                    <Tag color={connection.mode === ConnectionMode.STANDALONE ? 'blue' : 'purple'}>
                                        {connection.mode}
                                    </Tag>
                                </Space>
                            }
                            description={
                                connection.mode === ConnectionMode.STANDALONE
                                    ? `${connection.host}:${connection.port}`
                                    : `${connection.clusterNodes?.length || 0} nodes`
                            }
                        />
                    </List.Item>
                )}
            />
        </div>
    );
};
