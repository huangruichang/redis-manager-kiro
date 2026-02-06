import React, { useState } from 'react';
import { List, Input, Button, Tag, Space, Empty, Spin, Tooltip } from 'antd';
import {
    SearchOutlined,
    ReloadOutlined,
    DatabaseOutlined,
    ClockCircleOutlined,
} from '@ant-design/icons';
import { KeyInfo } from '../../api/dataBrowserApi';
import './KeyList.css';

const { Search } = Input;

interface KeyListProps {
    keys: KeyInfo[];
    selectedKey: string | null;
    loading: boolean;
    hasMore: boolean;
    keyCount: number;
    onSearch: (pattern: string) => void;
    onLoadMore: () => void;
    onSelectKey: (key: string) => void;
    onRefresh: () => void;
}

export const KeyList: React.FC<KeyListProps> = ({
    keys,
    selectedKey,
    loading,
    hasMore,
    keyCount,
    onSearch,
    onLoadMore,
    onSelectKey,
    onRefresh,
}) => {
    const [searchValue, setSearchValue] = useState('*');

    const handleSearch = (value: string) => {
        const pattern = value.trim() || '*';
        setSearchValue(pattern);
        onSearch(pattern);
    };

    const getTypeColor = (type: string) => {
        const colors: Record<string, string> = {
            string: 'blue',
            list: 'green',
            set: 'orange',
            zset: 'purple',
            hash: 'cyan',
        };
        return colors[type] || 'default';
    };

    const formatTTL = (ttl: number) => {
        if (ttl === -1) return 'No expiry';
        if (ttl === -2) return 'Expired';
        if (ttl < 60) return `${ttl}s`;
        if (ttl < 3600) return `${Math.floor(ttl / 60)}m`;
        if (ttl < 86400) return `${Math.floor(ttl / 3600)}h`;
        return `${Math.floor(ttl / 86400)}d`;
    };

    return (
        <div className="key-list">
            <div className="key-list-header">
                <Space direction="vertical" style={{ width: '100%' }} size="middle">
                    <div className="key-list-stats">
                        <Space>
                            <DatabaseOutlined />
                            <span>Total Keys: {keyCount}</span>
                        </Space>
                        <Tooltip title="Refresh">
                            <Button
                                type="text"
                                icon={<ReloadOutlined />}
                                onClick={onRefresh}
                                loading={loading}
                            />
                        </Tooltip>
                    </div>

                    <Search
                        placeholder="Search keys (e.g., user:*, *name*)"
                        value={searchValue}
                        onChange={(e) => setSearchValue(e.target.value)}
                        onSearch={handleSearch}
                        enterButton={<SearchOutlined />}
                        allowClear
                    />
                </Space>
            </div>

            <div className="key-list-content">
                <Spin spinning={loading && keys.length === 0}>
                    {keys.length === 0 && !loading ? (
                        <Empty
                            description="No keys found"
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                        />
                    ) : (
                        <List
                            dataSource={keys}
                            renderItem={(item) => (
                                <List.Item
                                    key={item.key}
                                    className={`key-list-item ${item.key === selectedKey ? 'selected' : ''
                                        }`}
                                    onClick={() => onSelectKey(item.key)}
                                >
                                    <List.Item.Meta
                                        title={
                                            <Space>
                                                <span className="key-name">{item.key}</span>
                                                <Tag color={getTypeColor(item.type)}>
                                                    {item.type.toUpperCase()}
                                                </Tag>
                                            </Space>
                                        }
                                        description={
                                            <Space size="large">
                                                <span>Size: {item.size}</span>
                                                {item.ttl !== -1 && (
                                                    <span>
                                                        <ClockCircleOutlined /> {formatTTL(item.ttl)}
                                                    </span>
                                                )}
                                            </Space>
                                        }
                                    />
                                </List.Item>
                            )}
                        />
                    )}
                </Spin>

                {hasMore && !loading && keys.length > 0 && (
                    <div className="key-list-load-more">
                        <Button onClick={onLoadMore} loading={loading}>
                            Load More
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
};
