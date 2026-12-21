import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cityProgressKeys,cityProgressLocales,cityProgressDictionary} from '../cloudflare/city-progress-i18n.mjs';
test('dormant native profile/save UI has complete readable vocabulary in all four existing locales',()=>{
 assert.deepEqual(cityProgressLocales,['en','de','fr','yo']);
 for(const locale of cityProgressLocales){const d=cityProgressDictionary(locale);assert.deepEqual(Object.keys(d),cityProgressKeys);assert.ok(Object.values(d).every(value=>typeof value==='string'&&value.trim().length>0));assert.equal(cityProgressDictionary(locale+'-XX').close,d.close);}
 assert.equal(cityProgressDictionary('de').close,'Schließen');assert.equal(cityProgressDictionary('fr').close,'Fermer');assert.equal(cityProgressDictionary('yo').name,'Orúkọ');
});
