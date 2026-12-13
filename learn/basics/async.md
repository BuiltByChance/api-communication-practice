# Promise、then 和 await，弄清哪一句现在执行

[← 上一篇](modules.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](python.md)

[先猜结果，再一步步核对](../walk.md#walk-async)

点「查库存」时，程序不会当场知道结果。它可以先把按钮改成「查询中」，等结果到达再显示 3 本。JavaScript 用 Promise 对象表示一次将来可能成功也可能失败的操作。先用计时器模拟等待，暂时不碰网络。

## 用 4 行理解先后顺序

在自己的空白练习页面打开浏览器开发者工具的 Console，执行整段 JavaScript。也可放在本地 HTML 文件的 script 元素内运行。

```js
console.log('A');
const job = Promise.resolve(3);
job.then(n => console.log('C', n));
console.log('B');
```

先见 A，再见 B，最后 C 3。第二行得到一个已经成功、结果为 3 的 Promise。第三行用 then 登记成功后调用的函数，n 将接到 3。即使结果已经有了，登记的动作也要等当前这段同步代码执行完才会运行。若把每行分开输，控制台中间有机会执行之前登记的函数，就观察不到同一次执行的顺序。

## 怎样让同一个例子真的等一会儿

接着放入下段。这里手工创建 Promise，只为看清谁在何时交出结果。

```js
function stock(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id === 'A') resolve(3);
      else reject(new Error('找不到书'));
    }, 300);
  });
}
```

1. 调用 `stock('A')`，参数 id 收到文字 A。`new Promise(...)` 创建对象，构造时立即执行传入的函数。
2. 函数接到两个可用来结束等待的函数，名字取为 resolve、reject。这里分别用它们交出成功结果和失败原因。
3. `setTimeout(函数, 300)` 约定至少等 300 毫秒后才有机会运行这个函数。1000 毫秒是 1 秒。先登记好，当前调用就可以返回。
4. 到时比较 id，如果严格等于字符串 A，就交回 3，否则交回一个带说明的错误对象。Promise 确定结果后，不会再改成相反的结果。

下面两段是消费同一类结果的不同写法。可先单独运行第一段，再读第二段。

```js
stock('A')
  .then(n => n * 2)
  .then(value => console.log('两组共', value))
  .catch(error => console.log('失败', error.message));
```

点号开头表示接着在前一段的结果上调用方法。第一层 then 取得 3，返回 6。后面的 then 拿到的就是 6。把 A 换成 B，成功的计算跳过，catch 取得失败原因，打印「找不到书」。

```js
async function show(id) {
  console.log('正在查', id);
  try {
    const n = await stock(id);
    console.log('两组共', n * 2);
  } catch (error) {
    console.log('失败', error.message);
  } finally {
    console.log('本次查询结束');
  }
}
show('A');
console.log('外面还能继续');
```

async 表示这个函数每次调用会交回 Promise。await 在这个函数内部等 stock 的结果，成功后才给 n 赋值。若失败，会在等待处抛出异常，交给 catch。finally 里的收尾动作在两种路径下都会执行。等待期间外面那条 log 先执行了。试着把 A 换成 B，预测哪两行依然存在。

## 回到真正的网络请求

网页里常见 `const response = await fetch(url)`。fetch 返回的 Promise 成功时，拿到的是可以读状态和头的响应对象。还需确认 `response.ok`，再用 `await response.json()` 等正文读完并解析成数据。状态 404 的响应也可能让 fetch 成功取得响应对象。连接失败和收到表示失败的 HTTP 回答需要分别处理。

<details>
<summary>迁移题　把 const n = await stock(id) 里的 await 去掉，n 现在是什么？</summary>

n 是 Promise 对象，尚未取出其中的数字。直接拿这个对象乘 2 无法得到库存总量，在这段普通 JavaScript 中会得到 NaN（无法表示为正常数字的计算结果）。恢复 await，或者用 then 拿到数字之后再计算。

</details>

[使用 Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)　·　[async 函数](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function)　·　[Fetch 与错误处理](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)

---

[先猜结果，再一步步核对](../walk.md#walk-async)　·　[← 上一篇](modules.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](python.md)
