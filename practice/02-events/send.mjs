const url='http://127.0.0.1:8332';
const r=await fetch(url+'/simulate',{method:'POST',headers:{'X-Local-Demo':'books'}});
console.log(r.status,await r.text());
