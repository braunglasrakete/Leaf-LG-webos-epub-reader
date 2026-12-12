'use strict';
var fs=require('fs'), path=require('path');
var roots=['/tmp/usb','/media/usb','/mnt/usb','/media/internal','/media/developer'];
function allowed(p){return roots.some(function(r){return p===r||p.indexOf(r+'/')===0;});}
function safe(p){if(typeof p!=='string'||!allowed(path.resolve(p)))throw Error('Outside storage roots');var real=fs.realpathSync(p);if(!allowed(real))throw Error('Outside storage roots');return real;}
function list(p){if(!p)return roots.filter(function(r){try{return fs.statSync(r).isDirectory();}catch(e){return false;}}).map(function(r){return {name:r,path:r,dir:true};});p=safe(p);return fs.readdirSync(p).sort().reduce(function(a,n){try{var q=safe(path.join(p,n)),s=fs.statSync(q);if(s.isDirectory()||(s.isFile()&&/\.epub$/i.test(n)))a.push({name:n,path:q,dir:s.isDirectory()});}catch(e){}return a;},[]).slice(0,2000);}
function read(p,offset){p=safe(p);var s=fs.statSync(p);if(!s.isFile()||!/\.epub$/i.test(p)||s.size>64*1024*1024)throw Error('Not an EPUB or exceeds 64 MiB');if(typeof offset!=='number'||offset<0||offset%1||offset>s.size)throw Error('Bad offset');var b=Buffer.alloc?Buffer.alloc(Math.min(192*1024,s.size-offset)):new Buffer(Math.min(192*1024,s.size-offset));var fd=fs.openSync(p,'r'),n;try{n=fs.readSync(fd,b,0,b.length,offset);}finally{fs.closeSync(fd);}return {data:b.slice(0,n).toString('base64'),total:s.size,next:offset+n};}
module.exports={list:list,read:read};
if(require.main===module){var Service=require('webos-service'),svc=new Service('org.leaftv.reader.service');['list','read'].forEach(function(method){svc.register(method,function(m){try{var p=m.payload||{},r=method==='list'?{entries:list(p.path)}:read(p.path,p.offset);r.returnValue=true;m.respond(r);}catch(e){m.respond({returnValue:false,errorText:e.message});}});});}
