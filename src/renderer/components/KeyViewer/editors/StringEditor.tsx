import React from 'react';
import { Input } from 'antd';

const { TextArea } = Input;

interface StringEditorProps {
    value: string;
    readOnly: boolean;
    onChange: (value: string) => void;
}

export const StringEditor: React.FC<StringEditorProps> = ({ value, readOnly, onChange }) => {
    return (
        <TextArea
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            readOnly={readOnly}
            autoSize={{ minRows: 10, maxRows: 30 }}
            style={{
                fontFamily: 'Monaco, Menlo, Consolas, monospace',
                fontSize: 13,
            }}
        />
    );
};
