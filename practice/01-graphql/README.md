# 01　让客户端选择字段并处理部分成功

[从零学](../../learn/README.md)　·　[专题首页](../../README.md)　·　[按词找练习](../index.md)　·　[本章自测](../quiz.md#quiz-01)　·　[下一章 →](../02-events/README.md)

**验收目标**　写出类型、查询、变更与解析器，判断查询校验失败、资源不存在和字段执行失败的不同结果。

**实测**　Node.js 24 与 GraphQL.js 16.15，在进程内执行 7 个操作

<details>
<summary>本章文件 · 2 份</summary>

- [demo.mjs](demo.mjs)
- [package.json](package.json)

</details>

<a id="learn-w0601"></a>

**先读懂这一步**　[GraphQL](../../learn/graphql.md)

<details>
<summary>先修回顾与原始资料 · GraphQL</summary>

**GraphQL**　以类型系统定义可查询的字段、参数和关系。客户端在操作中写出选择集，服务端解析并执行各字段，按所选形状组织结果。

[graphql.org](https://graphql.org/learn/queries/)　·　[spec.graphql.org](https://spec.graphql.org/September2025/#sec-Response)　·　[独立练习](#try-w0601)

</details>

在本章目录执行 `npm install --ignore-scripts`，再运行 `npm test`。一行是一个响应。程序直接调用 GraphQL 执行器，隔离了 HTTP 与登录因素，所有写入都只在当前进程有效。

## 先约定类型

把书号设计成 ID，把数量设计为 Int。`Book!` 表示该处不能返回 null。`[Book!]!` 表示列表和每一项都不可为 null，但允许空数组。单本查询可能没有记录，所以 `book(id:ID!):Book` 允许为空。公告来自一个可能短时不可用的依赖，因此 notice 故意可空。

```graphql
query Detail($id: ID!) {
  book(id: $id) {
    title
    available
  }
}
```

操作名 Detail 便于日志与工具定位。变量对象单独发送 `{"id":"b1"}`。不要把用户输入拼进查询语法。结果按选择集返回，第一行中没有 id、notice。请求没有选 notice 时它的解析函数甚至不必被调用。底层数据库是否少查了字段则取决于解析器如何实现。

## 再把字段绑定到代码

**[demo.mjs](demo.mjs)**

```js
import { buildSchema, graphql } from 'graphql';
import assert from 'node:assert/strict';

const schema=buildSchema(`
  type Book { id: ID!, title: String!, available: Int!, notice: String }
  type Query { book(id: ID!): Book, books: [Book!]! }
  type Mutation { borrow(id: ID!): Book! }
`);
const rows = new Map([
  ['b1',{id:'b1',title:'Web',available:1,notice(){throw Error('notice unavailable')}}],
  ['b2',{id:'b2',title:'CSS',available:0,notice:null}]
]);
const rootValue={
  book:({id})=>rows.get(id)??null,
  books:()=>[...rows.values()],
  borrow:({id})=>{
    const book=rows.get(id);
    if (!book || book.available<1) throw Error('unavailable');
    book.available--;
    return book;
  }
};
async function run(source,id='b1'){
  const result=await graphql({schema,source,rootValue,variableValues:{id}});
  console.log(JSON.stringify(result));
  return result;
}

const query='query Detail($id: ID!) { book(id: $id) { title available } }';
const before=await run(query);
assert.deepEqual(Object.keys(before.data.book),['title','available']);
assert.equal(before.data.book.available,1);
const missing=await run(query,'gone');
assert.equal(missing.data.book,null);
assert.equal(missing.errors,undefined);
const invalid=await run('{ books { doesNotExist } }');
assert.equal(invalid.data,undefined);
assert.ok(invalid.errors.length);
const partial=await run('{ book(id:"b1"){ id title notice } }');
assert.equal(partial.data.book.title,'Web');
assert.equal(partial.data.book.notice,null);
assert.deepEqual(partial.errors[0].path,['book','notice']);
const change='mutation Take($id:ID!) { borrow(id:$id){ available } }';
assert.equal((await run(change)).data.borrow.available,0);
assert.equal((await run(change)).data,null);
assert.equal((await run(query)).data.book.available,0);
```

`buildSchema` 接收类型定义。根对象的 book 函数取得参数，从 Map 返回一本书。默认字段解析可以读取对象属性，遇到相应的函数则调用。`borrow` 是变更操作，减少数量后返回更新的对象。它在内存中演示规则，真实并发借阅要用数据库事务和条件写入。

## 从返回值决定界面

| 操作 | 证据 | 页面应该怎样做 |
| --- | --- | --- |
| 查询 b1 | 有 data.book.title，数量为 1 | 正常展示 |
| 查询 gone | book 为 null，无执行错误 | 显示未找到 |
| 选择不存在的字段 | 校验报错，执行前终止，无 data | 修复客户端查询与 Schema 的不兼容 |
| 加选 notice | title 仍在，notice 为 null，errors 中的 path 指到公告 | 保留书名，仅对公告降级 |
| 借两次 | 首次返回 0，第二次根字段为非空却失败，data 为 null | 显示业务失败，必要时重读库存 |

非空字段发生错误时，null 会向上冒泡到能接受它的位置。若把 notice 改成 String!，再跑会发现整个 book 可能变成 null，原来的断言应失败。恢复后再做下一题。

## 自己写对照查询

用一次操作同时取 b1 和 b2，不请求公告和书号。再把结果改成能供列表使用的数组形式。若列表有 500 本书，作者信息另存一个服务，需要多少次请求？

<details>
<summary>核对查询与成本</summary>

把以下查询加到脚本结尾，检查字段选择。

```js
await run('{ first:book(id:"b1"){title} second:book(id:"b2"){title} }');
await run('{ books {title available} }');
```

别名区分同一父节点上参数不同的字段。数组查询由 books 根解析器负责。只要每本书再单独查一次作者，一次客户端操作也能引出 1 次查列表和 500 次查作者。按本次请求收集作者 ID、去重并批量读取，再按键还原，避免跨用户复用不适当的缓存。

</details>

参阅 [Schema](https://graphql.org/learn/schema/)、[查询校验](https://graphql.org/learn/validation/)、[Mutation](https://graphql.org/learn/mutations/) 和 [GraphQL.js 入门](https://www.graphql-js.org/docs/getting-started/)。

## 分项练习

先合上示例，完成下列改写或推演，再展开核对。每次保留一份能证明结果的记录，例如测试输出、前后对照或时序图。

<a id="try-w0601"></a>

### GraphQL

从同一条 b1 内读 title 和会失败的 notice。把 notice 从 String 改成 String! 会改变哪一层结果？

<details>
<summary>核对做法与结果</summary>

原来只是 notice 为 null，错误路径指向 book、notice，title 仍可用。改成非空后失败沿父级传播到可空的 book。把字段名故意拼错再比较，校验阶段就没有 data。

[回看讲解](#learn-w0601)

</details>

---

[从零学](../../learn/README.md)　·　[专题首页](../../README.md)　·　[按词找练习](../index.md)　·　[本章自测](../quiz.md#quiz-01)　·　[下一章 →](../02-events/README.md)
