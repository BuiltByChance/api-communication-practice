# 读代码的第一步，先记下这一行执行后谁变成了什么

[← 上一篇](network.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](functions.md)

[先猜结果，再一步步核对](../walk.md#walk-price)

假设两张票，每张 30 元，满 50 减 5。你在纸上会写出 `30 × 2 = 60`，所以付 55 元。程序要把你的判断写成电脑可以逐步执行的指令。第一件事是把「读到哪些值」「怎么算」「结果交给谁」分开。

## 把数学式拆成程序里的动作

下面先用中文写思路。它叫**伪代码**，只给人读，不用找软件运行。

```text
记住单价 30
记住数量 2
用单价乘数量，记作小计
如果小计至少是 50，就把小计减 5 记作应付
否则把原小计记作应付
显示应付
```

把要记住的值取名字，叫**变量**。在这里 price 代表单价，count 代表数量，amount 代表小计。英文名是程序作者选择的，电脑不靠理解 price 这个英语词来算钱。前后一致时，改成 unitPrice 也能表达相同意思。

## 运行第一段有判断的代码

用浏览器打开你自己新建的空白页面，按 F12 或在菜单里打开开发者工具，切到 Console（控制台）。在这里可以直接输入 JavaScript。可以一行一行手动输入，回车执行。只尝试你读懂、来源明确的代码，不要为粘贴陌生内容关闭浏览器保护。如果想重新开始，刷新页面后再运行整组。

```js
const price = 30;
let count = 2;
const amount = price * count;
const due = amount >= 50 ? amount - 5 : amount;
console.log(due);
```

从左往右读英文语句时，遇到赋值要**先算等号右边**。这是这段程序里的符号表。

| 代码中的写法 | 人怎么读 |
| --- | --- |
| `const price = 30;` | 定义一个叫 price 的名字，让它指向数字 30。这个名字以后不能改指另一个值 |
| `let count = 2;` | 定义 count，先放数字 2，以后允许重新赋值 |
| `price * count` | 先取出两个名字指向的数，星号表示乘法 |
| `amount >= 50` | 小计大于或等于 50 吗？结果只能是真 true 或假 false |
| `条件 ? 甲 : 乙` | 条件为真就算甲，为假就算乙，得到其中一个值 |
| `console.log(due)` | 让控制台的 log 功能显示 due 当前的值 |
| `;` | 这条 JavaScript 语句在这里结束 |

把执行过程画成表。空格子表示这个名字还没在这里得到可用的值。

| 刚执行完 | price | count | amount | due | 控制台主动打印 |
| --- | ---: | ---: | ---: | ---: | --- |
| 第 1 行 | 30 | | | | |
| 第 2 行 | 30 | 2 | | | |
| 第 3 行 | 30 | 2 | 60 | | |
| 第 4 行 | 30 | 2 | 60 | 55 | |
| 第 5 行 | 30 | 2 | 60 | 55 | 55 |

你可能还看到开发者工具显示 undefined，这是工具报告某条语句没有产生要显示的返回值。重点观察 log 主动打印的 55。若报 SyntaxError，说明语法没读通，优先核对英文引号、圆括号和拼写。ReferenceError 常表示程序在这里用到了找不到或还不能用的名字。

## 预测一行看似奇怪的等式

继续在同一页面输入。

```js
count = count + 1;
console.log(count, amount, due);
```

先把右边的 count 换成 2，得到 3，再把 3 交还给左边的名字。这里单个等号是赋值动作。如果当作数学等式来读就会觉得不可能。

结果是 3、60、55。**以前算过的数字不会自己跟着重算。** 若要算三张，需再执行计算。后续的函数、事件、框架解决的很多问题，都和「谁在什么时候重新算」有关。

## 同样写成 2，也可能不能做同样的事

```js
console.log(2 + 3);
console.log('2' + 3);
console.log('2' === 2);
console.log(Number('2') + 3);
```

结果依次是 5、文字 23、false、5。引号把其中的字符包装成**字符串**。第一个加号做数值相加，第二个加号有字符串参与，这里把两段内容拼起来。三个等号在 JavaScript 中检查严格相等，类型不同的这两个值不相等。Number 尝试将文字转换成数字，所以第四行又能算出 5。Python 等语言的混合类型规则不同，移用前要看语言。

<details>
<summary>不运行先预测　单价改成 25，买 2 张。再把大于等于换成大于，分别付多少？</summary>

小计正好 50。用 `>=` 时满足条件，付 45。改成 `>` 时不满足，付 50。同样的程序，专门拿临界数字来试才能看出这个符号的影响。以后遇到「至少、超过、不超过」可以先写下临界值和两侧各一个值。

</details>

[Chrome 控制台的第一段 JavaScript](https://developer.chrome.com/docs/devtools/console/javascript)　·　[语法、名称与类型](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Grammar_and_types)　·　[赋值、比较和条件运算](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Expressions_and_operators)

---

[先猜结果，再一步步核对](../walk.md#walk-price)　·　[← 上一篇](network.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](functions.md)
