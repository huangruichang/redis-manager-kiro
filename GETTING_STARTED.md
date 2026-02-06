# 快速开始指南

## 🚀 启动项目

### 1. 安装依赖

```bash
npm install
```

这将安装所有必需的依赖，包括：
- Electron
- React
- Ant Design
- ioredis
- Zustand
- 以及其他开发工具

### 2. 启动开发模式

**方式 1：使用启动脚本（推荐）**

macOS/Linux:
```bash
./start.sh
```

Windows:
```cmd
start.bat
```

**方式 2：手动启动**

```bash
npm run dev
```

### 3. 等待应用启动

启动过程：
1. ✅ 编译主进程 TypeScript 代码
2. ✅ 启动 Vite 开发服务器（端口 3000）
3. ✅ 启动 Electron 窗口

成功后你会看到 Electron 窗口打开，显示连接管理界面。

## 📝 使用指南

### 创建第一个连接

1. **点击"New Connection"按钮**
2. **填写连接信息**：
   - 连接名称：例如 "Local Redis"
   - 连接模式：选择 "Standalone" 或 "Cluster"
   - 主机：例如 "localhost"
   - 端口：例如 "6379"
   - 数据库：例如 "0"
   - 密码：如果有密码则填写（可选）

3. **测试连接**：
   - 点击"Test Connection"按钮
   - 等待测试结果
   - 如果成功，会显示 Redis 版本信息

4. **保存连接**：
   - 点击"Create"按钮保存连接

### 连接到 Redis

1. **在连接列表中找到你的连接**
2. **点击连接图标**（链接图标）
3. **等待连接成功**
4. **连接成功后，图标会变成绿色的勾**

### 编辑连接

1. **点击编辑图标**（铅笔图标）
2. **修改配置**
3. **点击"Update"保存**

### 删除连接

1. **点击删除图标**（垃圾桶图标）
2. **确认删除**

### 断开连接

1. **点击断开图标**（断开链接图标）
2. **连接会被断开**

## 🔧 开发命令

### 构建项目

```bash
# 构建渲染进程和主进程
npm run build

# 只构建渲染进程
npm run build:renderer

# 只构建主进程
npm run build:main
```

### 打包应用

```bash
# 打包为可执行文件
npm run package
```

打包后的文件在 `release/` 目录。

### 运行测试

```bash
# 运行所有测试
npm test

# 监听模式运行测试
npm run test:watch
```

### 代码质量

```bash
# 运行 ESLint
npm run lint

# 格式化代码
npm run format
```

## 🐛 故障排除

### 问题 1：Electron 不启动

**解决方案**：
```bash
# 清理构建输出
rm -rf dist

# 重新构建
npm run build:main

# 重新启动
npm run dev
```

### 问题 2：连接测试失败

**可能原因**：
- Redis 服务器未启动
- 主机或端口配置错误
- 防火墙阻止连接
- 密码错误

**解决方案**：
1. 确保 Redis 服务器正在运行
2. 检查主机和端口配置
3. 如果有密码，确保密码正确

### 问题 3：TypeScript 编译错误

**解决方案**：
```bash
# 重新安装依赖
rm -rf node_modules package-lock.json
npm install

# 清理并重新构建
rm -rf dist
npm run build:main
```

### 问题 4：端口 3000 被占用

**解决方案**：
```bash
# 查找占用端口的进程
lsof -i :3000

# 杀死进程
kill -9 <PID>

# 或者修改 vite.config.ts 中的端口
```

## 📚 更多文档

- **[README.md](README.md)** - 项目概述和基本信息
- **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** - 详细的故障排除指南
- **[PROGRESS.md](PROGRESS.md)** - 项目进度和实施记录
- **[TASK4_COMPLETE.md](TASK4_COMPLETE.md)** - 任务 4 完成总结

## 🎯 下一步

现在连接管理功能已经完成，你可以：

1. **测试连接管理功能**
2. **等待数据浏览器功能的实现**
3. **等待 Redis 终端功能的实现**

## 💡 提示

- **开发者工具**：在 Electron 窗口中按 `Cmd+Option+I` (Mac) 或 `Ctrl+Shift+I` (Windows) 打开开发者工具
- **热重载**：修改渲染进程代码会自动重载，修改主进程代码需要重启 Electron
- **日志**：查看终端输出了解应用运行状态

## 🆘 需要帮助？

如果遇到问题：
1. 查看 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
2. 查看终端输出的错误信息
3. 查看 Electron 开发者工具的控制台

祝你使用愉快！🎉
