import test from 'node:test';
import assert from 'node:assert/strict';
import { OpenAIJarvisClient } from '../core/openai-client.js';

test('API client sends Firebase bearer token and suppresses context by default',async()=>{
 let sent;
 const client=new OpenAIJarvisClient({
  endpoint:'https://example.test/jarvis',
  getIdToken:async()=>'firebase-id-token',
  fetchImpl:async(url,options)=>{sent={url,options,body:JSON.parse(options.body)};return new Response(JSON.stringify({decision:{kind:'chat',reply:'سلام'}}),{status:200,headers:{'Content-Type':'application/json'}});}
 });
 const decision=await client.interpret({message:'سلام',history:[{role:'user',content:'private'}],workspace:{tasks:[{title:'private task'}]}});
 assert.equal(decision.kind,'chat');
 assert.equal(sent.options.headers.Authorization,'Bearer firebase-id-token');
 assert.deepEqual(sent.body.history,[]);
 assert.deepEqual(sent.body.workspace,{tasks:[],routines:[]});
});

test('API client includes context only after explicit opt-in',async()=>{
 let body;
 const client=new OpenAIJarvisClient({
  endpoint:'https://example.test/jarvis',getIdToken:async()=>'token',shareContext:true,
  fetchImpl:async(url,options)=>{body=JSON.parse(options.body);return new Response(JSON.stringify({decision:{kind:'chat',reply:'ok'}}),{status:200});}
 });
 await client.interpret({message:'برنامه‌ام را بررسی کن',history:[{role:'user',content:'سلام'}],workspace:{tasks:[{title:'مطالعه'}]}});
 assert.equal(body.history.length,1);
 assert.equal(body.workspace.tasks[0].title,'مطالعه');
});

test('API client rejects non-success responses without exposing provider internals',async()=>{
 const client=new OpenAIJarvisClient({endpoint:'https://example.test',getIdToken:async()=>'token',fetchImpl:async()=>new Response(JSON.stringify({error:{message:'not authorized'}}),{status:401})});
 await assert.rejects(()=>client.interpret({message:'سلام'}),/نشست ورود معتبر نیست/);
});

import { shouldBlockModeration } from '../api/worker.js';

test('minor safety moderation blocks high-risk categories',()=>{
 assert.equal(shouldBlockModeration({'sexual/minors':true}),true);
 assert.equal(shouldBlockModeration({'self-harm/intent':true}),true);
 assert.equal(shouldBlockModeration({'illicit/violent':true}),true);
 assert.equal(shouldBlockModeration({'violence/graphic':true}),true);
 assert.equal(shouldBlockModeration({harassment:true}),false);
 assert.equal(shouldBlockModeration({}),false);
});
