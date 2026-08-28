# 今日精神小票

输入一句今天发生的事，把今天打成一张可以保存的小票。

![今日精神小票预览](docs/media/mood-receipt-preview.png)

## 在线试玩

- [国内测试入口](https://miniapp-d9gi58xuta5d3120e-1465180650.tcloudbaseapp.com)
- [备用入口](https://mood-receipt.closervyz314928.chatgpt.site)

## 它会做什么

- 使用公开、可解释的本地规则，把一句话整理成状态、损耗和原因。
- 用约四秒的热敏打印动效生成一张带有轻微荒诞幽默的小票。
- 支持把结果保存为 PNG，方便收藏或分享。

## 隐私边界

- 不需要登录。
- 不接入大模型、数据库或统计服务。
- 输入内容只在当前浏览器页面中使用，不上传、不持久化。
- 它不是心理测评，也不提供诊断或治疗建议。

## 本地运行

```bash
npm install
npm run dev
```

## 验证

```bash
npm test
npm run build
```

## AI 协作说明

这个项目由 Closer2Vyz 与 Codex 协作完成。产品创意、取舍和发布由人决定，AI 参与了界面实现、规则整理与测试；所有判断逻辑都保留在仓库中，可直接阅读和修改。

## License

[MIT](LICENSE)
