import React, { useState, useRef, useEffect } from 'react';
import { Input, Button, Card, Space, message, AutoComplete, Tooltip } from 'antd';
import {
    SendOutlined,
    ClearOutlined,
    QuestionCircleOutlined,
    HistoryOutlined,
} from '@ant-design/icons';
import { useTerminalStore } from '../store/terminalStore';
import { useConnectionStore } from '../store/connectionStore';
import { terminalApi, CommandResult } from '../api/terminalApi';
import './TerminalPage.css';

export const TerminalPage: React.FC = () => {
    const [command, setCommand] = useState('');
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const outputRef = useRef<HTMLDivElement>(null);

    const { history, executing, addToHistory, setExecuting, navigateHistory, clearHistory } =
        useTerminalStore();
    const { connectionStatus } = useConnectionStore();

    // Auto-scroll to bottom when new output is added
    useEffect(() => {
        if (outputRef.current) {
            outputRef.current.scrollTop = outputRef.current.scrollHeight;
        }
    }, [history]);

    const handleExecute = async () => {
        if (!command.trim()) return;

        try {
            setExecuting(true);
            const result = await terminalApi.executeCommand(command.trim());
            addToHistory(result);
            setCommand('');
            setSuggestions([]);
        } catch (error: any) {
            message.error(error.message || 'Failed to execute command');
        } finally {
            setExecuting(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleExecute();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            const historyCommand = navigateHistory('up');
            if (historyCommand) {
                setCommand(historyCommand);
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            const historyCommand = navigateHistory('down');
            setCommand(historyCommand);
        }
    };

    const handleCommandChange = async (value: string) => {
        setCommand(value);

        // Get suggestions for the first word (command)
        const firstWord = value.trim().split(' ')[0];
        if (firstWord && value.trim() === firstWord) {
            try {
                const sug = await terminalApi.getCommandSuggestions(firstWord);
                setSuggestions(sug);
            } catch (error) {
                setSuggestions([]);
            }
        } else {
            setSuggestions([]);
        }
    };

    const handleShowHelp = async () => {
        const cmd = command.trim().split(' ')[0];
        if (!cmd) {
            message.info('Enter a command to see help');
            return;
        }

        try {
            const help = await terminalApi.getCommandHelp(cmd);
            message.info(help, 5);
        } catch (error: any) {
            message.error(error.message || 'Failed to get help');
        }
    };

    const formatResult = (result: unknown): string => {
        if (result === null || result === undefined) {
            return '(nil)';
        }

        if (typeof result === 'string') {
            return `"${result}"`;
        }

        if (typeof result === 'number' || typeof result === 'boolean') {
            return String(result);
        }

        if (Array.isArray(result)) {
            if (result.length === 0) {
                return '(empty array)';
            }
            return result.map((item, index) => `${index + 1}) ${formatResult(item)}`).join('\n');
        }

        if (typeof result === 'object') {
            return JSON.stringify(result, null, 2);
        }

        return String(result);
    };

    const formatTimestamp = (timestamp: number): string => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString();
    };

    if (connectionStatus?.status !== 'connected') {
        return (
            <div className="terminal-page empty">
                <div className="empty-state">
                    <h3>Not Connected</h3>
                    <p>Please connect to a Redis server to use the terminal</p>
                </div>
            </div>
        );
    }

    return (
        <div className="terminal-page">
            <Card
                className="terminal-card"
                title="Redis Terminal"
                extra={
                    <Space>
                        <Tooltip title="Command History">
                            <Button
                                icon={<HistoryOutlined />}
                                onClick={() => message.info(`${history.length} commands in history`)}
                            >
                                History({history.length})
                            </Button>
                        </Tooltip>
                        <Tooltip title="Clear Output">
                            <Button icon={<ClearOutlined />} onClick={clearHistory}>
                                Clear
                            </Button>
                        </Tooltip>
                    </Space>
                }
            >
                {/* Output Area */}
                <div className="terminal-output" ref={outputRef}>
                    {history.length === 0 ? (
                        <div className="terminal-welcome">
                            <p>Welcome to Redis Terminal!</p>
                            <p>Type Redis commands and press Enter to execute.</p>
                            <p>
                                Use <kbd>↑</kbd> and <kbd>↓</kbd> to navigate command history.
                            </p>
                            <p>
                                Type a command and click <QuestionCircleOutlined /> for help.
                            </p>
                        </div>
                    ) : (
                        history.map((item, index) => (
                            <div key={index} className="terminal-entry">
                                <div className="terminal-command">
                                    <span className="terminal-prompt">redis&gt;</span>
                                    <span className="terminal-command-text">{item.command}</span>
                                    <span className="terminal-time">{formatTimestamp(item.timestamp)}</span>
                                </div>
                                <div className="terminal-result">
                                    {item.error ? (
                                        <div className="terminal-error">(error) {item.error}</div>
                                    ) : (
                                        <pre className="terminal-success">{formatResult(item.result)}</pre>
                                    )}
                                    <div className="terminal-execution-time">
                                        Execution time: {item.executionTime} ms
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Input Area */}
                <div className="terminal-input">
                    <Space.Compact style={{ width: '100%' }}>
                        <span className="terminal-input-prompt">redis&gt;</span>
                        <AutoComplete
                            style={{ flex: 1 }}
                            value={command}
                            options={suggestions.map((s) => ({ value: s }))}
                            onChange={handleCommandChange}
                            onSelect={(value) => setCommand(value + ' ')}
                        >
                            <Input
                                placeholder="Enter Redis command (e.g., GET mykey)"
                                onKeyDown={handleKeyDown}
                                disabled={executing}
                            />
                        </AutoComplete>
                        <Tooltip title="Show Help">
                            <Button
                                icon={<QuestionCircleOutlined />}
                                onClick={handleShowHelp}
                                disabled={executing || !command.trim()}
                            />
                        </Tooltip>
                        <Button
                            type="primary"
                            icon={<SendOutlined />}
                            onClick={handleExecute}
                            loading={executing}
                            disabled={!command.trim()}
                        >
                            Execute
                        </Button>
                    </Space.Compact>
                </div>
            </Card>
        </div>
    );
};
