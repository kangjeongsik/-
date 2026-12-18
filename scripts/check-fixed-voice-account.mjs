import { pathToFileURL } from 'node:url';
import { fixedVoiceProfiles } from '../src/fixed-language-voice.mjs';

export async function checkFixedVoiceAccount({key, fetcher=globalThis.fetch}={}) {
  return Promise.all(Object.entries(fixedVoiceProfiles).map(async ([locale, voice]) => {
    const result = {locale, voice:voice.name, status:'missing_key'};
    if (!key?.trim()) return result;
    try {
      const r = await fetcher(new URL('/v1/voices/'+encodeURIComponent(voice.id), 'https://api.elevenlabs.io'), {
        method:'GET', redirect:'error', headers:{'xi-api-key':key.trim()}, signal:AbortSignal.timeout(4500)
      });
      if (r.status === 401 || r.status === 403) return {...result,status:'credential_or_scope_denied'};
      if (r.status === 404) return {...result,status:'voice_not_available'};
      if (!r.ok) return {...result,status:'provider_unavailable'};
      const data = await r.json();
      if (data?.voice_id !== voice.id) return {...result,status:'identity_mismatch'};
      if (data.sharing?.disable_at_unix != null && data.sharing.disable_at_unix <= Date.now()/1000) return {...result,status:'voice_disabled'};
      return {...result,status:'metadata_confirmed'};
    } catch { return {...result,status:'check_failed'}; }
  }));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = await checkFixedVoiceAccount({key:process.env.ELEVENLABS_VOICE_READ_KEY || process.env.ELEVENLABS_API_KEY});
  console.log(JSON.stringify({check:'read_only_no_generation',results}));
  process.exitCode = results.every(x=>x.status==='metadata_confirmed') ? 0 : 1;
}
