# 函数、参数、返回值和回调，沿着一张票追一次

[← 上一篇](thinking.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](js-data.md)

[先猜结果，再一步步核对](../walk.md#walk-callback)

假设你有三个入口能改变购票数量。每处都抄一遍打折公式，改规则时容易少改一处。可以把「给我单价和数量，我来算应付」这一段动作取个名字。这样的可调用程序片段叫**函数**。

## 一次定义，换两组值

下面是 JavaScript。可以把整段写在一个新文件 `fee.html` 的 `<script>` 和 `</script>` 之间，用浏览器打开后查看开发者工具的 Console。

```js
function fee(price, count) {
  const amount = price * count;
  if (amount >= 50) {
    return amount - 5;
  }
  return amount;
}

const adult = fee(30, 2);
const child = fee(15, 2);
console.log(adult, child);
```

先把第一行读成人话。

- `function` 表示接下来定义一个函数。`fee` 是作者取的名字。
- `(price, count)` 声明两个接收输入的名字，叫**形参**。英文逗号把它们隔开。顺序决定哪个接住哪个。
- 从 `{` 到对应的 `}` 是这次调用要执行的函数体。缩进让你看清哪些语句属于里面。在 JavaScript 这里，分组靠花括号。
- `fee(30, 2)` 叫**调用**，圆括号里真正交进去的 30 和 2 叫实参。这次进入函数时，price 是 30，count 是 2。定义函数的那一行本身不会替你买票。
- `if` 表示条件判断。圆括号里算出真或假。结果为真才进入紧跟着的这一层花括号。
- `return` 把一个值交还给调用处，并立刻结束这一次调用。

## 暂时停下外面的那一行

执行 `const adult = fee(30, 2)`，等号右边需要先求值。遇到 fee，先进入函数。amount 得到 60，条件成立，返回 55。可以在纸上把整次调用替换成它交还的值，外面那行相当于 `const adult = 55`。函数内部最后一条 return 没有机会再执行。

下一次 price 是 15，count 是 2，amount 得到 30。条件不成立，跳过内部的 return，执行最后一行，返回 30。两次调用各有自己的局部变量。最后控制台看到 55 和 30。在函数外直接问 amount 是多少，找不到这个局部名字。

## 显示一个值与交回一个值

把第一处 `return amount - 5` 暂时换成 `console.log(amount - 5)`。猜最终输出。

控制台先出现 55。log 只是显示它，程序会接着向下走，最后 return amount 交回 60。于是外层显示 60 和 30。调试时看到一个正确数字，不能据此断定调用者收到了正确结果。若函数一直运行到末尾都未返回值，普通 JavaScript 函数的这次调用结果是 undefined。改回原程序再继续。

## 再看三个常见的短写法

```js
function next(n) {
  return n + 1;
}
const nextA = n => n + 1;
const nextB = (n) => { return n + 1; };
console.log(next(2), nextA(2), nextB(2));
```

三次都产生 3。`=>` 是箭头函数语法。左边写接收的参数，右边写计算。只有一个简单参数时可以省掉它外面的圆括号。右边直接写表达式，表达式的值就是结果。若右边用花括号包一组语句，需要自己写 return 才能返回相应值。这三种写法在这道算术题上结果相同，涉及 this 等行为时仍有区别。

## 函数为什么有时没有圆括号

```js
function runTwice(action, start) {
  const middle = action(start);
  return action(middle);
}

const saved = next;
const result = runTwice(saved, 2);
console.log(result);
```

把上段和这段放在一起运行。`saved = next` 把函数本身交给另一个名字，没有计算。runTwice 接收到它，于是里面的 action 现在就是 next。第一次 action(2) 得到 3，第二次 action(3) 得到 4。

交给另一个函数、由对方在合适的时候调用的函数常称为**回调**。这里两次都立刻调用。点击按钮时也常传回调，由浏览器在以后收到点击才调用。看到 `button.addEventListener('click', next)` 时，先分清登记动作和以后发生的点击。真实点击处理器接收的是事件对象，想传特定数字可以另外包一层函数。

<details>
<summary>动手题　把 runTwice 的第一个实参换成 saved(2)，为什么会出现 action is not a function？</summary>

实参先求值，saved(2) 运行得到数字 3。进入 runTwice 时 action 是 3。执行 action(start) 相当于试图把数字当函数调用。要交付一段行为就传 saved，要交付结果才写 saved(2)。再试 `runTwice(n => n * 2, 3)`，两次翻倍得到 12。

</details>

[函数、参数与作用域](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions)　·　[箭头函数的写法及限制](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions)

---

[先猜结果，再一步步核对](../walk.md#walk-callback)　·　[← 上一篇](thinking.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](js-data.md)
