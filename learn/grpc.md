# gRPC 怎样把 .proto 变成能查书、订阅库存的服务

[专题首页](../README.md)　·　[从头学](README.md)　·　[配套实作](../practice/03-rpc/README.md)　·　[独立练习](../practice/03-rpc/README.md#try-w0606)

**第一次读代码**　[基础课](basics/README.md)　·　[术语和符号](basics/symbols.md)　·　[Python 变量、缩进、列表、字典和循环](basics/python.md)　·　[Python 函数、导入、多个返回值和异常](basics/python-call.md)

**需要时回看**　[RPC](rpc.md)　·　[.proto 文件](proto-file.md)　·　[HTTP/2](http2.md)

有了消息格式和远程方法的说明，还需要一段程序在一端等待调用，另一端负责发出请求，还要能报告没找到、超时和结束。gRPC 提供了这套远程调用框架。我们只用本机的两个角色，先走一次查书，再走一次连续接收库存。

## 先把完整实验跑起来

在 `practice/03-rpc`，按 .proto 讲解和实作的命令创建 Python 虚拟环境、安装 requirements.txt 并生成两个 Python 文件。Windows 在该目录执行 `.\.venv\Scripts\python demo.py`。macOS 或 Linux 执行 `.venv/bin/python demo.py`。程序会启动本机服务、发出调用，结束时自动关闭。

```text
wire 0a0230311203576562
found Web 0
stream [0, 2, 1]
NOT_FOUND
DEADLINE_EXCEEDED
```

第一行确认编码，第二行一次请求只返回一本书，第三行一次请求收到三个状态，最后两行是实验预期的错误。不要急着从文件第一行硬背。先画出生成的代码负责哪段，业务程序又负责哪段。

```text
Lookup 对象 → CatalogStub.Get → 通道 → Catalog.Get
Book 对象   ← 反序列化结果     ← 通道 ← 返回消息
```

## 服务端先实现约定

打开 demo.py 找这几行。只看普通编号分支时，核心相当于下面的代码。

```python
class Catalog(rpc.CatalogServicer):
    def Get(self, request, context):
        if request.id != "01":
            context.abort(grpc.StatusCode.NOT_FOUND, "book missing")
        return msg.Book(id=request.id, title="Web", available=0)
```

class 定义一类对象，括号内是它继承的基类。rpc 是生成模块 books_pb2_grpc 的别名。基类约定有哪些方法可由框架调用，我们填写具体业务。def 定义一个方法，首个参数 self 代表当前服务对象，request 是已还原的 Lookup 消息，context 是这一次调用的上下文，能报告状态、判断调用是否仍在进行。

`request.id != "01"` 表示编号不相等。abort 结束本次请求并给调用者一个明确的状态。命中时用 msg.Book 构造返回对象，框架负责后续传输。真实文件多了一个专门模拟慢请求的编号 slow。

## 谁把类和端口接起来

程序用 `grpc.server(pool)` 创建服务对象。pool 是预先安排的一组工作线程，让请求有地方执行。`rpc.add_CatalogServicer_to_server(Catalog(), service)` 注册我们刚写的实现。随后在回环地址上请求一个由系统分配的可用端口，`service.start()` 开始受理请求。

`insecure` 这类名字表明演示没有配置传输认证和加密，只在自己的本机练习。跨网络的真实服务要配置适当的传输安全、身份验证和访问控制。

## 客户端读一份或读多份

```python
stub = rpc.CatalogStub(ch)
req = msg.Lookup(id="01")
result = stub.Get(req, timeout=2)
history = [b.available for b in stub.Watch(req, timeout=2)]
```

这四行处在建立通道 ch 之后。`Get` 是一元调用，一份请求得到一份响应。result.available 等于 0，HasField 还可以确认服务确实提供了这个值。

`Watch` 是服务端流式调用。最后一行从中间的 for 开始读，每收到一份 Book 暂时叫它 b，取出 b.available，把各次结果放进列表。服务端那句 `yield msg.Book(...)` 每次交付一个值，随后还可以继续产生下一项。它按 0、2、1 发送三次，所以 history 是 `[0, 2, 1]`。长时间运行的订阅通常要边到边处理，不能无限积累到一个列表里等它结束。

还有客户端连续发多个请求、最后只收一个结果的客户端流，以及两个方向都可以流式发送的双向流。看 .proto 中 stream 出现在哪个方向就能先判断交互形式。

## 为什么 0.04 秒会失败

```python
expect_error(lambda: stub.Get(msg.Lookup(id="slow"), timeout=0.04),
             grpc.StatusCode.DEADLINE_EXCEEDED)
```

lambda 后面没有参数，冒号后是被调用时才执行的表达式。把这段动作作为函数交给 expect_error，后者才能在自己设置的异常检查范围里执行它。0.04 秒是 40 毫秒。服务端对 slow 等待约 250 毫秒，超过客户端给的时间预算。客户端因此观察到截止时间超出。改成 2 秒，这次服务通常能返回，原先期待出错的断言就会失败。

截止时间限制这一方愿意等多久。服务端用 context 检查取消、停止无用工作仍然重要。若请求涉及写入，不能仅凭超时就假定没有生效。

<details>
<summary>独立修改　把库存流改成 0、2、1、5，再验证最后一次为 5，需要改哪几处？</summary>

修改服务端 Watch 遍历的序列和客户端对完整列表的预期。可另加 `assert history[-1] == 5`，负数下标 −1 取最后一项。消息类型和方法签名都没变，无需为这个逻辑调整协议文件。若要把库存从整数改成含仓库信息的结构，就要先考虑协议兼容性。

</details>

[gRPC 截止时间](https://grpc.io/docs/guides/deadlines/)　·　[Python 快速入门](https://grpc.io/docs/languages/python/quickstart/)

## 换个情况，自己判断

客户端只发一次书号，希望随后持续收到该书库存变化的多条结果。gRPC 的哪个接口形状符合？

- **A**　输入单个请求，返回 stream Stock
- **B**　普通请求返回一个 Stock 就能自动再发许多条
- **C**　输入 stream Request，只回一个 Stock

<details>
<summary>选好了，再看每种说法的理由</summary>

**选 A。** 响应端带 stream 表示服务可以先后发送多条结果，适合这里的一次订阅。

**如果你选了 B**　一元调用只有一次响应。要持续观察就要选择正确的流式接口或另行请求。

**如果你选了 C**　这是多次输入合成一次答复，方向和题目的需求相反。

</details>

---

**继续动手**　[从一个字段编号到一次有截止时间的远程调用](../practice/03-rpc/README.md)　·　[独立完成一道变式](../practice/03-rpc/README.md#try-w0606)

**原始资料**　[grpc.io · 1](https://grpc.io/docs/what-is-grpc/core-concepts/)　·　[grpc.io · 2](https://grpc.io/docs/what-is-grpc/introduction/)

[← HTTP/2](http2.md)　·　[专题目录](README.md)
