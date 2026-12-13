# RPC 如何把一次函数调用送到另一台机器

[专题首页](../README.md)　·　[从头学](README.md)　·　[配套实作](../practice/03-rpc/README.md)　·　[独立练习](../practice/03-rpc/README.md#try-w0605)

**第一次读代码**　[基础课](basics/README.md)　·　[术语和符号](basics/symbols.md)　·　[Python 变量、缩进、列表、字典和循环](basics/python.md)　·　[Python 函数、导入、多个返回值和异常](basics/python-call.md)

**需要时回看**　[C/S 架构](https://github.com/BuiltByChance/browser-dom-practice/blob/main/learn/client-server.md)　·　[API](https://github.com/BuiltByChance/web-protocols-review/blob/main/learn/api.md)

网页程序需要按书号查书。最初，数据和函数都在一个 Python 程序中。后来书目由独立的目录服务管理，调用方仍希望写成「给你书号，请返回一本书」。RPC 是 Remote Procedure Call 的缩写，即远程过程调用。它让程序用调用一个操作的形式，请另一个进程执行工作并返回结果。

## 先看一回普通函数调用

新建 `local_book.py`，保存以下代码，在同目录终端运行 `python local_book.py`。

```python
def get_book(book_id):
    if book_id == "01":
        return {"title": "Web", "available": 0}
    raise LookupError("没有这本书")

book = get_book("01")
print(book["title"], book["available"])
```

def 定义函数。`book_id` 是参数，收到用引号包起来的文字 01。两个等号比较是否相同。命中第一条分支，return 交回一个字典。调用者用方括号按名字取出 Web 和 0。最后的零表示确实有这本书，当前无法借。若改用错误编号，raise 报告没有这本书。先记住这个区别。

## 如果函数在另一个进程里

进程是一个正在运行、拥有自己内存空间的程序实例。调用者不能直接把自己内存中的 Python 字典交到另一个进程手里。约定双方都认识的数据表示后，发生的事情大致如下。

```text
调用者          客户端代理              服务端接收代码         业务函数
给书号 01   →   把请求转为字节    →     还原请求         →    查书
取得书目    ←   把字节还原成结果   ←     把回答转为字节   ←    返回 Web、0
```

客户端本地负责代为发送的对象常叫桩或 stub。把有结构的值变成可传送字节叫序列化，反过来叫反序列化。服务端还要知道消息对应哪个操作。双方必须约定方法名、请求类型、响应类型和错误。如果它们同在一台电脑，也可以经过这层通信。

## 看一条真实的远程调用

下面三行应在配套 demo.py 已建立通道 ch 后阅读，不能单独放进空文件。

```python
stub = rpc.CatalogStub(ch)
req = msg.Lookup(id="01")
result = stub.Get(req, timeout=2)
```

第一行用已建立的通道创建调用代理。第二行创建符合双方约定的请求对象，id 是字段名。第三行的点号选中 Get 方法，圆括号交入请求和超时时间。gRPC 的 Python 接口里 timeout=2 表示最多给这次调用约两秒预算。成功时 result 是一个消息对象，按 `result.title` 读字段，和前面的字典写法不同。

## 远程调用比本地多了什么

| 现象 | 客户端能确定什么 |
| --- | --- |
| 返回 Web、0 | 查询成功，库存为零 |
| NOT_FOUND | 取得服务报告的未找到结果 |
| DEADLINE_EXCEEDED | 在给定预算内没有得到成功结果 |
| 连接中断 | 本次通信没有正常结束，需要进一步确认服务状态 |

假如远程方法是扣库存，服务可能已经做完，只有回答没及时返回。超时不能证明没扣。读取通常可以按策略重试，写入之前要明确请求如何去重、怎样查询上次处理结果。还要避免在循环中为一百本书顺序做一百次远程往返，能批量查时应考虑批量接口。

<details>
<summary>独立题　目录服务超时时，页面能把「找不到书」当作默认信息吗？</summary>

不能。一次超时只说明暂时没有可靠回答。可以显示「书目暂时不可用」，或展示注明更新时间的历史副本。只有明确的不存在结果才适合显示书目不存在。

</details>

## 换个情况，自己判断

把本地扣款函数换成一次远程调用。调用端等待超时，但远端可能已提交记录。哪件事开始变得必要？

- **A**　结果未知，按业务标识核对
- **B**　把超时都当成本地函数抛错且完全没执行
- **C**　把函数名写得更短

<details>
<summary>选好了，再看每种说法的理由</summary>

**选 A。** 隔着网络，答复丢失与操作未执行可能给调用方相同的现象。

**如果你选了 B**　等待截止只能约束调用方，不会自动把远端已经提交的结果撤回。

**如果你选了 C**　名字长短不解决两台机器关于操作结果的信息差。

</details>

---

**继续动手**　[从一个字段编号到一次有截止时间的远程调用](../practice/03-rpc/README.md)　·　[独立完成一道变式](../practice/03-rpc/README.md#try-w0605)

**原始资料**　[grpc.io](https://grpc.io/docs/what-is-grpc/core-concepts/)　·　[RFC 5531](https://www.rfc-editor.org/rfc/rfc5531.html)

[← Webhook](webhook.md)　·　[专题目录](README.md)　·　[Protobuf →](protobuf.md)
