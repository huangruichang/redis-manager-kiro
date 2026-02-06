# Redis 终端使用指南

## 🚀 快速开始

### 1. 连接到 Redis

在使用终端之前，请先连接到 Redis 服务器：

1. 点击侧边栏的 "Connections"
2. 选择一个连接并点击连接图标
3. 等待连接成功
4. 点击侧边栏的 "Terminal"

### 2. 执行第一个命令

```
redis> PING
"PONG"
```

恭喜！你已经成功执行了第一个 Redis 命令。

## 📝 基本操作

### 命令输入

在输入框中输入 Redis 命令，然后：
- 按 **Enter** 执行命令
- 按 **↑** 查看上一条命令
- 按 **↓** 查看下一条命令

### 自动补全

输入命令的前几个字母，会自动显示建议：

```
输入: G
建议: GET, GETRANGE, GETSET, GETEX, GETDEL
```

点击建议或按 Tab 选择。

### 命令帮助

1. 输入命令（不执行）
2. 点击 **?** 按钮
3. 查看命令的语法和说明

### 清空输出

点击 **Clear** 按钮清空所有输出。

### 查看历史

点击 **History** 按钮查看执行了多少条命令。

## 📚 常用命令

### String 操作

#### 设置和获取值

```bash
# 设置键值
redis> SET mykey "Hello World"
"OK"

# 获取值
redis> GET mykey
"Hello World"

# 设置带过期时间的键
redis> SETEX tempkey 60 "Expires in 60 seconds"
"OK"

# 追加值
redis> APPEND mykey " - Redis"
18

redis> GET mykey
"Hello World - Redis"
```

#### 数值操作

```bash
# 设置数值
redis> SET counter 0
"OK"

# 自增
redis> INCR counter
1

redis> INCR counter
2

# 增加指定值
redis> INCRBY counter 10
12

# 自减
redis> DECR counter
11
```

### List 操作

```bash
# 从右侧推入
redis> RPUSH mylist "item1" "item2" "item3"
3

# 从左侧推入
redis> LPUSH mylist "item0"
4

# 获取列表长度
redis> LLEN mylist
4

# 获取范围内的元素
redis> LRANGE mylist 0 -1
1) "item0"
2) "item1"
3) "item2"
4) "item3"

# 获取指定索引的元素
redis> LINDEX mylist 0
"item0"

# 从右侧弹出
redis> RPOP mylist
"item3"
```

### Set 操作

```bash
# 添加成员
redis> SADD myset "member1" "member2" "member3"
3

# 获取所有成员
redis> SMEMBERS myset
1) "member1"
2) "member2"
3) "member3"

# 检查成员是否存在
redis> SISMEMBER myset "member1"
1

# 获取集合大小
redis> SCARD myset
3

# 删除成员
redis> SREM myset "member2"
1

# 随机获取成员
redis> SRANDMEMBER myset
"member1"
```

### Sorted Set (ZSet) 操作

```bash
# 添加成员和分数
redis> ZADD leaderboard 1000 "player1" 950 "player2" 900 "player3"
3

# 获取范围内的成员（按分数升序）
redis> ZRANGE leaderboard 0 -1
1) "player3"
2) "player2"
3) "player1"

# 获取范围内的成员（带分数）
redis> ZRANGE leaderboard 0 -1 WITHSCORES
1) "player3"
2) "900"
3) "player2"
4) "950"
5) "player1"
6) "1000"

# 获取范围内的成员（按分数降序）
redis> ZREVRANGE leaderboard 0 -1 WITHSCORES
1) "player1"
2) "1000"
3) "player2"
4) "950"
5) "player3"
6) "900"

# 获取成员的分数
redis> ZSCORE leaderboard "player1"
"1000"

# 获取成员的排名
redis> ZRANK leaderboard "player1"
2

# 增加成员的分数
redis> ZINCRBY leaderboard 50 "player3"
"950"
```

### Hash 操作

```bash
# 设置字段
redis> HSET user:1001 name "John Doe" age "30" email "john@example.com"
3

# 获取字段值
redis> HGET user:1001 name
"John Doe"

# 获取所有字段和值
redis> HGETALL user:1001
1) "name"
2) "John Doe"
3) "age"
4) "30"
5) "email"
6) "john@example.com"

# 获取所有字段名
redis> HKEYS user:1001
1) "name"
2) "age"
3) "email"

# 获取所有值
redis> HVALS user:1001
1) "John Doe"
2) "30"
3) "john@example.com"

# 检查字段是否存在
redis> HEXISTS user:1001 name
1

# 删除字段
redis> HDEL user:1001 age
1

# 获取字段数量
redis> HLEN user:1001
2
```

### Key 操作

```bash
# 检查键是否存在
redis> EXISTS mykey
1

# 获取键的类型
redis> TYPE mykey
"string"

# 设置过期时间（秒）
redis> EXPIRE mykey 60
1

# 获取剩余生存时间（秒）
redis> TTL mykey
58

# 移除过期时间
redis> PERSIST mykey
1

# 重命名键
redis> RENAME mykey newkey
"OK"

# 删除键
redis> DEL newkey
1

# 查找键（使用通配符）
redis> KEYS user:*
1) "user:1001"
2) "user:1002"

# 扫描键（推荐，不阻塞）
redis> SCAN 0 MATCH user:* COUNT 10
1) "0"
2) 1) "user:1001"
   2) "user:1002"
```

### Server 操作

```bash
# Ping 服务器
redis> PING
"PONG"

# 获取数据库大小
redis> DBSIZE
42

# 获取服务器信息
redis> INFO server
# Server
redis_version:7.0.0
...

# 选择数据库
redis> SELECT 1
"OK"

# 清空当前数据库
redis> FLUSHDB
"OK"

# 清空所有数据库（危险！）
redis> FLUSHALL
"OK"
```

## 🎯 高级技巧

### 1. 使用引号处理空格

```bash
# 值包含空格
redis> SET message "Hello World"
"OK"

# 键包含空格（不推荐）
redis> SET "my key" "value"
"OK"

redis> GET "my key"
"value"
```

### 2. 批量操作

```bash
# 批量设置
redis> MSET key1 "value1" key2 "value2" key3 "value3"
"OK"

# 批量获取
redis> MGET key1 key2 key3
1) "value1"
2) "value2"
3) "value3"

# 批量删除
redis> DEL key1 key2 key3
3
```

### 3. 条件操作

```bash
# 仅当键不存在时设置
redis> SETNX mykey "value"
1

redis> SETNX mykey "new value"
0

# 仅当键存在时设置
redis> SET mykey "new value" XX
"OK"
```

### 4. 范围操作

```bash
# 字符串范围
redis> SET mykey "Hello World"
"OK"

redis> GETRANGE mykey 0 4
"Hello"

redis> SETRANGE mykey 6 "Redis"
11

redis> GET mykey
"Hello Redis"
```

### 5. 位操作

```bash
# 设置位
redis> SETBIT mykey 7 1
0

# 获取位
redis> GETBIT mykey 7
1

# 统计位
redis> BITCOUNT mykey
1
```

## 💡 最佳实践

### 1. 使用 SCAN 而非 KEYS

❌ **不推荐**（会阻塞服务器）：
```bash
redis> KEYS *
```

✅ **推荐**（不阻塞）：
```bash
redis> SCAN 0 MATCH * COUNT 100
```

### 2. 设置合理的过期时间

```bash
# 设置 1 小时过期
redis> SETEX session:abc123 3600 "user data"

# 或者
redis> SET session:abc123 "user data"
redis> EXPIRE session:abc123 3600
```

### 3. 使用合适的数据结构

- **String**：简单的键值对
- **List**：队列、栈、时间线
- **Set**：标签、去重
- **ZSet**：排行榜、优先队列
- **Hash**：对象存储

### 4. 命名规范

使用冒号分隔命名空间：
```bash
user:1001:profile
user:1001:sessions
product:2001:details
cache:homepage:data
```

### 5. 避免大键

```bash
# ❌ 不要存储太大的值
redis> SET bigkey "very very very long string..."

# ✅ 拆分成多个小键
redis> SET chunk:1 "part 1"
redis> SET chunk:2 "part 2"
```

## 🐛 常见问题

### 问题 1：命令执行失败

**错误**：`(error) ERR wrong number of arguments for 'set' command`

**原因**：参数数量不正确

**解决**：
```bash
# 错误
redis> SET mykey

# 正确
redis> SET mykey "value"
```

### 问题 2：键不存在

**错误**：`(nil)`

**原因**：键不存在或已过期

**解决**：
```bash
# 检查键是否存在
redis> EXISTS mykey
0

# 创建键
redis> SET mykey "value"
```

### 问题 3：类型错误

**错误**：`(error) WRONGTYPE Operation against a key holding the wrong kind of value`

**原因**：对错误的数据类型执行操作

**解决**：
```bash
# 检查键的类型
redis> TYPE mykey
"string"

# 使用正确的命令
redis> GET mykey  # 对 string 类型
redis> LRANGE mykey 0 -1  # 对 list 类型
```

### 问题 4：内存不足

**错误**：`(error) OOM command not allowed when used memory > 'maxmemory'`

**原因**：Redis 内存已满

**解决**：
```bash
# 查看内存使用
redis> INFO memory

# 删除不需要的键
redis> DEL unused:key

# 设置过期时间
redis> EXPIRE temp:key 3600
```

## 📊 性能监控

### 查看慢查询

```bash
# 获取慢查询日志
redis> SLOWLOG GET 10

# 获取慢查询数量
redis> SLOWLOG LEN

# 清空慢查询日志
redis> SLOWLOG RESET
```

### 查看客户端连接

```bash
# 列出所有客户端
redis> CLIENT LIST

# 获取当前客户端名称
redis> CLIENT GETNAME

# 设置客户端名称
redis> CLIENT SETNAME "my-app"
```

### 查看统计信息

```bash
# 服务器信息
redis> INFO

# 特定部分
redis> INFO server
redis> INFO memory
redis> INFO stats
redis> INFO replication
```

## 🎓 学习资源

### 官方文档
- [Redis Commands](https://redis.io/commands)
- [Redis Data Types](https://redis.io/topics/data-types)
- [Redis Best Practices](https://redis.io/topics/best-practices)

### 推荐阅读
- Redis 设计与实现
- Redis 实战
- Redis 深度历险

## 🎉 总结

现在你已经掌握了 Redis 终端的基本使用！

记住：
- ✅ 使用自动补全提高效率
- ✅ 使用历史导航快速重复命令
- ✅ 使用命令帮助了解语法
- ✅ 遵循最佳实践
- ✅ 注意性能和内存使用

祝你使用愉快！🚀
