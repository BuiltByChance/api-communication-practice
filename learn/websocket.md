# WebSocket 怎样让打开的网页持续收到服务端消息

[专题首页](../README.md)　·　[从头学](README.md)　·　[配套实作](../practice/02-events/README.md)　·　[独立练习](../practice/02-events/README.md#try-w0603)

**第一次读代码**　[基础课](basics/README.md)　·　[术语和符号](basics/symbols.md)　·　[函数、参数、返回值、箭头与回调](basics/functions.md)　·　[对象、数组、循环、解构、map 与展开](basics/js-data.md)　·　[从本机地址到 HTTP 请求与 JSON 响应](basics/network.md)

[先猜结果，再一步步核对](walk.md#walk-socket)

**需要时回看**　[实时通信](real-time.md)　·　[异步](https://github.com/BuiltByChance/browser-dom-practice/blob/main/learn/asynchronous.md)　·　[JSON](https://github.com/BuiltByChance/browser-dom-practice/blob/main/learn/json.md)

页面请求完库存以后，本来可以结束这次 HTTP 往返。现在希望其他人一还书，这张页面就能收到变化。WebSocket 提供一条建立后可以双向发送消息的通道。先分清两个时刻，**创建连接对象**和**连接可以发送数据**。

## 第一次先跑通一来一回

在 `practice/02-events` 的终端运行 `npm install --ignore-scripts` 和 `npm start`。用浏览器打开 `http://127.0.0.1:8332/`，务必使用这个地址。演示服务会核对页面来源和路径。打开该页的控制台，运行下面这段。它会为练习另建一条连接。

```js
const live = new WebSocket('ws://127.0.0.1:8332/live');
live.addEventListener('open', () => {
  console.log('通道已打开');
  live.send('snapshot');
});
live.addEventListener('message', event => {
  const data = JSON.parse(event.data);
  console.log('新消息', data.version, data.left);
});
live.addEventListener('close', event => {
  console.log('连接已关闭', event.code);
});
```

new WebSocket 创建一个对象并开始连接，`ws://` 是这里的本机演示地址方案。生产网站应使用相应受保护的 `wss://` 连接。在经典的 HTTP/1.1 建连方式中，浏览器先进行握手，请求切换协议。服务器接受后能看到 101 状态，随后两边在已经打开的通道上传递消息。

addEventListener 先登记行为。引号里的 open、message、close 是事件名称。箭头后面是事情发生时才执行的代码。open 出现后才调 send。若紧挨着 new 就发送，连接可能还在 CONNECTING 状态，尚未允许发送。

`'snapshot'` 是本项目约定的文字指令。服务器看到它，返回当前库存的完整状态。浏览器接到一个 message 事件，`event.data` 是这条演示消息的字符串。JSON.parse 把文字还原成对象，点号再取 version 与 left。刚启动时输出 0、0。换成另一台 WebSocket 服务，它未必认识 snapshot。消息的业务含义是两端另外约定的。

## 在网络面板看方向

在开发者工具的 Network 面板中选择 WS 过滤，刷新或重新运行实验，选中 `/live` 看消息。先找客户端发出的 snapshot，再找服务器答复。此时另开终端，在该章节目录执行 `npm test`。下一批库存变化由服务器主动送来，浏览器没有为每一条再发一次 GET。

```text
浏览器 → snapshot
浏览器 ← {"version":0,"left":0}
浏览器 ← {"version":1,"left":1}
浏览器 ← {"version":3,"left":2}
```

这里假设刚启动且尚未运行过模拟。连接之上的协议还会把消息组织成帧。一条完整消息可能涉及多个帧。平时写浏览器的 message 监听先关注已经交付的消息，不要把一条消息假定成一个底层网络包。

## 断线与重连怎样避免显示旧状态

在原练习页找到 `socket = ws`，它记住最新的连接。旧连接关闭时可能稍后才触发 close。代码中的 `if (socket === ws)` 是在问「报告关闭的，还是页面当前使用的那条连接吗」。若已经换成新的，就不该再把画面改为连接断开。

控制台执行 `live.close(1000, 'done')`，1000 用来表示正常结束。你会见到 close 处理函数打印状态。关闭的是你刚才创建的额外连接，页面自己的连接仍能存在。试着点页面的重连按钮，再观察是否取回版本 3。

真实网络还应处理异常、连接重试间隔、身份失效、消息格式校验和消息积压。发送成功排入缓冲区也不等于另一端完成了业务更新。重要操作要定义自己的确认机制。

<details>
<summary>独立修改　只收更新版本。若页面已是版本 3，收到版本 2、3、4，怎么处理？</summary>

在监听器外先保存 `let current = -1`。回调读出 data 后，若 `data.version <= current` 就 return，否则先更新 current 再显示。进入回调时 current 若已是 3，就只接受 4。这只适合带有完整状态且版本单调的消息。若每条只有增减数量，跳过缺失版本可能让结果永久算错。

</details>

[浏览器 WebSocket 客户端的生命周期](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications)

## 换个情况，自己判断

连接打开后 live.send("snapshot") 已经正常返回。此刻可以肯定什么？

- **A**　服务端已经算好了库存
- **B**　下一条消息一定就是这次请求的结果
- **C**　这次调用把待发数据交给了本地连接

<details>
<summary>选好了，再看每种说法的理由</summary>

**选 C。** 发送和接收分属不同阶段。想知道服务是否处理成功，要看明确的响应或确认消息。

**如果你选了 A**　本地发送调用返回不代表远端已经运行了业务代码。

**如果你选了 B**　双向通道也可以出现其他通知，需要协议约定来区分它们。

</details>

---

**继续动手**　[把一次服务器回调推送到两个在线页面](../practice/02-events/README.md)　·　[独立完成一道变式](../practice/02-events/README.md#try-w0603)

**原始资料**　[RFC 6455 §1.2](https://www.rfc-editor.org/rfc/rfc6455.html#section-1.2)

[← 实时通信](real-time.md)　·　[专题目录](README.md)　·　[Webhook →](webhook.md)
