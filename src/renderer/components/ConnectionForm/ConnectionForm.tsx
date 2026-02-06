import React, { useState, useEffect } from 'react';
import {
    Modal,
    Form,
    Input,
    InputNumber,
    Radio,
    Button,
    Space,
    App,
    Spin,
    Alert,
    Divider,
} from 'antd';
import { PlusOutlined, MinusCircleOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { ConnectionConfig, ConnectionMode, ClusterNode } from '../../../types/connection.types';
import { connectionApi } from '../../api/connectionApi';
import './ConnectionForm.css';

interface ConnectionFormProps {
    visible: boolean;
    connection?: ConnectionConfig;
    onClose: () => void;
    onSuccess: () => void;
}

export const ConnectionForm: React.FC<ConnectionFormProps> = ({
    visible,
    connection,
    onClose,
    onSuccess,
}) => {
    const { message } = App.useApp();
    const [form] = Form.useForm();
    const [mode, setMode] = useState<ConnectionMode>(ConnectionMode.STANDALONE);
    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (visible) {
            if (connection) {
                form.setFieldsValue(connection);
                setMode(connection.mode);
            } else {
                form.resetFields();
                setMode(ConnectionMode.STANDALONE);
            }
            setTestResult(null);
        }
    }, [visible, connection, form]);

    const handleTest = async () => {
        try {
            await form.validateFields();
            const values = form.getFieldsValue();

            setTesting(true);
            setTestResult(null);

            const result = await connectionApi.testConnection(values);

            setTestResult({
                success: result.success,
                message: result.success
                    ? `Connected successfully! Redis version: ${result.serverInfo?.redis_version || 'unknown'}`
                    : result.error || 'Connection failed',
            });
        } catch (error: any) {
            if (error.errorFields) {
                message.error('Please fill in all required fields');
            } else {
                setTestResult({
                    success: false,
                    message: error.message || 'Connection test failed',
                });
            }
        } finally {
            setTesting(false);
        }
    };

    const handleSubmit = async () => {
        try {
            await form.validateFields();
            const values = form.getFieldsValue();

            setSaving(true);

            if (connection) {
                await connectionApi.updateConnection({ ...values, id: connection.id });
                message.success('Connection updated successfully');
            } else {
                await connectionApi.saveConnection(values);
                message.success('Connection created successfully');
            }

            onSuccess();
            onClose();
        } catch (error: any) {
            if (error.errorFields) {
                message.error('Please fill in all required fields');
            } else {
                message.error(error.message || 'Failed to save connection');
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            title={connection ? 'Edit Connection' : 'New Connection'}
            open={visible}
            onCancel={onClose}
            width={600}
            footer={[
                <Button key="test" onClick={handleTest} loading={testing}>
                    Test Connection
                </Button>,
                <Button key="cancel" onClick={onClose}>
                    Cancel
                </Button>,
                <Button key="submit" type="primary" onClick={handleSubmit} loading={saving}>
                    {connection ? 'Update' : 'Create'}
                </Button>,
            ]}
        >
            <Form form={form} layout="vertical" initialValues={{ mode: ConnectionMode.STANDALONE, port: 6379, database: 0 }}>
                <Form.Item
                    name="name"
                    label="Connection Name"
                    rules={[
                        { required: true, message: 'Please enter connection name' },
                        { min: 1, max: 50, message: 'Name must be between 1 and 50 characters' },
                    ]}
                >
                    <Input placeholder="My Redis Server" />
                </Form.Item>

                <Form.Item name="mode" label="Connection Mode">
                    <Radio.Group onChange={(e) => setMode(e.target.value)}>
                        <Radio value={ConnectionMode.STANDALONE}>Standalone</Radio>
                        <Radio value={ConnectionMode.CLUSTER}>Cluster</Radio>
                    </Radio.Group>
                </Form.Item>

                {mode === ConnectionMode.STANDALONE ? (
                    <>
                        <Space style={{ width: '100%' }} size="large">
                            <Form.Item
                                name="host"
                                label="Host"
                                rules={[{ required: true, message: 'Please enter host' }]}
                                style={{ flex: 1 }}
                            >
                                <Input placeholder="localhost" />
                            </Form.Item>

                            <Form.Item
                                name="port"
                                label="Port"
                                rules={[
                                    { required: true, message: 'Please enter port' },
                                    { type: 'number', min: 1, max: 65535, message: 'Invalid port' },
                                ]}
                            >
                                <InputNumber placeholder="6379" style={{ width: '100%' }} />
                            </Form.Item>
                        </Space>

                        <Form.Item
                            name="database"
                            label="Database"
                            rules={[
                                { required: true, message: 'Please enter database index' },
                                { type: 'number', min: 0, max: 15, message: 'Database must be 0-15' },
                            ]}
                        >
                            <InputNumber placeholder="0" style={{ width: '100%' }} />
                        </Form.Item>
                    </>
                ) : (
                    <Form.List name="clusterNodes">
                        {(fields, { add, remove }) => (
                            <>
                                <div style={{ marginBottom: 8 }}>
                                    <strong>Cluster Nodes</strong>
                                </div>
                                {fields.map((field, index) => (
                                    <Space key={field.key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                                        <Form.Item
                                            {...field}
                                            name={[field.name, 'host']}
                                            rules={[{ required: true, message: 'Host required' }]}
                                            style={{ marginBottom: 0, flex: 1 }}
                                        >
                                            <Input placeholder="Host" />
                                        </Form.Item>
                                        <Form.Item
                                            {...field}
                                            name={[field.name, 'port']}
                                            rules={[
                                                { required: true, message: 'Port required' },
                                                { type: 'number', min: 1, max: 65535, message: 'Invalid port' },
                                            ]}
                                            style={{ marginBottom: 0 }}
                                        >
                                            <InputNumber placeholder="Port" />
                                        </Form.Item>
                                        <MinusCircleOutlined onClick={() => remove(field.name)} />
                                    </Space>
                                ))}
                                <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                                    Add Node
                                </Button>
                            </>
                        )}
                    </Form.List>
                )}

                <Divider />

                <Form.Item name="password" label="Password (Optional)">
                    <Input.Password placeholder="Leave empty if no password" />
                </Form.Item>

                {testResult && (
                    <Alert
                        message={testResult.success ? 'Connection Successful' : 'Connection Failed'}
                        description={testResult.message}
                        type={testResult.success ? 'success' : 'error'}
                        showIcon
                        icon={testResult.success ? <CheckCircleOutlined /> : undefined}
                        style={{ marginTop: 16 }}
                    />
                )}
            </Form>
        </Modal>
    );
};
