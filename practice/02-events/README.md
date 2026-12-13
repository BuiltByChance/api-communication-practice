# 02　把一次服务器回调推送到两个在线页面

[← 上一章](../01-graphql/README.md)　·　[从零学](../../learn/README.md)　·　[专题首页](../../README.md)　·　[按词找练习](../index.md)　·　[本章自测](../quiz.md#quiz-02)　·　[下一章 →](../03-rpc/README.md)

**验收目标**　写一个 Webhook 接收端、一个 WebSocket 订阅页，区分身份核验、消息去重、版本顺序与断线恢复。

**实测**　Node.js 24、ws 8，两页 Chrome 同时接收、重连和重复投递

<details>
<summary>本章文件 · 4 份</summary>

- [index.html](index.html)
- [package.json](package.json)
- [send.mjs](send.mjs)
- [server.mjs](server.mjs)

</details>

## 先画三条线

<a id="learn-w0602"></a>

**先读懂这一步**　[实时通信](../../learn/real-time.md)

<details>
<summary>先修回顾与原始资料 · 实时通信</summary>

**实时通信（Real-time Communication）**　围绕事件发生到接收者可见的时延设计更新方式。可定时轮询、建立持续的服务器推送流，或使用双向通道。

[MDN · 1](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)　·　[MDN · 2](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)　·　[独立练习](#try-w0602)

</details>

外部服务在图书归还时通知你的应用，应用更新最新状态，把状态推给正在看书目的浏览器。外部服务只在有事时回调，浏览器和应用之间则维持连接。

```text
模拟归还服务  ── POST /hook ──▶  应用内的库存快照
                                       │
                             WebSocket │
                           ┌───────────┴───────────┐
                        浏览器 A                 浏览器 B
```

如果一分钟更新一次就够，定时 GET 最容易部署。只需要连续单向通知，可以考虑服务器发送事件。要让页面随时主动订阅、发命令，也需要服务端主动更新时，用双向通道。本例把发送和接收进程合在一起，回调仍经过实际 HTTP，便于对照网络记录。

## 运行并预测

1. Node.js 24，在本章目录运行 `npm install --ignore-scripts` 和 `npm start`。
2. 两个标签页都打开 `http://127.0.0.1:8332/`，均应显示版本 0 余量 0。不要直接双击 HTML。开发者工具 Network → WS 里点开 /live，观察首次发出的 snapshot 和第一条返回。
3. 在第二个终端同目录执行 `npm test`。初次输出 `200 updated,duplicate,updated,old`。两页都只新增版本 1 余量 1 和版本 3 余量 2。
4. 再执行 `npm test`，四条都为 duplicate，列表不增长。点任一页的「断开并重连」，只有此页多出一份当前快照，版本 3 余量 2。想从零开始就重启服务并刷新两个页面。

## Webhook 如何处理重复和乱序

<a id="learn-w0604"></a>

**先读懂这一步**　[Webhook](../../learn/webhook.md)

<details>
<summary>先修回顾与原始资料 · Webhook</summary>

**Webhook（Webhooks）**　事件提供方在事件发生时向订阅方预先配置的 URL 发 HTTP 回调。接收方提供可访问的端点，不必一直轮询。

[GitHub Docs · 1](https://docs.github.com/en/webhooks/about-webhooks)　·　[GitHub Docs · 2](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks)　·　[独立练习](#try-w0604)

</details>

回调接收方是服务器。它先按协议约定获取原始请求字节，本示例用每次启动临时产生的共享密钥和 HMAC-SHA256 校验内容，再解析 JSON。把 JSON 解析后重新排版再验签，会改变字节。真实服务的签名格式、时间窗口、重投方式需查提供方的具体文档，本例 X-Books-Signature 为自定义字段。

**[send.mjs](send.mjs)**

```js
const url='http://127.0.0.1:8332';
const r=await fetch(url+'/simulate',{method:'POST',headers:{'X-Local-Demo':'books'}});
console.log(r.status,await r.text());
```
**[server.mjs](server.mjs)**

```js
import http from 'node:http';
import {readFileSync} from 'node:fs';
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';

const origin='http://127.0.0.1:8332';
const key=randomBytes(32);
const seen=new Set();
let snapshot={version:0,left:0};
const page=readFileSync(new URL('./index.html',import.meta.url));
const wss=new WebSocketServer({noServer:true,maxPayload:1024});
const server=http.createServer(async (req,res)=>{
  const done=(code,body)=>{res.writeHead(code,{'Content-Type':'text/plain'});res.end(body)};
  if (req.headers.host!=='127.0.0.1:8332')return done(400,'host');
  if (req.method==='GET' && req.url==='/'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    return res.end(page);
  }
  // 只供本机演示。发送的是固定的虚构事件，密钥不交给浏览器。
  if(req.method==='POST' && req.url==='/simulate' && req.headers['x-local-demo']==='books'){
    const fixtures=[
      {event:'return-01',version:1,left:1},
      {event:'return-01',version:1,left:1},
      {event:'return-03',version:3,left:2},
      {event:'return-02',version:2,left:0}
    ];
    const results=[];
    for(const item of fixtures){
      const raw=JSON.stringify(item);
      const mac=createHmac('sha256',key).update(raw).digest('hex');
      const r=await fetch(origin+'/hook',{method:'POST',body:raw,
        headers:{'Content-Type':'application/json','X-Books-Signature':mac}});
      results.push(await r.text());
    }
    return done(200,results.join(','));
  }
  if(req.method!=='POST'||req.url!=='/hook')return done(404,'unknown');
  let bytes=0;
  const chunks=[];
  for await (const chunk of req){
    bytes+=chunk.length;
    if(bytes>4096)return done(413,'too large');
    chunks.push(chunk);
  }
  const raw=Buffer.concat(chunks);
  const got=String(req.headers['x-books-signature']??'');
  const expected=createHmac('sha256',key).update(raw).digest();
  if(!/^[\da-f]{64}$/.test(got)||!timingSafeEqual(Buffer.from(got,'hex'),expected))
    return done(401,'unverified');
  let item;
  try {item=JSON.parse(raw.toString('utf8'))} catch {return done(400,'invalid')}
  if(!item || typeof item.event!=='string'||!Number.isSafeInteger(item.version)||
    !Number.isSafeInteger(item.left)||item.left<0)return done(422,'invalid');
  if(seen.has(item.event))return done(200,'duplicate');
  seen.add(item.event);
  if(item.version<=snapshot.version)return done(200,'old');
  snapshot={version:item.version,left:item.left};
  for(const peer of wss.clients)
    if(peer.readyState===WebSocket.OPEN)peer.send(JSON.stringify(snapshot));
  done(200,'updated');
});
server.on('upgrade',(req,socket,head)=>{
  if(req.headers.origin!==origin || req.url!=='/live')return socket.destroy();
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
});
wss.on('connection',ws=>{
  ws.on('error',()=>ws.terminate());
  ws.on('message',text=>{
    if(text.toString()==='snapshot')ws.send(JSON.stringify(snapshot));
  });
});
server.listen(8332,'127.0.0.1',()=>console.log(origin));
```

向接收端送入顺序为 1、1、3、2 的**完整快照**。相同 event 表示重复送达，同一书目下的 version 决定内容新旧。新事件不一定带来更新的状态。若消息是「余量加一」的增量，直接跳过版本 2 会丢操作，应先补齐缺口或重取可信快照。

示例只在内存中去重，重启后会丢。真实接收端应先可靠保存事件、对事件标识做唯一约束，再确认接收。耗时工作放到后台。去重记录与业务状态应有一致的提交边界，不能标成已处理后再丢掉业务写入。

## WebSocket 如何补上离线时间

<a id="learn-w0603"></a>

**先读懂这一步**　[WebSocket](../../learn/websocket.md)

<details>
<summary>先修回顾与原始资料 · WebSocket</summary>

**WebSocket（WebSockets）**　客户端与服务器建立连接后，双方可主动发送文本或二进制消息。经典握手通过 HTTP/1.1 升级协议，随后使用 WebSocket 帧。

[RFC 6455 §1.2](https://www.rfc-editor.org/rfc/rfc6455.html#section-1.2)　·　[独立练习](#try-w0603)

</details>

**[index.html](index.html)**

```html
<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<link rel="icon" href="data:,"><title>在线库存</title>
<h1>在线库存</h1>
<p id="state" role="status">连接中</p>
<ol id="events"></ol>
<button id="restart">断开并重连</button>
<script>
const out=document.querySelector('#events');
const info=document.querySelector('#state');
let socket;
function connect(){
  const ws=new WebSocket('ws://127.0.0.1:8332/live');
  socket=ws;
  ws.onopen=()=>{
    info.textContent='已连接';
    ws.send('snapshot');
  };
  ws.onmessage=e=>{
    const data=JSON.parse(e.data);
    const item=document.createElement('li');
    item.textContent='版本 '+data.version+'，余量 '+data.left;
    out.append(item);
  };
  ws.onclose=()=>{if(socket===ws) info.textContent='连接断开，最后记录可能已过期'};
}
document.querySelector('#restart').onclick=()=>{socket.close();connect()};
connect();
</script></html>
```

客户端发起握手，建立后再发送 snapshot。服务端通过 message 事件取得指令，给该连接发送当前快照。更新时则遍历处于 OPEN 的连接广播。经典 HTTP/1.1 握手可以在 Network 看到 101，后续每条消息不需要重新发一次 GET。生产网页用 HTTPS 和 wss，校验来源只是外围条件，还需验证用户身份及其订阅权限。

断线后新连接不会沿用旧连接的消息位置。本例每次都取得最新状态，所以适合「只看当前余量」。若要保留每一次归还，必须保存事件历史并携带上次确认位置，或在缺口出现时补读。在线列表只显示最近到达的数据，不代替真正的库存扣减。

## 变式

把快照扩展到两本书。书 A 已到版本 9，书 B 第一次到达版本 1，为什么现在的程序会把 B 当作旧消息？

<details>
<summary>改写与验收</summary>

当前全局只有一个 snapshot。把快照改成以书号为键的 Map，先校验书号，再取对应的版本比较。若事件号只在单本书内唯一，去重键也要带书号。建立两个订阅集合，只把 B 的变化发给订阅 B 且有访问权限的连接。手工输入 A9、B1、B1、A8，应分别得到更新、更新、重复、过旧，最后 A9 与 B1 同时存在。

</details>

参阅 [浏览器 WebSocket 客户端](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications)、[ws 广播示例](https://github.com/websockets/ws)、[GitHub 回调签名校验示例](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries)。

## 分项练习

先合上示例，完成下列改写或推演，再展开核对。每次保留一份能证明结果的记录，例如测试输出、前后对照或时序图。

<a id="try-w0602"></a>

### 实时通信（Real-time Communication）

设计库存只允许陈旧 5 秒的列表页。比较定时查询、长连接推送和服务器回调各能覆盖哪段链路。

<details>
<summary>核对做法与结果</summary>

画出来源系统、应用服务与浏览器三个位置。服务器回调把变更送给应用，长连接将新快照交给在线页面。断开后可补读并显示最后更新时间，定时查询还要计入网络延迟。

[回看讲解](#learn-w0602)

</details>

<a id="try-w0604"></a>

### Webhook（Webhooks）

发送四次合成回调，事件编号重复一次、最后一次版本倒退。说清为什么只改两次库存。

<details>
<summary>核对做法与结果</summary>

原始正文先通过来源校验，按事件编号识别重复，再按业务版本拒绝旧值。检查 updated、duplicate、updated、old，最终版本 3，余量 2。多实例时内存集合要换成持久去重和原子写入。

[回看讲解](#learn-w0604)

</details>

<a id="try-w0603"></a>

### WebSocket（WebSockets）

同时开两页，断开其中一页，触发新库存，再让它重连。列出必须恢复的两个字段。

<details>
<summary>核对做法与结果</summary>

检查 /live 连接。服务应立即给重连者发 version 与 left 的已知快照，在线者收到后续新值。只依赖断开期间的推送会丢更新，检查页面有没有重新订阅。

[回看讲解](#learn-w0603)

</details>

---

[← 上一章](../01-graphql/README.md)　·　[从零学](../../learn/README.md)　·　[专题首页](../../README.md)　·　[按词找练习](../index.md)　·　[本章自测](../quiz.md#quiz-02)　·　[下一章 →](../03-rpc/README.md)
