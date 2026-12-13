# GraphQL 从想看哪两列开始，写出能查书、借书的程序

[专题首页](../README.md)　·　[从头学](README.md)　·　[配套实作](../practice/01-graphql/README.md)　·　[独立练习](../practice/01-graphql/README.md#try-w0601)

**第一次读代码**　[基础课](basics/README.md)　·　[术语和符号](basics/symbols.md)　·　[从本机地址到 HTTP 请求与 JSON 响应](basics/network.md)　·　[函数、参数、返回值、箭头与回调](basics/functions.md)　·　[对象、数组、循环、解构、map 与展开](basics/js-data.md)　·　[Promise、then、await 和错误处理](basics/async.md)

**需要时回看**　[API](https://github.com/BuiltByChance/web-protocols-review/blob/main/learn/api.md)　·　[JSON](https://github.com/BuiltByChance/browser-dom-practice/blob/main/learn/json.md)　·　[JavaScript](https://github.com/BuiltByChance/browser-dom-practice/blob/main/learn/javascript.md)

书目服务有编号、标题、库存和公告四个字段。手机列表只显示标题，详情页需要标题与库存。假设你可以把「这一次要哪些字段」直接写进请求，服务就按选择的形状回答。GraphQL 提供了这样一门查询语言，以及在服务端解释、校验和执行它的规则。

## 先当使用者，读一问一答

下面是一次 GraphQL 查询。这里的大括号表示要选择的字段，不是让你往浏览器控制台输入 JavaScript。先在纸上圈出你要的两个结果。

```graphql
query {
  book(id: "b1") {
    title
    available
  }
}
```

`query` 表示读操作。外层的 book 是服务提供的一个入口。`(id: "b1")` 用名字 id 传入书号。进入内层花括号，在这本书里选择书名 title 和可借数量 available。执行成功得到下面这份 JSON。

```json
{"data":{"book":{"title":"Web","available":1}}}
```

data 装执行结果，book 对应查询时同名的字段。title 是文字，available 是数字。没有请求公告，结果里就没有 notice。把查询改成只要 title，结果里的 available 也应消失。**客户端可以从服务公开的字段中选取，不能凭空创造服务没定义的字段。**

## 第一次做出可运行的查询

下载本专题，解压并复制 `practice/01-graphql` 作为自己的练习目录。打开该目录的终端，用 Node.js 24 执行 `npm install --ignore-scripts`。项目的 package.json 已列出要用的 graphql 包。接着在同一目录新建 `first.mjs`。完整填入下段代码。

```js
import { buildSchema, graphql } from 'graphql';

const schema = buildSchema(`
  type Book {
    title: String!
    available: Int!
  }
  type Query {
    book(id: ID!): Book
  }
`);

const rootValue = {
  book: ({ id }) => {
    if (id !== 'b1') return null;
    return { title: 'Web', available: 1 };
  }
};

const source = '{ book(id: "b1") { title available } }';
const result = await graphql({ schema, source, rootValue });
console.log(JSON.stringify(result));
```

保存后运行 `node first.mjs`。应看到上面的 JSON。这里 Node 在你的电脑里直接调用执行器，没有 HTTP、数据库、远程服务。先把三种语法的边界找出来。

| 哪一部分 | 用的是哪种语法 | 它负责什么 |
| --- | --- | --- |
| import、const、函数和 await | JavaScript | 连接输入、规则和执行器 |
| buildSchema 圆括号内两枚反引号包住的文字 | GraphQL 类型定义语言 | 向服务声明有哪些类型和操作 |
| source 中单引号包住的内容 | GraphQL 查询语言 | 表达本次要取的结果 |
| 输出的文本 | JSON | 便于其他程序传递、读取 |

### 把类型当作服务的承诺

schema 常译作模式，可以先理解为一份描述允许怎样问、会返回什么的说明。buildSchema 把文字说明建立成执行器能检查的结构。

- `type Book` 定义一个名为 Book 的对象类型，内部的 `title: String!` 读作「title 应是一个不能为 null 的字符串」。Int 是整数。这里的惊叹号表示非空，和 JavaScript 的取反运算不是同一个意思。
- `type Query` 说从哪里开始读。`book(id: ID!): Book` 表示要给 book 一个不能空的标识 id，结果允许是一本书或 null，因为可能查不到。ID 用来表达标识，不是用来做加减法的数量。
- 完整项目还有 `[Book!]!`。从内向外读，每个元素都不能是 null，整个列表也不能为 null，但允许是 `[]`，即零本书。

### 解析器究竟是什么函数

rootValue 是一个 JavaScript 对象。`book: ({ id }) => { ... }` 表示 book 这个属性保存一个函数。这里借助 GraphQL.js 的默认字段解析规则，执行器找到这个函数，让它提供 book 字段的值。这种决定某个字段怎样取值的逻辑常称为解析器（resolver）。

把 `({ id })` 展开来想，相当于接收参数对象 args 再读取 args.id。第一次得到 b1。`!==` 表示严格不相等，所以这个条件为假，继续 return 一本书。内层 title 和 available 可从这个对象的同名属性读取。若改成 b2，这份小程序走到 `return null`。因为 book 允许为空，结果是 `{"data":{"book":null}}`，不需要报错。

### 最后两行怎样把它们接起来

`graphql({ schema, source, rootValue })` 接受一个配置对象，三个写法是 `schema: schema` 等同名字段的简写。图书规则、查询文本和提供数据的函数都交给执行器。await 等一次执行结束。JSON.stringify 把结果对象转换成 JSON 字符串，让 console.log 能打印出完整层次。

## 把书号换成变量

用下段替换 first.mjs 最后的三条语句。这次查询文本可以固定，书号放进单独的输入对象。不要把用户输入直接拼进查询语句。

```js
const source = 'query Detail($id: ID!) { book(id: $id) { name: title } }';
for (const value of ['b1', 'missing']) {
  const result = await graphql({
    schema, source, rootValue, variableValues: { id: value }
  });
  console.log(JSON.stringify(result));
}
```

Detail 是给本次操作取的名字。`$id` 是查询中的变量名，声明要求 ID 且不可空。传参时 JavaScript 对象的键写 id，不加美元符。`name: title` 在选择字段的位置表示给 title 起响应别名 name。for 循环把 value 先设为 b1 再设为 missing，第一行有 `"name":"Web"`，第二行的 book 为 null。

## 借一本书时会发生什么

现在运行原目录的 `npm test`，它会执行同目录的 demo.mjs。不要把下段变更直接放回只声明 Query 的 first.mjs。原项目额外定义了 Mutation 入口和库存。

```graphql
mutation Take($id: ID!) {
  borrow(id: $id) {
    available
  }
}
```

mutation 用于表达变更。服务里的 borrow 函数先查对象，没有书或库存小于 1 就抛出错误，否则 `book.available--` 把数量减一，再交回这本书。客户端只取变更后的数量。一次借阅从 1 变成 0。第二次借阅失败。真实系统要另外保证并发写入的正确性和权限检查，GraphQL 类型不会自动做这些事。

## 在七次输出里找出三种不同的失败

| 你改了什么 | 做到了哪一步 | 应怎样读结果 |
| --- | --- | --- |
| 书号不存在 | 正常取值，允许没有对象 | book 是 null，可以显示没找到 |
| 请求不存在的字段 | 校验未通过，尚未执行这次操作 | 有 errors，不能把它当成空书单 |
| 只有公告解析失败 | 已经在执行，有些字段成功 | title 保留，notice 为空，errors 里的 path 指到 book、notice |

如果失败字段被声明为非空，错误会向上影响最近允许为空的父级。例子里根级 borrow 返回 Book!，无法借阅时可导致整个 data 变成 null。因此客户端需要一起检查 data 和 errors，同时考虑可用的局部结果。

<details>
<summary>独立修改　同一次查询要并排拿到 b1 与 b2 的标题，两个 book 如何区分？</summary>

在完整 demo.mjs 的末尾追加这行。小程序 first.mjs 只有 b1，完整示例还存有 b2。

```js
await run('{ first: book(id:"b1"){title} second: book(id:"b2"){title} }');
```

first、second 是两次选择的别名，出现在 data 下的不同位置。预期标题是 Web 和 CSS。别名解决结果中的重名，两个书号仍分别作为参数传给 book。

</details>

[GraphQL 类型与模式](https://graphql.org/learn/schema/)　·　[执行字段的过程](https://graphql.org/learn/execution/)　·　[结果与错误](https://graphql.org/learn/response/)

## 换个情况，自己判断

GraphQL 的 Book 类型有 id、title、price 三个字段。查询写 book(id: 7) { title }，正常返回时这本书的对象里有什么？

- **A**　含 id 和 title
- **B**　一定含有全部三个字段
- **C**　只含 title

<details>
<summary>选好了，再看每种说法的理由</summary>

**选 C。** 圆括号中是筛选参数，花括号内才是要求返回的字段。需要 id 也显示，就把它加进选择集。

**如果你选了 A**　把用于定位书的 id 当成了已选的返回字段。输入参数不会自动进入结果对象。

**如果你选了 B**　类型规定可选的字段，这次实际选择了哪些由操作决定。

</details>

---

**继续动手**　[让客户端选择字段并处理部分成功](../practice/01-graphql/README.md)　·　[独立完成一道变式](../practice/01-graphql/README.md#try-w0601)

**原始资料**　[graphql.org](https://graphql.org/learn/queries/)　·　[spec.graphql.org](https://spec.graphql.org/September2025/#sec-Response)

[专题目录](README.md)　·　[实时通信 →](real-time.md)
