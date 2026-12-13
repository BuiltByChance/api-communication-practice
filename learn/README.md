# 查询、推送与远程调用 · 从头学

[专题首页](../README.md)　·　[从保存文件开始](basics/README.md)　·　[查语法](basics/symbols.md)　·　[逐步看](walk.md)　·　[按词找练习](../practice/index.md)　·　[闭卷自测](../practice/quiz.md)

先只取书名，再试着让变化自动送到另一端。每次记下是谁先发起、传的是什么、断开后要怎样恢复。

## 先完成一件小事　让网页收到下一条消息

[从本机地址到 HTTP 请求与 JSON 响应](basics/network.md) → [Promise、then、await 和错误处理](basics/async.md) → [实时通信](real-time.md) → [WebSocket](websocket.md)

先分清请求与持续连接，再让两个页面交换一条更新，试一次断开后的恢复。

## 逐篇学习

第一次读代码，先按 [基础课目录](basics/README.md) 选择要补的写法。每篇开头给出本篇会用到的基础。遇到长程序先跟一组明确输入，看执行到哪一行时结果发生变化。每篇结尾有一道情境题，先选答案，再展开三种说法的理由，最后独立修改配套程序。

| 顺序 | 这篇解决什么问题 | 动手 |
| ---: | --- | --- |
| 01 | [GraphQL 从想看哪两列开始，写出能查书、借书的程序](graphql.md) | [实作 01](../practice/01-graphql/README.md#learn-w0601) · [自己试](../practice/01-graphql/README.md#try-w0601) |
| 02 | [实时通信应该隔多久查一次，什么情况值得保留长连接](real-time.md) | [实作 02](../practice/02-events/README.md#learn-w0602) · [自己试](../practice/02-events/README.md#try-w0602) |
| 03 | [WebSocket 怎样让打开的网页持续收到服务端消息](websocket.md) | [实作 02](../practice/02-events/README.md#learn-w0603) · [自己试](../practice/02-events/README.md#try-w0603) |
| 04 | [Webhook 如何让两个服务在有人还书时自动交接](webhook.md) | [实作 02](../practice/02-events/README.md#learn-w0604) · [自己试](../practice/02-events/README.md#try-w0604) |
| 05 | [RPC 如何把一次函数调用送到另一台机器](rpc.md) | [实作 03](../practice/03-rpc/README.md#learn-w0605) · [自己试](../practice/03-rpc/README.md#try-w0605) |
| 06 | [Protobuf 怎样让一条书目只用九个字节表达](protobuf.md) | [实作 03](../practice/03-rpc/README.md#learn-w0608) · [自己试](../practice/03-rpc/README.md#try-w0608) |
| 07 | [.proto 文件从第一行写到生成可导入的代码](proto-file.md) | [实作 03](../practice/03-rpc/README.md#learn-w0609) · [自己试](../practice/03-rpc/README.md#try-w0609) |
| 08 | [HTTP/2 如何让小标题先到，不等慢封面](http2.md) | [实作 03](../practice/03-rpc/README.md#learn-w0607) · [自己试](../practice/03-rpc/README.md#try-w0607) |
| 09 | [gRPC 怎样把 .proto 变成能查书、订阅库存的服务](grpc.md) | [实作 03](../practice/03-rpc/README.md#learn-w0606) · [自己试](../practice/03-rpc/README.md#try-w0606) |

---

[专题首页](../README.md)　·　[从保存文件开始](basics/README.md)　·　[查语法](basics/symbols.md)　·　[逐步看](walk.md)　·　[按词找练习](../practice/index.md)　·　[闭卷自测](../practice/quiz.md)
