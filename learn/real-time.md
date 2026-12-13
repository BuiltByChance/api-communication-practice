# 实时通信应该隔多久查一次，什么情况值得保留长连接

[专题首页](../README.md)　·　[从头学](README.md)　·　[配套实作](../practice/02-events/README.md)　·　[独立练习](../practice/02-events/README.md#try-w0602)

**第一次读代码**　[基础课](basics/README.md)　·　[术语和符号](basics/symbols.md)　·　[从本机地址到 HTTP 请求与 JSON 响应](basics/network.md)　·　[Node.js、npm、模块和 import](basics/modules.md)

**需要时回看**　[Ajax](https://github.com/BuiltByChance/browser-dom-practice/blob/main/learn/ajax.md)　·　[HTTP](https://github.com/BuiltByChance/web-protocols-review/blob/main/learn/http.md)

有人还书了，库存从 0 变成 1。柜台希望两秒内看到，浏览书单的人只要下次打开时正确，夜间报表明早拿到即可。所谓实时，先要说清楚**发生变化到使用者看到变化，允许隔多久**。这个要求决定怎样传递信息。

## 先算最简单的轮询

轮询是让客户端隔一段时间重复询问服务端。假设每 5 秒问一次，暂时忽略传输时间。

```text
第 0 秒查到 0   第 1 秒有人还书   第 5 秒才查到 1
```

这一次等了 4 秒。若变化恰好发生在上一次查询之后，等待接近 5 秒。如果到达时间均匀，平均大约等一半，即 2.5 秒。1000 个页面始终开着，每 5 秒查询一次，平均每秒约 200 次请求。即使一本书也没变化，依旧有这些查询。

把间隔改成 1 秒，平均每秒约 1000 次，检测更快，服务器更忙。真实时间还要加网络往返、服务器处理、浏览器更新等成本。若所有客户端同一时刻开始，还可能形成短时高峰。

## 再看四种办法谁先开口

| 方式 | 连接或请求怎样用 | 适合的问题 |
| --- | --- | --- |
| 定时轮询 | 客户端反复发请求 | 变化不频繁、可容忍延迟的状态页 |
| 长轮询 | 客户端发请求，服务器等变化或超时才回应，客户端随后再请求 | 希望少做空查，又希望沿用请求响应模式 |
| SSE，服务器发送事件 | 浏览器发起一条可持续接收的 HTTP 响应，服务不断发文字事件 | 通知、进度、行情，主要由服务器向浏览器发 |
| WebSocket | 建立连接后两边都可以独立发消息 | 交互频繁、双方都有持续消息的协作场景 |

服务器推送也需要客户端先建立可用的通道。SSE 可以配合普通 POST 完成提交。WebSocket 的双向能力需要应用自己定义消息意义、断线恢复和发送节奏。

## 观察真正的变化链

在 `practice/02-events` 打开终端，运行 `npm install --ignore-scripts`，然后 `npm start`。打开两个浏览器标签页，都访问 `http://127.0.0.1:8332/`。第一行显示版本 0、余量 0。服务保持运行，在同一目录的另一个终端执行 `npm test`。

```text
模拟还书系统 → 发四次 HTTP 通知 → 书架服务核对并更新 → 通过 WebSocket 通知两个页面
```

两个页面都应新看到版本 1、余量 1，接着版本 3、余量 2。发送端却报告了四项结果。重复的通知和晚到的旧通知都没有再改变画面。版本是在这里表示先后次序的整数。**到达早晚和业务发生先后不总是一致。**

点一个标签页里的「断开并重连」。它会主动索取服务当前确认的完整状态，这叫快照。即使断线期间错过推送，拿到新快照仍能恢复当前数量。若应用必须显示每一笔交易，就需要可重放的事件记录和进度位置，仅有最新数字无法还原历史。

<details>
<summary>迁移题　进度页只要最新百分比，聊天室要补全离线期间的每条消息，重连各请求什么？</summary>

进度页可以请求任务当前状态、更新时间和版本。聊天室要带上最后已确认的消息位置，读取遗漏消息并去重，再接续实时流。两者都要处理重连时新消息与补查结果交错到达的情况。

</details>

---

**继续动手**　[把一次服务器回调推送到两个在线页面](../practice/02-events/README.md)　·　[独立完成一道变式](../practice/02-events/README.md#try-w0602)

**原始资料**　[MDN · 1](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)　·　[MDN · 2](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)

[← GraphQL](graphql.md)　·　[专题目录](README.md)　·　[WebSocket →](websocket.md)
