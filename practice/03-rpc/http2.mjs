import {createServer,connect} from 'node:http2';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const server=createServer();
let sessions=0;
server.on('session',()=>sessions++);
server.on('stream',(s,h)=>{
  const path=h[':path'];
  setTimeout(()=>{
    if(!s.destroyed){
      s.respond({':status':200});
      s.end(path);
    }
  },path==='/cover'?160:5);
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const client=connect('http://127.0.0.1:'+server.address().port);
const finished=[];
async function get(path){
  const s=client.request({':path':path,':method':'GET'});
  s.end();
  let text='';
  for await(const buf of s)text+=buf;
  finished.push(text);
  console.log('stream',s.id,text);
}
try {
  await Promise.all([get('/cover'),get('/title')]);
  console.log('sessions',sessions);
  assert.equal(sessions,1);
  assert.deepEqual(finished,['/title','/cover']);
} finally {
  client.close();
  server.close();
}
