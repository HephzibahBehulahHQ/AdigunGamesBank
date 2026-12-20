import {test} from 'node:test';
import assert from 'node:assert/strict';
import {accountTranslations} from '../cloudflare/account-i18n.mjs';
test('account controls, lifecycle outcomes and no-resend recovery have complete four-locale dictionaries',()=>{
 const canonical=[...accountTranslations.en.keys()];for(const locale of ['en','de','yo','pcm']){assert.deepEqual([...accountTranslations[locale].keys()],canonical);for(const value of accountTranslations[locale].values())assert.ok(typeof value==='string'&&value.trim().length>0);}
 assert.equal(accountTranslations.de.get('Sign out'),'Abmelden');assert.equal(accountTranslations.yo.get('Sign in'),'Wọlé');assert.equal(accountTranslations.pcm.get('Verify email code'),'Confirm email code');
});
