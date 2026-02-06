# 设计文档

## 概述

Redis 连接管理功能采用分层架构设计，将前端 UI、状态管理、IPC 通信和后端连接管理清晰分离。系统使用 Electron 的主进程处理实际的 Redis 连接，通过 IPC 与渲染进程通信，前端使用 React Context 管理状态。

**核心设计原则**：
- 关注点分离：UI、业务逻辑、数据持久化各司其职
- 类型安全：全面使用 TypeScript 类型定义
- 错误优先：完善的错误处理和用户反馈
- 资源管理：确保连接和资源的正确释放

## 架构

### 系统架构图

```mermaid
graph TB
    subgraph "渲染进程 (Renderer Process)"
        UI[React UI Components]
        Context[Connection Context]
        Reducer[Connection Reducer]
    end
    
    subgraph "IPC 通信层"
        IPC[IPC Channels]
    end
    
    subgraph "主进程 (Main Process)"
        Manager[Connection Manager]
        Store[Electron Store]
        Redis[ioredis Client]
    end
    
    UI --> Context
    Context --> Reducer
    Context --> IPC
    IPC --> Manager
    Manager --> Store
    Manager --> Redis
```

### 架构层次

1. **表现层 (Presentation Layer)**
   - React 组件：ConnectionForm、ConnectionList、ConnectionItem
   - 使用 Ant Design 组件库
   - 负责用户交互和数据展示

2. **状态管理层 (State Management Layer)**
   - React Context + useReducer
   - 管理连接配置列表、当前活跃连接、UI 状态
   - 提供统一的状态访问接口

3. **通信层 (Communication Layer)**
   - Electron IPC (ipcRenderer/ipcMain)
   - 定义标准化的消息格式
   - 处理异步通信和错误传递

4. **业务逻辑层 (Business Logic Layer)**
   - Connection Manager (主进程)
   - 管理 Redis 连接生命周期
   - 协调存储和连接操作

5. **数据持久化层 (Persistence Layer)**
   - electron-store
   - 存储连接配置和应用状态
   - 提供加密存储能力

6. **数据访问层 (Data Access Layer)**
   - ioredis 客户端
   - 处理实际的 Redis 连接
   - 支持单机和集群模式

## 组件和接口

### 类型定义

```typescript
// 连接模式枚举
enum ConnectionMode {
  STANDALONE = 'standalone',
  CLUSTER = 'cluster'
}

// 连接状态枚举
enum ConnectionStatus {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  ERROR = 'error'
}

// 连接配置接口
interface ConnectionConfig {
  id: string;                    // 唯一标识符
  name: string;                  // 连接名称
  host: string;                  // 主机地址
  port: number;                  // 端口号 (1-65535)
  password?: string;             // 密码（可选）
  database: number;              // 数据库索引 (0-15)
  mode: ConnectionMode;          // 连接模式
  clusterNodes?: ClusterNode[];  // 集群节点（集群模式）
}

// 集群节点接口
interface ClusterNode {
  host: string;
  port: number;
}

// 连接状态接口
interface ConnectionState {
  config: ConnectionConfig | null;  // 当前连接配置
  status: ConnectionStatus;          // 连接状态
  error?: string;                    // 错误信息
  serverInfo?: ServerInfo;           // 服务器信息
}

// 服务器信息接口
interface ServerInfo {
  version: string;
  mode: string;
  uptime: number;
}

// 应用状态接口
interface AppState {
  connections: ConnectionConfig[];   // 所有连接配置
  activeConnectionId: string | null; // 活跃连接 ID
  currentConnection: ConnectionState; // 当前连接状态
}
```

### IPC 通信接口

```typescript
// IPC 频道定义
const IPC_CHANNELS = {
  // 连接管理
  CONNECTION_TEST: 'connection:test',
  CONNECTION_CONNECT: 'connection:connect',
  CONNECTION_DISCONNECT: 'connection:disconnect',
  
  // 配置管理
  CONFIG_SAVE: 'config:save',
  CONFIG_UPDATE: 'config:update',
  CONFIG_DELETE: 'config:delete',
  CONFIG_LOAD_ALL: 'config:loadAll',
  CONFIG_GET_ACTIVE: 'config:getActive',
  
  // 事件通知
  CONNECTION_STATUS_CHANGED: 'connection:statusChanged',
  CONNECTION_ERROR: 'connection:error'
};

// IPC 请求/响应格式
interface IPCRequest<T = any> {
  id: string;        // 请求 ID
  data: T;           // 请求数据
}

interface IPCResponse<T = any> {
  success: boolean;  // 是否成功
  data?: T;          // 响应数据
  error?: string;    // 错误信息
}
```

### 主进程 - Connection Manager

```typescript
class ConnectionManager {
  private store: Store;
  private activeClient: Redis | Cluster | null;
  private activeConnectionId: string | null;
  
  constructor(store: Store) {
    this.store = store;
    this.activeClient = null;
    this.activeConnectionId = null;
  }
  
  // 测试连接
  async testConnection(config: ConnectionConfig): Promise<IPCResponse<ServerInfo>> {
    // 创建临时客户端
    // 执行 PING 命令
    // 获取服务器信息
    // 关闭临时客户端
    // 返回结果
  }
  
  // 连接到 Redis
  async connect(connectionId: string): Promise<IPCResponse<ConnectionState>> {
    // 断开现有连接
    // 加载连接配置
    // 根据模式创建客户端
    // 建立连接
    // 更新活跃连接
    // 返回连接状态
  }
  
  // 断开连接
  async disconnect(): Promise<IPCResponse<void>> {
    // 关闭客户端
    // 清理资源
    // 更新状态
  }
  
  // 保存配置
  async saveConfig(config: ConnectionConfig): Promise<IPCResponse<ConnectionConfig>> {
    // 生成唯一 ID
    // 验证配置
    // 保存到 store
    // 返回完整配置
  }
  
  // 更新配置
  async updateConfig(config: ConnectionConfig): Promise<IPCResponse<ConnectionConfig>> {
    // 验证配置
    // 更新 store
    // 如果是活跃连接，提示重新连接
  }
  
  // 删除配置
  async deleteConfig(connectionId: string): Promise<IPCResponse<void>> {
    // 如果是活跃连接，先断开
    // 从 store 删除
    // 如果是最后活跃连接，清除记录
  }
  
  // 加载所有配置
  async loadAllConfigs(): Promise<IPCResponse<ConnectionConfig[]>> {
    // 从 store 读取
    // 返回配置列表
  }
  
  // 获取最后活跃连接
  async getActiveConnectionId(): Promise<IPCResponse<string | null>> {
    // 从 store 读取
    // 返回活跃连接 ID
  }
  
  // 创建 Redis 客户端
  private createClient(config: ConnectionConfig): Redis | Cluster {
    // 根据模式创建相应客户端
    // 配置连接参数
    // 设置事件监听器
  }
}
```

### 渲染进程 - Connection Context

```typescript
// Action 类型
type ConnectionAction =
  | { type: 'SET_CONNECTIONS'; payload: ConnectionConfig[] }
  | { type: 'ADD_CONNECTION'; payload: ConnectionConfig }
  | { type: 'UPDATE_CONNECTION'; payload: ConnectionConfig }
  | { type: 'DELETE_CONNECTION'; payload: string }
  | { type: 'SET_ACTIVE_CONNECTION'; payload: string | null }
  | { type: 'SET_CONNECTION_STATUS'; payload: ConnectionState }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null };

// Reducer
function connectionReducer(state: AppState, action: ConnectionAction): AppState {
  switch (action.type) {
    case 'SET_CONNECTIONS':
      return { ...state, connections: action.payload };
    
    case 'ADD_CONNECTION':
      return {
        ...state,
        connections: [...state.connections, action.payload]
      };
    
    case 'UPDATE_CONNECTION':
      return {
        ...state,
        connections: state.connections.map(conn =>
          conn.id === action.payload.id ? action.payload : conn
        )
      };
    
    case 'DELETE_CONNECTION':
      return {
        ...state,
        connections: state.connections.filter(conn => conn.id !== action.payload),
        activeConnectionId: state.activeConnectionId === action.payload 
          ? null 
          : state.activeConnectionId
      };
    
    case 'SET_ACTIVE_CONNECTION':
      return { ...state, activeConnectionId: action.payload };
    
    case 'SET_CONNECTION_STATUS':
      return { ...state, currentConnection: action.payload };
    
    default:
      return state;
  }
}

// Context Provider
interface ConnectionContextValue {
  state: AppState;
  testConnection: (config: ConnectionConfig) => Promise<void>;
  connect: (connectionId: string) => Promise<void>;
  disconnect: () => Promise<void>;
  saveConnection: (config: ConnectionConfig) => Promise<void>;
  updateConnection: (config: ConnectionConfig) => Promise<void>;
  deleteConnection: (connectionId: string) => Promise<void>;
  loadConnections: () => Promise<void>;
}

function ConnectionProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(connectionReducer, initialState);
  
  // 实现各个方法，通过 IPC 与主进程通信
  
  return (
    <ConnectionContext.Provider value={{ state, ...methods }}>
      {children}
    </ConnectionContext.Provider>
  );
}
```

### UI 组件

```typescript
// 连接表单组件
interface ConnectionFormProps {
  initialValues?: ConnectionConfig;
  onSubmit: (config: ConnectionConfig) => void;
  onCancel: () => void;
}

function ConnectionForm({ initialValues, onSubmit, onCancel }: ConnectionFormProps) {
  // 表单状态管理
  // 表单验证
  // 连接测试
  // 提交处理
}

// 连接列表组件
function ConnectionList() {
  const { state, connect, deleteConnection } = useConnectionContext();
  
  // 渲染连接列表
  // 处理连接/删除操作
  // 显示活跃连接状态
}

// 连接项组件
interface ConnectionItemProps {
  connection: ConnectionConfig;
  isActive: boolean;
  isConnected: boolean;
  onConnect: (id: string) => void;
  onEdit: (connection: ConnectionConfig) => void;
  onDelete: (id: string) => void;
}

function ConnectionItem({ 
  connection, 
  isActive, 
  isConnected,
  onConnect, 
  onEdit, 
  onDelete 
}: ConnectionItemProps) {
  // 渲染单个连接项
  // 显示连接状态
  // 提供操作按钮
}
```

## 数据模型

### 存储结构

```typescript
// electron-store 存储结构
interface StoreSchema {
  connections: ConnectionConfig[];      // 所有连接配置
  activeConnectionId: string | null;    // 最后活跃连接 ID
  settings: {
    autoConnect: boolean;               // 启动时自动连接
    connectionTimeout: number;          // 连接超时时间（毫秒）
  };
}
```

### 数据流

```mermaid
sequenceDiagram
    participant UI as React UI
    participant Context as Connection Context
    participant IPC as IPC Channel
    participant Manager as Connection Manager
    participant Store as Electron Store
    participant Redis as ioredis Client
    
    UI->>Context: saveConnection(config)
    Context->>IPC: config:save
    IPC->>Manager: handleSaveConfig(config)
    Manager->>Manager: validateConfig(config)
    Manager->>Manager: generateId()
    Manager->>Store: set('connections', [...])
    Store-->>Manager: success
    Manager-->>IPC: IPCResponse<ConnectionConfig>
    IPC-->>Context: response
    Context->>Context: dispatch(ADD_CONNECTION)
    Context-->>UI: success
    
    UI->>Context: connect(connectionId)
    Context->>IPC: connection:connect
    IPC->>Manager: handleConnect(connectionId)
    Manager->>Store: get('connections')
    Store-->>Manager: config
    Manager->>Manager: createClient(config)
    Manager->>Redis: connect()
    Redis-->>Manager: connected
    Manager->>Store: set('activeConnectionId', id)
    Manager-->>IPC: IPCResponse<ConnectionState>
    IPC-->>Context: response
    Context->>Context: dispatch(SET_CONNECTION_STATUS)
    Context-->>UI: connected
```

## 正确性属性

*正确性属性是关于系统行为的形式化陈述，这些陈述应该在所有有效执行中保持为真。属性是人类可读规范和机器可验证正确性保证之间的桥梁。*


### 属性 1：配置验证完整性

*对于任何* 连接配置对象，验证函数应该拒绝缺少必填字段（name、host、port、database、mode）的配置，拒绝端口号不在 1-65535 范围内的配置，拒绝数据库索引为负数的配置，并接受所有字段都有效的配置。

**验证需求**：1.1, 1.2, 1.3, 1.4, 5.2

### 属性 2：连接名称唯一性

*对于任何* 连接配置列表和新的连接名称，如果该名称已存在于列表中（不包括正在编辑的配置本身），则保存或更新操作应该被拒绝。

**验证需求**：1.5, 5.5

### 属性 3：配置持久化往返

*对于任何* 有效的连接配置，保存到存储后再加载，应该得到等价的配置对象（所有字段值相同）。更新操作同样应该保持这个往返特性。

**验证需求**：3.1, 3.2, 5.3

### 属性 4：唯一 ID 生成

*对于任何* 两次保存操作，即使配置内容相同，生成的 ID 也应该不同。所有配置的 ID 应该在系统中唯一。

**验证需求**：3.3

### 属性 5：密码安全存储

*对于任何* 包含密码的连接配置，存储到磁盘后，直接读取存储文件不应该包含明文密码。从存储加载配置时，密码应该被正确解密。

**验证需求**：3.4

### 属性 6：错误响应格式一致性

*对于任何* 失败的操作（连接测试、保存、更新、删除、连接），返回的响应应该包含 `success: false` 和非空的 `error` 字段，提供描述性的错误消息。

**验证需求**：2.3, 3.5, 7.3, 11.1, 11.4

### 属性 7：资源正确释放

*对于任何* 创建的 Redis 客户端（无论是测试连接还是正式连接），当操作完成或连接断开时，客户端的 `quit()` 或 `disconnect()` 方法应该被调用，确保没有资源泄漏。

**验证需求**：2.4, 8.1, 8.3

### 属性 8：连接状态转换正确性

*对于任何* 连接操作序列，状态转换应该遵循以下规则：
- 初始状态为 DISCONNECTED
- 调用 connect 后状态变为 CONNECTING，成功后变为 CONNECTED，失败后变为 ERROR 或 DISCONNECTED
- 调用 disconnect 后状态变为 DISCONNECTED
- 不应该出现无效的状态转换（如从 DISCONNECTED 直接到 CONNECTED）

**验证需求**：7.2, 7.3, 8.2, 8.4

### 属性 9：连接互斥性

*对于任何* 时刻，系统中最多只能有一个活跃的 Redis 连接。当连接到新服务器时，如果存在现有连接，现有连接应该先被断开。

**验证需求**：7.4

### 属性 10：活跃连接记录一致性

*对于任何* 连接操作序列，活跃连接记录应该满足：
- 成功连接后，activeConnectionId 应该被设置为该连接的 ID
- 删除活跃连接时，activeConnectionId 应该被清除
- 断开连接时，activeConnectionId 应该保持不变（记住最后的连接）
- 重启应用后，应该能够加载上次的 activeConnectionId

**验证需求**：7.5, 9.1, 9.2, 9.4, 9.5

### 属性 11：删除操作完整性

*对于任何* 连接配置，删除操作应该：
- 从配置列表中移除该配置
- 如果该配置是活跃连接，先断开连接
- 如果该配置是最后活跃连接，清除 activeConnectionId
- 删除后，配置列表长度减少 1

**验证需求**：6.2, 6.3, 6.4, 6.5

### 属性 12：配置列表完整性

*对于任何* 已保存的配置列表，加载所有配置时应该返回完整的列表，每个配置对象都应该包含所有必需字段（id、name、host、port、database、mode），并且不应该在 UI 层暴露明文密码。

**验证需求**：4.1, 4.2, 4.5

### 属性 13：活跃连接标识正确性

*对于任何* 配置列表和 activeConnectionId，如果 activeConnectionId 不为 null，则列表中应该存在 ID 匹配的配置，该配置应该被标识为活跃连接。

**验证需求**：4.3

### 属性 14：配置加载完整性

*对于任何* 已保存的连接配置，通过 ID 加载该配置应该返回完整的配置信息，包括所有字段（包括密码）。

**验证需求**：5.1

### 属性 15：客户端创建正确性

*对于任何* 有效的连接配置，根据其模式（standalone 或 cluster）应该创建相应类型的 ioredis 客户端：
- standalone 模式使用 `new Redis(options)`
- cluster 模式使用 `new Redis.Cluster(nodes, options)`

**验证需求**：7.1, 10.4

### 属性 16：断开操作幂等性

*对于任何* 连接状态，多次调用 disconnect 操作不应该导致错误，最终状态应该是 DISCONNECTED，且不应该有副作用。

**验证需求**：8.5

### 属性 17：集群模式配置完整性

*对于任何* 集群模式的连接配置，应该包含至少一个集群节点，每个节点都应该有有效的 host 和 port。单机模式的配置不应该包含 clusterNodes 字段或该字段为空。

**验证需求**：10.2, 10.3, 10.5

## 错误处理

### 错误分类

```typescript
enum ErrorCode {
  // 验证错误
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  DUPLICATE_NAME = 'DUPLICATE_NAME',
  
  // 连接错误
  CONNECTION_TIMEOUT = 'CONNECTION_TIMEOUT',
  CONNECTION_REFUSED = 'CONNECTION_REFUSED',
  AUTH_FAILED = 'AUTH_FAILED',
  INVALID_DATABASE = 'INVALID_DATABASE',
  
  // 存储错误
  STORAGE_ERROR = 'STORAGE_ERROR',
  CONFIG_NOT_FOUND = 'CONFIG_NOT_FOUND',
  
  // 系统错误
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

interface AppError {
  code: ErrorCode;
  message: string;
  details?: any;
}
```

### 错误处理策略

1. **验证错误**：
   - 在提交前进行客户端验证
   - 在主进程进行服务端验证
   - 提供具体的字段级错误信息

2. **连接错误**：
   - 设置 5 秒连接超时
   - 区分不同类型的连接错误（超时、拒绝、认证失败）
   - 提供针对性的错误提示和解决建议

3. **存储错误**：
   - 捕获所有存储操作异常
   - 提供降级方案（内存存储）
   - 记录详细错误日志

4. **资源清理**：
   - 使用 try-finally 确保资源释放
   - 实现连接池管理避免资源泄漏
   - 在应用退出时清理所有连接

### 错误恢复

```typescript
// 连接重试策略
interface RetryConfig {
  maxRetries: number;      // 最大重试次数
  retryDelay: number;      // 重试延迟（毫秒）
  backoffMultiplier: number; // 退避倍数
}

// 自动重连配置
interface AutoReconnectConfig {
  enabled: boolean;        // 是否启用自动重连
  maxAttempts: number;     // 最大尝试次数
  reconnectDelay: number;  // 重连延迟
}
```

## 测试策略

### 测试方法

本项目采用**双重测试方法**：

1. **单元测试**：验证特定示例、边界情况和错误条件
2. **基于属性的测试**：验证跨所有输入的通用属性

两者是互补的，共同提供全面的测试覆盖：
- 单元测试捕获具体的 bug 和已知的边界情况
- 基于属性的测试通过随机化验证通用正确性

### 测试工具

- **单元测试框架**：Jest
- **基于属性的测试库**：fast-check
- **模拟库**：jest.mock 用于模拟 ioredis 和 electron-store
- **UI 测试**：React Testing Library

### 基于属性的测试配置

- 每个属性测试运行 **最少 100 次迭代**（由于随机化）
- 每个测试必须引用其设计文档属性
- 标签格式：**Feature: connection-management, Property {number}: {property_text}**
- 每个正确性属性必须由**单个**基于属性的测试实现

### 测试覆盖范围

#### 单元测试重点

1. **配置验证**：
   - 测试必填字段验证
   - 测试端口范围边界值（0, 1, 65535, 65536）
   - 测试数据库索引边界值（-1, 0, 15, 16）
   - 测试名称唯一性检查

2. **连接管理**：
   - 测试连接成功场景
   - 测试连接失败场景（超时、拒绝、认证失败）
   - 测试断开连接
   - 测试连接切换

3. **存储操作**：
   - 测试保存配置
   - 测试加载配置
   - 测试更新配置
   - 测试删除配置

4. **错误处理**：
   - 测试各种错误场景
   - 验证错误消息格式
   - 测试错误恢复

#### 基于属性的测试重点

每个正确性属性都应该有对应的基于属性的测试：

1. **属性 1-2**：配置验证和唯一性
   - 生成随机配置对象
   - 验证验证逻辑的正确性

2. **属性 3-5**：持久化和安全性
   - 生成随机配置
   - 验证往返一致性
   - 验证 ID 唯一性
   - 验证密码加密

3. **属性 6-8**：错误处理和状态管理
   - 生成随机操作序列
   - 验证错误响应格式
   - 验证状态转换规则
   - 验证资源释放

4. **属性 9-11**：连接管理
   - 生成随机连接操作
   - 验证连接互斥性
   - 验证活跃连接记录
   - 验证删除操作完整性

5. **属性 12-17**：数据完整性
   - 生成随机配置列表
   - 验证列表完整性
   - 验证客户端创建
   - 验证模式配置

### 测试示例

```typescript
// 单元测试示例
describe('ConnectionManager', () => {
  it('should reject config with invalid port', () => {
    const config = { ...validConfig, port: 70000 };
    expect(() => validateConfig(config)).toThrow('Port must be between 1 and 65535');
  });
  
  it('should connect successfully with valid config', async () => {
    const result = await connectionManager.connect(validConfig.id);
    expect(result.success).toBe(true);
    expect(result.data.status).toBe(ConnectionStatus.CONNECTED);
  });
});

// 基于属性的测试示例
import * as fc from 'fast-check';

describe('Property Tests', () => {
  // Feature: connection-management, Property 1: 配置验证完整性
  it('should validate all config fields correctly', () => {
    fc.assert(
      fc.property(
        fc.record({
          name: fc.string(),
          host: fc.string(),
          port: fc.integer(),
          database: fc.integer(),
          mode: fc.constantFrom('standalone', 'cluster')
        }),
        (config) => {
          const result = validateConfig(config);
          const isValid = 
            config.name.length > 0 &&
            config.host.length > 0 &&
            config.port >= 1 && config.port <= 65535 &&
            config.database >= 0;
          
          expect(result.valid).toBe(isValid);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: connection-management, Property 3: 配置持久化往返
  it('should preserve config through save-load cycle', () => {
    fc.assert(
      fc.property(
        generateValidConfig(), // 自定义生成器
        async (config) => {
          await store.saveConfig(config);
          const loaded = await store.loadConfig(config.id);
          
          expect(loaded).toEqual(config);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: connection-management, Property 8: 连接状态转换正确性
  it('should follow valid state transitions', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom('connect', 'disconnect', 'error')),
        async (operations) => {
          let state = ConnectionStatus.DISCONNECTED;
          
          for (const op of operations) {
            const prevState = state;
            state = await performOperation(op);
            
            // 验证状态转换的有效性
            expect(isValidTransition(prevState, state)).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### 集成测试

1. **端到端流程**：
   - 创建连接 → 测试 → 保存 → 连接 → 断开 → 删除
   - 编辑连接 → 重新连接
   - 应用重启 → 加载配置 → 恢复活跃连接

2. **IPC 通信**：
   - 测试渲染进程和主进程之间的通信
   - 验证消息格式和错误传递

3. **存储持久化**：
   - 测试配置在应用重启后的持久性
   - 测试存储迁移和版本兼容性

### 测试数据生成器

```typescript
// fast-check 自定义生成器
const generateValidConfig = () => fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  host: fc.oneof(
    fc.constant('localhost'),
    fc.ipV4(),
    fc.domain()
  ),
  port: fc.integer({ min: 1, max: 65535 }),
  password: fc.option(fc.string(), { nil: undefined }),
  database: fc.integer({ min: 0, max: 15 }),
  mode: fc.constantFrom(ConnectionMode.STANDALONE, ConnectionMode.CLUSTER),
  clusterNodes: fc.option(
    fc.array(
      fc.record({
        host: fc.domain(),
        port: fc.integer({ min: 1, max: 65535 })
      }),
      { minLength: 1, maxLength: 6 }
    ),
    { nil: undefined }
  )
});

const generateInvalidConfig = () => fc.record({
  name: fc.option(fc.string(), { nil: undefined }),
  host: fc.option(fc.string(), { nil: undefined }),
  port: fc.integer({ min: -1000, max: 70000 }),
  database: fc.integer({ min: -10, max: 20 }),
  mode: fc.constantFrom(ConnectionMode.STANDALONE, ConnectionMode.CLUSTER)
});
```

### 性能测试

1. **连接性能**：
   - 测试连接建立时间
   - 测试并发连接处理

2. **存储性能**：
   - 测试大量配置的加载时间
   - 测试存储操作的响应时间

3. **内存使用**：
   - 监控连接池内存占用
   - 检测内存泄漏

### 测试覆盖率目标

- 代码覆盖率：> 80%
- 分支覆盖率：> 75%
- 所有正确性属性都有对应的基于属性的测试
- 所有错误场景都有单元测试覆盖
