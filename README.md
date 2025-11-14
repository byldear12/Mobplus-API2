# PIN API Backend - Cloudflare Worker

SMS 验证码发送与验证的 Cloudflare Worker API 服务。

## 📋 功能特性

- ✅ `/send` - 发送短信验证码
- ✅ `/verify` - 验证短信验证码
- ✅ 仅支持 POST 请求
- ✅ CORS 跨域支持
- ✅ 请求来源校验（可配置开关）
- ✅ API 密钥隐藏（通过环境变量）
- ✅ 完整的错误处理
- ✅ 请求日志记录

## 🚀 快速开始

### 1. 安装 Wrangler CLI

```bash
npm install -g wrangler
```

### 2. 登录 Cloudflare

```bash
wrangler login
```

### 3. 配置环境变量

#### 本地开发
复制 `.dev.vars.example` 为 `.dev.vars` 并填入真实值：

```bash
cp .dev.vars.example .dev.vars
```

编辑 `.dev.vars`：
```
API_TOKEN=your_actual_token
AFF_ID=your_actual_aff_id
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173

# 测试时允许所有来源（可选）
DISABLE_CORS_CHECK=true
```

#### 生产环境
通过 Cloudflare Dashboard 或 CLI 设置：

```bash
wrangler secret put API_TOKEN
wrangler secret put AFF_ID
wrangler secret put ALLOWED_ORIGINS
```

### 4. 本地开发

```bash
wrangler dev
```

访问 `http://localhost:8787`

### 5. 部署到 Cloudflare

```bash
# 部署到开发环境
wrangler deploy

# 部署到生产环境
wrangler deploy --env production

# 部署到测试环境
wrangler deploy --env staging
```

## 📡 API 接口文档

### 1. 发送验证码

**端点:** `POST /send`

**请求参数:**
```json
{
  "msisdn": "9647849501335",
  "offer_id": "265676",
  "cid": "mhvtcznyzxtbkuet5tdaevwkj5"
}
```

**参数说明:**
- `msisdn` (必填): 手机号码
- `offer_id` (必填): Offer ID
- `cid` (可选): Campaign ID

**成功响应:**
```json
{
  "stateCode": 0,
  "txid": "2953d4ed24244c848166d2494b466e7a"
}
```

**失败响应:**
```json
{
  "stateCode": 1,
  "msg": "Error message"
}
```

### 2. 验证验证码

**端点:** `POST /verify`

**请求参数:**
```json
{
  "txid": "2953d4ed24244c848166d2494b466e7a",
  "pin": "123123",
  "offer_id": "265676",
  "msisdn": "9647849501335",
  "cid": "mhvtcznyzxtbkuet5tdaevwkj5"
}
```

**参数说明:**
- `txid` (必填): 发送验证码时返回的交易 ID
- `pin` (必填): 用户输入的验证码
- `offer_id` (可选): Offer ID
- `msisdn` (可选): 手机号码
- `cid` (可选): Campaign ID

**响应:**
```json
{
  "stateCode": 0,
  "msg": null
}
```

**状态码说明:**
- `stateCode: 0` - 验证成功
- `stateCode: 1` - 验证失败/错误
- `stateCode: 2` - 处理中

## 🔧 环境变量

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `API_TOKEN` | 第三方 API 认证令牌 | `abc123xyz` |
| `AFF_ID` | 联盟 ID | `12345` |
| `ALLOWED_ORIGINS` | 允许的来源域名（逗号分隔） | `https://example.com,https://app.example.com` 或 `*` |
| `DISABLE_CORS_CHECK` | 禁用 CORS 检查（测试用） | `true` 或 `1` （仅用于开发/测试） |

## 📝 请求示例

### 使用 cURL (POST)

```bash
# 发送验证码
curl -X POST https://your-worker.workers.dev/send \
  -H "Content-Type: application/json" \
  -d '{
    "msisdn": "9647849501335",
    "offer_id": "265676",
    "cid": "mhvtcznyzxtbkuet5tdaevwkj5"
  }'

# 验证验证码
curl -X POST https://your-worker.workers.dev/verify \
  -H "Content-Type: application/json" \
  -d '{
    "txid": "2953d4ed24244c848166d2494b466e7a",
    "pin": "123123",
    "offer_id": "265676",
    "msisdn": "9647849501335",
    "cid": "mhvtcznyzxtbkuet5tdaevwkj5"
  }'
```


### 使用 JavaScript (Fetch)

```javascript
// 发送验证码
const sendResponse = await fetch('https://your-worker.workers.dev/send', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    msisdn: '9647849501335',
    offer_id: '265676',
    cid: 'mhvtcznyzxtbkuet5tdaevwkj5'
  })
});
const sendData = await sendResponse.json();
console.log(sendData);

// 验证验证码
const verifyResponse = await fetch('https://your-worker.workers.dev/verify', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    txid: sendData.txid,
    pin: '123123',
    offer_id: '265676',
    msisdn: '9647849501335',
    cid: 'mhvtcznyzxtbkuet5tdaevwkj5'
  })
});
const verifyData = await verifyResponse.json();
console.log(verifyData);
```

## 🔒 安全特性

1. **API 密钥隐藏**: 所有敏感信息（API_TOKEN, AFF_ID）通过环境变量配置，不会暴露在代码中
2. **请求来源校验**: 通过 ALLOWED_ORIGINS 限制允许访问的域名
3. **CORS 支持**: 完整的跨域资源共享配置
4. **日志脱敏**: 手机号和验证码在日志中会被部分隐藏
5. **仅支持 POST**: 只接受 POST 请求，其他方法返回 405 错误

## 🧪 测试模式

在开发和测试时，你可以暂时禁用 CORS 检查来允许所有来源访问：

**方法 1: 使用 `.dev.vars` 文件（本地开发）**
```
DISABLE_CORS_CHECK=true
```

**方法 2: 使用 wrangler CLI（临时测试）**
```bash
wrangler dev --var DISABLE_CORS_CHECK:true
```

**⚠️ 警告**:
- `DISABLE_CORS_CHECK=true` 将允许任何来源访问你的 API
- **永远不要**在生产环境中启用此选项
- 测试完成后记得关闭此选项（设为 `false` 或删除该变量）
- 启用时，日志会显示警告：`⚠️ CORS check is DISABLED - allowing all origins`

## 📊 监控和调试

查看 Worker 日志：

```bash
wrangler tail
```

在 Cloudflare Dashboard 中查看：
1. 访问 Cloudflare Dashboard
2. 进入 Workers & Pages
3. 选择你的 Worker
4. 查看 Logs 和 Analytics

## ⚙️ 配置说明

### wrangler.toml 配置项

- `name`: Worker 名称
- `main`: 入口文件
- `compatibility_date`: 兼容日期
- `workers_dev`: 是否启用开发环境

### 多环境部署

项目已配置三个环境：
- **默认环境**: 开发测试用
- **staging**: 测试环境
- **production**: 生产环境

## 🛠️ 故障排查

### 问题: Origin not allowed
**解决方案**: 检查 `ALLOWED_ORIGINS` 环境变量是否包含前端域名

### 问题: Server configuration error
**解决方案**: 确保已设置 `API_TOKEN` 和 `AFF_ID` 环境变量

### 问题: CORS 错误
**解决方案**:
- 确保前端域名在 `ALLOWED_ORIGINS` 中
- 或设置 `ALLOWED_ORIGINS=*` 允许所有来源（仅开发环境）
- 或临时启用 `DISABLE_CORS_CHECK=true` 进行测试

### 问题: Method not allowed
**解决方案**: 确保使用 POST 方法，不支持 GET/PUT/DELETE 等其他方法

## 📄 许可证

MIT License

## 🤝 支持

如有问题，请查看 [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
