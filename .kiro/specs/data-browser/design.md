# 设计文档

## 概述

数据浏览器（Data Browser）是一个基于 Electron + React + TypeScript 的 Redis 数据管理界面。该模块采用前后端分离架构，通过 Electron IPC 进行通信。前端使用 React Context + useReducer 管理状态，后端使用 ioredis 与 Redis 服务器交互。

### 核心目标

1. 提供直观的 Redis 键值浏览和管理界面
2. 支持大规模数据集的高效加载（使用 SCAN 而非 KEYS）
3. 支持所有 Redis 基础数据类型的查看和编辑
4. 提供良好的用户体验（加载指示、错误提示、操作确认）

### 技术栈

- **前端**: React 18+ + TypeScript 4.9+ + Ant Design 5+
- **后端**: Electron Main Process + ioredis 5+
- **状态管理**: React Context API + useReducer
- **通信**: Electron IPC (ipcMain/ipcRenderer)

## 架构

### 系统架构图

```mermaid
graph TB
    subgraph "Renderer Process (前端)"
        UI[React UI Components]
        Context[DataBrowserContext]
        Reducer[DataBrowserReducer]
        IPC_R[IPC Renderer]
    end
    
    subgraph "Main Process (后端)"
        IPC_M[IPC Main Handler]
        Redis_Service[Redis Service]
        IORedis[ioredis Client]
    end
    
    subgraph "Redis Server"
        Redis[(Redis Database)]
    end
    
    UI --> Context
    Context --> Reducer
    Context --> IPC_R
    IPC_R <-->|Electron IPC| IPC_M
    IPC_M --> Redis_Service
    Redis_Service --> IORedis
    IORedis <-->|Redis Protocol| Redis
```

### 分层架构

1. **表现层 (Presentation Layer)**
   - React 组件：KeyList, KeyDetail, ValueEditor
   - UI 交互逻辑和用户输入处理

2. **状态管理层 (State Management Layer)**
   - Context: 全局状态容器
   - Reducer: 状态更新逻辑
   - Actions: 操作定义

3. **通信层 (Communication Layer)**
   - IPC Renderer: 前端 IPC 封装
   - IPC Main: 后端 IPC 处理器
   - 请求/响应序列化

4. **业务逻辑层 (Business Logic Layer)**
   - Redis Service: Redis 操作封装
   - 数据转换和验证
   - 错误处理

5. **数据访问层 (Data Access Layer)**
   - ioredis 客户端
   - Redis 命令执行
   - 连接管理

## 组件和接口

### 前端组件

#### 1. DataBrowserContext

状态管理的核心，提供全局状态和操作方法。

```typescript
interface DataBrowserState {
  // 键列表相关
  keys: KeyInfo[];
  searchPattern: string;
  cursor: string;
  hasMore: boolean;
  loading: boolean;
  
  // 键详情相关
  selectedKey: string | null;
  keyDetail: KeyDetail | null;
  detailLoading: boolean;
  
  // 编辑状态
  editing: boolean;
  editingValue: any;
  
  // 错误状态
  error: string | null;
}

interface KeyInfo {
  name: string;
  type: RedisDataType;
  ttl: number; // -1 表示永久, -2 表示不存在
}

interface KeyDetail extends KeyInfo {
  value: RedisValue;
  size: number; // 值的大小（字节）
}

type RedisDataType = 'string' | 'hash' | 'list' | 'set' | 'zset';

type RedisValue = 
  | string                              // String
  | Record<string, string>              // Hash
  | string[]                            // List
  | string[]                            // Set
  | Array<{ member: string; score: number }>; // Sorted Set
```

#### 2. DataBrowserReducer

处理所有状态更新逻辑。

```typescript
type Action =
  | { type: 'SEARCH_START'; pattern: string }
  | { type: 'SEARCH_SUCCESS'; keys: KeyInfo[]; cursor: string; hasMore: boolean }
  | { type: 'SEARCH_ERROR'; error: string }
  | { type: 'LOAD_MORE_START' }
  | { type: 'LOAD_MORE_SUCCESS'; keys: KeyInfo[]; cursor: string; hasMore: boolean }
  | { type: 'SELECT_KEY'; keyName: string }
  | { type: 'LOAD_DETAIL_SUCCESS'; detail: KeyDetail }
  | { type: 'LOAD_DETAIL_ERROR'; error: string }
  | { type: 'START_EDIT'; value: any }
  | { type: 'UPDATE_EDIT_VALUE'; value: any }
  | { type: 'SAVE_SUCCESS'; detail: KeyDetail }
  | { type: 'SAVE_ERROR'; error: string }
  | { type: 'DELETE_SUCCESS'; keyName: string }
  | { type: 'RENAME_SUCCESS'; oldName: string; newName: string }
  | { type: 'SET_TTL_SUCCESS'; ttl: number }
  | { type: 'CLEAR_ERROR' };

function dataBrowserReducer(state: DataBrowserState, action: Action): DataBrowserState;
```

#### 3. React 组件结构

```typescript
// 主容器组件
function DataBrowser(): JSX.Element;

// 搜索栏组件
interface SearchBarProps {
  pattern: string;
  onSearch: (pattern: string) => void;
  loading: boolean;
}
function SearchBar(props: SearchBarProps): JSX.Element;

// 键列表组件
interface KeyListProps {
  keys: KeyInfo[];
  selectedKey: string | null;
  onSelectKey: (keyName: string) => void;
  onLoadMore: () => void;
  hasMore: boolean;
  loading: boolean;
}
function KeyList(props: KeyListProps): JSX.Element;

// 键详情组件
interface KeyDetailProps {
  detail: KeyDetail | null;
  loading: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onRename: () => void;
  onSetTTL: () => void;
}
function KeyDetail(props: KeyDetailProps): JSX.Element;

// 值渲染器组件
interface ValueRendererProps {
  type: RedisDataType;
  value: RedisValue;
  readonly?: boolean;
}
function ValueRenderer(props: ValueRendererProps): JSX.Element;

// 值编辑器组件
interface ValueEditorProps {
  type: RedisDataType;
  value: RedisValue;
  onChange: (value: RedisValue) => void;
}
function ValueEditor(props: ValueEditorProps): JSX.Element;
```

### 后端接口

#### 1. IPC 通道定义

```typescript
// IPC 通道名称
const IPC_CHANNELS = {
  SCAN_KEYS: 'redis:scan-keys',
  GET_KEY_DETAIL: 'redis:get-key-detail',
  SET_VALUE: 'redis:set-value',
  DELETE_KEY: 'redis:delete-key',
  RENAME_KEY: 'redis:rename-key',
  SET_TTL: 'redis:set-ttl',
} as const;

// 请求/响应类型
interface ScanKeysRequest {
  pattern: string;
  cursor: string;
  count: number;
}

interface ScanKeysResponse {
  keys: KeyInfo[];
  cursor: string;
  hasMore: boolean;
}

interface GetKeyDetailRequest {
  keyName: string;
}

interface GetKeyDetailResponse {
  detail: KeyDetail;
}

interface SetValueRequest {
  keyName: string;
  type: RedisDataType;
  value: RedisValue;
}

interface SetValueResponse {
  success: boolean;
}

interface DeleteKeyRequest {
  keyName: string;
}

interface DeleteKeyResponse {
  success: boolean;
}

interface RenameKeyRequest {
  oldName: string;
  newName: string;
  overwrite: boolean;
}

interface RenameKeyResponse {
  success: boolean;
}

interface SetTTLRequest {
  keyName: string;
  ttl: number; // -1 表示永久
}

interface SetTTLResponse {
  success: boolean;
}

// 统一错误响应
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}
```

#### 2. Redis Service

封装所有 Redis 操作。

```typescript
class RedisService {
  private client: Redis;
  
  constructor(client: Redis);
  
  // 扫描键
  async scanKeys(pattern: string, cursor: string, count: number): Promise<ScanKeysResponse>;
  
  // 获取键详情
  async getKeyDetail(keyName: string): Promise<KeyDetail>;
  
  // 获取键类型
  private async getKeyType(keyName: string): Promise<RedisDataType>;
  
  // 获取 TTL
  private async getTTL(keyName: string): Promise<number>;
  
  // 获取值（根据类型）
  private async getValue(keyName: string, type: RedisDataType): Promise<RedisValue>;
  
  // 设置值（根据类型）
  async setValue(keyName: string, type: RedisDataType, value: RedisValue): Promise<void>;
  
  // 删除键
  async deleteKey(keyName: string): Promise<void>;
  
  // 重命名键
  async renameKey(oldName: string, newName: string, overwrite: boolean): Promise<void>;
  
  // 设置 TTL
  async setTTL(keyName: string, ttl: number): Promise<void>;
  
  // 获取键大小
  private async getKeySize(keyName: string, type: RedisDataType): Promise<number>;
}
```

#### 3. IPC Handler

处理 IPC 请求并调用 Redis Service。

```typescript
class IPCHandler {
  private redisService: RedisService;
  
  constructor(redisService: RedisService);
  
  // 注册所有 IPC 处理器
  registerHandlers(): void;
  
  // 扫描键处理器
  private async handleScanKeys(event: IpcMainInvokeEvent, request: ScanKeysRequest): Promise<ScanKeysResponse | ErrorResponse>;
  
  // 获取键详情处理器
  private async handleGetKeyDetail(event: IpcMainInvokeEvent, request: GetKeyDetailRequest): Promise<GetKeyDetailResponse | ErrorResponse>;
  
  // 设置值处理器
  private async handleSetValue(event: IpcMainInvokeEvent, request: SetValueRequest): Promise<SetValueResponse | ErrorResponse>;
  
  // 删除键处理器
  private async handleDeleteKey(event: IpcMainInvokeEvent, request: DeleteKeyRequest): Promise<DeleteKeyResponse | ErrorResponse>;
  
  // 重命名键处理器
  private async handleRenameKey(event: IpcMainInvokeEvent, request: RenameKeyRequest): Promise<RenameKeyResponse | ErrorResponse>;
  
  // 设置 TTL 处理器
  private async handleSetTTL(event: IpcMainInvokeEvent, request: SetTTLRequest): Promise<SetTTLResponse | ErrorResponse>;
  
  // 错误包装器
  private wrapError(error: Error): ErrorResponse;
}
```

## 数据模型

### 键信息模型

```typescript
interface KeyInfo {
  name: string;        // 键名
  type: RedisDataType; // 数据类型
  ttl: number;         // TTL（秒），-1=永久，-2=不存在
}
```

### 键详情模型

```typescript
interface KeyDetail extends KeyInfo {
  value: RedisValue;   // 键值（根据类型不同而不同）
  size: number;        // 值大小（字节）
}
```

### Redis 值类型

```typescript
// String 类型
type StringValue = string;

// Hash 类型
type HashValue = Record<string, string>;

// List 类型
type ListValue = string[];

// Set 类型
type SetValue = string[];

// Sorted Set 类型
type ZSetValue = Array<{
  member: string;
  score: number;
}>;

// 联合类型
type RedisValue = StringValue | HashValue | ListValue | SetValue | ZSetValue;
```

### 状态模型

```typescript
interface DataBrowserState {
  // 键列表状态
  keys: KeyInfo[];           // 当前加载的键列表
  searchPattern: string;     // 搜索模式
  cursor: string;            // SCAN 游标
  hasMore: boolean;          // 是否还有更多键
  loading: boolean;          // 是否正在加载
  
  // 键详情状态
  selectedKey: string | null;    // 当前选中的键
  keyDetail: KeyDetail | null;   // 键详情数据
  detailLoading: boolean;        // 详情是否正在加载
  
  // 编辑状态
  editing: boolean;          // 是否处于编辑模式
  editingValue: any;         // 编辑中的值
  
  // 错误状态
  error: string | null;      // 错误消息
}
```

## 正确性属性

*属性（Property）是指在系统所有有效执行过程中都应该成立的特征或行为——本质上是关于系统应该做什么的形式化陈述。属性是人类可读规范和机器可验证正确性保证之间的桥梁。*


### 属性 1：搜索结果匹配模式

*对于任何* 搜索模式和键集合，搜索返回的所有键都应该匹配该搜索模式。

**验证：需求 1.1, 1.4**

### 属性 2：分页加载完整性

*对于任何* 键集合，重复调用 scanKeys 并使用返回的游标，直到游标为 "0"，应该返回所有匹配的键且不重复。

**验证：需求 2.2, 2.3, 2.4**

### 属性 3：分页大小限制

*对于任何* scanKeys 调用，返回的键数量应该不超过指定的 count 参数（默认 100）。

**验证：需求 9.2**

### 属性 4：加载状态一致性

*对于任何* 异步操作（搜索、加载详情、编辑），在操作进行中时 loading 标志应该为 true，操作完成后应该为 false。

**验证：需求 2.5**

### 属性 5：键详情完整性

*对于任何* 存在的键，getKeyDetail 应该返回包含 name、type、ttl 和 value 的完整详情对象。

**验证：需求 3.1**

### 属性 6：TTL 值正确性

*对于任何* 键，如果它有过期时间，getTTL 应该返回正整数；如果是永久键，应该返回 -1；如果键不存在，应该返回 -2。

**验证：需求 3.2, 3.3**

### 属性 7：数据类型值结构

*对于任何* Redis 键，getValue 返回的值结构应该与键的类型匹配：
- String → string
- Hash → Record<string, string>
- List → string[]
- Set → string[]
- Sorted Set → Array<{member: string, score: number}>

**验证：需求 3.4, 3.5, 3.6, 3.7, 3.8**

### 属性 8：编辑往返一致性

*对于任何* 键和有效的新值，执行 setValue 然后 getValue 应该返回相同的值（往返属性）。

**验证：需求 4.7**

### 属性 9：编辑失败保持原值

*对于任何* 键和无效的新值，如果 setValue 失败，再次 getValue 应该返回原始值（不变性）。

**验证：需求 4.8**

### 属性 10：删除后键不存在

*对于任何* 键，执行 deleteKey 成功后，该键应该不再出现在 scanKeys 结果中，且 getKeyDetail 应该失败。

**验证：需求 5.2, 5.3**

### 属性 11：删除失败保持状态

*对于任何* 键，如果 deleteKey 失败，该键应该仍然存在于键列表中且值不变。

**验证：需求 5.4**

### 属性 12：重命名键名验证

*对于任何* 重命名请求，如果新键名为空字符串或仅包含空白字符，应该被拒绝。

**验证：需求 6.2**

### 属性 13：重命名后键转移

*对于任何* 键，执行 renameKey 成功后，旧键名应该不存在，新键名应该存在且值相同。

**验证：需求 6.4, 6.5**

### 属性 14：重命名失败保持原键

*对于任何* 键，如果 renameKey 失败，原键名应该仍然存在且值不变。

**验证：需求 6.6**

### 属性 15：TTL 输入验证

*对于任何* TTL 设置请求，输入值应该是正整数或 -1，其他值应该被拒绝。

**验证：需求 7.2**

### 属性 16：TTL 设置往返

*对于任何* 键和有效的 TTL 值，执行 setTTL 然后 getTTL 应该返回相同的 TTL 值（允许 ±1 秒的误差）。

**验证：需求 7.4, 7.5**

### 属性 17：TTL 设置失败保持原值

*对于任何* 键，如果 setTTL 失败，getTTL 应该返回原始 TTL 值。

**验证：需求 7.6**

### 属性 18：错误响应包含信息

*对于任何* 失败的操作，错误响应应该包含 success: false、错误代码和错误消息。

**验证：需求 8.2, 8.4**

### 属性 19：无效数据格式处理

*对于任何* 无法解析的数据，Value_Renderer 应该返回原始数据而不是抛出异常。

**验证：需求 8.5**

### 属性 20：大数据集分页

*对于任何* Hash 或 Sorted Set，如果元素数量超过 1000，getValue 应该返回分页数据而不是全部数据。

**验证：需求 9.3**

### 属性 21：大值截断

*对于任何* 值，如果大小超过 1MB，Value_Renderer 应该截断显示并标记为已截断。

**验证：需求 9.5**

### 属性 22：JSON 字符串检测

*对于任何* String 类型的值，如果它是有效的 JSON 格式，应该被标记为 JSON 类型。

**验证：需求 10.1**

### 属性 23：List 索引顺序

*对于任何* List 类型的键，getValue 返回的元素应该按照 Redis 中的索引顺序（0, 1, 2, ...）排列。

**验证：需求 10.3**

### 属性 24：Sorted Set 分数排序

*对于任何* Sorted Set 类型的键，getValue 返回的成员应该按照分数从低到高排序，并包含排名信息。

**验证：需求 10.5**

### 属性 25：二进制数据转换

*对于任何* 包含不可打印字符的值，应该被转换为十六进制格式显示。

**验证：需求 10.6**

### 属性 26：IPC 请求参数验证

*对于任何* IPC 请求，如果缺少必需参数或参数类型错误，应该返回参数验证错误。

**验证：需求 11.1**

### 属性 27：IPC 异常捕获

*对于任何* Redis 命令执行，如果抛出异常，IPC_Handler 应该捕获并返回错误响应而不是让异常传播。

**验证：需求 11.2**

### 属性 28：IPC 响应格式统一

*对于任何* IPC 响应，应该包含 success 字段；如果成功，包含结果数据；如果失败，包含 error 对象。

**验证：需求 11.3, 11.4**

## 错误处理

### 错误类型

系统定义以下错误类型：

```typescript
enum ErrorCode {
  // 连接错误
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  CONNECTION_TIMEOUT = 'CONNECTION_TIMEOUT',
  
  // 命令错误
  COMMAND_FAILED = 'COMMAND_FAILED',
  INVALID_COMMAND = 'INVALID_COMMAND',
  
  // 参数错误
  INVALID_PARAMETER = 'INVALID_PARAMETER',
  MISSING_PARAMETER = 'MISSING_PARAMETER',
  
  // 键错误
  KEY_NOT_FOUND = 'KEY_NOT_FOUND',
  KEY_EXISTS = 'KEY_EXISTS',
  INVALID_KEY_NAME = 'INVALID_KEY_NAME',
  
  // 值错误
  INVALID_VALUE = 'INVALID_VALUE',
  VALUE_TOO_LARGE = 'VALUE_TOO_LARGE',
  
  // 类型错误
  TYPE_MISMATCH = 'TYPE_MISMATCH',
  
  // IPC 错误
  IPC_ERROR = 'IPC_ERROR',
  
  // 未知错误
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

interface AppError {
  code: ErrorCode;
  message: string;
  details?: any;
}
```

### 错误处理策略

#### 1. 连接错误

```typescript
// 检测连接状态
async function checkConnection(): Promise<boolean> {
  try {
    await redis.ping();
    return true;
  } catch (error) {
    return false;
  }
}

// 连接错误处理
if (!await checkConnection()) {
  return {
    success: false,
    error: {
      code: ErrorCode.CONNECTION_FAILED,
      message: 'Redis 连接已断开，请检查连接配置',
    },
  };
}
```

#### 2. 命令执行错误

```typescript
// 包装 Redis 命令执行
async function executeCommand<T>(
  command: () => Promise<T>
): Promise<T> {
  try {
    return await command();
  } catch (error) {
    if (error.message.includes('WRONGTYPE')) {
      throw new AppError(
        ErrorCode.TYPE_MISMATCH,
        '键的类型与操作不匹配'
      );
    }
    if (error.message.includes('timeout')) {
      throw new AppError(
        ErrorCode.CONNECTION_TIMEOUT,
        '命令执行超时'
      );
    }
    throw new AppError(
      ErrorCode.COMMAND_FAILED,
      `命令执行失败: ${error.message}`
    );
  }
}
```

#### 3. 参数验证错误

```typescript
// 验证搜索模式
function validatePattern(pattern: string): void {
  if (pattern === null || pattern === undefined) {
    throw new AppError(
      ErrorCode.MISSING_PARAMETER,
      '搜索模式不能为空'
    );
  }
}

// 验证键名
function validateKeyName(keyName: string): void {
  if (!keyName || keyName.trim() === '') {
    throw new AppError(
      ErrorCode.INVALID_KEY_NAME,
      '键名不能为空'
    );
  }
}

// 验证 TTL
function validateTTL(ttl: number): void {
  if (!Number.isInteger(ttl) || (ttl < -1)) {
    throw new AppError(
      ErrorCode.INVALID_PARAMETER,
      'TTL 必须是正整数或 -1'
    );
  }
}
```

#### 4. IPC 错误处理

```typescript
// IPC 处理器错误包装
async function handleIPCRequest<T>(
  handler: () => Promise<T>
): Promise<T | ErrorResponse> {
  try {
    const result = await handler();
    return result;
  } catch (error) {
    if (error instanceof AppError) {
      return {
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      };
    }
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: '未知错误',
        details: error.message,
      },
    };
  }
}
```

#### 5. 前端错误显示

```typescript
// 错误消息映射
const ERROR_MESSAGES: Record<ErrorCode, string> = {
  [ErrorCode.CONNECTION_FAILED]: 'Redis 连接失败',
  [ErrorCode.CONNECTION_TIMEOUT]: '连接超时',
  [ErrorCode.COMMAND_FAILED]: '命令执行失败',
  [ErrorCode.KEY_NOT_FOUND]: '键不存在',
  [ErrorCode.KEY_EXISTS]: '键已存在',
  [ErrorCode.INVALID_KEY_NAME]: '键名无效',
  [ErrorCode.INVALID_VALUE]: '值无效',
  [ErrorCode.VALUE_TOO_LARGE]: '值过大',
  [ErrorCode.TYPE_MISMATCH]: '类型不匹配',
  // ...
};

// 显示错误
function showError(error: AppError): void {
  const message = ERROR_MESSAGES[error.code] || error.message;
  notification.error({
    message: '操作失败',
    description: message,
    duration: 5,
  });
}
```

### 错误恢复

#### 1. 自动重试

```typescript
// 带重试的命令执行
async function executeWithRetry<T>(
  command: () => Promise<T>,
  maxRetries: number = 3
): Promise<T> {
  let lastError: Error;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await command();
    } catch (error) {
      lastError = error;
      if (i < maxRetries - 1) {
        await sleep(1000 * (i + 1)); // 指数退避
      }
    }
  }
  
  throw lastError;
}
```

#### 2. 降级处理

```typescript
// 大值降级处理
async function getValueSafe(
  keyName: string,
  type: RedisDataType
): Promise<RedisValue> {
  try {
    const size = await getKeySize(keyName, type);
    
    if (size > 1024 * 1024) { // 1MB
      // 返回截断的值
      return await getValueTruncated(keyName, type, 1024 * 1024);
    }
    
    return await getValue(keyName, type);
  } catch (error) {
    // 降级到原始字符串
    return await redis.get(keyName);
  }
}
```

## 测试策略

### 测试方法

本项目采用**双重测试方法**：

1. **单元测试**：验证特定示例、边缘情况和错误条件
2. **属性测试**：验证跨所有输入的通用属性

两者是互补的，都是全面覆盖所必需的。单元测试捕获具体的错误，属性测试验证一般正确性。

### 单元测试策略

单元测试应该专注于：
- 特定示例，展示正确行为
- 组件之间的集成点
- 边缘情况和错误条件

**避免编写过多的单元测试** - 属性测试已经处理了大量输入的覆盖。

#### 测试范围

1. **Redux Service 测试**
   - 测试每个 Redis 命令的正确执行
   - 测试错误处理和异常捕获
   - 测试不同数据类型的值获取和设置

2. **IPC Handler 测试**
   - 测试请求参数验证
   - 测试响应格式
   - 测试错误响应

3. **React 组件测试**
   - 测试组件渲染
   - 测试用户交互
   - 测试状态更新

4. **Reducer 测试**
   - 测试每个 action 的状态转换
   - 测试边缘情况（空列表、空详情等）

#### 示例单元测试

```typescript
// Redis Service 测试
describe('RedisService', () => {
  describe('scanKeys', () => {
    it('应该返回匹配模式的键', async () => {
      // 设置测试数据
      await redis.set('user:1', 'value1');
      await redis.set('user:2', 'value2');
      await redis.set('post:1', 'value3');
      
      // 执行搜索
      const result = await service.scanKeys('user:*', '0', 100);
      
      // 验证结果
      expect(result.keys).toHaveLength(2);
      expect(result.keys.map(k => k.name)).toContain('user:1');
      expect(result.keys.map(k => k.name)).toContain('user:2');
    });
    
    it('应该处理空模式', async () => {
      const result = await service.scanKeys('', '0', 100);
      expect(result.keys.length).toBeGreaterThan(0);
    });
  });
  
  describe('getKeyDetail', () => {
    it('应该返回 String 类型的完整详情', async () => {
      await redis.set('test:string', 'hello');
      
      const detail = await service.getKeyDetail('test:string');
      
      expect(detail.name).toBe('test:string');
      expect(detail.type).toBe('string');
      expect(detail.value).toBe('hello');
      expect(detail.ttl).toBe(-1);
    });
    
    it('应该返回 Hash 类型的完整详情', async () => {
      await redis.hset('test:hash', 'field1', 'value1');
      await redis.hset('test:hash', 'field2', 'value2');
      
      const detail = await service.getKeyDetail('test:hash');
      
      expect(detail.type).toBe('hash');
      expect(detail.value).toEqual({
        field1: 'value1',
        field2: 'value2',
      });
    });
    
    it('应该在键不存在时抛出错误', async () => {
      await expect(
        service.getKeyDetail('nonexistent')
      ).rejects.toThrow('KEY_NOT_FOUND');
    });
  });
});

// Reducer 测试
describe('dataBrowserReducer', () => {
  it('应该处理 SEARCH_SUCCESS', () => {
    const state = initialState;
    const keys = [
      { name: 'key1', type: 'string', ttl: -1 },
      { name: 'key2', type: 'hash', ttl: 100 },
    ];
    
    const newState = dataBrowserReducer(state, {
      type: 'SEARCH_SUCCESS',
      keys,
      cursor: '10',
      hasMore: true,
    });
    
    expect(newState.keys).toEqual(keys);
    expect(newState.cursor).toBe('10');
    expect(newState.hasMore).toBe(true);
    expect(newState.loading).toBe(false);
  });
  
  it('应该处理 DELETE_SUCCESS', () => {
    const state = {
      ...initialState,
      keys: [
        { name: 'key1', type: 'string', ttl: -1 },
        { name: 'key2', type: 'hash', ttl: 100 },
      ],
      selectedKey: 'key1',
    };
    
    const newState = dataBrowserReducer(state, {
      type: 'DELETE_SUCCESS',
      keyName: 'key1',
    });
    
    expect(newState.keys).toHaveLength(1);
    expect(newState.keys[0].name).toBe('key2');
    expect(newState.selectedKey).toBeNull();
  });
});
```

### 属性测试策略

属性测试验证跨所有输入的通用属性。

#### 属性测试配置

- **测试库**：使用 `fast-check`（TypeScript/JavaScript 的属性测试库）
- **迭代次数**：每个属性测试最少 100 次迭代
- **标签格式**：`Feature: data-browser, Property {number}: {property_text}`

#### 示例属性测试

```typescript
import fc from 'fast-check';

describe('Property Tests', () => {
  // Feature: data-browser, Property 8: 编辑往返一致性
  it('属性 8：对于任何键和有效值，setValue 然后 getValue 应该返回相同值', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }), // 键名
        fc.string(), // String 值
        async (keyName, value) => {
          // 设置值
          await service.setValue(keyName, 'string', value);
          
          // 获取值
          const detail = await service.getKeyDetail(keyName);
          
          // 验证往返一致性
          expect(detail.value).toBe(value);
          
          // 清理
          await redis.del(keyName);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: data-browser, Property 10: 删除后键不存在
  it('属性 10：对于任何键，deleteKey 后键应该不存在', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }),
        fc.string(),
        async (keyName, value) => {
          // 创建键
          await redis.set(keyName, value);
          
          // 删除键
          await service.deleteKey(keyName);
          
          // 验证键不存在
          const exists = await redis.exists(keyName);
          expect(exists).toBe(0);
          
          // 验证不在搜索结果中
          const result = await service.scanKeys(keyName, '0', 100);
          expect(result.keys.find(k => k.name === keyName)).toBeUndefined();
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: data-browser, Property 13: 重命名后键转移
  it('属性 13：对于任何键，renameKey 后旧键不存在且新键存在', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        fc.string(),
        async (oldName, newName, value) => {
          fc.pre(oldName !== newName); // 前提条件：键名不同
          
          // 创建旧键
          await redis.set(oldName, value);
          
          // 重命名
          await service.renameKey(oldName, newName, true);
          
          // 验证旧键不存在
          const oldExists = await redis.exists(oldName);
          expect(oldExists).toBe(0);
          
          // 验证新键存在且值相同
          const newValue = await redis.get(newName);
          expect(newValue).toBe(value);
          
          // 清理
          await redis.del(newName);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: data-browser, Property 16: TTL 设置往返
  it('属性 16：对于任何键和有效 TTL，setTTL 然后 getTTL 应该返回相同值', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }),
        fc.integer({ min: 10, max: 3600 }), // TTL 范围
        async (keyName, ttl) => {
          // 创建键
          await redis.set(keyName, 'value');
          
          // 设置 TTL
          await service.setTTL(keyName, ttl);
          
          // 获取 TTL
          const actualTTL = await redis.ttl(keyName);
          
          // 验证 TTL（允许 ±1 秒误差）
          expect(Math.abs(actualTTL - ttl)).toBeLessThanOrEqual(1);
          
          // 清理
          await redis.del(keyName);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: data-browser, Property 23: List 索引顺序
  it('属性 23：对于任何 List，getValue 应该按索引顺序返回元素', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }),
        fc.array(fc.string(), { minLength: 1, maxLength: 100 }),
        async (keyName, elements) => {
          // 创建 List
          await redis.del(keyName);
          for (const element of elements) {
            await redis.rpush(keyName, element);
          }
          
          // 获取值
          const detail = await service.getKeyDetail(keyName);
          
          // 验证顺序
          expect(detail.value).toEqual(elements);
          
          // 清理
          await redis.del(keyName);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Feature: data-browser, Property 24: Sorted Set 分数排序
  it('属性 24：对于任何 Sorted Set，getValue 应该按分数排序', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }),
        fc.array(
          fc.record({
            member: fc.string(),
            score: fc.float({ min: -1000, max: 1000 }),
          }),
          { minLength: 1, maxLength: 100 }
        ),
        async (keyName, members) => {
          // 创建 Sorted Set
          await redis.del(keyName);
          for (const { member, score } of members) {
            await redis.zadd(keyName, score, member);
          }
          
          // 获取值
          const detail = await service.getKeyDetail(keyName);
          
          // 验证排序
          const scores = (detail.value as ZSetValue).map(m => m.score);
          const sortedScores = [...scores].sort((a, b) => a - b);
          expect(scores).toEqual(sortedScores);
          
          // 清理
          await redis.del(keyName);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### 测试环境

#### 1. Redis 测试实例

使用 Docker 启动测试用的 Redis 实例：

```bash
docker run -d --name redis-test -p 6380:6379 redis:7-alpine
```

#### 2. 测试配置

```typescript
// test/setup.ts
import Redis from 'ioredis';

export const testRedis = new Redis({
  host: 'localhost',
  port: 6380,
  db: 15, // 使用专门的测试数据库
});

beforeEach(async () => {
  // 清空测试数据库
  await testRedis.flushdb();
});

afterAll(async () => {
  await testRedis.quit();
});
```

#### 3. 运行测试

```json
{
  "scripts": {
    "test": "jest",
    "test:unit": "jest --testPathPattern=unit",
    "test:property": "jest --testPathPattern=property",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  }
}
```

### 测试覆盖率目标

- **代码覆盖率**：≥ 80%
- **分支覆盖率**：≥ 75%
- **属性测试覆盖**：所有 28 个正确性属性都应该有对应的属性测试
- **单元测试覆盖**：所有公共 API 和边缘情况
