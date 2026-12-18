import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFixedVoiceAccount } from './check-fixed-voice-account.mjs';
const ids = ['B5QSQFV9Yu7xHDMZJbWb','AP6mVmGgRkbG5mCR7fCS','s2LjOZIlsH2Yu4p6MtAK'];
const all = (rs, status) => assert.deepEqual(rs.map(r=>r.status), [status,status,status]);
test('requires a key without sending a request', async () => all(await checkFixedVoiceAccount({key:' ',fetcher:()=>assert.fail('unexpected fetch')}), 'missing_key'));
test('all three exact IDs are checked with read-only GET', async () => {
  const called = [];
  const results = await checkFixedVoiceAccount({key:'fixture',fetcher: (url,opt)=>{
    assert.equal(url.origin,'https://api.elevenlabs.io');
    assert.equal(opt.method,'GET'); assert.equal(opt.body,undefined); assert.equal(opt.redirect,'error');
    const id = url.pathname.split('/').at(-1); called.push(id);
    return Response.json({voice_id:id});
  }});
  all(results,'metadata_confirmed');
  assert.deepEqual(called.sort(),ids.slice().sort());
  assert.ok(!JSON.stringify(results).includes('fixture'));
});
test('scope denial and unavailable voice are distinct', async () => {
  for (const [code,status] of [[401,'credential_or_scope_denied'],[403,'credential_or_scope_denied'],[404,'voice_not_available'],[429,'provider_unavailable']])
    all(await checkFixedVoiceAccount({key:'fixture',fetcher:()=>new Response(null,{status:code})}),status);
});
test('same name with the other Abigail ID cannot pass', async () => all(await checkFixedVoiceAccount({key:'fixture',fetcher:()=>Response.json({name:'Abigail',voice_id:'7jQ3jNk3Fcw65sWUmzun'})}),'identity_mismatch'));
test('disabled voices and request failures remain blocked', async () => {
  all(await checkFixedVoiceAccount({key:'fixture',fetcher:u=>Response.json({voice_id:u.pathname.split('/').at(-1),sharing:{disable_at_unix:1}})}),'voice_disabled');
  all(await checkFixedVoiceAccount({key:'fixture',fetcher:()=>{throw Error('timeout');}}),'check_failed');
});
