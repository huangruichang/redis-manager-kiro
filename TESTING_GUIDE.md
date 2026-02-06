# 快速测试指南 - 数据浏览器功能

## 🚀 启动应用

```bash
npm run dev
# 或
./start.sh
```

## 📋 测试步骤

### 1. 准备 Redis 服务器

确保你有一个可用的 Redis 服务器。如果没有，可以使用 Docker 快速启动：

```bash
docker run -d -p 6379:6379 redis:latest
```

### 2. 创建测试数据

使用 redis-cli 或任何 Redis 客户端创建一些测试数据：

```bash
redis-cli

# String 类型
SET user:1001:name "John Doe"
SET user:1002:name "Jane Smith"
SET user:1003:name "Bob Johnson"

# List 类型
RPUSH tasks "Task 1" "Task 2" "Task 3"
RPUSH shopping "Milk" "Bread" "Eggs"

# Set 类型
SADD tags "redis" "database" "nosql"
SADD colors "red" "green" "blue"

# ZSet 类型
ZADD leaderboard 1000 "player1" 950 "player2" 900 "player3"
ZADD scores 95.5 "Alice" 87.3 "Bob" 92.1 "Charlie"

# Hash 类型
HSET user:1001:profile name "John Doe" email "john@example.com" age "30"
HSET product:2001 name "Laptop" price "999.99" stock "50"

# 设置一些 TTL
EXPIRE user:1003:name 3600
EXPIRE shopping 7200
```

### 3. 连接到 Redis

1. 启动应用
2. 点击 "New Connection"
3. 填写连接信息：
   - Name: `Local Redis`
   - Mode: `Standalone`
   - Host: `localhost`
   - Port: `6379`
   - Database: `0`
4. 点击 "Test Connection"
5. 测试成功后，点击 "Create"
6. 点击连接图标连接到 Redis

### 4. 测试数据浏览器

#### 4.1 浏览所有键

1. 点击侧边栏的 "Data Browser"
2. 应该看到所有创建的键
3. 观察键的类型标签（不同颜色）
4. 观察键的大小和 TTL

#### 4.2 搜索键

测试不同的搜索模式：

- `*` - 所有键
- `user:*` - 所有以 user: 开头的键
- `*name*` - 包含 name 的键
- `user:1001:*` - 特定用户的所有键

#### 4.3 查看 String 键

1. 点击 `user:1001:name`
2. 右侧显示键详情：
   - 类型：STRING
   - 值："John Doe"
   - TTL：No expiry
3. 点击 "Edit" 按钮
4. 修改值为 "John Smith"
5. 点击 "Save"
6. 验证修改成功

#### 4.4 查看和编辑 List 键

1. 点击 `tasks`
2. 查看列表项（带索引）
3. 点击 "Edit"
4. 修改某个项
5. 点击 "Add Item" 添加新项
6. 点击删除图标删除某项
7. 点击 "Save"

#### 4.5 查看和编辑 Set 键

1. 点击 `tags`
2. 查看集合成员
3. 点击 "Edit"
4. 添加新成员："cache"
5. 删除某个成员
6. 点击 "Save"

#### 4.6 查看和编辑 ZSet 键

1. 点击 `leaderboard`
2. 查看成员和分数
3. 点击 "Edit"
4. 修改某个成员的分数
5. 添加新成员："player4" 分数 850
6. 删除某个成员
7. 点击 "Save"

#### 4.7 查看和编辑 Hash 键

1. 点击 `user:1001:profile`
2. 查看所有字段和值
3. 点击 "Edit"
4. 修改某个字段的值
5. 添加新字段："city" 值 "New York"
6. 删除某个字段
7. 点击 "Save"

#### 4.8 重命名键

1. 选择任意键
2. 点击 "Rename" 按钮
3. 输入新键名
4. 点击 "OK"
5. 验证键列表中显示新键名

#### 4.9 设置 TTL

1. 选择任意键
2. 点击 "TTL" 按钮
3. 输入 TTL（秒）：
   - `-1` - 永不过期
   - `60` - 60 秒后过期
   - `3600` - 1 小时后过期
4. 点击 "OK"
5. 验证 TTL 显示更新

#### 4.10 删除键

1. 选择任意键
2. 点击 "Delete" 按钮
3. 确认删除
4. 验证键从列表中消失

#### 4.11 刷新功能

1. 在 redis-cli 中添加新键：
   ```bash
   SET test:key "test value"
   ```
2. 点击键列表顶部的刷新图标
3. 验证新键出现在列表中

#### 4.12 分页加载

1. 创建大量键（如果还没有）：
   ```bash
   for i in {1..200}; do redis-cli SET "test:$i" "value$i"; done
   ```
2. 搜索 `test:*`
3. 滚动到底部
4. 点击 "Load More"
5. 验证加载更多键

### 5. 测试错误处理

#### 5.1 未连接状态

1. 断开 Redis 连接
2. 尝试访问数据浏览器
3. 应该看到 "Not Connected" 提示

#### 5.2 键不存在

1. 在 redis-cli 中删除某个键
2. 在应用中尝试查看该键
3. 应该看到错误提示

#### 5.3 无效操作

1. 尝试重命名键为已存在的键名
2. 应该看到错误提示

### 6. 测试模块切换

1. 点击侧边栏的 "Connections"
2. 验证显示连接管理页面
3. 点击 "Data Browser"
4. 验证显示数据浏览器页面
5. 观察 "Terminal" 按钮（应该显示为禁用状态，因为还未实现）

### 7. 测试连接状态显示

1. 连接到 Redis
2. 观察顶部显示 "● Connected to Local Redis"
3. 断开连接
4. 观察连接状态消失
5. 观察数据浏览器和终端按钮变为禁用状态

## ✅ 预期结果

所有功能应该正常工作：

- ✅ 键搜索和过滤
- ✅ 键列表显示（类型、大小、TTL）
- ✅ 键详情查看
- ✅ 所有数据类型的编辑
- ✅ 键的删除、重命名
- ✅ TTL 设置
- ✅ 分页加载
- ✅ 刷新功能
- ✅ 模块切换
- ✅ 连接状态显示
- ✅ 错误处理

## 🐛 常见问题

### 问题 1：无法连接到 Redis

**解决方案**：
- 确保 Redis 服务器正在运行
- 检查主机和端口配置
- 检查防火墙设置

### 问题 2：键列表为空

**解决方案**：
- 确保 Redis 中有数据
- 尝试搜索 `*` 查看所有键
- 检查是否连接到正确的数据库

### 问题 3：编辑后数据未更新

**解决方案**：
- 点击刷新按钮
- 重新选择键查看最新数据

### 问题 4：应用卡顿

**解决方案**：
- 减少搜索结果数量（使用更具体的模式）
- 避免一次加载太多键
- 使用分页加载

## 📊 性能测试

### 测试大量键

```bash
# 创建 10000 个键
for i in {1..10000}; do redis-cli SET "perf:test:$i" "value$i"; done

# 在应用中搜索
# 搜索: perf:test:*
# 观察加载时间和内存使用
```

### 测试大型值

```bash
# 创建大型 String
redis-cli SET large:string "$(head -c 1000000 /dev/urandom | base64)"

# 创建大型 List
for i in {1..1000}; do redis-cli RPUSH large:list "item$i"; done

# 创建大型 Hash
for i in {1..1000}; do redis-cli HSET large:hash "field$i" "value$i"; done

# 在应用中查看和编辑这些键
```

## 🎉 测试完成

如果所有测试都通过，恭喜！数据浏览器功能已经完全可用。

现在可以：
1. 继续实现 Redis 终端功能
2. 或者开始使用应用管理你的 Redis 数据

祝你使用愉快！
