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
