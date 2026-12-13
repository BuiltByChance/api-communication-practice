# 从一个值到一组书，读懂对象、数组、循环与解构

[← 上一篇](functions.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](page.md)

[先猜结果，再一步步核对](../walk.md#walk-data)

一条书目既有名字又有价格，还要记录是否读完。三个互不相干的变量很容易对不上。JavaScript 可以用一个**对象**把同一本书的信息放在一起，用**数组**把许多本书按顺序放在一起。以下各段在同一个浏览器页面的控制台顺序执行。

## 先读一条

```js
const book = { title: '小城', price: 30, read: false };
console.log(book.title);
const field = 'price';
console.log(book[field]);
```

等号右边的花括号创建一个对象。每个冒号左边是属性名，右边是它的值，逗号分隔不同属性。title 对应一串文字，price 对应数字，read 对应真假值，这里 false 表示没读过。

点号表示按写出的名字读属性，`book.title` 读到小城。方括号先计算里面的内容，再拿计算结果当属性名。field 里存着文字 price，因此 `book[field]` 等于 `book.price`，值为 30。写成 `book.field` 则去找名叫 field 的属性，这里没有，结果是 undefined。

## 再加一本，留意从 0 开始

```js
const books = [book, { title: '远山', price: 20, read: true }];
console.log(books.length);
console.log(books[0].title);
console.log(books[1].price);
```

数组两端是方括号，逗号分隔各项。length 是项数 2。按位置取值时，第一项的下标为 0，第二项为 1。`books[1].price` 从左往右拆，先从 books 取第二个对象，再取它的 price，得到 20。访问 books[2] 得到 undefined，继续读它的 title 会报错。先数清楚有几项。

## 先自己写循环，再看短写法

```js
const wanted = [];
let sum = 0;
for (const item of books) {
  if (!item.read) {
    wanted.push(item.title);
    sum = sum + item.price;
  }
}
console.log(wanted, sum);
```

`[]` 单独使用创建空数组。`for ... of` 每次选一项，让 item 代表这一项，再执行花括号内的语句。`!` 表示把真变假、假变真。push 在数组末尾添加一项。wanted 这个名字不能改指别的值，但它所指数组的内容可以变化。

| 轮次 | item.title | item.read | !item.read | 本轮结束时 wanted | sum |
| --- | --- | --- | --- | --- | ---: |
| 第一轮 | 小城 | false | true | 小城 | 30 |
| 第二轮 | 远山 | true | false | 小城 | 30 |

把同一件事拆成筛选、转换和汇总。

```js
const unread = books.filter(item => !item.read);
const titles = unread.map(item => item.title);
const total = unread.reduce((soFar, item) => soFar + item.price, 0);
console.log(titles, total);
```

- filter 对每项调用一次判断函数，返回由通过判断的项组成的新数组。这里留下第一本。
- map 把每项变成另一个结果，新数组在相同位置放上返回值。这里对象变成书名。
- reduce 接收计算函数和初始值 0。第一次把 0 与第一本交给函数，返回 30。若还有下一本，就用 30 作下一轮的 soFar。即使一本也没有，这里的初始值仍能给出总价 0。
- `item => !item.read` 读成「给我一项，返回它的未读判断」。item 是你给参数取的名，和上面的 for 循环变量可以不同。

## 一个等号左边为什么会有括号

```js
const [first, second] = books;
const { title, price: unitPrice } = first;
console.log(title, unitPrice, second.title);
```

这是**解构**，把已有数据里的多项取出来并命名。方括号按位置，first 接 books[0]，second 接 books[1]。花括号按属性名，title 取 first.title，`price: unitPrice` 取 first.price 并在这里叫它 unitPrice。得到小城、30、远山。看见括号先看它在等号哪边。

## 修改时会不会改到原书

```js
const alias = book;
const marked = { ...book, read: true };
console.log(alias === books[0], marked === book);
console.log(book.read, marked.read);
```

alias 和第一项指向同一个对象。`...book` 在对象里展开已有的可枚举自身属性，后面同名的 read 覆盖前面的值。marked 是新对象，所以结果依次为 true、false、false、true。这个复制是浅层的，嵌在内部的其他对象仍可能共享。React 更新状态时常需要创建新对象，保留旧值供前后比较。

<details>
<summary>独立题　要求生成一份新书单，只把《小城》设为已读，并让原来的书单保持原样</summary>

```js
const changed = books.map(b => b.title === '小城' ? { ...b, read: true } : b);
console.log(books[0].read, changed[0].read, changed[1] === books[1]);
```

第一项走问号后面的分支，产生一个新对象。第二项走冒号后的分支，复用原对象。输出 false、true、true。若书可重名，应改用稳定的 id 判断。

</details>

[JavaScript 索引集合与数组](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Indexed_collections)　·　[对象与属性](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Working_with_objects)　·　[解构](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Destructuring)

---

[先猜结果，再一步步核对](../walk.md#walk-data)　·　[← 上一篇](functions.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](page.md)
