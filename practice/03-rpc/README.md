# 03　从一个字段编号到一次有截止时间的远程调用

[← 上一章](../02-events/README.md)　·　[专题首页](../../README.md)　·　[按词找练习](../index.md)　·　[本章自测](../quiz.md#quiz-03)

**验收目标**　定义服务、生成调用代码、执行一元与流式调用，解释资源缺失和截止超时为什么要分开处理。

**实测**　Python gRPC 1.86、本地生成的消息类与桩，另用 Node.js 24 验证 HTTP/2 并发流

## 写一份可演进的协议

<a id="learn-w0608"></a><a id="learn-w0609"></a>

<details>
<summary>先修回顾与原始资料 · Protobuf / .proto 文件</summary>

**Protobuf（Protocol Buffers）**　跨语言结构化数据序列化机制。消息按字段编号与线类型编码，收发双方根据模式解释字段，常配合生成代码使用。

[protobuf.dev · 1](https://protobuf.dev/overview/)　·　[protobuf.dev · 2](https://protobuf.dev/programming-guides/proto3/#updating)

**.proto 文件**　定义消息、字段编号、类型、枚举与服务签名的源文件。编译器和插件可从同一份契约生成不同语言的消息类型及调用代码。

[protobuf.dev](https://protobuf.dev/programming-guides/proto3/#reserved-field-numbers)

</details>

用 Python 3.11 至 3.13，在本章目录创建环境，所有生成文件都留在当前目录。Windows PowerShell 运行下列命令，其他平台把 `.\.venv\Scripts\python` 改为 `.venv/bin/python`，首行视环境使用 python3。

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m grpc_tools.protoc -I. --python_out=. --grpc_python_out=. books.proto
.\.venv\Scripts\python demo.py
```

**[books.proto](books.proto)**

```protobuf
syntax = "proto3";
package books.v1;
message Lookup { string id = 1; }
message Book {
  string id = 1;
  string title = 2;
  reserved 3;
  optional uint32 available = 4;
}
service Catalog {
  rpc Get (Lookup) returns (Book);
  rpc Watch (Lookup) returns (stream Book);
}
```

先读消息，再读服务。Lookup 只带书号，Book 有书号、标题和可缺省库存。`optional` 使得「没有提供」与「明确为零」可区分。3 是预留编号，不能拿来定义新字段。`Get` 一问一答，Watch 是一次请求产生一串响应。包名参与完整服务名，擅自更名会改变服务路径。

`-I.` 指定导入搜索目录。`books_pb2.py` 提供消息和序列化，`books_pb2_grpc.py` 提供客户端桩、服务端基类与注册函数。不要手改生成文件。找不到模块时检查命令执行目录、两个输出选项和运行程序的 Python 是否来自同一环境。

首个消息只包含 `id="01"` 和 `title="Web"`，程序打印 `0a0230311203576562`。按字节分成 `0a 02 30 31` 与 `12 03 57 65 62`。首字节由字段号左移三位再结合线类型得到，两个字段都为长度限定类型。长度后跟 UTF-8 字节。字段名不随正文发送，因此读者需要匹配的协议。不要把某种序列化顺序当作跨语言的业务标识。

## 注册服务与调用桩

<a id="learn-w0605"></a><a id="learn-w0606"></a>

<details>
<summary>先修回顾与原始资料 · RPC / gRPC</summary>

**RPC（Remote Procedure Call）**　客户端通过本地代理封装参数，将调用送到另一进程执行，再解码结果。接口看起来像函数，实际跨越了进程或网络边界。

[grpc.io](https://grpc.io/docs/what-is-grpc/core-concepts/)　·　[RFC 5531](https://www.rfc-editor.org/rfc/rfc5531.html)

**gRPC**　基于服务定义生成客户端桩和服务端接口，常以 HTTP/2 传输 Protobuf 消息。支持一元、服务端流、客户端流和双向流调用。

[grpc.io · 1](https://grpc.io/docs/what-is-grpc/core-concepts/)　·　[grpc.io · 2](https://grpc.io/docs/what-is-grpc/introduction/)

</details>

**[demo.py](demo.py)**

```python
from concurrent.futures import ThreadPoolExecutor
from time import sleep
import grpc
import books_pb2 as msg
import books_pb2_grpc as rpc

class Catalog(rpc.CatalogServicer):
    def Get(self,request,context):
        if request.id=='slow':
            sleep(.25)
        if request.id not in {'01','slow'}:
            context.abort(grpc.StatusCode.NOT_FOUND,'book missing')
        return msg.Book(id=request.id,title='Web',available=0)

    def Watch(self,request,context):
        current=self.Get(request,context)
        for left in (0,2,1):
            if not context.is_active():return
            yield msg.Book(id=current.id,title=current.title,available=left)

def expect_error(call,code):
    try:call()
    except grpc.RpcError as ex:
        assert ex.code()==code
        print(ex.code().name)
    else:raise AssertionError('error expected')

if __name__=='__main__':
    minimal=msg.Book(id='01',title='Web')
    print('wire',minimal.SerializeToString().hex())
    assert not minimal.HasField('available')
    minimal.available=0
    assert msg.Book.FromString(minimal.SerializeToString()).HasField('available')
    with ThreadPoolExecutor(max_workers=3) as pool:
        service=grpc.server(pool)
        rpc.add_CatalogServicer_to_server(Catalog(),service)
        port=service.add_insecure_port('127.0.0.1:0')
        service.start()
        try:
            with grpc.insecure_channel('127.0.0.1:'+str(port)) as ch:
                grpc.channel_ready_future(ch).result(timeout=6)
                stub=rpc.CatalogStub(ch)
                req=msg.Lookup(id='01')
                result=stub.Get(req,timeout=2)
                print('found',result.title,result.available)
                assert result.available==0 and result.HasField('available')
                history=[b.available for b in stub.Watch(req,timeout=2)]
                assert history==[0,2,1]
                print('stream',history)
                expect_error(lambda:stub.Get(msg.Lookup(id='gone'),timeout=2),grpc.StatusCode.NOT_FOUND)
                expect_error(lambda:stub.Get(msg.Lookup(id='slow'),timeout=.04),grpc.StatusCode.DEADLINE_EXCEEDED)
        finally:
            service.stop(0).wait()
```

虽然客户端和服务端写在同一文件，请求真实经过回环端口。生成桩把参数序列化，发到相应方法，服务端解码后调用实现，再编码返回。服务仅用于本地教学，跨机器需要 TLS、认证与访问控制。

- `found Web 0` 表示一次调用得到一条消息。用 `HasField` 判断数据存在，直接用布尔条件会把零当作缺失。
- `stream [0, 2, 1]` 来自一次请求。服务端 yield 三次，客户端按序迭代。同一条流的顺序保证不代表不同请求之间也有总顺序。客户端流可以汇集多份输入，双向流允许两边独立推进。
- `NOT_FOUND` 是业务条件，重发同一书号通常无用。`DEADLINE_EXCEEDED` 是客户端在约定时限内没有拿到成功结果。示例特意让 slow 需约 250 毫秒，客户端只等 40 毫秒。调用超时不意味着对端没有执行，写入重试需要幂等设计。长任务要主动检查取消并停止无用工作。

## 单独看 HTTP/2 的流

<a id="learn-w0607"></a>

<details>
<summary>先修回顾与原始资料 · HTTP/2</summary>

**HTTP/2**　将 HTTP 消息编码为帧，通过流标识在同一连接上交错传输多组请求和响应，使用头部压缩，并在连接和流层面实施流控。

[RFC 9113 §5](https://www.rfc-editor.org/rfc/rfc9113.html#section-5)

</details>

在 Node.js 24 中运行 `node http2.mjs`。这里用本机明文 HTTP/2，便于只研究流与会话。实际对外服务应使用支持 TLS 与协议协商的入口。

**[http2.mjs](http2.mjs)**

```js
import {createServer,connect} from 'node:http2';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const server=createServer();
let sessions=0;
server.on('session',()=>sessions++);
server.on('stream',(s,h)=>{
  const path=h[':path'];
  setTimeout(()=>{
    if(!s.destroyed){
      s.respond({':status':200});
      s.end(path);
    }
  },path==='/cover'?160:5);
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const client=connect('http://127.0.0.1:'+server.address().port);
const finished=[];
async function get(path){
  const s=client.request({':path':path,':method':'GET'});
  s.end();
  let text='';
  for await(const buf of s)text+=buf;
  finished.push(text);
  console.log('stream',s.id,text);
}
try {
  await Promise.all([get('/cover'),get('/title')]);
  console.log('sessions',sessions);
  assert.equal(sessions,1);
  assert.deepEqual(finished,['/title','/cover']);
} finally {
  client.close();
  server.close();
}
```

只创建一个会话，先请求 /cover，再请求 /title。服务端分别延迟 160 与 5 毫秒。正常输出先 stream 3 /title，再 stream 1 /cover，sessions 为 1。同一连接用流 ID 区分响应，帧可以交错传输。一个流先提交，不必先完成。HTTP/2 还有头部压缩和流控；使用 TCP 时，底层丢包仍可能拖累多条流。gRPC 在常见原生传输中还规定自己的消息边界和调用状态，不能用普通 JSON GET 替代生成桩。

## 兼容性实验

给 Book 增加可选字符串作者。让新程序读取上面的旧字节，验证作者缺失。再返回一个有作者的新对象。在不改变字段编号的前提下改字段名，说明还需要测试哪些调用方。

<details>
<summary>核对</summary>

在 Book 中加 `optional string author = 5;`，重新运行生成命令。在同一虚拟环境里创建 `old = msg.Book.FromString(bytes.fromhex('0a0230311203576562'))`，应满足 `not old.HasField('author')`。在 Get 返回值中补 `author='Lin'`，再断言客户端取得这个字符串。字段名改变即使没有破坏二进制编码，也可能影响生成的属性名、JSON 表示与依赖这些名字的工具。删除字段时保留旧编号及必要的名称。

</details>

参考 [Protobuf 编码](https://protobuf.dev/programming-guides/encoding/)、[Python 快速开始](https://grpc.io/docs/languages/python/quickstart/)、[服务与流](https://grpc.io/docs/languages/python/basics/)、[截止时间](https://grpc.io/docs/guides/deadlines/) 和 [HTTP/2 API](https://nodejs.org/api/http2.html)。

---

[← 上一章](../02-events/README.md)　·　[专题首页](../../README.md)　·　[按词找练习](../index.md)　·　[本章自测](../quiz.md#quiz-03)
