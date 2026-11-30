// Generic asset source-cache regression, independent of any retired hull.
import test from "node:test";
import assert from "node:assert/strict";
import {createShipSourceCache} from "../../core/ship-source-cache.mjs";
test("EF06 shares one pending source request and one bounded immutable cache entry",async()=>{
 let finish,requests=0;
 const c=createShipSourceCache({maxBytes:10,fetchSource:()=>{requests++;return new Promise(r=>finish=r);}});
 const a=c.acquire(),b=c.acquire();assert.equal(a,b);
 assert.equal(requests,1);finish("mesh");
 assert.equal(await a,"mesh");assert.equal(await c.acquire(),"mesh");
 c.cancelPending();assert.deepEqual(c.audit(),{closed:false,requests:1,hits:2,pending:false,bytes:4});
 c.dispose();assert.equal(c.audit().bytes,0);await assert.rejects(c.acquire(),/disposed/);
});
test("EF06 aborts obsolete fetches and refuses late responses, oversized bytes and stale cache entries",async()=>{
 let signals=[],resolvers=[];
 const c=createShipSourceCache({maxBytes:4,fetchSource:s=>{signals.push(s);return new Promise(r=>resolvers.push(r));}});
 const old=c.acquire(),oldRejected=assert.rejects(old,/cancelled/);
 c.cancelPending();assert.equal(signals[0].aborted,true);
 const next=c.acquire();resolvers[0]("old");await oldRejected;
 resolvers[1]("new");assert.equal(await next,"new");assert.equal(c.audit().bytes,3);
 c.invalidate();const tooLarge=c.acquire(),bad=assert.rejects(tooLarge,/exceeds mobile budget/);
 resolvers[2]("ååå");await bad;assert.equal(c.audit().bytes,0);
 const last=c.acquire(),cancelled=assert.rejects(last,/cancelled/);c.dispose();
 assert.equal(signals[3].aborted,true);resolvers[3]("last");await cancelled;
});
