# .proto 文件从第一行写到生成可导入的代码

[专题首页](../README.md)　·　[从头学](README.md)　·　[配套实作](../practice/03-rpc/README.md)　·　[独立练习](../practice/03-rpc/README.md#try-w0609)

**第一次读代码**　[基础课](basics/README.md)　·　[术语和符号](basics/symbols.md)　·　[从本机地址到 HTTP 请求与 JSON 响应](basics/network.md)　·　[打开终端、进入目录、读命令、停止服务](basics/terminal.md)

**需要时回看**　[Protobuf](protobuf.md)

两个程序要合作查书。客户端用 Python，服务端以后可能换成另一门语言。各写一份「我认为对方会给哪些字段」容易对不上。可以共同维护一个 .proto 文本文件，写清两边都要遵守的消息结构和操作，再让工具为目标语言生成对应代码。

## 新建文件，先分清三层

下面是配套 `practice/03-rpc/books.proto` 的定义，调整了排版方便阅读。你可以先读再打开原件对照。

```proto
syntax = "proto3";
package books.v1;

message Lookup {
  string id = 1;
}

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

**文件在用哪种语法。** syntax 选择 proto3。package 给这组定义安排一个名称空间 books.v1，可以看作在一批不同服务中给这个版本一条完整标识。点号是名称的分隔。分号结束一条声明，花括号包住同一组定义。

**一次传递哪些数据。** Lookup 消息只带 id。Book 有两个字符串属性。uint32 是不带负号的 32 位整数，可以表达 0 到 4294967295。optional 允许识别该字段有没有明确设置。`= 4` 是字段号，写成这样不会让库存初始为 4。两个消息内部都能使用编号 1，因为编号只在各自的消息里区分字段。

**可以请求什么操作。** service 定义一组操作。rpc 后面的 Get 和 Watch 是方法名。第一对圆括号写请求类型，returns 后的圆括号写响应类型。Get 表达发送一份 Lookup 得到一份 Book。Watch 同样只送一份 Lookup，但返回方向标了 stream，表示服务可以按照顺序陆续送回多份 Book。

## 从定义到 Python 文件

用 Python 3.11 至 3.13，在 `practice/03-rpc` 目录打开 PowerShell。执行以下命令。macOS 或 Linux 用对应环境路径 `.venv/bin/python` 代替下列项目内解释器路径。

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m grpc_tools.protoc -I. --python_out=. --grpc_python_out=. books.proto
```

前两行依次给本项目创建环境、安装指定依赖。第三行里 `-m` 让 Python 运行一个模块。grpc_tools.protoc 是编译定义的工具。`-I.` 表示从当前目录寻找导入文件，其中是大写字母 I 和一个点。两个 out 参数指定输出到当前目录，最后的 books.proto 是要读的源文件。

| 新出现的文件 | 能在程序里找到什么 |
| --- | --- |
| books_pb2.py | Lookup、Book 消息，以及编码解码能力 |
| books_pb2_grpc.py | 客户端调用代理、服务端实现要继承的基类和注册函数 |

生成代码不会替你决定书是否存在，真正的业务逻辑在 demo.py。要改变字段就回到协议文件修改，再生成。直接改生成文件，下次运行工具会丢掉改动。

## 长期维护时做一次安全扩展

在练习副本的 Book 里加入 `optional string author = 5;` 并重新生成。沿用原来的示例运行，旧写法没有填 author，仍应能构造对象。若要移除某字段，先评估旧客户端，再为删除的编号和必要的名字保留位置。不要把新属性改用 3，本例已经把它列为 reserved。

<details>
<summary>独立题　把 Watch 改成客户连续上传多个编号，最后服务只回一个 Book，stream 应该放在哪里？</summary>

语法形状是 `rpc Pick (stream Lookup) returns (Book);`，stream 在请求方向。定义只表达消息数量，究竟是选最后一本、库存最高的一本，还是按别的规则挑，需要另外写清并实现。为保持已有调用兼容，示例用新的方法名。

</details>

[proto3 语言指南](https://protobuf.dev/programming-guides/proto3/)　·　[Python 的协议代码生成](https://grpc.io/docs/languages/python/quickstart/)

## 换个情况，自己判断

一份 .proto 定义中，旧字段 price = 3 已经弃用。团队准备用编号 3 表示完全不同的评分。更稳妥的做法是什么？

- **A**　只换字段名字，继续用 3
- **B**　保留旧编号不用，给评分新的编号
- **C**　每次发布按字段新顺序把所有编号重排

<details>
<summary>选好了，再看每种说法的理由</summary>

**选 B。** 历史消息仍可能存在。保留编号能避免把旧值当成另一层含义并防止再次误用。

**如果你选了 A**　二进制解码首先看编号，名字改了也可能把两种值混在一起。

**如果你选了 C**　编号本身就是通信约定的一部分，重排会破坏已有消息的解释。

</details>

---

**继续动手**　[从一个字段编号到一次有截止时间的远程调用](../practice/03-rpc/README.md)　·　[独立完成一道变式](../practice/03-rpc/README.md#try-w0609)

**原始资料**　[protobuf.dev](https://protobuf.dev/programming-guides/proto3/#reserved-field-numbers)

[← Protobuf](protobuf.md)　·　[专题目录](README.md)　·　[HTTP/2 →](http2.md)
