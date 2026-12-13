# 查询、推送与远程调用实战笔记

先只取书名，再试着让变化自动送到另一端。每次记下是谁先发起、传的是什么、断开后要怎样恢复。

**第一次学**　[从保存文件、运行命令开始](learn/basics/README.md)　·　[看懂术语和符号](learn/basics/symbols.md)　·　[逐步看](learn/walk.md)　·　[第 1 篇　GraphQL 从想看哪两列开始，写出能查书、借书的程序](learn/graphql.md)　·　[全部 9 篇讲解](learn/README.md)

**短路线**　[让网页收到下一条消息](learn/README.md)　先分清请求与持续连接，再让两个页面交换一条更新，试一次断开后的恢复。

同一本书有四种不同的交互。读者查书想挑选字段，在线页面要立即知道数量变化，合作方只在发生归还时通知，内部服务希望按明确类型调用。每章都能独立运行，数据限定为本机练习用。

**准备**　Node.js 24 与 npm，用于 GraphQL、WebSocket 和 HTTP/2。Python 3.11 至 3.13 用于 gRPC。首次安装依赖需要联网。

[下载源码与笔记 ZIP](https://github.com/BuiltByChance/api-communication-practice/archive/refs/heads/main.zip)　·　[首次运行指南](https://github.com/BuiltByChance/web-protocols-review/blob/main/GETTING_STARTED.md)　·　[按词查找](practice/index.md)　·　[闭卷自测](practice/quiz.md)　·　[离线阅读](https://github.com/BuiltByChance/api-communication-practice/raw/refs/heads/main/workshop.html)　·　[18 个专题总目录](https://github.com/BuiltByChance/web-protocols-review/blob/main/WORKSHOPS.md)

**3 章 · 9 个条目 · 9 道分项练习与对应解法 · 1 道改错挑战 · 1 项综合验收**

## 按技术从头看

先看讲解中的例子，做篇末情境题，对照三种说法的理由。再合上答案自己改一个条件，到配套实作对照源码。

**01　让客户端选择字段并处理部分成功**

[GraphQL](learn/graphql.md)

**02　把一次服务器回调推送到两个在线页面**

[实时通信](learn/real-time.md)　·　[WebSocket](learn/websocket.md)　·　[Webhook](learn/webhook.md)

**03　从一个字段编号到一次有截止时间的远程调用**

[RPC](learn/rpc.md)　·　[Protobuf](learn/protobuf.md)　·　[.proto 文件](learn/proto-file.md)　·　[HTTP/2](learn/http2.md)　·　[gRPC](learn/grpc.md)

## 第一次动手

从仓库下载 ZIP 并解压。准备 Node.js 24 与 npm，进入 [practice/01-graphql](practice/01-graphql/README.md)。

`npm install --ignore-scripts`，再执行 `npm test`

**通过条件**　检查正常、缺失、错误字段和部分成功。最后余量为零。

## 改错挑战

**[订阅刚刚显示有货，怎么又变回了售罄](practice/challenge/README.md)**　让同一书目的全量库存快照抵御重投和乱序，区分回调确认与页面更新。

在 `practice/challenge` 中先运行检查，观察失败再改代码。初始版本故意保留问题。Node.js 24。已验证初始实现触发失败，参考实现通过同一套 5 项检查。

## 把查询、在线通知、服务器回调和内部调用连起来

各章以对应的章节文件夹为工作目录。先预测结果，再运行示例。完成章末的改写任务后，用下方综合练习检验自己能否脱离原代码。

| 章节 | 完成时能验证什么 | 验证范围 |
| --- | --- | --- |
| [01　让客户端选择字段并处理部分成功](practice/01-graphql/README.md) | 写出类型、查询、变更与解析器，判断查询校验失败、资源不存在和字段执行失败的不同结果。 | 实测 |
| [02　把一次服务器回调推送到两个在线页面](practice/02-events/README.md) | 写一个 Webhook 接收端、一个 WebSocket 订阅页，区分身份核验、消息去重、版本顺序与断线恢复。 | 实测 |
| [03　从一个字段编号到一次有截止时间的远程调用](practice/03-rpc/README.md) | 定义服务、生成调用代码、执行一元与流式调用，解释资源缺失和截止超时为什么要分开处理。 | 实测 |

## 独立验收

设计一个「关注这本书」功能。至少画出一个请求、一次回调、一条持续连接和一次内部调用。让浏览器离线一分钟再上线，并安排合作方重复投递一次归还通知。

<details>
<summary>核对交互方向与失败处理</summary>

查询页可用 GraphQL 选择书名和订阅状态。合作方向 Webhook 送来归还事件，服务端先校验并持久化、按事件号去重，再调用库存服务。内部 gRPC 为读设置截止时间，为写另外规定幂等键。在线页面通过 WebSocket 收到新版本。重连后补读当前快照，若需要不可遗漏的通知历史，额外保存事件与已确认位置。判断依据是数据流向、时延和恢复语义，同一项目不一定需要使用全部协议。

</details>

## 怎样核对

每章开头注明实际验证的环境和边界。章内可展开概念回顾和原始资料。示例使用练习数据，真实系统还需根据版本、权限、容量与部署环境核对。

**离线复习**　解压后打开 `workshop.html`，点「入门 → 动手改代码」试运行简单的网页。可以在代码旁查语法、选择情境题答案并查看理由、在本机记录进度。首次装依赖和查阅外部资料可能需要网络。

## 接着练

[10　Node.js 服务与数据访问](https://github.com/BuiltByChance/node-web-practice)　·　[11　微服务、网关与反向代理](https://github.com/BuiltByChance/distributed-services-practice)

[跨专题总目录](https://github.com/BuiltByChance/web-protocols-review/blob/main/WORKSHOPS.md)　·　[双窗口综合项目](https://github.com/BuiltByChance/web-protocols-review/blob/main/practice/project/README.md)
