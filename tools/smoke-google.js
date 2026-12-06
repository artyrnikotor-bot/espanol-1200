/* Run against a localhost build with a fixture public client ID. No real Google requests. */
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const origin = process.env.TEST_URL || 'http://127.0.0.1:8137/';
const opts = process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {};
(async () => {
  const b = await chromium.launch(opts);
  try {
    const p = await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
    let subject = '12345', cloud = '', errors = [];
    p.on('pageerror', err => errors.push(err.message));
    await p.route('https://accounts.google.com/gsi/client', r => r.fulfill({contentType:'text/javascript',
      body:`window.google={accounts:{oauth2:{initTokenClient(o){return{requestAccessToken(){o.callback({access_token:'fixture',expires_in:3600,scope:o.scope})}}}}}}`}));
    await p.route('https://www.googleapis.com/**', async r => {
      const url = new URL(r.request().url()), method = r.request().method();
      const headers = {'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'};
      if (method === 'OPTIONS') return r.fulfill({status:204,headers});
      assert.equal(r.request().headers().authorization, 'Bearer fixture');
      if (url.pathname.endsWith('userinfo')) return r.fulfill({headers,json:{sub:subject,email:subject+'@example.com',email_verified:true}});
      if (method === 'POST' && url.pathname === '/upload/drive/v3/files') {
        const raw = r.request().postData(), boundary = r.request().headers()['content-type'].split('boundary=')[1];
        const parts = raw.split('--'+boundary);
        assert.deepEqual(JSON.parse(parts[1].split('\r\n\r\n')[1].trim()).parents,['appDataFolder']);
        cloud = parts[2].split('\r\n\r\n')[1].trim();
        assert(!cloud.includes('fixture'));
        return r.fulfill({headers,json:{id:'fixtureFile'}});
      }
      if (url.pathname === '/drive/v3/files') {
        assert.equal(url.searchParams.get('spaces'),'appDataFolder');
        return r.fulfill({headers,json:{files:cloud && subject==='12345'?[{id:'fixtureFile'}]:[]}});
      }
      if (url.pathname === '/drive/v3/files/fixtureFile') return r.fulfill({headers,contentType:'application/json',body:cloud});
      throw Error('unexpected request: '+url.pathname);
    });
    const act = name => p.locator('[data-act="'+name+'"]').click();
    const settings = () => p.locator('[data-act="go"][data-to="settings"]').click();
    const google = () => p.locator('[data-act="go"][data-to="google"]').click();
    await p.goto(origin);
    await act('welcomeDone');
    await settings(); await google(); await act('googleIn');
    await p.getByText('12345@example.com',{exact:true}).waitFor();
    await p.evaluate(() => {Store.get().answers['greetings-001']={c:1,w:0,last:1,t:Date.now()}; Store.save();});
    await act('googleSave');
    await p.getByText('Прогрес збережено на Google Drive.').waitFor();
    assert(cloud.includes('greetings'));
    await p.evaluate(() => Store.resetAll());
    await act('googleRestore');
    await p.getByRole('button',{name:'Об’єднати',exact:true}).click();
    await p.getByText('Прогрес із Google Drive додано.').waitFor();
    assert.equal(await p.evaluate(() => Store.get().answers['greetings-001'].c),1);
    await act('googleOut');
    assert.equal(await p.evaluate(() => Object.keys(Store.get().answers).length),0);
    subject='23456';
    await act('googleIn');
    await p.getByText('23456@example.com',{exact:true}).waitFor();
    assert.equal(await p.evaluate(() => Object.keys(Store.get().answers).length),0);
    assert.deepEqual(errors,[]);
    console.log('Google mocked sign-in, Drive private backup/restore and profile isolation passed.');
  } finally { await b.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
