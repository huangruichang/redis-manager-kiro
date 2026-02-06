import React from 'react';
import { List, Input, InputNumber, Button, Space } from 'antd';
import { PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';

interface ZSetEditorProps {
    value: Array<{ member: string; score: number }>;
    readOnly: boolean;
    onChange: (value: Array<{ member: string; score: number }>) => void;
}

export const ZSetEditor: React.FC<ZSetEditorProps> = ({ value, readOnly, onChange }) => {
    const handleAdd = () => {
        onChange([...value, { member: '', score: 0 }]);
    };

    const handleRemove = (index: number) => {
        const newValue = value.filter((_, i) => i !== index);
        onChange(newValue);
    };

    const handleChangeMember = (index: number, newMember: string) => {
        const newValue = [...value];
        newValue[index] = { ...newValue[index], member: newMember };
        onChange(newValue);
    };

    const handleChangeScore = (index: number, newScore: number) => {
        const newValue = [...value];
        newValue[index] = { ...newValue[index], score: newScore };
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
                            {readOnly ? (
                                <>
                                    <span
                                        style={{
                                            fontFamily: 'Monaco, Menlo, Consolas, monospace',
                                            flex: 1,
                                        }}
                                    >
                                        {item.member}
                                    </span>
                                    <span
                                        style={{
                                            color: '#1890ff',
                                            fontWeight: 600,
                                            minWidth: 80,
                                            textAlign: 'right',
                                        }}
                                    >
                                        {item.score}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <Input
                                        value={item.member}
                                        onChange={(e) => handleChangeMember(index, e.target.value)}
                                        placeholder="Member"
                                        style={{
                                            flex: 1,
                                            fontFamily: 'Monaco, Menlo, Consolas, monospace',
                                        }}
                                    />
                                    <InputNumber
                                        value={item.score}
                                        onChange={(val) => handleChangeScore(index, val || 0)}
                                        placeholder="Score"
                                        style={{ width: 120 }}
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
                    Add Member
                </Button>
            )}
        </div>
    );
};
