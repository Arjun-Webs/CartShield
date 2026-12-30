import {spawn} from 'node:child_process';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
export const src=path=>readFile(new URL('../extension/'+path,import.meta.url),'utf8');
export const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function browser(){
 const profile=await mkdtemp(join(tmpdir(),'cartshield-test-'));
 const proc=spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new','--enable-unsafe-extension-debugging','--no-first-run','--disable-background-networking','--disable-sync','--remote-debugging-pipe','--user-data-dir='+profile],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let id=0,buffer='';const waits=new Map(),listeners=new Map();
 proc.stdio[4].setEncoding('utf8');
 proc.stdio[4].on('data',chunk=>{
   buffer+=chunk;let i;
   while((i=buffer.indexOf('\0'))!==-1){const msg=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);waits.get(msg.id)?.(msg);listeners.get(msg.method)?.(msg);}
 });
 const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
   const n=++id;const timer=setTimeout(()=>{waits.delete(n);reject(Error('Timeout: '+method))},20000);
   waits.set(n,msg=>{clearTimeout(timer);waits.delete(n);msg.error?reject(Error(msg.error.message)):resolve(msg.result)});
   proc.stdio[3].write(JSON.stringify({id:n,method,params,sessionId})+'\0');
 });
 const {targetId}=await send('Target.createTarget',{url:'about:blank'});
 const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
 const call=(m,p)=>send(m,p,sessionId);
 const evaluate=async expression=>{
   const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
   if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
   return r.result.value;
 };
 return {evaluate,call,send,on:(name,fn)=>listeners.set(name,fn),close:async()=>{await send('Browser.close').catch(()=>{});await delay(500);await rm(profile,{recursive:true,force:true,maxRetries:4})}};
}
