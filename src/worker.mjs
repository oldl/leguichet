const reply = (value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
async function read(bucket,key){const item=await bucket.get(key);return item?item.json():{}}
async function roster(bucket){
 const current=(await read(bucket,'duty.json')).name||'';
 const names=new Set(['Olivier']);let cursor;
 do{const page=await bucket.list({prefix:'po/',cursor});for(const item of page.objects)names.add(decodeURIComponent(item.key.slice(3)));cursor=page.truncated?page.cursor:undefined}while(cursor);
 if(current)names.add(current);return {current,names:[...names].sort((a,b)=>a.localeCompare(b,'fr'))}
}
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname.replace(/\/$/,'')||'/',bucket=env.BUCKET;
 if(request.method==='GET'){
  if(path==='/api/message')return reply(await read(bucket,'current-message.json'));
  if(path==='/api/duty')return reply(await roster(bucket));
  if(path==='/api/screen'){const [message,duty]=await Promise.all([read(bucket,'current-message.json'),read(bucket,'duty.json')]);return reply({...message,...duty})}
  const pages={'/':BOARD,'/ecran':BOARD,'/regie':REGIE,'/tickets':TICKETS};
  if(Object.hasOwn(pages,path))return new Response(pages[path],{headers:{'Content-Type':'text/html;charset=utf-8'}});
  return reply({},404)
 }
 if(!['/api/message','/api/duty'].includes(path)||request.method!=='POST')return reply({},405);
 if(request.headers.get('Origin')!==url.origin)return reply({},403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({},415);
 const payload=await request.json().catch(()=>null);
 if(path==='/api/message'){
  const text=payload?.text?.trim?.();if(!text||text.length>160)return reply({},400);
  await bucket.put('current-message.json',JSON.stringify({text}));return reply({text})
 }
 if(typeof payload?.name!=='string')return reply({},400);
 const name=payload.name.trim();if(name==='*'||name.length>60)return reply({},400);
 if(name)await bucket.put('po/'+encodeURIComponent(name),name);
 await bucket.put('duty.json',JSON.stringify({name}));return reply(await roster(bucket))
}};
