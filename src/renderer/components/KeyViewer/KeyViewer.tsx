import React, { useState } from 'react';
import {
    Card,
    Descriptions,
    Button,
    Space,
    Modal,
    Input,
    InputNumber,
    message,
    Popconfirm,
    Tag,
    Spin,
} from 'antd';
import {
    EditOutlined,
    DeleteOutlined,
    SaveOutlined,
    CloseOutlined,
    ClockCircleOutlined,
    SwapOutlined,
} from '@ant-design/icons';
import { KeyDetails } from '../../api/dataBrowserApi';
import { StringEditor } from './editors/StringEditor';
import { ListEditor } from './editors/ListEditor';
import { SetEditor } from './editors/SetEditor';
import { ZSetEditor } from './editors/ZSetEditor';
import { HashEditor } from './editors/HashEditor';
import './KeyViewer.css';

interface KeyViewerProps {
    keyDetails: KeyDetails | null;
    loading: boolean;
    connected?: boolean; // Add connection status
    onUpdate: (key: string, value: unknown, type: string) => Promise<void>;
    onDelete: (key: string) => Promise<void>;
    onRename: (oldKey: string, newKey: string) => Promise<void>;
    onSetTTL: (key: string, ttl: number) => Promise<void>;
    onRefresh: () => void;
}

export const KeyViewer: React.FC<KeyViewerProps> = ({
    keyDetails,
    loading,
    connected = true, // Default to true for backward compatibility
    onUpdate,
    onDelete,
    onRename,
    onSetTTL,
    onRefresh,
}) => {
    const [editing, setEditing] = useState(false);
    const [editedValue, setEditedValue] = useState<unknown>(null);
    const [renameModalVisible, setRenameModalVisible] = useState(false);
    const [newKeyName, setNewKeyName] = useState('');
    const [ttlModalVisible, setTTLModalVisible] = useState(false);
    const [newTTL, setNewTTL] = useState<number>(-1);
    const [saving, setSaving] = useState(false);

    // Exit edit mode and close modals when disconnected
    React.useEffect(() => {
        if (!connected) {
            if (editing) {
                setEditing(false);
                setEditedValue(null);
                message.warning('Connection lost. Edit mode cancelled.');
            }
            if (renameModalVisible) {
                setRenameModalVisible(false);
                message.warning('Connection lost. Rename cancelled.');
            }
            if (ttlModalVisible) {
                setTTLModalVisible(false);
                message.warning('Connection lost. TTL update cancelled.');
            }
        }
    }, [connected, editing, renameModalVisible, ttlModalVisible]);

    if (!keyDetails) {
        return (
            <Card className="key-viewer empty">
                <div className="empty-state">
                    <p>Select a key to view details</p>
                </div>
            </Card>
        );
    }

    const handleEdit = () => {
        setEditedValue(keyDetails.value);
        setEditing(true);
    };

    const handleCancelEdit = () => {
        setEditing(false);
        setEditedValue(null);
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            await onUpdate(keyDetails.key, editedValue, keyDetails.type);
            setEditing(false);
            setEditedValue(null);
            message.success('Key updated successfully');
            onRefresh();
        } catch (error: any) {
            message.error(error.message || 'Failed to update key');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        try {
            await onDelete(keyDetails.key);
            message.success('Key deleted successfully');
        } catch (error: any) {
            message.error(error.message || 'Failed to delete key');
        }
    };

    const handleRename = async () => {
        if (!newKeyName.trim()) {
            message.error('Please enter a new key name');
            return;
        }

        try {
            await onRename(keyDetails.key, newKeyName.trim());
            setRenameModalVisible(false);
            setNewKeyName('');
            message.success('Key renamed successfully');
        } catch (error: any) {
            message.error(error.message || 'Failed to rename key');
        }
    };

    const handleSetTTL = async () => {
        try {
            await onSetTTL(keyDetails.key, newTTL);
            setTTLModalVisible(false);
            message.success('TTL updated successfully');
            onRefresh();
        } catch (error: any) {
            message.error(error.message || 'Failed to set TTL');
        }
    };

    const formatTTL = (ttl: number) => {
        if (ttl === -1) return 'No expiry';
        if (ttl === -2) return 'Expired';
        if (ttl < 60) return `${ttl} seconds`;
        if (ttl < 3600) return `${Math.floor(ttl / 60)} minutes`;
        if (ttl < 86400) return `${Math.floor(ttl / 3600)} hours`;
        return `${Math.floor(ttl / 86400)} days`;
    };

    const renderEditor = () => {
        const value = editing ? editedValue : keyDetails.value;

        switch (keyDetails.type) {
            case 'string':
                return (
                    <StringEditor
                        value={value as string}
                        readOnly={!editing}
                        onChange={setEditedValue}
                    />
                );
            case 'list':
                return (
                    <ListEditor
                        value={value as string[]}
                        readOnly={!editing}
                        onChange={setEditedValue}
                    />
                );
            case 'set':
                return (
                    <SetEditor
                        value={value as string[]}
                        readOnly={!editing}
                        onChange={setEditedValue}
                    />
                );
            case 'zset':
                return (
                    <ZSetEditor
                        value={value as Array<{ member: string; score: number }>}
                        readOnly={!editing}
                        onChange={setEditedValue}
                    />
                );
            case 'hash':
                return (
                    <HashEditor
                        value={value as Record<string, string>}
                        readOnly={!editing}
                        onChange={setEditedValue}
                    />
                );
            default:
                return <div>Unsupported type: {keyDetails.type}</div>;
        }
    };

    return (
        <Spin spinning={loading}>
            <Card
                className="key-viewer"
                title={
                    <Space>
                        <span className="key-name">{keyDetails.key}</span>
                        <Tag color="blue">{keyDetails.type.toUpperCase()}</Tag>
                        {!connected && <Tag color="red">Disconnected</Tag>}
                    </Space>
                }
                extra={
                    <Space>
                        {editing ? (
                            <>
                                <Button
                                    type="primary"
                                    icon={<SaveOutlined />}
                                    onClick={handleSave}
                                    loading={saving}
                                    disabled={!connected}
                                >
                                    Save
                                </Button>
                                <Button icon={<CloseOutlined />} onClick={handleCancelEdit}>
                                    Cancel
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button
                                    icon={<EditOutlined />}
                                    onClick={handleEdit}
                                    disabled={!connected}
                                >
                                    Edit
                                </Button>
                                <Button
                                    icon={<SwapOutlined />}
                                    onClick={() => {
                                        setNewKeyName(keyDetails.key);
                                        setRenameModalVisible(true);
                                    }}
                                    disabled={!connected}
                                >
                                    Rename
                                </Button>
                                <Button
                                    icon={<ClockCircleOutlined />}
                                    onClick={() => {
                                        setNewTTL(keyDetails.ttl);
                                        setTTLModalVisible(true);
                                    }}
                                    disabled={!connected}
                                >
                                    TTL
                                </Button>
                                <Popconfirm
                                    title="Delete Key"
                                    description="Are you sure you want to delete this key?"
                                    onConfirm={handleDelete}
                                    okText="Yes"
                                    cancelText="No"
                                    disabled={!connected}
                                >
                                    <Button
                                        danger
                                        icon={<DeleteOutlined />}
                                        disabled={!connected}
                                    >
                                        Delete
                                    </Button>
                                </Popconfirm>
                            </>
                        )}
                    </Space>
                }
            >
                <Descriptions column={2} size="small" bordered style={{ marginBottom: 16 }}>
                    <Descriptions.Item label="Type">{keyDetails.type}</Descriptions.Item>
                    <Descriptions.Item label="Size">{keyDetails.size}</Descriptions.Item>
                    <Descriptions.Item label="TTL">{formatTTL(keyDetails.ttl)}</Descriptions.Item>
                    {keyDetails.encoding && (
                        <Descriptions.Item label="Encoding">{keyDetails.encoding}</Descriptions.Item>
                    )}
                </Descriptions>

                <div className="key-value-editor">{renderEditor()}</div>
            </Card>

            {/* Rename Modal */}
            <Modal
                title="Rename Key"
                open={renameModalVisible}
                onOk={handleRename}
                onCancel={() => setRenameModalVisible(false)}
            >
                <Space direction="vertical" style={{ width: '100%' }}>
                    <div>
                        <strong>Current Key:</strong> {keyDetails.key}
                    </div>
                    <Input
                        placeholder="Enter new key name"
                        value={newKeyName}
                        onChange={(e) => setNewKeyName(e.target.value)}
                        onPressEnter={handleRename}
                    />
                </Space>
            </Modal>

            {/* TTL Modal */}
            <Modal
                title="Set TTL"
                open={ttlModalVisible}
                onOk={handleSetTTL}
                onCancel={() => setTTLModalVisible(false)}
            >
                <Space direction="vertical" style={{ width: '100%' }}>
                    <div>
                        <strong>Current TTL:</strong> {formatTTL(keyDetails.ttl)}
                    </div>
                    <InputNumber
                        style={{ width: '100%' }}
                        placeholder="Enter TTL in seconds (-1 for no expiry)"
                        value={newTTL}
                        onChange={(value) => setNewTTL(value || -1)}
                        min={-1}
                    />
                    <div style={{ color: '#8c8c8c', fontSize: 12 }}>
                        Enter -1 for no expiry, or a positive number for seconds
                    </div>
                </Space>
            </Modal>
        </Spin>
    );
};
