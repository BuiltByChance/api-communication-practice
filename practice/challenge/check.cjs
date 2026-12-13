'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== '--answer')) {
  throw new Error('Usage: node check.cjs [--answer]');
}
const solution = require(process.argv[2] === '--answer' ? './answer.cjs' : './work.cjs');

const frame=(eventId,book,version,stock)=>({eventId,book,version,stock});
test('未知与真零',()=>{
  const r=solution();
  assert.equal(r.current('a'),null);
  assert.equal(r.accept(frame('t','a',1,0)),true);
  assert.equal(r.current('a'),0);
});
test('旧快照和同一事件重投',()=>{
  const r=solution(), a=frame('x','a',8,3);
  assert.equal(r.accept(a),true);
  assert.equal(r.accept({...a}),false);
  assert.equal(r.accept(frame('y','a',7,0)),false);
  assert.equal(r.current('a'),3);
});
test('不同事件号也可能是同一版',()=>{
  const r=solution();
  r.accept(frame('u','a',9,2));
  assert.equal(r.accept(frame('v','a',9,2)),false);
});
test('两本书分别推进版本，快照可跨版本',()=>{
  const r=solution();
  r.accept(frame('e1','a',10,5));
  assert.equal(r.accept(frame('e2','b',1,7)),true);
  assert.equal(r.accept(frame('e3','a',13,2)),true);
  assert.deepEqual([r.current('a'),r.current('b')],[2,7]);
});
test('输入对象后来被改写也不影响已经接收的值',()=>{
  const r=solution(), e=frame('e','A',1,1);
  r.accept(e); e.stock=6;
  assert.equal(r.current('A'),1);
});
