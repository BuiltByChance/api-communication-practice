# 打开一个 JavaScript 工程，先读 package.json 和 import

[← 上一篇](page.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](async.md)

[先猜结果，再一步步核对](../walk.md#walk-module)

下载一个项目后往往有几十个文件。先找到启动它的命令，再找到首先执行的文件。用一份只有两个文件的小工程，亲眼看见一个文件怎样使用另一个文件里的函数。

## 让两个文件合作算票价

在一个全新的练习文件夹里，用文本编辑器新建两个文件。确保它们处在同一层。第一个叫 `money.mjs`。

```js
export function fee(price, count) {
  return price * count;
}
```

第二个叫 `main.mjs`。

```js
import { fee } from './money.mjs';
const total = fee(30, 2);
console.log('合计', total);
```

安装本书示例使用的 Node.js 24 后，在这个目录里打开终端。Node.js 能在浏览器外运行 JavaScript。`.mjs` 指明按 ES 模块语法读取。逐行执行。

```sh
node --version
node main.mjs
```

第二行显示「合计 60」。只运行了 main，为什么 money 也参与了？因为 main 声明自己依赖另一个文件，运行环境会先找到并处理这些依赖。

- **模块**是有自己名字范围、能对外提供功能的代码单元。这里一个文件一个模块。
- `export` 将 fee 公开为有名字的导出。没有公开的内部名字，另一个模块不能直接从这里导入。
- `import { fee }` 按名字取这个导出。这里的花括号属于导入语法。`from` 后面的字符串说明从哪里取，`./` 表示从当前模块所在目录开始找。
- `fee(30, 2)` 用数字调用导入的函数，接到返回的 60。导入只让你能用它，真正计算发生在调用时。

## 为什么有的 import 不带花括号

把 money 文件第一行换成 `export default function fee(price, count) {`，main 的第一行换成 `import cost from './money.mjs';`，下一行也改用 `cost(30, 2)`。再运行，仍是 60。

一个模块最多有一个默认导出，导入它时可以给它取本地名字。具名导入也能改名，例如 `import { fee as cost } from './money.mjs'`，这句适用于原来的具名导出版本。先还原 money 的第一行才能试。看到 `import React, { useState } from 'react'`，逗号前是默认导入，花括号里是具名导入。

## 工程里的包从哪儿来

`'react'` 这样的名称没有 `./`。在使用 npm 的普通本地工程里，它通常指一个已安装的包。包是可以分发和安装的一组文件。当前项目使用了它，它就是项目的**依赖**。npm 是管理和运行这些包的工具之一。

在刚才的文件夹里，把两个 JS 文件恢复为第一版。再新建一个 `package.json` 文件，填入以下全部内容。

```json
{
  "name": "two-tickets",
  "private": true,
  "scripts": {
    "start": "node main.mjs"
  }
}
```

JSON 是给程序读取的结构化数据。花括号包起一组字段，字段名和文字值用双引号，一对名称和值用冒号相连，各项之间用逗号分开。最后一项后面不加逗号。true 是布尔值。private 为 true 在这里保护这个练习包不被 npm 意外发布。scripts 把一个短名字对应到实际命令。

运行 `npm run start`。npm 在当前项目里找到 start 对应的命令 `node main.mjs` 并执行，最后仍然看到「合计 60」。到这一步没有安装外部依赖。

## 读懂正式项目的三个动作

1. 打开 package.json，找 scripts、dependencies 和 devDependencies。后两处是要安装的包及版本要求，devDependencies 通常包含开发、构建或测试时要用的工具。
2. 核对来源后，在目录里执行本章注明的安装命令。例如 `npm install` 会解析并安装依赖，典型项目能看到 node_modules 目录和记录具体解析结果的锁文件。安装和项目脚本有能力运行代码，只对可信的练习副本操作。
3. `npm run dev` 让 npm 查 dev 这个键。若值是 vite，就启动帮助浏览器读取和转换开发文件的工具。终端继续运行是正常现象。`npm run build` 则按另一个脚本生成可部署的文件。dev 和 build 是项目自定的名字，需看实际定义。

看到找不到 package.json，先核对当前目录。看到缺少名为 dev 的脚本，打开 scripts。看到无法解析某个包，检查有没有按该目录的说明装依赖。看到找不到 `./money.mjs`，先查路径、大小写、文件后缀。

<details>
<summary>独立题　给 money 增加一个返回折后价的具名函数，如何让 main 同时使用两个函数？</summary>

```js
export function discounted(total) {
  return total >= 50 ? total - 5 : total;
}
```

把这段加在原来带具名导出 fee 的 money 文件末尾。main 的首行换成 `import { fee, discounted } from './money.mjs';`，最后加 `console.log(discounted(total));`。运行应先见 60，再见 55。

</details>

[JavaScript 模块](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)　·　[Node.js 模块识别](https://nodejs.org/api/packages.html)　·　[npm 安装行为](https://docs.npmjs.com/cli/commands/npm-install/)　·　[package.json](https://docs.npmjs.com/cli/configuring-npm/package-json/)

---

[先猜结果，再一步步核对](../walk.md#walk-module)　·　[← 上一篇](page.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](async.md)
