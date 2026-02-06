# ✅ 修复 Ant Design 静态 API 警告

## 🐛 问题描述

控制台出现警告：
```
Warning: [antd: message] Static function can not consume context like dynamic theme. 
Please use 'App' component instead.
```

## 🔍 问题原因

在 Ant Design 5.x 中，静态方法（如 `message.success()`、`message.error()` 等）无法使用动态主题、国际化等上下文功能。

**旧的方式**（会产生警告）：
```typescript
import { message } from 'antd';

// 直接使用静态方法
message.success('Success!');
message.error('Error!');
```

**问题**：
- ❌ 无法使用动态主题
- ❌ 无法使用上下文配置
- ❌ 在开发模式下会显示警告

## ✅ 解决方案

使用 Ant Design 的 `App` 组件提供上下文，然后通过 `App.useApp()` hook 获取上下文化的 API。

### 步骤 1：在根组件中添加 `App` 组件

**文件**：`src/renderer/App.tsx`

```typescript
import { App as AntApp } from 'antd';

const App: React.FC = () => {
    return (
        <AntApp>
            {/* 你的应用内容 */}
        </AntApp>
    );
};
```

### 步骤 2：在子组件中使用 `App.useApp()` hook

**文件**：`src/renderer/pages/ConnectionPage.tsx`

```typescript
import { App } from 'antd';

export const ConnectionPage: React.FC = () => {
    // 获取上下文化的 API
    const { message } = App.useApp();
    
    // 现在可以使用 message API，不会有警告
    const handleSuccess = () => {
        message.success('Success!');
    };
    
    const handleError = () => {
        message.error('Error!');
    };
    
    // ...
};
```

## 📋 已修改的文件

### 1. `src/renderer/App.tsx`

**修改前**：
```typescript
import { Layout, Typography } from 'antd';

const App: React.FC = () => {
    return (
        <Layout>
            {/* ... */}
        </Layout>
    );
};
```

**修改后**：
```typescript
import { App as AntApp, Layout, Typography } from 'antd';

const App: React.FC = () => {
    return (
        <AntApp>
            <Layout>
                {/* ... */}
            </Layout>
        </AntApp>
    );
};
```

### 2. `src/renderer/pages/ConnectionPage.tsx`

**修改前**：
```typescript
import { message, Spin } from 'antd';

export const ConnectionPage: React.FC = () => {
    // 直接使用静态 message
    message.success('Success!');
};
```

**修改后**：
```typescript
import { App, Spin } from 'antd';

export const ConnectionPage: React.FC = () => {
    const { message } = App.useApp();
    
    // 使用上下文化的 message
    message.success('Success!');
};
```

### 3. `src/renderer/components/ConnectionForm/ConnectionForm.tsx`

**修改前**：
```typescript
import { message, Modal, Form } from 'antd';

export const ConnectionForm: React.FC = () => {
    message.success('Success!');
};
```

**修改后**：
```typescript
import { App, Modal, Form } from 'antd';

export const ConnectionForm: React.FC = () => {
    const { message } = App.useApp();
    
    message.success('Success!');
};
```

## 🎯 修复效果

修复后：
- ✅ 没有静态 API 警告
- ✅ 支持动态主题
- ✅ 支持上下文配置
- ✅ 更好的 TypeScript 类型支持
- ✅ 符合 Ant Design 5.x 最佳实践

## 💡 其他可用的上下文化 API

`App.useApp()` 不仅提供 `message`，还提供其他 API：

```typescript
const { message, notification, modal } = App.useApp();

// Message API
message.success('Success!');
message.error('Error!');
message.warning('Warning!');
message.info('Info!');

// Notification API
notification.success({
    message: 'Success',
    description: 'Operation completed successfully',
});

// Modal API
modal.confirm({
    title: 'Confirm',
    content: 'Are you sure?',
    onOk: () => { /* ... */ },
});
```

## 📚 参考资料

- [Ant Design 5.x - App Component](https://ant.design/components/app)
- [Ant Design 5.x - Message](https://ant.design/components/message)
- [Ant Design 5.x - Migration Guide](https://ant.design/docs/react/migration-v5)

## ✨ 最佳实践

1. **始终使用 `App` 组件包裹应用**
2. **在需要使用 message/notification/modal 的组件中使用 `App.useApp()`**
3. **避免使用静态方法**（`message.success()` 等）
4. **在根组件中配置全局主题和国际化**

---

**🎉 警告已修复！现在你的应用符合 Ant Design 5.x 的最佳实践。**
