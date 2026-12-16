'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync('app/reader.js','utf8');
const bridge=code.slice(code.indexOf('var pending=[];'),code.indexOf('function list('));
let fire,instance,calls=0,last;
function Bridge(){instance=this;this.cancel=function(){};this.call=function(){};}
const ctx={window:{PalmServiceBridge:Bridge},setTimeout:f=>{fire=f;return 1;},clearTimeout:()=>{},Error,JSON};
vm.createContext(ctx);vm.runInContext(bridge,ctx);
function callback(e,r){calls++;last=e||r;}
ctx.call('list',{},callback);fire();assert.match(last.message,/did not respond/);
instance.onservicecallback('{"returnValue":true,"entries":[]}');assert.equal(calls,1);
ctx.call('list',{},callback);instance.onservicecallback('{"returnValue":true,"entries":[]}');assert.equal(last.returnValue,true);assert.equal(calls,2);
ctx.call('list',{},callback);instance.onservicecallback('{"returnValue":false,"errorText":"Denied method call"}');assert.equal(last.message,'Denied method call');
ctx.call('list',{},callback);instance.onservicecallback('not JSON');assert.match(last.message,/Invalid/);
let handlers={};
function Service(){this.register=(name,fn)=>{handlers[name]=fn;};}
const mod={exports:{}};
vm.runInNewContext(fs.readFileSync('service/service.js','utf8'),{require:name=>name==='webos-service'?Service:require(name),module:mod,Buffer});
assert.equal(typeof handlers.list,'function');
let response;handlers.list({sender:'invalid.app',payload:{},respond:r=>{response=r;}});
assert.equal(response.returnValue,false);
handlers.list({sender:'org.leaftv.reader',payload:{path:'/etc'},respond:r=>{response=r;}});
assert.equal(response.returnValue,false);
assert.match(response.errorText,/Outside storage roots/);
handlers.list({sender:'org.leaftv.reader',payload:{},respond:r=>{response=r;}});
assert.equal(response.returnValue,true);assert(Array.isArray(response.entries));
console.log('Storage tests passed');
