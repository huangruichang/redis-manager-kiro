import React from 'react';
import { List, Input, Button, Space } from 'antd';
import { PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';

interface SetEditorProps {
    value: string[];
    readOnly: boolean;
    onChange: (value: string[]) => void;
}

export const SetEditor: React.FC<SetEditorProps> = ({ value, readOnly, onChange }) => {
    const handleAdd = () => {
        onChange([...value, '']);
    };

    const handleRemove = (member: string) => {
        const newValue = value.filter((m) => m !== member);
        onChange(newValue);
    };

    const handleChange = (oldMember: string, newMember: string) => {
        const newValue = value.map((m) => (m === oldMember ? newMember : m));
        onChange(newValue);
    };

    return (
        <div>
            <List
                size="small"
                bordered
                dataSource={value}
                renderItem={(member) => (
                    <List.Item
                        actions={
                            !readOnly
                                ? [
                                    <Button
                                        type="text"
                                        danger
                                        size="small"
                                        icon={<MinusCircleOutlined />}
                                        onClick={() => handleRemove(member)}
                                    />,
                                ]
                                : []
                        }
                    >
                        {readOnly ? (
                            <span style={{ fontFamily: 'Monaco, Menlo, Consolas, monospace' }}>
                                {member}
                            </span>
                        ) : (
                            <Input
                                value={member}
                                onChange={(e) => handleChange(member, e.target.value)}
                                style={{
                                    flex: 1,
                                    fontFamily: 'Monaco, Menlo, Consolas, monospace',
                                }}
                            />
                        )}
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
