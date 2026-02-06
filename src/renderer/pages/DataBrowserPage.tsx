import React, { useEffect } from 'react';
import { Row, Col, message } from 'antd';
import { KeyList } from '../components/KeyList/KeyList';
import { KeyViewer } from '../components/KeyViewer/KeyViewer';
import { useDataBrowserStore } from '../store/dataBrowserStore';
import { useConnectionStore } from '../store/connectionStore';
import { dataBrowserApi } from '../api/dataBrowserApi';
import './DataBrowserPage.css';

export const DataBrowserPage: React.FC = () => {
    const {
        keys,
        searchPattern,
        cursor,
        hasMore,
        loading,
        selectedKey,
        keyDetails,
        detailsLoading,
        keyCount,
        setKeys,
        appendKeys,
        setSearchPattern,
        setCursor,
        setHasMore,
        setLoading,
        setSelectedKey,
        setKeyDetails,
        setDetailsLoading,
        setDatabaseInfo,
        removeKey,
        updateKeyInList,
        reset,
    } = useDataBrowserStore();

    const { connectionStatus } = useConnectionStore();

    // Load initial data when connected
    useEffect(() => {
        if (connectionStatus?.status === 'connected') {
            loadKeys('*');
            loadDatabaseInfo();
        } else {
            // Reset state when disconnected
            reset();
            if (connectionStatus?.status === 'disconnected') {
                message.warning('Disconnected from Redis server');
            }
        }
    }, [connectionStatus?.status]);

    const loadKeys = async (pattern: string, cursorValue: string = '0') => {
        try {
            setLoading(true);
            const result = await dataBrowserApi.searchKeys(pattern, cursorValue);

            if (cursorValue === '0') {
                setKeys(result.keys);
            } else {
                appendKeys(result.keys);
            }

            setCursor(result.cursor);
            setHasMore(result.hasMore);
            setSearchPattern(pattern);
        } catch (error: any) {
            message.error(error.message || 'Failed to load keys');
        } finally {
            setLoading(false);
        }
    };

    const loadDatabaseInfo = async () => {
        try {
            const info = await dataBrowserApi.getDatabaseInfo();
            setDatabaseInfo(info);
        } catch (error) {
            // Ignore error
        }
    };

    const handleSearch = (pattern: string) => {
        loadKeys(pattern, '0');
    };

    const handleLoadMore = () => {
        loadKeys(searchPattern, cursor);
    };

    const handleSelectKey = async (key: string) => {
        try {
            setSelectedKey(key);
            setDetailsLoading(true);
            const details = await dataBrowserApi.getKeyDetails(key);
            setKeyDetails(details);
        } catch (error: any) {
            message.error(error.message || 'Failed to load key details');
            setKeyDetails(null);
        } finally {
            setDetailsLoading(false);
        }
    };

    const handleRefreshKeys = () => {
        loadKeys(searchPattern, '0');
        loadDatabaseInfo();
    };

    const handleRefreshDetails = () => {
        if (selectedKey) {
            handleSelectKey(selectedKey);
        }
    };

    const handleUpdateKey = async (key: string, value: unknown, type: string) => {
        await dataBrowserApi.updateKey(key, value, type);
    };

    const handleDeleteKey = async (key: string) => {
        await dataBrowserApi.deleteKey(key);
        removeKey(key);
        loadDatabaseInfo();
    };

    const handleRenameKey = async (oldKey: string, newKey: string) => {
        await dataBrowserApi.renameKey(oldKey, newKey);
        // Refresh keys list
        loadKeys(searchPattern, '0');
        // Select the new key
        handleSelectKey(newKey);
    };

    const handleSetTTL = async (key: string, ttl: number) => {
        await dataBrowserApi.setTTL(key, ttl);
        // Update TTL in the list
        updateKeyInList(key, { ttl });
    };

    if (connectionStatus?.status !== 'connected') {
        return (
            <div className="data-browser-page empty">
                <div className="empty-state">
                    <h3>Not Connected</h3>
                    <p>Please connect to a Redis server to browse data</p>
                </div>
            </div>
        );
    }

    return (
        <div className="data-browser-page">
            <Row gutter={16} style={{ height: '100%' }}>
                <Col span={8} style={{ height: '100%' }}>
                    <KeyList
                        keys={keys}
                        selectedKey={selectedKey}
                        loading={loading}
                        hasMore={hasMore}
                        keyCount={keyCount}
                        onSearch={handleSearch}
                        onLoadMore={handleLoadMore}
                        onSelectKey={handleSelectKey}
                        onRefresh={handleRefreshKeys}
                    />
                </Col>
                <Col span={16} style={{ height: '100%' }}>
                    <KeyViewer
                        keyDetails={keyDetails}
                        loading={detailsLoading}
                        connected={connectionStatus?.status === 'connected'}
                        onUpdate={handleUpdateKey}
                        onDelete={handleDeleteKey}
                        onRename={handleRenameKey}
                        onSetTTL={handleSetTTL}
                        onRefresh={handleRefreshDetails}
                    />
                </Col>
            </Row>
        </div>
    );
};
