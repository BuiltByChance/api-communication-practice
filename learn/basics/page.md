# HTML、CSS、JavaScript 在同一页里分别写在哪里

[← 上一篇](js-data.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](modules.md)

[先猜结果，再一步步核对](../walk.md#walk-click)

做一个最小的书架。先看一张只有按钮和数量的页面，分清「内容是什么」「长什么样」「什么时候变」分别是哪几行在管。新建 `shelf.html`，完整复制下方内容，保存后用浏览器打开。

```html
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <title>借书练习</title>
  <style>
    #count { color: darkgreen; }
    .large { font-size: 24px; }
  </style>
</head>
<body>
  <p class="large">已借 <span id="count">0</span> 本</p>
  <button id="borrow" type="button">借一本</button>
  <script>
    const label = document.querySelector('#count');
    const button = document.querySelector('#borrow');
    let n = 0;
    button.addEventListener('click', () => {
      n = n + 1;
      label.textContent = String(n);
      button.disabled = n >= 2;
    });
  </script>
</body>
</html>
```

点两次。绿色 0 变成 1，再变成 2，按钮随后变灰且不能再点。没有引入任何第三方程序。下面把这张页面按语言分开读。

## HTML 描述有哪些东西

大部分元素写成开始标签、内部内容和结束标签。`<p>` 开一段，`</p>` 中的斜杠表示段落在这里结束。span 把一小段文字单独包起来，方便单独给数字换色、替换文字。一个元素可以包含另一个元素，这叫嵌套。

开始标签里还可以写属性。`id="count"` 给该元素一个页内唯一的标识。`class="large"` 给它分组，一个组可套用到多个元素上。`type="button"` 指明它是普通按钮。meta 是不包含子内容的空元素，不另写结束标签。head 里放页面信息，title 影响标签页标题，body 放给读者看到的内容。

## CSS 选择哪些元素并设置样式

`<style>` 里的规则由浏览器当 CSS 读取。`#count` 选 id 为 count 的元素，`.large` 选择 class 包含 large 的元素。花括号里写属性和值，冒号连接两边，分号结束这一项。`color: darkgreen` 设置文字颜色。`font-size: 24px` 把字号设为 24 个 CSS 像素。

只改 `#count` 为 `#borrow`，保存刷新后观察哪处变绿。程序仍然数到 2，因为只改了样式选择器。恢复原样。

## JavaScript 等点击，再改变页面

浏览器读过 HTML 后，会在内存里建出一棵由各种节点组成的树，程序可通过 DOM 接口找到并改变节点。`document` 代表当前文档。`querySelector('#count')` 按 CSS 选择器拿到第一个匹配元素，外面的单引号说明这次传的是一段文字。`label` 现在记住这个元素的位置，`button` 记住按钮元素。

`button.addEventListener('click', () => { ... })` 有两项输入。第一项是要留意的事件名 click，第二项是发生事件时才调用的函数。两个空圆括号表示这段函数没有给参数取名。花括号包起三条动作。

| 触发时机 | n 变成什么 | textContent 写入什么 | disabled 变成什么 |
| --- | ---: | --- | --- |
| 尚未点击 | 0 | 页面原有的文字 0 | 初始未禁用 |
| 第一次 | 1 | String(1) 产生文字 1 | false |
| 第二次 | 2 | String(2) 产生文字 2 | true |

String 把数字转成文字。点号左边是要操作的对象，右边是它的属性或方法。`label.textContent = ...` 在改元素中的文字。`button.disabled = ...` 在改按钮是否禁用。

## 把一个故障缩小到具体一行

只把 JS 中的 `'#count'` 改成 `'#counter'`，保存、刷新再点。文档里没有这个 id，查询结果是 null，代表此处没有找到元素。之后给 null 设置 textContent 会报错。打开控制台，跟随错误里的文件和行号，找到使用 label 的地方，再往上找 label 最早从哪里来。查错误时常需要这样倒回一两步。

<details>
<summary>不用看答案试试　想让页面一打开就显示已借 1 本，最多借 3 本，改哪几处？</summary>

把 span 的初始文字改成 1，`let n = 0` 改成 `let n = 1`，最后比较的 2 改成 3。若只改文字，第一次点击会从内部的 0 算出 1，用户看到数字没动。进一步可以在初始化时也用 n 填入文字，避免两份初值日后不同步。

</details>

[HTML 标准](https://html.spec.whatwg.org/multipage/)　·　[CSS 选择器](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_selectors)　·　[DOM 事件监听](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener)

---

[先猜结果，再一步步核对](../walk.md#walk-click)　·　[← 上一篇](js-data.md)　·　[基础目录](README.md)　·　[查术语与代码符号](symbols.md)　·　[下一篇 →](modules.md)
