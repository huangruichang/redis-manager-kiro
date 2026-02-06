# 🚨 快速修复：Vite 模块导出错误

## 错误信息
```
Uncaught SyntaxError: The requested module does not provide an export named 'ConnectionMode'
```

## 🔧 快速修复（30秒解决）

### macOS/Linux
```bash
./fix-vite-cache.sh
```

### Windows
```cmd
fix-vite-cache.bat
```

## 📝 这个脚本做了什么？

1. 停止所有运行中的开发服务器
2. 清理 Vite 缓存（`node_modules/.vite`）
3. 清理构建输出（`dist/`）
4. 重新构建主进程
5. 启动开发服务器

## ❓ 为什么会出现这个错误？

- **原因**：Vite 缓存了旧版本的模块
- **触发条件**：从 TypeScript `enum` 改为 `const` 对象后
- **表现**：浏览器尝试加载不存在的 `.js` 文件

## ✅ 修复后的效果

- ✅ 没有 "does not provide an export" 错误
- ✅ 连接管理界面正常显示
- ✅ 所有功能正常工作

## 📚 详细文档

- **[FIX_ENUM_EXPORT.md](FIX_ENUM_EXPORT.md)** - 完整的问题分析
- **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** - 问题 #11

---

**💡 提示**：如果以后遇到类似的模块导出错误，首先尝试清理 Vite 缓存！
