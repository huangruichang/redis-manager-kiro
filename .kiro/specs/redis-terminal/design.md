# 设计文档

## 概述

Redis 终端是一个基于 Electron + React + TypeScript 的交互式命令行界面，允许用户直接执行 Redis 命令并查看格式化的结果。该系统采用前后端分离架构，通过 IPC 通信实现渲染进程和主进程之间的数据交换。

核心设计目标：
- 提供类似原生 redis-cli 的用户体验
- 确保命令解析的准确性和健壮性
- 支持多种 Redis 数据类型的格式化显示
- 提供流畅的命令历史导航体验
- 保证高性能和响应速度

## 架构

系统采用三层架构：

```
┌─────────────────────────────────────────────────────────┐
│                    渲染进程 (React)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Terminal UI  │  │ Command      │  │ Result       │  │
│  │ Component    │──│ History      │──│ Formatter    │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│         │                                      │         │
│         └──────────────── IPC ────────────────┘         │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│                    主进程 (Electron)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ IPC Handler  │──│ Command      │──│ Redis        │  │
│  │              │  │ Parser       │  │ Client       │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
                    ┌──────────────┐
                    │    Redis     │
                    │   Server     │
                    └──────────────┘
```

### 架构层次

1. **表现层（渲染进程）**
   - Terminal UI Component：用户界面组件
   - Command History：命令历史管理
   - Result Formatter：结果格式化显示

2. **业务逻辑层（主进程）**
   - IPC Handler：处理进程间通信
   - Command Parser：解析用户输入的命令
   - Redis Client：与 Redis 服务器通信

3. **数据层**
   - Redis Server：实际的 Redis 数据库

## 组件和接口

### 1. Terminal UI Component（终端 UI 组件）

负责渲染终端界面和处理用户交互。

```typescript
interface TerminalUIProps {
  connectionId: string;
}

interface TerminalState {
  input: string;
  history: HistoryEntry[];
  historyIndex: number;
  isExecuting: boolean;
  suggestions: string[];
}

interface HistoryEntry {
  id: string;
  command: string;
  result: CommandResult;
  timestamp: number;
  executionTime: number;
}

class TerminalUI extends React.Component<TerminalUIProps, TerminalState> {
  handleInputChange(value: string): void;
  handleKeyDown(event: KeyboardEvent): void;
  handleExecuteCommand(): Promise<void>;
  handleClearHistory(): void;
  navigateHistory(direction: 'up' | 'down'): void;
}
```

**职责**：
- 渲染输入框和历史记录显示区域
- 处理键盘事件（Enter、Shift+Enter、上下箭头、Tab、Escape）
- 管理本地状态（输入内容、历史索引、执行状态）
- 通过 IPC 发送命令执行请求
- 显示命令执行结果和错误信息

### 2. Command History Manager（命令历史管理器）

管理命令历史记录的存储和导航。

```typescript
interface CommandHistoryManager {
  history: string[];
  currentIndex: number;
  maxSize: number;
}

class CommandHistoryManager {
  constructor(maxSize: number = 1000);
  
  addCommand(command: string): void;
  getPrevious(): string | null;
  getNext(): string | null;
  reset(): void;
  clear(): void;
  getAll(): string[];
}
```

**职责**：
- 存储已执行的命令（最多 1000 条）
- 提供向上/向下导航功能
- 管理当前历史索引位置
- 支持清空历史记录

### 3. Result Formatter（结果格式化器）

将 Redis 返回值格式化为用户友好的显示格式。

```typescript
type RedisValue = string | number | null | RedisValue[] | { [key: string]: RedisValue };

interface FormattedResult {
  type: 'string' | 'number' | 'null' | 'array' | 'hash' | 'error';
  display: string;
  raw: RedisValue;
}

class ResultFormatter {
  static format(value: RedisValue): FormattedResult;
  static formatString(value: string): string;
  static formatNumber(value: number): string;
  static formatNull(): string;
  static formatArray(value: RedisValue[]): string;
  static formatHash(value: { [key: string]: RedisValue }): string;
  static formatError(error: Error): string;
}
```

**职责**：
- 识别 Redis 返回值的类型
- 将不同类型的值转换为格式化字符串
- 处理嵌套数据结构
- 为错误信息添加样式标记

**格式化规则**：
- 字符串：`"value"`
- 数字：`(integer) 123`
- null：`(nil)`
- 数组：每个元素一行，带索引
- 哈希：键值对形式，每对一行
- 错误：红色文本，带 `(error)` 前缀

### 4. Command Parser（命令解析器）

解析用户输入的命令字符串，提取命令名和参数。

```typescript
interface ParsedCommand {
  command: string;
  args: string[];
}

interface ParseError {
  message: string;
  position: number;
}

class CommandParser {
  static parse(input: string): ParsedCommand | ParseError;
  static tokenize(input: string): string[];
  static handleQuotes(token: string): string;
  static handleEscapes(token: string): string;
}
```

**职责**：
- 将输入字符串分割为命令和参数
- 处理引号包裹的参数（单引号和双引号）
- 处理转义字符（\n, \t, \\, \"）
- 验证命令格式的基本正确性
- 返回解析错误信息

**解析规则**：
1. 空格分隔命令和参数
2. 引号内的空格不作为分隔符
3. 反斜杠转义特殊字符
4. 支持多行输入（保留换行符）

**示例**：
```
输入: SET key "hello world"
输出: { command: "SET", args: ["key", "hello world"] }

输入: HSET user:1 name "John Doe" age 30
输出: { command: "HSET", args: ["user:1", "name", "John Doe", "age", "30"] }
```

### 5. IPC Handler（IPC 处理器）

处理渲染进程和主进程之间的通信。

```typescript
interface ExecuteCommandRequest {
  connectionId: string;
  command: string;
  args: string[];
}

interface ExecuteCommandResponse {
  success: boolean;
  result?: RedisValue;
  error?: string;
  executionTime: number;
}

// 渲染进程
class TerminalIPCClient {
  static executeCommand(request: ExecuteCommandRequest): Promise<ExecuteCommandResponse>;
}

// 主进程
class TerminalIPCHandler {
  static registerHandlers(): void;
  static handleExecuteCommand(event: IpcMainInvokeEvent, request: ExecuteCommandRequest): Promise<ExecuteCommandResponse>;
}
```

**职责**：
- 定义 IPC 通信协议
- 在渲染进程中发送命令执行请求
- 在主进程中接收请求并调用 Redis 客户端
- 处理通信错误和超时
- 记录命令执行时间

**IPC 通道**：
- `terminal:execute-command`：执行命令
- `terminal:get-suggestions`：获取自动补全建议（可选）

### 6. Redis Client Wrapper（Redis 客户端包装器）

封装 ioredis 客户端，提供统一的命令执行接口。

```typescript
interface RedisConnection {
  id: string;
  client: Redis;
  config: RedisConfig;
}

class RedisClientManager {
  private connections: Map<string, RedisConnection>;
  
  getConnection(connectionId: string): RedisConnection | null;
  executeCommand(connectionId: string, command: string, args: string[]): Promise<RedisValue>;
  handleCommandError(error: Error): string;
}
```

**职责**：
- 管理 Redis 连接实例
- 执行 Redis 命令
- 处理 Redis 错误
- 设置命令超时（默认 30 秒）
- 转换 ioredis 返回值为统一格式

### 7. Command Autocomplete（命令自动补全）

提供命令自动补全建议（可选功能）。

```typescript
interface AutocompleteProvider {
  getSuggestions(input: string): string[];
}

class RedisCommandAutocomplete implements AutocompleteProvider {
  private commands: string[];
  
  constructor();
  getSuggestions(input: string): string[];
  filterCommands(prefix: string): string[];
}
```

**职责**：
- 维护 Redis 命令列表
- 根据输入前缀过滤匹配的命令
- 返回排序后的建议列表
- 支持大小写不敏感匹配

**支持的命令**（部分）：
- 字符串：GET, SET, APPEND, INCR, DECR
- 哈希：HGET, HSET, HGETALL, HDEL
- 列表：LPUSH, RPUSH, LPOP, RPOP, LRANGE
- 集合：SADD, SREM, SMEMBERS, SISMEMBER
- 有序集合：ZADD, ZREM, ZRANGE, ZSCORE
- 键：DEL, EXISTS, KEYS, EXPIRE, TTL
- 其他：PING, INFO, FLUSHDB, FLUSHALL

## 数据模型

### Command History Entry（命令历史条目）

```typescript
interface HistoryEntry {
  id: string;              // 唯一标识符（UUID）
  command: string;         // 完整的命令字符串
  result: CommandResult;   // 命令执行结果
  timestamp: number;       // 执行时间戳（毫秒）
  executionTime: number;   // 执行耗时（毫秒）
}

interface CommandResult {
  success: boolean;        // 是否成功
  value?: RedisValue;      // 返回值
  error?: string;          // 错误信息
  formatted: string;       // 格式化后的显示文本
}
```

### Terminal State（终端状态）

```typescript
interface TerminalState {
  input: string;                    // 当前输入内容
  history: HistoryEntry[];          // 显示历史记录（最多 1000 条）
  commandHistory: string[];         // 命令历史（用于上下键导航）
  historyIndex: number;             // 当前历史索引（-1 表示最新）
  isExecuting: boolean;             // 是否正在执行命令
  suggestions: string[];            // 自动补全建议列表
  showSuggestions: boolean;         // 是否显示建议
  selectedSuggestionIndex: number;  // 选中的建议索引
}
```

### Parser Token（解析器标记）

```typescript
interface Token {
  type: 'command' | 'argument' | 'quoted' | 'escaped';
  value: string;
  start: number;
  end: number;
}
```

## 正确性属性

*属性是一个特征或行为，应该在系统的所有有效执行中保持为真——本质上是关于系统应该做什么的形式化陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*


### 属性 1：命令解析往返一致性

*对于任何*有效的 ParsedCommand 对象（包含命令和参数），将其格式化为字符串后再解析，应该产生等价的 ParsedCommand 对象。

**验证：需求 2.1, 2.2, 2.3**

### 属性 2：命令执行记录完整性

*对于任何*有效的 Redis 命令，执行后终端历史记录应该包含该命令、执行结果和执行时间。

**验证：需求 1.1, 1.4, 6.1**

### 属性 3：历史导航往返一致性

*对于任何*历史记录状态和当前索引位置，执行"向上"导航 N 次后再执行"向下"导航 N 次，应该返回到原始索引位置。

**验证：需求 4.1, 4.2**

### 属性 4：结果格式化信息保留

*对于任何* Redis 返回值（字符串、数字、数组、哈希），格式化后的字符串应该包含原始值的所有信息，使得人类可以识别原始值。

**验证：需求 3.1, 3.2, 3.3, 3.4**

### 属性 5：命令历史顺序保持

*对于任何*命令序列，按顺序执行后，命令历史记录应该以相同的顺序包含所有命令（包括重复命令）。

**验证：需求 4.5, 4.6**

### 属性 6：历史记录大小限制

*对于任何*超过 1000 条的命令序列，历史记录应该只保留最新的 1000 条，最旧的记录被自动删除。

**验证：需求 6.2**

### 属性 7：错误信息传播

*对于任何*导致错误的 Redis 命令，终端应该显示包含错误信息的结果，且该结果应该被标记为错误类型。

**验证：需求 5.1, 5.3**

### 属性 8：多行命令格式保持

*对于任何*包含换行符的命令字符串，执行后在历史记录中显示时应该保持原始的换行格式。

**验证：需求 7.3**

### 属性 9：自动补全前缀匹配

*对于任何*输入前缀，返回的所有自动补全建议都应该以该前缀开头（不区分大小写）。

**验证：需求 8.1**

### 属性 10：IPC 通信往返一致性

*对于任何*命令执行请求，通过 IPC 发送到主进程后，应该收到包含执行结果或错误信息的响应。

**验证：需求 9.1, 9.2**

### 属性 11：并发命令执行独立性

*对于任何*一组并发执行的命令，每个命令的响应应该与该命令的请求正确对应，不会混淆。

**验证：需求 9.4**

### 属性 12：执行状态正确切换

*对于任何*命令执行过程，在命令开始执行时 isExecuting 应该为 true，执行完成后应该为 false。

**验证：需求 1.3**

### 属性 13：清空操作完全性

*对于任何*非空的历史记录，执行清空操作后，历史显示记录应该为空数组。

**验证：需求 6.3**

### 属性 14：解析错误信息描述性

*对于任何*无效的命令输入，解析器应该返回包含错误描述的 ParseError 对象，而不是抛出异常。

**验证：需求 2.4**

### 属性 15：自动补全选择正确性

*对于任何*非空的建议列表和有效的选择索引，按下 Tab 键后输入框的内容应该等于选中的建议。

**验证：需求 8.2**

## 错误处理

### 错误类型

系统需要处理以下类型的错误：

1. **解析错误**
   - 不匹配的引号
   - 无效的转义序列
   - 空命令

2. **执行错误**
   - Redis 命令语法错误
   - 键不存在
   - 类型错误（如对字符串执行列表操作）
   - 权限错误

3. **网络错误**
   - 连接断开
   - 连接超时
   - 命令执行超时

4. **IPC 错误**
   - 通信通道关闭
   - 消息序列化失败
   - 响应超时

### 错误处理策略

```typescript
class ErrorHandler {
  static handleParseError(error: ParseError): string {
    return `解析错误：${error.message}（位置：${error.position}）`;
  }
  
  static handleRedisError(error: Error): string {
    if (error.message.includes('WRONGTYPE')) {
      return '类型错误：操作与键的类型不匹配';
    }
    if (error.message.includes('NOAUTH')) {
      return '认证错误：需要密码认证';
    }
    return `Redis 错误：${error.message}`;
  }
  
  static handleNetworkError(error: Error): string {
    if (error.message.includes('ECONNREFUSED')) {
      return '连接失败：无法连接到 Redis 服务器';
    }
    if (error.message.includes('ETIMEDOUT')) {
      return '连接超时：Redis 服务器无响应';
    }
    return `网络错误：${error.message}`;
  }
  
  static handleIPCError(error: Error): string {
    return `通信错误：${error.message}`;
  }
}
```

### 错误显示

- 所有错误信息以红色文本显示
- 错误信息前缀 `(error)` 标记
- 保留完整的错误堆栈信息用于调试（可选显示）
- 错误不会中断终端使用，用户可以继续输入命令

### 超时处理

- 命令执行超时：30 秒
- IPC 通信超时：5 秒
- 超时后自动取消操作并显示超时错误

## 测试策略

### 双重测试方法

系统采用单元测试和基于属性的测试相结合的方法：

- **单元测试**：验证特定示例、边缘情况和错误条件
- **属性测试**：验证跨所有输入的通用属性
- 两者互补，共同提供全面的测试覆盖

### 单元测试

单元测试专注于：
- 特定示例（如解析 `SET key "value"`）
- 边缘情况（如空输入、历史记录边界）
- 错误条件（如不匹配的引号、网络错误）
- 组件集成点（如 IPC 通信、React 组件交互）

**测试框架**：Jest + React Testing Library

**示例单元测试**：
```typescript
describe('CommandParser', () => {
  test('解析简单命令', () => {
    const result = CommandParser.parse('GET key');
    expect(result).toEqual({ command: 'GET', args: ['key'] });
  });
  
  test('处理空输入', () => {
    const result = CommandParser.parse('');
    expect(result).toEqual({ message: '命令不能为空', position: 0 });
  });
  
  test('处理不匹配的引号', () => {
    const result = CommandParser.parse('SET key "value');
    expect(result).toHaveProperty('message');
    expect(result.message).toContain('引号');
  });
});
```

### 基于属性的测试

基于属性的测试验证通用正确性属性：
- 每个测试运行最少 100 次迭代（由于随机化）
- 每个测试引用其设计文档属性
- 标签格式：**Feature: redis-terminal, Property {number}: {property_text}**

**测试框架**：fast-check（TypeScript 的属性测试库）

**示例属性测试**：
```typescript
import fc from 'fast-check';

describe('CommandParser Properties', () => {
  // Feature: redis-terminal, Property 1: 命令解析往返一致性
  test('解析往返保持一致性', () => {
    fc.assert(
      fc.property(
        fc.record({
          command: fc.string({ minLength: 1 }),
          args: fc.array(fc.string())
        }),
        (parsed) => {
          const formatted = formatCommand(parsed);
          const reparsed = CommandParser.parse(formatted);
          expect(reparsed).toEqual(parsed);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: redis-terminal, Property 9: 自动补全前缀匹配
  test('所有建议都匹配输入前缀', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 10 }),
        (prefix) => {
          const suggestions = autocomplete.getSuggestions(prefix);
          suggestions.forEach(suggestion => {
            expect(suggestion.toLowerCase()).toStartWith(prefix.toLowerCase());
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### 测试覆盖目标

- 代码覆盖率：> 80%
- 属性测试：覆盖所有 15 个正确性属性
- 单元测试：覆盖所有边缘情况和错误条件
- 集成测试：覆盖端到端的命令执行流程

### 测试数据生成

使用 fast-check 的生成器创建测试数据：

```typescript
// Redis 命令生成器
const redisCommandArb = fc.record({
  command: fc.constantFrom('GET', 'SET', 'HGET', 'LPUSH', 'SADD'),
  args: fc.array(fc.string(), { minLength: 1, maxLength: 5 })
});

// 包含特殊字符的字符串生成器
const specialStringArb = fc.string().map(s => 
  s.replace(/./g, c => Math.random() > 0.9 ? `\\${c}` : c)
);

// 命令历史生成器
const commandHistoryArb = fc.array(
  fc.string({ minLength: 1 }),
  { minLength: 0, maxLength: 1500 }
);
```

### 性能测试

虽然性能要求（需求 10）不通过自动化测试验证，但应该进行手动性能测试：

- 使用 Chrome DevTools Performance 分析渲染性能
- 测量命令执行端到端延迟
- 验证虚拟滚动在大数据集下的表现
- 监控内存使用情况

### 测试环境

- **单元测试**：Node.js 环境（Jest）
- **组件测试**：JSDOM 环境（React Testing Library）
- **集成测试**：Electron 测试环境
- **端到端测试**：Spectron（Electron 的 E2E 测试框架）

### 持续集成

- 所有测试在 CI 管道中自动运行
- 属性测试失败时保存反例用于调试
- 测试覆盖率报告自动生成
- 性能回归检测（基线比较）
