# 伟盛国际官网

纯静态中英文企业站，部署到 Cloudflare Workers & Pages。

## 本地开发

```bash
npm install
npm run assets
npm run build
npx wrangler dev
```

## 发布

```bash
npm run deploy
```

内容源：`files/web.xlsx`、`files/营业执照.jpg`。页面由 `scripts/build.mjs` 生成到 `dist/`。

联系页留言通过 FormSubmit 发送到 `zhuang@wscargo.com`。首次提交后，该邮箱会收到激活邮件，确认后后续留言才会送达。
