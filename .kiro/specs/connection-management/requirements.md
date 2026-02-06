# 需求文档

## 简介

Redis 连接管理功能允许用户在 Electron 桌面应用中创建、管理和使用多个 Redis 服务器连接配置。该功能支持单机模式和集群模式，提供连接测试、持久化存储和连接状态管理等核心能力。

## 术语表

- **Connection_Manager**: 连接管理器，负责管理所有 Redis 连接配置和连接状态
- **Connection_Config**: 连接配置，包含连接到 Redis 服务器所需的所有信息
- **Redis_Client**: Redis 客户端，使用 ioredis 库实现的 Redis 连接实例
- **Connection_Store**: 连接存储，使用 electron-store 实现的持久化存储
- **Cluster_Mode**: 集群模式，Redis 集群部署方式
- **Standalone_Mode**: 单机模式，Redis 单实例部署方式

## 需求

### 需求 1：创建连接配置

**用户故事**：作为用户，我想创建新的 Redis 连接配置，以便我可以连接到不同的 Redis 服务器。

#### 验收标准

1. WHEN 用户提交连接配置表单，THE Connection_Manager SHALL 验证所有必填字段已填写
2. WHEN 用户输入端口号，THE Connection_Manager SHALL 验证端口号在 1-65535 范围内
3. WHEN 用户输入数据库索引，THE Connection_Manager SHALL 验证数据库索引为非负整数
4. WHEN 连接配置验证通过，THE Connection_Manager SHALL 创建新的 Connection_Config 对象
5. WHEN 用户提供连接名称，THE Connection_Manager SHALL 验证该名称在现有配置中唯一

### 需求 2：测试连接

**用户故事**：作为用户，我想测试连接配置是否可用，以便在保存前确认配置正确。

#### 验收标准

1. WHEN 用户触发连接测试，THE Connection_Manager SHALL 使用提供的配置创建临时 Redis_Client
2. WHEN 连接测试成功，THE Connection_Manager SHALL 返回成功状态并显示服务器信息
3. IF 连接测试失败，THEN THE Connection_Manager SHALL 返回错误信息并显示失败原因
4. WHEN 连接测试完成，THE Connection_Manager SHALL 关闭临时 Redis_Client 释放资源
5. WHEN 连接测试进行中，THE Connection_Manager SHALL 设置合理的超时时间（5秒）

### 需求 3：持久化存储连接配置

**用户故事**：作为用户，我想保存连接配置到本地，以便下次启动应用时可以继续使用。

#### 验收标准

1. WHEN 用户保存连接配置，THE Connection_Store SHALL 将配置持久化到本地存储
2. WHEN 应用启动，THE Connection_Store SHALL 加载所有已保存的连接配置
3. WHEN 保存连接配置，THE Connection_Store SHALL 为每个配置生成唯一标识符
4. WHEN 连接配置包含密码，THE Connection_Store SHALL 安全存储敏感信息
5. WHEN 存储操作失败，THE Connection_Store SHALL 返回错误信息

### 需求 4：查看连接列表

**用户故事**：作为用户，我想查看所有已保存的连接配置，以便选择要使用的连接。

#### 验收标准

1. WHEN 用户打开连接列表，THE Connection_Manager SHALL 显示所有已保存的连接配置
2. WHEN 显示连接配置，THE Connection_Manager SHALL 显示连接名称、主机、端口和模式
3. WHEN 显示连接配置，THE Connection_Manager SHALL 指示当前活跃的连接
4. WHEN 连接列表为空，THE Connection_Manager SHALL 显示提示信息引导用户创建连接
5. WHEN 显示连接配置，THE Connection_Manager SHALL 隐藏密码等敏感信息

### 需求 5：编辑连接配置

**用户故事**：作为用户，我想编辑现有连接配置，以便更新服务器信息或修正错误。

#### 验收标准

1. WHEN 用户选择编辑连接，THE Connection_Manager SHALL 加载该连接的完整配置信息
2. WHEN 用户修改连接配置，THE Connection_Manager SHALL 验证修改后的配置
3. WHEN 用户保存修改，THE Connection_Manager SHALL 更新 Connection_Store 中的配置
4. IF 被编辑的连接当前处于连接状态，THEN THE Connection_Manager SHALL 提示用户需要重新连接
5. WHEN 用户修改连接名称，THE Connection_Manager SHALL 验证新名称的唯一性

### 需求 6：删除连接配置

**用户故事**：作为用户，我想删除不再使用的连接配置，以便保持连接列表整洁。

#### 验收标准

1. WHEN 用户触发删除操作，THE Connection_Manager SHALL 显示确认对话框
2. WHEN 用户确认删除，THE Connection_Manager SHALL 从 Connection_Store 中移除该配置
3. IF 被删除的连接当前处于连接状态，THEN THE Connection_Manager SHALL 先断开连接再删除配置
4. WHEN 删除操作完成，THE Connection_Manager SHALL 更新连接列表显示
5. WHEN 删除最后活跃的连接，THE Connection_Manager SHALL 清除活跃连接记录

### 需求 7：连接到 Redis 服务器

**用户故事**：作为用户，我想连接到 Redis 服务器，以便执行 Redis 操作。

#### 验收标准

1. WHEN 用户选择连接配置并触发连接，THE Connection_Manager SHALL 创建 Redis_Client 实例
2. WHEN 连接建立成功，THE Connection_Manager SHALL 更新连接状态为已连接
3. IF 连接建立失败，THEN THE Connection_Manager SHALL 显示错误信息并保持断开状态
4. WHEN 已有活跃连接时用户连接新服务器，THE Connection_Manager SHALL 先断开现有连接
5. WHEN 连接建立成功，THE Connection_Manager SHALL 将该连接标记为最后活跃连接

### 需求 8：断开连接

**用户故事**：作为用户，我想断开当前连接，以便释放资源或切换到其他连接。

#### 验收标准

1. WHEN 用户触发断开连接，THE Connection_Manager SHALL 关闭当前 Redis_Client
2. WHEN 断开连接完成，THE Connection_Manager SHALL 更新连接状态为已断开
3. WHEN 断开连接，THE Connection_Manager SHALL 清理所有相关资源
4. IF 断开连接时发生错误，THEN THE Connection_Manager SHALL 记录错误但仍标记为已断开
5. WHEN 没有活跃连接时用户触发断开，THE Connection_Manager SHALL 忽略该操作

### 需求 9：记住最后活跃连接

**用户故事**：作为用户，我想应用记住我最后使用的连接，以便下次启动时快速恢复工作状态。

#### 验收标准

1. WHEN 用户成功连接到服务器，THE Connection_Store SHALL 记录该连接为最后活跃连接
2. WHEN 应用启动，THE Connection_Manager SHALL 加载最后活跃连接的配置
3. WHEN 应用启动且存在最后活跃连接，THE Connection_Manager SHALL 在连接列表中高亮显示
4. WHEN 最后活跃的连接配置被删除，THE Connection_Store SHALL 清除活跃连接记录
5. WHEN 用户断开连接，THE Connection_Store SHALL 保留最后活跃连接记录

### 需求 10：支持集群模式和单机模式

**用户故事**：作为用户，我想连接到 Redis 集群或单机实例，以便支持不同的部署架构。

#### 验收标准

1. WHEN 用户选择连接模式，THE Connection_Manager SHALL 提供 Standalone_Mode 和 Cluster_Mode 选项
2. WHEN 用户选择 Cluster_Mode，THE Connection_Manager SHALL 允许输入多个节点地址
3. WHEN 用户选择 Standalone_Mode，THE Connection_Manager SHALL 只需要单个主机和端口
4. WHEN 创建 Redis_Client，THE Connection_Manager SHALL 根据模式使用相应的 ioredis 构造函数
5. WHEN 显示连接配置，THE Connection_Manager SHALL 明确标识连接模式

### 需求 11：错误处理和用户反馈

**用户故事**：作为用户，我想在操作失败时看到清晰的错误信息，以便了解问题并采取行动。

#### 验收标准

1. WHEN 任何操作发生错误，THE Connection_Manager SHALL 显示用户友好的错误消息
2. WHEN 网络连接失败，THE Connection_Manager SHALL 提示检查网络和服务器状态
3. WHEN 认证失败，THE Connection_Manager SHALL 提示检查密码配置
4. WHEN 操作成功，THE Connection_Manager SHALL 显示成功提示信息
5. WHEN 显示错误信息，THE Connection_Manager SHALL 提供足够的上下文帮助用户排查问题
