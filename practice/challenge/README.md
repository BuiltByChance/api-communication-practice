# 改错挑战 · 订阅刚刚显示有货，怎么又变回了售罄

[专题首页](../../README.md)　·　[技术索引](../index.md)　·　[闭卷自测](../quiz.md)

**目标**　让同一书目的全量库存快照抵御重投和乱序，区分回调确认与页面更新。

**实测**　Node.js 24。已验证初始实现触发失败，参考实现通过同一套 5 项检查。

## 先复现失败

工作目录 `practice/challenge`。运行环境为 Node.js 24，无需 npm 安装。初始文件特意保留了问题，第一次出现失败属于预期。只改 [work.cjs](work.cjs)，保留 [检查程序](check.cjs) 作为对照。

上游通过 Webhook 先后送来书 A 的版本 8、版本 7 和版本 8 的第二次投递。浏览器只需要最新库存。每份报文已通过入口检查，含 `eventId`、`book`、`version` 和非负整数 `stock`，业务版本在每个书号内严格递增。每一帧都是**完整快照**，允许跳过版本。

```sh
node check.cjs
```

修好后用 `node check.cjs --answer` 对照。

## 写下预测后再改

`solution()` 构造接收器。`accept(event)` 的返回值在首次推进某本书的业务版本时为 true，其余为 false。`current(book)` 在未知时返回 null，有库存为零的书仍需返回 0。

1. 纸上准备两本书。书 A 的版本 10 和书 B 的版本 1 谁更新？能把版本放在同一个全局变量里吗？
2. 分别改变事件编号和业务版本，测试「同编号重投」和「新编号承载旧快照」。
3. `accept` 返回 false 只表示无须向页面再推送。持久接收以后，重复事件也可以正常确认，避免合作方一直重试。

**[work.cjs](work.cjs)**

```js
module.exports = function createReceiver() {
  const books = new Map();
  return {
    accept(event) {
      books.set(event.book, event.stock);
      return true;
    },
    current(book) {
      return books.get(book) || null;
    }
  };
};
```

## 对照答案

<details>
<summary>先尝试自己修好，再展开看原因和参考代码</summary>

事件编号解决重复投递，按书号保存的最高版本解决乱序。先判断事件是否见过，再按业务键比较版本。这里存放两份原始值，防止调用者修改输入对象影响已保存结果。`?.` 与 `??` 保留合法的零。练习中的 Set 只在这个接收器的一次生命周期内有效。跨进程要用有保留策略的持久记录，并将去重记录与业务更新放入同一事务。

**[answer.cjs](answer.cjs)**

```js
module.exports = function createReceiver() {
  const seen = new Set();
  const books = new Map();
  return {
    accept({eventId, book, version, stock}) {
      if (seen.has(eventId)) return false;
      seen.add(eventId);
      const prev = books.get(book);
      if (prev && version <= prev.version) return false;
      books.set(book, {version, stock});
      return true;
    },
    current(book) {
      return books.get(book)?.stock ?? null;
    }
  };
};
```

</details>

## 再加一条测试

将完整的 `stock: 3` 改成增量 `delta: 1`，让版本 7 暂时丢失。构造一个说明跳到版本 8 会算错的反例，再写出补读快照或按序回放的恢复方案。

[Map 的键与读取](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map)　·　[Webhook 处理建议](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks)

**回到对应章节**　[01-graphql](../01-graphql/README.md)　·　[02-events](../02-events/README.md)

---

**全部文件**　[answer.cjs](answer.cjs)　·　[check.cjs](check.cjs)　·　[work.cjs](work.cjs)

[专题首页](../../README.md)　·　[技术索引](../index.md)　·　[闭卷自测](../quiz.md)
