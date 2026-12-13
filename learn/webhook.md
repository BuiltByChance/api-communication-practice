# Webhook 如何让两个服务在有人还书时自动交接

[专题首页](../README.md)　·　[从头学](README.md)　·　[配套实作](../practice/02-events/README.md)　·　[独立练习](../practice/02-events/README.md#try-w0604)

**第一次读代码**　[基础课](basics/README.md)　·　[术语和符号](basics/symbols.md)　·　[从本机地址到 HTTP 请求与 JSON 响应](basics/network.md)　·　[函数、参数、返回值、箭头与回调](basics/functions.md)　·　[对象、数组、循环、解构、map 与展开](basics/js-data.md)

**需要时回看**　[POST](https://github.com/BuiltByChance/web-protocols-review/blob/main/learn/post.md)　·　[实时通信](real-time.md)

读者关掉浏览器后，图书馆仍可能收到还书记录。想让读书应用知道这件事，一个选择是应用隔几秒问一次。另一个选择是应用事先提供一个可接收通知的地址，图书馆在事件发生时主动向它发 HTTP 请求。后者就是 Webhook，常叫事件回调。

## 先画清谁向谁发请求

```text
还书系统 ── POST /hook ──→ 书架服务 ── WebSocket 消息 ──→ 正在看页面的人
         ←── 处理结果 ──
```

左侧是服务到服务的通知。右侧是书架服务给在线页面的消息。没有浏览器在线时，左侧仍可完成。两段采用不同的机制，不能把 Webhook 当成浏览器里常驻的连接。

## 读一份通知

```json
{"event":"return-03","version":3,"left":2}
```

event 给本次业务事件一个稳定编号，用于判断是不是同一笔。version 是这份状态在这里的顺序号。left 是版本 3 时的剩余总数 2。它说的是「现在共剩 2 本」，不是「再增加 2 本」。理解这点才能决定晚到的消息如何处理。

在 `practice/02-events` 执行 `npm install --ignore-scripts` 和 `npm start`，另开一个终端在同一目录执行 `npm test`。本机服务在一个程序里演示两侧，从初始版本 0 开始，依次发四份通知。发送端看到 `200 updated,duplicate,updated,old`。

| 事件编号 | 版本与余量 | 接收时怎么想 | 留下的版本、余量 |
| --- | --- | --- | --- |
| return-01 | 1、1 | 新事件且版本较新 | 1、1 |
| return-01 | 1、1 | 此事件已经处理 | 1、1 |
| return-03 | 3、2 | 新的完整快照 | 3、2 |
| return-02 | 2、0 | 事件第一次见，但状态已经旧了 | 3、2 |

## 亲手写出最小判断

下面是用来学习顺序的独立 JavaScript，可以在自己空白页的控制台试。只处理已经确认来源且字段合规的示例数据。

```js
const seen = new Set();
let current = { version: 0, left: 0 };
function accept(item) {
  if (seen.has(item.event)) return 'duplicate';
  seen.add(item.event);
  if (item.version <= current.version) return 'old';
  current = { version: item.version, left: item.left };
  return 'updated';
}
console.log(accept({event:'a', version:1, left:1}));
console.log(accept({event:'a', version:1, left:1}));
console.log(accept({event:'c', version:3, left:2}));
console.log(accept({event:'b', version:2, left:0}));
console.log(current);
```

Set 是一个不重复保存相同成员的集合。has 检查是否出现过，add 记下编号。第一个 if 拦住重复事件。`<=` 是小于或等于，第二个 if 不让旧快照盖掉新快照。return 提前结束本次函数，所以被跳过的消息不会改 current。两个检查针对不同的问题，少一个都要重新分析。

## 为什么还要校验通知和安排可靠保存

真正的接收者要确认消息来自预期发送者。配套代码按示例约定用共享密钥对原始请求内容计算消息认证码（HMAC），再核对收到的值，通过后才解析业务字段。实际接入要遵守对应提供方规定的签名算法、密钥管理、时间和重放要求。网页不保管这份共享密钥。

发送端若没收到确认，可能再投递同一事件。真实服务要把事件标识和处理状态可靠地保存，确保在确认接收后即使程序重启也能继续完成工作。高耗时动作可在可靠入队后异步执行。这里的 Set 只在内存里，关掉服务就忘了，适合看逻辑，不能用来保证生产去重。

<details>
<summary>迁移题　若每条消息改成「这次还了几本」，能继续只保留最高版本吗？</summary>

不能直接套用。假如 2 号事件加一本，3 号事件也加一本，只用 3 号就漏算一次。应按编号去重并保证必要的顺序，发现缺口时补取遗漏事件，或者回到权威接口重新取得完整余量。

</details>

[GitHub 对 Webhook 接收方校验的说明](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries)

## 换个情况，自己判断

还书服务通过 Webhook 两次送达同一事件号。第一次已保存提醒，但成功响应在路上丢失。如何避免重复提醒？

- **A**　按原事件号去重，登记与提醒一起保存
- **B**　只看本次接收时间是否与上次相同
- **C**　每次收到就重新生成自己的随机事件号

<details>
<summary>选好了，再看每种说法的理由</summary>

**选 A。** 再收到相同编号时可以认出已经处理。若还要调用外部发送系统，仍需为那一步设计防重。

**如果你选了 B**　重试常常晚于第一次送达，时间不同并不能证明内容代表不同事件。

**如果你选了 C**　这样两次送达看起来像两件新事，失去了识别相同事件的依据。

</details>

---

**继续动手**　[把一次服务器回调推送到两个在线页面](../practice/02-events/README.md)　·　[独立完成一道变式](../practice/02-events/README.md#try-w0604)

**原始资料**　[GitHub Docs · 1](https://docs.github.com/en/webhooks/about-webhooks)　·　[GitHub Docs · 2](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks)

[← WebSocket](websocket.md)　·　[专题目录](README.md)　·　[RPC →](rpc.md)
