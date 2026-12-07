// Jet Dogfight - Public Rooms registry (Fly.io, Singapore)
// Tiny: only stores room list. Gameplay stays P2P, never passes through here.
const http = require('http');
const rooms = new Map(); // hostId -> {room + lastSeen}
const TTL = 15000; // host must heartbeat every 5s, else room drops
function send(res, code, obj){ res.writeHead(code, {'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,DELETE,OPTIONS','Access-Control-Allow-Headers':'Content-Type'}); res.end(JSON.stringify(obj)); }
const server = http.createServer((req,res)=>{
  if(req.method==='OPTIONS') return send(res,200,{ok:true});
  const url = new URL(req.url, 'http://x');
  if(req.method==='GET' && url.pathname==='/'){ return send(res,200,{ok:true, rooms: rooms.size, service:'jet-dogfight-rooms'}); }
  if(req.method==='GET' && url.pathname==='/rooms'){
    const now=Date.now();
    for(const [k,v] of rooms) if(now-v.lastSeen>TTL) rooms.delete(k);
    return send(res,200,{rooms:[...rooms.values()].map(({lastSeen,...r})=>r)});
  }
  if(req.method==='POST' && url.pathname==='/rooms'){
    let body=''; req.on('data',c=>body+=c); req.on('end',()=>{
      try{ const r=JSON.parse(body||'{}'); if(!r.host && !r.id) return send(res,400,{error:'host required'});
        const id=String(r.host||r.id).slice(0,64);
        rooms.set(id,{id, host:id, name:String(r.name||'Room').slice(0,28), mode:String(r.mode||'Deathmatch').slice(0,30), map:String(r.map||'Sea + Coast').slice(0,30), players:Math.max(1,Math.min(99,+r.players||1)), maxPlayers:Math.max(2,Math.min(99,+r.maxPlayers||20)), started:!!r.started, lastSeen:Date.now()});
        return send(res,200,{ok:true});
      }catch(e){ return send(res,400,{error:'bad json'}); }
    }); return;
  }
  if(req.method==='DELETE' && url.pathname.startsWith('/rooms/')){
    rooms.delete(decodeURIComponent(url.pathname.slice(7))); return send(res,200,{ok:true});
  }
  return send(res,404,{error:'not found'});
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=>console.log('rooms server on '+PORT));
