import React, { useState } from 'react';
import { App as AntApp, Layout, Menu, Typography } from 'antd';
import { DatabaseOutlined, ApiOutlined, CodeOutlined } from '@ant-design/icons';
import { ConnectionPage } from './pages/ConnectionPage';
import { DataBrowserPage } from './pages/DataBrowserPage';
import { TerminalPage } from './pages/TerminalPage';
import { useConnectionStore } from './store/connectionStore';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

type ModuleKey = 'connections' | 'browser' | 'terminal';

const App: React.FC = () => {
    const [currentModule, setCurrentModule] = useState<ModuleKey>('connections');
    const { connectionStatus } = useConnectionStore();

    const isConnected = connectionStatus?.status === 'connected';

    const menuItems = [
        {
            key: 'connections',
            icon: <ApiOutlined />,
            label: 'Connections',
        },
        {
            key: 'browser',
            icon: <DatabaseOutlined />,
            label: 'Data Browser',
            disabled: !isConnected,
        },
        {
            key: 'terminal',
            icon: <CodeOutlined />,
            label: 'Terminal',
            disabled: !isConnected,
        },
    ];

    const renderContent = () => {
        switch (currentModule) {
            case 'connections':
                return <ConnectionPage />;
            case 'browser':
                return <DataBrowserPage />;
            case 'terminal':
                return <TerminalPage />;
            default:
                return <ConnectionPage />;
        }
    };

    return (
        <AntApp>
            <Layout style={{ height: '100vh' }}>
                <Header style={{ background: '#001529', padding: '0 24px', display: 'flex', alignItems: 'center' }}>
                    <Title level={3} style={{ color: 'white', margin: 0 }}>
                        Redis Manager
                    </Title>
                    {isConnected && connectionStatus?.config && (
                        <span style={{ color: '#52c41a', marginLeft: 16, fontSize: 14 }}>
                            ● Connected to {connectionStatus.config.name}
                        </span>
                    )}
                </Header>
                <Layout>
                    <Sider width={200} style={{ background: '#fff' }}>
                        <Menu
                            mode="inline"
                            selectedKeys={[currentModule]}
                            items={menuItems}
                            onClick={({ key }) => setCurrentModule(key as ModuleKey)}
                            style={{ height: '100%', borderRight: 0 }}
                        />
                    </Sider>
                    <Content style={{ padding: 0, background: '#f0f2f5', overflow: 'auto' }}>
                        {renderContent()}
                    </Content>
                </Layout>
            </Layout>
        </AntApp>
    );
};

export default App;
