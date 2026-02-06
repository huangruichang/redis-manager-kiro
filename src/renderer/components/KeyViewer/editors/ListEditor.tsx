import React from 'react';
import { List, Input, Button, Space } from 'antd';
import { PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';

interface ListEditorProps {
    value: string[];
    readOnly: boolean;
    onChange: (value: string[]) => void;
}

export const ListEditor: React.FC<ListEditorProps> = ({ value, readOnly, onChange }) => {
    const handleAdd = () => {
        onChange([...value, '']);
    };

    const handleRemove = (index: number) => {
        const newValue = value.filter((_, i) => i !== index);
        onChange(newValue);
    };

    const handleChange = (index: number, newItem: string) => {
        const newValue = [...value];
        newValue[index] = newItem;
        onChange(newValue);
    };

    return (
        <div>
            <List
                size="small"
                bordered
                dataSource={value}
                renderItem={(item, index) => (
                    <List.Item
                        actions={
                            !readOnly
                                ? [
                                    <Button
                                        type="text"
                                        danger
                                        size="small"
                                        icon={<MinusCircleOutlined />}
                                        onClick={() => handleRemove(index)}
                                    />,
                                ]
                                : []
                        }
                    >
                        <Space style={{ width: '100%' }}>
                            <span style={{ color: '#8c8c8c', minWidth: 40 }}>[{index}]</span>
                            {readOnly ? (
                                <span style={{ fontFamily: 'Monaco, Menlo, Consolas, monospace' }}>
                                    {item}
                                </span>
                            ) : (
                                <Input
                                    value={item}
                                    onChange={(e) => handleChange(index, e.target.value)}
                                    style={{
                                        flex: 1,
                                        fontFamily: 'Monaco, Menlo, Consolas, monospace',
                                    }}
                                />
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
                    Add Item
                </Button>
            )}
        </div>
    );
};
