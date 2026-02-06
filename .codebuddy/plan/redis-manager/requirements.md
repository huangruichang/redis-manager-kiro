# 需求文档：Redis Manager 桌面应用

## 引言

Redis Manager 是一个基于 Electron 的跨平台桌面应用程序，为开发者和运维人员提供全面的 Redis 数据库管理能力。该应用集成了三大核心功能模块：**连接管理**、**数据浏览器**和**Redis 终端**，旨在提供直观、高效、安全的 Redis 管理体验。

### 项目目标

- 提供简单易用的 Redis 连接管理界面
- 支持可视化浏览和编辑 Redis 数据
- 提供交互式命令行终端用于高级操作
- 确保数据安全和连接稳定性
- 支持 Redis 单机模式和集群模式

### 技术栈

- **前端框架**：React + TypeScript
- **桌面框架**：Electron
- **UI 组件库**：Ant Design
- **Redis 客户端**：ioredis
- **数据持久化**：electron-store
- **测试框架**：Jest + fast-check

## 术语表

### 通用术语
- **Redis_Manager**: Redis 管理器应用程序
- **Connection**: Redis 服务器连接
- **IPC_Channel**: Electron 主进程和渲染进程之间的通信通道
- **Main_Process**: Electron 主进程，负责系统级操作和 Redis 连接
- **Renderer_Process**: Electron 渲染进程，负责 UI 展示和用户交互

### 连接管理术语
- **Connection_Config**: 连接配置，包含连接到 Redis 服务器所需的所有信息
- **Connection_Store**: 连接存储，使用 electron-store 实现的持久化存储
- **Standalone_Mode**: 单机模式，Redis 单实例部署方式
- **Cluster_Mode**: 集群模式，Redis 集群部署方式

### 数据浏览器术语
- **Data_Browser**: 数据浏览器模块，负责 Redis 键值对的浏览和管理
- **Key**: Redis 键
- **Value**: Redis 值
- **TTL**: Time To Live，键的过期时间（秒）
- **Pattern**: 搜索模式，支持 Redis 通配符（如 user:*）
- **Cursor**: 游标，用于 Redis SCAN 命令的分页

### Redis 终端术语
- **Terminal**: 交互式命令行界面
- **Command**: Redis 操作指令
- **Command_History**: 已执行命令列表
- **Parser**: 命令解析器
- **Formatter**: 结果格式化器

## 需求

## 模块 1：连接管理

### 需求 1.1：创建连接配置

**用户故事**：作为用户，我想创建新的 Redis 连接配置，以便我可以连接到不同的 Redis 服务器。

#### 验收标准

1. WHEN 用户提交连接配置表单，THEN Connection_Manager SHALL 验证所有必填字段已填写（名称、主机、端口、数据库索引、模式）
2. WHEN 用户输入端口号，THEN Connection_Manager SHALL 验证端口号在 1-65535 范围内
3. WHEN 用户输入数据库索引，THEN Connection_Manager SHALL 验证数据库索引为非负整数（0-15）
4. WHEN 连接配置验证通过，THEN Connection_Manager SHALL 创建新的 Connection_Config 对象
5. WHEN 用户提供连接名称，THEN Connection_Manager SHALL 验证该名称在现有配置中唯一
6. WHEN 用户选择集群模式，THEN Connection_Manager SHALL 允许输入多个节点地址（至少一个）

### 需求 1.2：测试连接

**用户故事**：作为用户，我想测试连接配置是否可用，以便在保存前确认配置正确。

#### 验收标准

1. WHEN 用户触发连接测试，THEN Connection_Manager SHALL 使用提供的配置创建临时 Redis 客户端
2. WHEN 连接测试成功，THEN Connection_Manager SHALL 返回成功状态并显示服务器信息（版本、模式、运行时间）
3. IF 连接测试失败，THEN Connection_Manager SHALL 返回错误信息并显示失败原因
4. WHEN 连接测试完成，THEN Connection_Manager SHALL 关闭临时客户端释放资源
5. WHEN 连接测试进行中，THEN Connection_Manager SHALL 设置合理的超时时间（5秒）

### 需求 1.3：持久化存储连接配置

**用户故事**：作为用户，我想保存连接配置到本地，以便下次启动应用时可以继续使用。

#### 验收标准

1. WHEN 用户保存连接配置，THEN Connection_Store SHALL 将配置持久化到本地存储
2. WHEN 应用启动，THEN Connection_Store SHALL 加载所有已保存的连接配置
3. WHEN 保存连接配置，THEN Connection_Store SHALL 为每个配置生成唯一标识符（UUID）
4. WHEN 连接配置包含密码，THEN Connection_Store SHALL 安全存储敏感信息（加密）
5. WHEN 存储操作失败，THEN Connection_Store SHALL 返回错误信息

### 需求 1.4：查看和管理连接列表

**用户故事**：作为用户，我想查看所有已保存的连接配置，以便选择要使用的连接。

#### 验收标准

1. WHEN 用户打开连接列表，THEN Connection_Manager SHALL 显示所有已保存的连接配置
2. WHEN 显示连接配置，THEN Connection_Manager SHALL 显示连接名称、主机、端口和模式
3. WHEN 显示连接配置，THEN Connection_Manager SHALL 指示当前活跃的连接
4. WHEN 连接列表为空，THEN Connection_Manager SHALL 显示提示信息引导用户创建连接
5. WHEN 显示连接配置，THEN Connection_Manager SHALL 隐藏密码等敏感信息

### 需求 1.5：编辑和删除连接配置

**用户故事**：作为用户，我想编辑或删除现有连接配置，以便更新服务器信息或清理不需要的连接。

#### 验收标准

1. WHEN 用户选择编辑连接，THEN Connection_Manager SHALL 加载该连接的完整配置信息
2. WHEN 用户修改连接配置，THEN Connection_Manager SHALL 验证修改后的配置
3. WHEN 用户保存修改，THEN Connection_Manager SHALL 更新 Connection_Store 中的配置
4. IF 被编辑的连接当前处于连接状态，THEN Connection_Manager SHALL 提示用户需要重新连接
5. WHEN 用户触发删除操作，THEN Connection_Manager SHALL 显示确认对话框
6. WHEN 用户确认删除，THEN Connection_Manager SHALL 从 Connection_Store 中移除该配置
7. IF 被删除的连接当前处于连接状态，THEN Connection_Manager SHALL 先断开连接再删除配置

### 需求 1.6：连接和断开 Redis 服务器

**用户故事**：作为用户，我想连接到 Redis 服务器并在需要时断开连接，以便执行 Redis 操作。

#### 验收标准

1. WHEN 用户选择连接配置并触发连接，THEN Connection_Manager SHALL 创建 Redis 客户端实例
2. WHEN 连接建立成功，THEN Connection_Manager SHALL 更新连接状态为已连接
3. IF 连接建立失败，THEN Connection_Manager SHALL 显示错误信息并保持断开状态
4. WHEN 已有活跃连接时用户连接新服务器，THEN Connection_Manager SHALL 先断开现有连接
5. WHEN 用户触发断开连接，THEN Connection_Manager SHALL 关闭当前 Redis 客户端并清理资源
6. WHEN 连接建立成功，THEN Connection_Manager SHALL 将该连接标记为最后活跃连接

### 需求 1.7：记住最后活跃连接

**用户故事**：作为用户，我想应用记住我最后使用的连接，以便下次启动时快速恢复工作状态。

#### 验收标准

1. WHEN 用户成功连接到服务器，THEN Connection_Store SHALL 记录该连接为最后活跃连接
2. WHEN 应用启动，THEN Connection_Manager SHALL 加载最后活跃连接的配置
3. WHEN 应用启动且存在最后活跃连接，THEN Connection_Manager SHALL 在连接列表中高亮显示
4. WHEN 最后活跃的连接配置被删除，THEN Connection_Store SHALL 清除活跃连接记录

## 模块 2：数据浏览器

### 需求 2.1：键搜索

**用户故事**：作为用户，我想要搜索 Redis 键，以便快速找到我需要的数据。

#### 验收标准

1. WHEN 用户输入搜索模式，THEN Data_Browser SHALL 验证模式格式并执行搜索
2. WHEN 搜索模式为空，THEN Data_Browser SHALL 返回所有键
3. WHEN 搜索模式包含通配符（*, ?, []），THEN Data_Browser SHALL 使用 Redis SCAN 命令进行匹配
4. WHEN 搜索完成，THEN Data_Browser SHALL 显示匹配的键列表
5. WHEN 搜索无结果，THEN Data_Browser SHALL 显示友好的空状态提示

### 需求 2.2：分页加载键列表

**用户故事**：作为用户，我想要分页加载键列表，以便在处理大量键时保持良好的性能。

#### 验收标准

1. WHEN 键列表首次加载，THEN Data_Browser SHALL 加载第一批键（默认 100 个）
2. WHEN 用户滚动到列表底部，THEN Data_Browser SHALL 自动加载下一批键
3. WHEN 加载更多键时，THEN Data_Browser SHALL 使用 Redis SCAN 游标继续扫描
4. WHEN 所有键加载完成，THEN Data_Browser SHALL 停止加载并显示完成提示
5. WHEN 加载过程中，THEN Data_Browser SHALL 显示加载指示器
6. WHEN 数据库包含超过 10000 个键，THEN Data_Browser SHALL 使用 SCAN 而非 KEYS 命令

### 需求 2.3：查看键详情

**用户故事**：作为用户，我想要查看键的详细信息，以便了解键的类型、TTL 和值。

#### 验收标准

1. WHEN 用户选择一个键，THEN Data_Browser SHALL 显示键的名称、类型和 TTL
2. WHEN 键有 TTL，THEN Data_Browser SHALL 显示剩余秒数
3. WHEN 键无 TTL，THEN Data_Browser SHALL 显示"永久"标识
4. WHEN 键类型为 String，THEN Data_Browser SHALL 显示字符串值（支持 JSON 高亮）
5. WHEN 键类型为 Hash，THEN Data_Browser SHALL 以表格形式显示字段-值对列表
6. WHEN 键类型为 List，THEN Data_Browser SHALL 显示列表元素（按索引排序）
7. WHEN 键类型为 Set，THEN Data_Browser SHALL 显示集合成员
8. WHEN 键类型为 Sorted Set，THEN Data_Browser SHALL 显示成员-分数对（按分数排序）
9. WHEN 值包含二进制数据，THEN Data_Browser SHALL 以十六进制格式显示
10. WHEN 值为空，THEN Data_Browser SHALL 显示空状态提示

### 需求 2.4：编辑键值

**用户故事**：作为用户，我想要编辑键的值，以便修改 Redis 中的数据。

#### 验收标准

1. WHEN 用户点击编辑按钮，THEN Data_Browser SHALL 显示编辑界面
2. WHEN 键类型为 String，THEN Data_Browser SHALL 提供文本输入框
3. WHEN 键类型为 Hash，THEN Data_Browser SHALL 提供字段-值对编辑界面
4. WHEN 键类型为 List，THEN Data_Browser SHALL 提供列表元素编辑界面
5. WHEN 键类型为 Set，THEN Data_Browser SHALL 提供集合成员编辑界面
6. WHEN 键类型为 Sorted Set，THEN Data_Browser SHALL 提供成员-分数对编辑界面
7. WHEN 用户保存编辑，THEN Data_Browser SHALL 验证输入并更新 Redis 数据
8. WHEN 编辑失败，THEN Data_Browser SHALL 显示错误信息并保持原值

### 需求 2.5：删除键

**用户故事**：作为用户，我想要删除键，以便清理不需要的数据。

#### 验收标准

1. WHEN 用户点击删除按钮，THEN Data_Browser SHALL 显示确认对话框
2. WHEN 用户确认删除，THEN Data_Browser SHALL 执行 Redis DEL 命令
3. WHEN 删除成功，THEN Data_Browser SHALL 从列表中移除该键并显示成功提示
4. WHEN 删除失败，THEN Data_Browser SHALL 显示错误信息并保持键在列表中
5. WHEN 删除的键正在详情视图中显示，THEN Data_Browser SHALL 清空详情视图

### 需求 2.6：重命名键

**用户故事**：作为用户，我想要重命名键，以便更好地组织数据。

#### 验收标准

1. WHEN 用户点击重命名按钮，THEN Data_Browser SHALL 显示重命名对话框
2. WHEN 用户输入新键名，THEN Data_Browser SHALL 验证键名不为空
3. WHEN 新键名已存在，THEN Data_Browser SHALL 显示警告并询问是否覆盖
4. WHEN 用户确认重命名，THEN Data_Browser SHALL 执行 Redis RENAME 命令
5. WHEN 重命名成功，THEN Data_Browser SHALL 更新列表中的键名并显示成功提示
6. WHEN 重命名失败，THEN Data_Browser SHALL 显示错误信息并保持原键名

### 需求 2.7：TTL 管理

**用户故事**：作为用户，我想要设置键的 TTL，以便控制数据的过期时间。

#### 验收标准

1. WHEN 用户点击设置 TTL 按钮，THEN Data_Browser SHALL 显示 TTL 设置对话框
2. WHEN 用户输入 TTL 值，THEN Data_Browser SHALL 验证输入为正整数或 -1（永久）
3. WHEN TTL 值为 -1，THEN Data_Browser SHALL 执行 Redis PERSIST 命令
4. WHEN TTL 值为正整数，THEN Data_Browser SHALL 执行 Redis EXPIRE 命令
5. WHEN TTL 设置成功，THEN Data_Browser SHALL 更新显示的 TTL 值
6. WHEN TTL 设置失败，THEN Data_Browser SHALL 显示错误信息

## 模块 3：Redis 终端

### 需求 3.1：命令执行

**用户故事**：作为用户，我想要输入并执行 Redis 命令，以便我可以与 Redis 数据库进行交互。

#### 验收标准

1. WHEN 用户输入有效的 Redis 命令并按下 Enter 键，THEN Terminal SHALL 将命令发送到 Redis 服务器并显示结果
2. WHEN 用户输入的命令为空，THEN Terminal SHALL 忽略该输入并保持当前状态
3. WHEN 命令正在执行时，THEN Terminal SHALL 显示加载状态并禁用输入框
4. WHEN 命令执行完成，THEN Terminal SHALL 记录命令执行时间并显示在结果旁边
5. WHEN 命令执行超时（30秒），THEN Terminal SHALL 显示"命令执行超时"错误信息

### 需求 3.2：命令解析

**用户故事**：作为开发者，我想要系统正确解析 Redis 命令和参数，以便命令能够正确执行。

#### 验收标准

1. WHEN 用户输入包含空格分隔的参数的命令，THEN Terminal SHALL 将命令和参数正确分离
2. WHEN 用户输入包含引号的参数（如 "hello world"），THEN Terminal SHALL 将引号内的内容作为单个参数处理
3. WHEN 用户输入包含转义字符的参数，THEN Terminal SHALL 正确处理转义字符（\n, \t, \\, \"）
4. WHEN 解析失败，THEN Terminal SHALL 返回描述性错误信息

### 需求 3.3：结果格式化

**用户故事**：作为用户，我想要以清晰的格式查看命令执行结果，以便我可以轻松理解返回的数据。

#### 验收标准

1. WHEN Redis 返回字符串类型，THEN Terminal SHALL 显示带引号的字符串值
2. WHEN Redis 返回数字类型，THEN Terminal SHALL 显示 "(integer) N" 格式
3. WHEN Redis 返回数组类型，THEN Terminal SHALL 以列表形式显示每个元素（带索引）
4. WHEN Redis 返回哈希类型，THEN Terminal SHALL 以键值对形式显示
5. WHEN Redis 返回 null，THEN Terminal SHALL 显示 "(nil)"
6. WHEN Redis 返回错误，THEN Terminal SHALL 以红色文本显示错误信息

### 需求 3.4：命令历史管理

**用户故事**：作为用户，我想要浏览之前执行过的命令，以便我可以快速重新执行或修改它们。

#### 验收标准

1. WHEN 用户按下向上箭头键，THEN Terminal SHALL 在输入框中显示上一条历史命令
2. WHEN 用户按下向下箭头键，THEN Terminal SHALL 在输入框中显示下一条历史命令
3. WHEN 用户在历史记录的开头按向上键，THEN Terminal SHALL 保持在第一条命令
4. WHEN 用户在历史记录的末尾按向下键，THEN Terminal SHALL 清空输入框
5. WHEN 命令成功执行，THEN Terminal SHALL 将该命令添加到历史记录末尾
6. WHEN 用户执行与上一条相同的命令，THEN Terminal SHALL 仍然记录该命令

### 需求 3.5：终端历史显示

**用户故事**：作为用户，我想要查看所有已执行的命令和结果，以便我可以回顾操作历史。

#### 验收标准

1. WHEN 命令执行完成，THEN Terminal SHALL 在历史显示区域添加命令和结果
2. WHEN 历史记录超过 1000 条，THEN Terminal SHALL 自动删除最旧的记录
3. WHEN 用户点击清空按钮，THEN Terminal SHALL 清除所有历史显示记录
4. WHEN 终端历史更新，THEN Terminal SHALL 自动滚动到最新记录

### 需求 3.6：多行命令支持

**用户故事**：作为用户，我想要输入多行命令，以便我可以执行复杂的 Lua 脚本或格式化的命令。

#### 验收标准

1. WHEN 用户按下 Shift+Enter，THEN Terminal SHALL 在输入框中插入换行符而不执行命令
2. WHEN 用户在多行输入中按下 Enter，THEN Terminal SHALL 执行整个多行命令
3. WHEN 显示多行命令历史，THEN Terminal SHALL 保持原始的换行格式

### 需求 3.7：命令自动补全

**用户故事**：作为用户，我想要获得命令自动补全建议，以便我可以更快地输入命令并减少错误。

#### 验收标准

1. WHEN 用户开始输入命令，THEN Terminal SHALL 显示匹配的命令建议列表
2. WHEN 用户按下 Tab 键，THEN Terminal SHALL 自动补全当前选中的建议
3. WHEN 用户按下 Escape 键，THEN Terminal SHALL 关闭建议列表
4. WHEN 没有匹配的建议，THEN Terminal SHALL 不显示建议列表

### 需求 3.8：错误处理

**用户故事**：作为用户，我想要看到清晰的错误提示，以便我可以理解命令执行失败的原因。

#### 验收标准

1. WHEN Redis 返回错误响应，THEN Terminal SHALL 以红色文本显示错误信息
2. WHEN 网络连接失败，THEN Terminal SHALL 显示"连接失败"错误信息
3. WHEN 命令语法错误，THEN Terminal SHALL 显示 Redis 返回的语法错误信息
4. WHEN IPC 通信失败，THEN Terminal SHALL 显示通信错误信息

## 跨模块需求

### 需求 4.1：统一错误处理

**用户故事**：作为用户，我想在操作失败时看到清晰的错误信息，以便了解问题并采取行动。

#### 验收标准

1. WHEN 任何操作发生错误，THEN Redis_Manager SHALL 显示用户友好的错误消息
2. WHEN 网络连接失败，THEN Redis_Manager SHALL 提示检查网络和服务器状态
3. WHEN 认证失败，THEN Redis_Manager SHALL 提示检查密码配置
4. WHEN 操作成功，THEN Redis_Manager SHALL 显示成功提示信息
5. WHEN 显示错误信息，THEN Redis_Manager SHALL 提供足够的上下文帮助用户排查问题

### 需求 4.2：性能优化

**用户故事**：作为用户，我想要系统在处理大量数据时保持良好性能，以便流畅地使用应用。

#### 验收标准

1. WHEN 执行简单命令（如 GET、SET），THEN Redis_Manager SHALL 在 100ms 内显示结果（不包括网络延迟）
2. WHEN 渲染大量结果（超过 1000 项），THEN Redis_Manager SHALL 使用虚拟滚动以保持流畅性
3. WHEN 键值数据超过 1MB，THEN Redis_Manager SHALL 截断显示并提供下载选项
4. WHEN 用户快速滚动，THEN Redis_Manager SHALL 防抖加载请求

### 需求 4.3：数据安全

**用户故事**：作为用户，我想要确保我的连接信息和数据安全，以便保护敏感信息。

#### 验收标准

1. WHEN 存储连接配置，THEN Redis_Manager SHALL 加密存储密码
2. WHEN 显示连接信息，THEN Redis_Manager SHALL 隐藏密码字段
3. WHEN 传输数据，THEN Redis_Manager SHALL 使用安全的 IPC 通道
4. WHEN 应用关闭，THEN Redis_Manager SHALL 清理内存中的敏感信息

### 需求 4.4：用户体验

**用户故事**：作为用户，我想要流畅直观的用户界面，以便高效地完成工作。

#### 验收标准

1. WHEN 执行耗时操作，THEN Redis_Manager SHALL 显示加载指示器
2. WHEN 操作完成，THEN Redis_Manager SHALL 提供视觉反馈（成功/失败提示）
3. WHEN 用户进行危险操作（删除、覆盖），THEN Redis_Manager SHALL 显示确认对话框
4. WHEN 应用启动，THEN Redis_Manager SHALL 在 2 秒内显示主界面
5. WHEN 切换模块，THEN Redis_Manager SHALL 保持当前连接状态

## 非功能性需求

### 性能需求

1. 应用启动时间 < 2 秒
2. 简单命令响应时间 < 100ms（不含网络延迟）
3. 支持至少 100,000 个键的浏览
4. 内存占用 < 200MB（空闲状态）
5. UI 渲染帧率 ≥ 60fps

### 兼容性需求

1. 支持 Windows 10+、macOS 10.14+、Linux（主流发行版）
2. 支持 Redis 3.0+ 版本
3. 支持 Redis 单机模式和集群模式

### 可靠性需求

1. 连接断开时自动重试（可配置）
2. 操作失败时提供明确的错误信息
3. 应用崩溃时保留用户数据
4. 代码测试覆盖率 > 80%

### 安全性需求

1. 密码加密存储
2. 不在日志中记录敏感信息
3. 支持 SSL/TLS 连接（可选）
4. 定期清理内存中的敏感数据

### 可维护性需求

1. 代码遵循 TypeScript 最佳实践
2. 使用 ESLint 和 Prettier 保持代码风格一致
3. 关键功能有完整的单元测试和属性测试
4. 提供详细的代码注释和文档
