import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cityProgressKeys,cityProgressLocales,cityProgressDictionary} from '../cloudflare/city-progress-i18n.mjs';
test('dormant native profile/save UI has complete readable vocabulary for the actual product interface locales',()=>{
 const source=readFileSync(new URL('../assets/interface-controls.js',import.meta.url),'utf8'),supported=JSON.parse(source.match(/const supportedLanguages=(\[[^;]+\]);/)[1].replaceAll("'",'"'));for(const locale of supported)assert.ok(cityProgressLocales.includes(locale),'Missing product locale '+locale);assert.match(cityProgressDictionary('pcm').unconfirmed,/We no fit confirm/);
 for(const locale of cityProgressLocales){const d=cityProgressDictionary(locale);assert.deepEqual(Object.keys(d),cityProgressKeys);assert.ok(Object.values(d).every(value=>typeof value==='string'&&value.trim().length>0));assert.equal(cityProgressDictionary(locale+'-XX').close,d.close);}
 assert.equal(cityProgressDictionary('de').close,'Schließen');assert.equal(cityProgressDictionary('fr').close,'Fermer');assert.equal(cityProgressDictionary('yo').name,'Orúkọ');
});
