# Protobuf 怎样让一条书目只用九个字节表达

[专题首页](../README.md)　·　[从头学](README.md)　·　[配套实作](../practice/03-rpc/README.md)　·　[独立练习](../practice/03-rpc/README.md#try-w0608)

**第一次读代码**　[基础课](basics/README.md)　·　[术语和符号](basics/symbols.md)　·　[从本机地址到 HTTP 请求与 JSON 响应](basics/network.md)　·　[Python 变量、缩进、列表、字典和循环](basics/python.md)　·　[Python 函数、导入、多个返回值和异常](basics/python-call.md)

**需要时回看**　[JSON](https://github.com/BuiltByChance/browser-dom-practice/blob/main/learn/json.md)　·　[RPC](rpc.md)

要把书号 01、书名 Web 发给另一个程序，写成 JSON 可以直接看到字段名。也可以先约好「1 号字段是书号，2 号字段是书名」，每次传输时只带编号、怎样读值的信息以及具体的值。Protocol Buffers，简称 Protobuf，就是用于定义结构化消息并在程序间编码和解码的一套机制。

## 先知道一个字节看起来是什么

电脑以二进制位保存信息，每一位是 0 或 1。这里一个字节有 8 位，能表示 0 到 255。为了不写太多位，人们常把每四位写成一个十六进制数字，0 到 9 之后接 a、b、c、d、e、f，分别代表 10 到 15。因而每两个十六进制字符表示一个字节。`0a` 是十进制的 10，`12` 则是十进制的 18。

现在看 Book 消息的定义片段。

```proto
message Book {
  string id = 1;
  string title = 2;
  reserved 3;
  optional uint32 available = 4;
}
```

message 定义一类消息。string 是文字。id、title 是代码里使用的名字。等号后的 1、2 是字段的编号，表示怎样认出它们，和书号实际为 01 没有关系。reserved 把 3 保留起来，不允许再分配。最后的可用数量允许不填。

## 在纸上拆掉这九个字节

下面是本例 Python 库在只给 id 和 title 赋值时产生的一种编码。

```text
0a 02 30 31    12 03 57 65 62
```

每个字段先带一个标签。标签把字段编号和线类型组合到一起。线类型告诉读取者该按什么方式找到这个值的结束位置。字符串采用编号为 2 的长度限定类型，即先写字节长度，再写内容。对于这里的小编号，标签在一个字节内就能放下。

| 字节 | 怎样读出来 |
| --- | --- |
| `0a` | 字段号 1 × 8 加类型 2，等于 10，写成十六进制 0a |
| `02` | 后面这段文字有 2 个字节 |
| `30 31` | UTF-8 编码中的字符 0 和 1，拼成字符串 01 |
| `12` | 字段号 2 × 8 加类型 2，等于 18，写成十六进制 12 |
| `03` | 标题长 3 个字节 |
| `57 65 62` | 对应 W、e、b |

第一段 4 字节，第二段 5 字节，共 9 字节。上面的乘 8 是把编号挪到二进制高位，为低三位留出类型空间。更大的标签或长度可能用多个字节。整数也有其他编码规则，不能把这张表当成所有字段固定的字节布局。

## 亲手测一次「字数」与「字节数」

只要求 Python 3。把下段写入 `bytes_demo.py` 运行。

```python
for title in ["Web", "书", "小城"]:
    raw = title.encode("utf-8")
    print(title, len(title), len(raw), raw.hex())
```

for 循环从列表依次取一个字符串。encode 把文字按 UTF-8 编成字节，len 分别取得这里的字符数和字节数，hex 返回十六进制文本。Web 的两个数都是 3，书是 1 和 3，小城是 2 和 6。所以把标题换成「书」，标题内容变了，长度字节仍可能为 03。

## 用真实消息类验证往返

在 `practice/03-rpc` 按实作先运行协议代码生成命令，确保目录里有 books_pb2.py。用同一个 Python 虚拟环境执行下段脚本。

```python
import books_pb2 as msg
book = msg.Book(id="01", title="Web")
raw = book.SerializeToString()
print(len(raw), raw.hex())
restored = msg.Book.FromString(raw)
print(restored.id, restored.title, restored.HasField("available"))
book.available = 0
print(book.HasField("available"), book.SerializeToString().hex())
```

as msg 给较长的模块名取了一个简短的局部名字。Book 创建消息对象。SerializeToString 返回字节，FromString 依照同一份消息说明还原对象。第一次 available 没填，检查结果 False。后来明确写入 0，检查结果 True。最后会多出 `20 00`，前一个字节是字段 4 与整数线类型 0 组合的标签，后一个表示整数零。实作因此能分清「未知」与「确实借完」。

<details>
<summary>迁移题　如果发送端把字段 title 改叫 name，但仍保留编号 2 和 string 类型，接收端可能读到什么？</summary>

对这种二进制消息，旧程序仍能按编号 2 把内容读到它所认识的 title。程序源码的属性名和 ProtoJSON 等依赖字段名的接口可能受到影响。兼容性要分别看字节格式、生成代码和实际接口，不能用某次序列化的字节顺序当永久标识。

</details>

[Protobuf 字节编码原理](https://protobuf.dev/programming-guides/encoding/)

## 换个情况，自己判断

两个程序使用 Protobuf。写入方只把 string title = 2 改名为 string name = 2，仍使用原来的二进制编号与类型。旧程序按原协议能否读出这段值？

- **A**　一定不能，因为每条二进制值都带字段全名
- **B**　只有两个程序的变量也完全同名才能读
- **C**　一般能，旧程序会用原字段名访问编号 2

<details>
<summary>选好了，再看每种说法的理由</summary>

**选 C。** 二进制编码依赖字段编号与编码类型。只改名字对源码和 JSON 映射仍可能有影响。

**如果你选了 A**　这里传输的标记编码字段号及线类型，不依赖把完整名称重复写进每条消息。

**如果你选了 B**　函数里的局部变量和通信格式是两套名字。

</details>

---

**继续动手**　[从一个字段编号到一次有截止时间的远程调用](../practice/03-rpc/README.md)　·　[独立完成一道变式](../practice/03-rpc/README.md#try-w0608)

**原始资料**　[protobuf.dev · 1](https://protobuf.dev/overview/)　·　[protobuf.dev · 2](https://protobuf.dev/programming-guides/proto3/#updating)

[← RPC](rpc.md)　·　[专题目录](README.md)　·　[.proto 文件 →](proto-file.md)
