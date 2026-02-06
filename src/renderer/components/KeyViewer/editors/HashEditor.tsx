import React from 'react';
import { List, Input, Button, Space } from 'antd';
import { PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';

interface HashEditorProps {
    value: Record<string, string>;
    readOnly: boolean;
    onChange: (value: Record<string, string>) => void;
}

export const HashEditor: React.FC<HashEditorProps> = ({ value, readOnly, onChange }) => {
    const entries = Object.entries(value);

    const handleAdd = () => {
        onChange({ ...value, '': '' });
    };

    const handleRemove = (field: string) => {
        const newValue = { ...value };
        delete newValue[field];
        onChange(newValue);
    };

    const handleChangeField = (oldField: string, newField: string) => {
        const newValue: Record<string, string> = {};
        Object.entries(value).forEach(([k, v]) => {
            if (k === oldField) {
                newValue[newField] = v;
            } else {
                newValue[k] = v;
            }
        });
        onChange(newValue);
    };

    const handleChangeValue = (field: string, newVal: string) => {
        onChange({ ...value, [field]: newVal });
    };

    return (
        <div>
            <List
                size="small"
                bordered
                dataSource={entries}
                renderItem={([field, val]) => (
                    <List.Item
                        actions={
                            !readOnly
                                ? [
                                    <Button
                                        type="text"
                                        danger
                                        size="small"
                                        icon={<MinusCircleOutlined />}
                                        onClick={() => handleRemove(field)}
                                    />,
                                ]
                                : []
                        }
                    >
                        <Space style={{ width: '100%' }}>
                            {readOnly ? (
                                <>
                                    <span
                                        style={{
                                            fontFamily: 'Monaco, Menlo, Consolas, monospace',
                                            fontWeight: 600,
                                            minWidth: 150,
                                        }}
                                    >
                                        {field}
                                    </span>
                                    <span
                                        style={{
                                            fontFamily: 'Monaco, Menlo, Consolas, monospace',
                                            flex: 1,
                                        }}
                                    >
                                        {val}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <Input
                                        value={field}
                                        onChange={(e) => handleChangeField(field, e.target.value)}
                                        placeholder="Field"
                                        style={{
                                            width: 200,
                                            fontFamily: 'Monaco, Menlo, Consolas, monospace',
                                        }}
                                    />
                                    <Input
                                        value={val}
                                        onChange={(e) => handleChangeValue(field, e.target.value)}
                                        placeholder="Value"
                                        style={{
                                            flex: 1,
                                            fontFamily: 'Monaco, Menlo, Consolas, monospace',
                                        }}
                                    />
                                </>
                            )}
                        </Space>
                    </List.Item>
                )}
            />
            {!readOnly && (
                <Button
                    type="dashed"
                    onClick={handleAdd}
                    block
                    icon={<PlusOutlined />}
                    style={{ marginTop: 8 }}
                >
                    Add Field
                </Button>
            )}
        </div>
    );
};
