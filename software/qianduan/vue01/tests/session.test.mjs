import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';

const primary = new URL('../src/views/',import.meta.url);
const mirror = new URL('../../../../houduan/views/',import.meta.url);
const storage = () => {
  const values = new Map();
  return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
};

for (const [name,views] of [['primary',primary],['mirror',mirror]]) {
  test(name+' login, transport, refresh, account switch and widget failure',async()=>{
    const session=await import(new URL('session.mjs',views));
    globalThis.localStorage=storage();globalThis.sessionStorage=storage();
    const warnings=new Map();
    globalThis.document={getElementById:id=>warnings.get(id),createElement:()=>({setAttribute(){},remove(){warnings.delete(this.id);}}),body:{appendChild:n=>warnings.set(n.id,n)}};
    globalThis.window={location:{href:'https://app.example/'}};
    try {
      const original=session.secureApi('/api/get_access_token');
      assert.equal(new URL(original).protocol,'https:');
      process.env.VUE_APP_API_BASE='http://insecure.example/';
      assert.throws(()=>session.secureApi('/api/user/login'),/HTTPS/);
      process.env.VUE_APP_API_BASE='http://127.0.0.1:8999/';
      assert.throws(()=>session.secureApi('/api/user/login'),/HTTPS/);
      window.location.href='http://localhost:8000/';
      assert.equal(session.secureApi('/api/user/login'),'http://127.0.0.1:8999/api/user/login');
      window.location.href='http://untrusted.example/';assert.throws(()=>session.secureApi('/api/user/login'),/HTTPS/);
      window.location.href='https://app.example/';process.env.VUE_APP_API_BASE='https://api.example/service';
      assert.equal(session.secureApi('/api/user/login'),'https://api.example/service/api/user/login');
      assert.throws(()=>session.secureApi('//other.example'));
      let requests=0, destroyed=0, options;
      window.CozeWebSDK={WebChatClient:class {constructor(opts){options=opts;} destroy(){destroyed++;}}};
      globalThis.fetch=async(url,init)=>{
        assert.equal(url,'https://api.example/service/api/get_access_token');
        assert.equal(init.headers.Authorization,'Bearer sample-session');
        assert.equal(init.redirect,'error');
        requests++;return {ok:true,json:async()=>({access_token:'temporary-'+requests})};
      };
      await session.mountChat('sample-bot');assert.equal(requests,0);assert(warnings.size);
      assert.throws(()=>session.saveLogin(''));
      localStorage.setItem('token','old-value');session.saveLogin('sample-session');assert.equal(localStorage.getItem('token'),null);
      await Promise.all([session.mountChat('sample-bot'),session.mountChat('sample-bot')]);
      assert.equal(requests,1);assert.equal(options.auth.token,'temporary-1');assert.equal(warnings.size,0);
      const refresh=options.auth.onRefreshToken;
      assert.equal(await refresh(),'temporary-2');
      globalThis.fetch=async()=>({ok:false,status:401});
      await assert.rejects(refresh(),/登录/);assert(warnings.size);
      session.clearLogin();assert.equal(destroyed,1);assert.throws(()=>session.authHeaders());
      session.saveLogin('another-account');await assert.rejects(refresh(),/更改/);
      await session.mountChat('sample-bot');assert(warnings.size);session.clearLogin();
    } finally {delete process.env.VUE_APP_API_BASE;}
  });
  test(name+' Vue consumers contain no long-lived token or credential URL',async()=>{
    for(const name of await readdir(views)){
      if(!name.endsWith('.vue'))continue;
      const src=await readFile(new URL(encodeURIComponent(name),views),'utf8');
      assert(!/pat_[a-z0-9_-]{16,}/i.test(src),name);
      assert(!/response\.data\.api_key|token:\s*this\.token\b|token_sample=|Token候选原始片段/.test(src),name);
      if(/get_rtc_auth/.test(src))assert(/secureApi\('\/api\/get_rtc_auth'\)[\s\S]{0,140}\.\.\.authHeaders\(\)/.test(src),name);
      if(/\/api\/user\/(?:login|register)/.test(src))assert(/secureApi\("\/api\/user\/(?:login|register)"/.test(src),name);
    }
  });
}
