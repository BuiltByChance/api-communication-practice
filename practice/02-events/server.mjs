import http from 'node:http';
import {readFileSync} from 'node:fs';
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';

const origin='http://127.0.0.1:8332';
const key=randomBytes(32);
const seen=new Set();
let snapshot={version:0,left:0};
const page=readFileSync(new URL('./index.html',import.meta.url));
const wss=new WebSocketServer({noServer:true,maxPayload:1024});
const server=http.createServer(async (req,res)=>{
  const done=(code,body)=>{res.writeHead(code,{'Content-Type':'text/plain'});res.end(body)};
  if (req.headers.host!=='127.0.0.1:8332')return done(400,'host');
  if (req.method==='GET' && req.url==='/'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    return res.end(page);
  }
  // 只供本机演示。发送的是固定的虚构事件，密钥不交给浏览器。
  if(req.method==='POST' && req.url==='/simulate' && req.headers['x-local-demo']==='books'){
    const fixtures=[
      {event:'return-01',version:1,left:1},
      {event:'return-01',version:1,left:1},
      {event:'return-03',version:3,left:2},
      {event:'return-02',version:2,left:0}
    ];
    const results=[];
    for(const item of fixtures){
      const raw=JSON.stringify(item);
      const mac=createHmac('sha256',key).update(raw).digest('hex');
      const r=await fetch(origin+'/hook',{method:'POST',body:raw,
        headers:{'Content-Type':'application/json','X-Books-Signature':mac}});
      results.push(await r.text());
    }
    return done(200,results.join(','));
  }
  if(req.method!=='POST'||req.url!=='/hook')return done(404,'unknown');
  let bytes=0;
  const chunks=[];
  for await (const chunk of req){
    bytes+=chunk.length;
    if(bytes>4096)return done(413,'too large');
    chunks.push(chunk);
  }
  const raw=Buffer.concat(chunks);
  const got=String(req.headers['x-books-signature']??'');
  const expected=createHmac('sha256',key).update(raw).digest();
  if(!/^[\da-f]{64}$/.test(got)||!timingSafeEqual(Buffer.from(got,'hex'),expected))
    return done(401,'unverified');
  let item;
  try {item=JSON.parse(raw.toString('utf8'))} catch {return done(400,'invalid')}
  if(!item || typeof item.event!=='string'||!Number.isSafeInteger(item.version)||
    !Number.isSafeInteger(item.left)||item.left<0)return done(422,'invalid');
  if(seen.has(item.event))return done(200,'duplicate');
  seen.add(item.event);
  if(item.version<=snapshot.version)return done(200,'old');
  snapshot={version:item.version,left:item.left};
  for(const peer of wss.clients)
    if(peer.readyState===WebSocket.OPEN)peer.send(JSON.stringify(snapshot));
  done(200,'updated');
});
server.on('upgrade',(req,socket,head)=>{
  if(req.headers.origin!==origin || req.url!=='/live')return socket.destroy();
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
});
wss.on('connection',ws=>{
  ws.on('error',()=>ws.terminate());
  ws.on('message',text=>{
    if(text.toString()==='snapshot')ws.send(JSON.stringify(snapshot));
  });
});
server.listen(8332,'127.0.0.1',()=>console.log(origin));
