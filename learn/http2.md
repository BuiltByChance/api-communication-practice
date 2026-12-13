# HTTP/2 如何让小标题先到，不等慢封面

[专题首页](../README.md)　·　[从头学](README.md)　·　[配套实作](../practice/03-rpc/README.md)　·　[独立练习](../practice/03-rpc/README.md#try-w0607)

**第一次读代码**　[基础课](basics/README.md)　·　[术语和符号](basics/symbols.md)　·　[函数、参数、返回值、箭头与回调](basics/functions.md)　·　[对象、数组、循环、解构、map 与展开](basics/js-data.md)　·　[Promise、then、await 和错误处理](basics/async.md)

**需要时回看**　[HTTP](https://github.com/BuiltByChance/web-protocols-review/blob/main/learn/http.md)　·　[RPC](rpc.md)

同一页要一本书的标题和封面。浏览器先要封面，服务器准备图片需要 160 毫秒。后要的标题只需 5 毫秒。有没有办法共用一条连接，还能先拿到准备好的标题？先认识 HTTP/2 的三个单位。

| 术语 | 在这次例子中是什么 |
| --- | --- |
| 连接 connection | 客户端与服务端之间建立的一条通信通道，HTTP/2 通常运行在 TCP 上 |
| 流 stream | 连接内有自己编号的一系列帧。本例一个请求及其响应使用一条流 |
| 帧 frame | HTTP/2 在连接上传递的一小个有边界的协议单元。例如 HEADERS 带头信息，DATA 带正文数据 |

## 先按编号追踪，别看发送顺序猜归属

```text
时刻靠前    客户端发出  流 1  请求封面
            客户端发出  流 3  请求标题
            服务端返回  流 3  标题数据，结束
时刻靠后    服务端返回  流 1  封面数据，结束
```

这里假设客户端发起的前两条普通流使用 1 和 3。帧带有流标识，接收端按标识把属于各流的内容组织起来。多条流可以在一条连接上交错推进，称为**多路复用**。两条流不必按请求发出的次序结束。方法、路径、状态码这些 HTTP 语义仍然存在。

## 运行一个不会下载图片的对照

在 `practice/03-rpc` 用 Node.js 24 执行 `node http2.mjs`。这里只用 Node 自带模块，与 Python 的 gRPC 演示互相独立。程序在回环地址建立一条明文实验连接，用短字符串代表标题与封面，避免网络速度掩盖观察结果。

```text
stream 3 /title
stream 1 /cover
sessions 1
```

先看最后一行，服务端只观察到一个会话。再看前两行，每个响应有不同的流编号，短延迟的 title 先结束。打开源文件，先找下面两行。

```js
const s = client.request({':path': path, ':method': 'GET'});
s.end();
```

`client.request(...)` 在已经创建的会话上发起一个请求，返回这条流的对象。`':path'` 和 `':method'` 是字符串键，开头的冒号属于 HTTP/2 伪头字段的名字，用来传递路径与方法。引号外面的冒号是 JavaScript 分隔键和值的符号。`s.end()` 表示本次请求不再发送正文，响应还可以陆续到达。

在稍后的位置，`for await (const buf of s)` 逐块读取返回的字节，`text += buf` 在本例把 ASCII 路径片段接成长字符串。`Promise.all([get('/cover'), get('/title')])` 让两个请求都开始，再等待它们都结束。finished 数组在各自实际完成时加入路径，便于观察先后。

## 只改一个数字

在练习副本里找到 `path==='/cover'?160:5`。问号前是条件，成立用 160 毫秒，否则用 5 毫秒。把它改成 `path==='/cover'?5:160`。再跑一次，通常变成封面先结束，末尾按旧顺序编写的断言也将失败。把对应预期改成新的顺序再试，sessions 仍应为 1。

多路复用不会让所有请求都变快。服务器仍可能一次只处理一个任务。TCP 负责按序交付字节，网络丢包也可能拖住同一连接上的多条流。这个实验说明的是两条流能独立结束，并未给出 HTTP/2 在你的网站上能加速多少。

<details>
<summary>迁移题　如果把两个 get 改成先 await 封面，结束后再 await 标题，会怎样？</summary>

第二个请求要等第一个结束才发出。即使连接支持多路复用，调用代码也没有让两条流同时在途。比较性能时要确认请求实际何时发出、是否用了同一连接、每个响应何时结束。

</details>

[Node.js HTTP/2 会话与流](https://nodejs.org/api/http2.html)

## 换个情况，自己判断

同一条 HTTP/2 连接中，一个请求的封面生成很慢，另一个请求的书名已准备好。协议允许先收到书名吗？

- **A**　允许，连接中可以交替发送来自不同流的数据帧
- **B**　允许，所以任何一个 TCP 包丢失都只影响一个流
- **C**　不允许，所有响应必须和请求完成严格同序

<details>
<summary>选好了，再看每种说法的理由</summary>

**选 A。** 相互独立的流可以交错发送。实际先后仍受服务器、调度与网络状况影响。

**如果你选了 B**　多个流仍会共享下层 TCP 连接，丢失字节也可能拖慢其他流。

**如果你选了 C**　把整个连接当成只能按顺序返回的一条队伍，忽略了流标识。

</details>

---

**继续动手**　[从一个字段编号到一次有截止时间的远程调用](../practice/03-rpc/README.md)　·　[独立完成一道变式](../practice/03-rpc/README.md#try-w0607)

**原始资料**　[RFC 9113 §5](https://www.rfc-editor.org/rfc/rfc9113.html#section-5)

[← .proto 文件](proto-file.md)　·　[专题目录](README.md)　·　[gRPC →](grpc.md)
