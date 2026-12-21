import {test} from 'node:test';
import assert from 'node:assert/strict';
import {citySaveFileName,encodeCitySaveFile,decodeCitySaveFile} from '../shared/city-save-file.js';
const state={'adigun-city-active-run':'{ "contract":0,"stop":1,"x":-66,"z":31,"yaw":0,"seconds":10 }'};
test('named City native file roundtrip preserves exact progress strings and makes no disk-save claim',()=>{
 const prepared=encodeCitySaveFile('Ọ̀nà Ìlú',state),opened=decodeCitySaveFile(prepared.content);assert.equal(prepared.durable,false);assert.equal(prepared.fileName,'Ọ̀nà Ìlú.adigun-city.json');assert.equal(opened.name,'Ọ̀nà Ìlú');assert.equal(opened.nativeState['adigun-city-active-run'],state['adigun-city-active-run']);assert.equal(opened.gameId,'game26');
});
test('native file import rejects unsupported versions, credentials/owner claims and corrupt formats',()=>{
 const value=JSON.parse(encodeCitySaveFile('City',state).content);for(const extra of [{version:2},{ownerId:'untrusted'},{password:'forbidden-fixture-field'},{codecId:'future'}])assert.throws(()=>decodeCitySaveFile(JSON.stringify({...value,...extra})),/unsupported-native-format|invalid-native-file/);
 assert.throws(()=>decodeCitySaveFile('not JSON'),/invalid-native-file/);assert.throws(()=>encodeCitySaveFile('City',{unknown:'data'}),/invalid-native-city-state/);
});
test('download filenames preserve human names while avoiding path separators and reserved device basenames',()=>{
 assert.equal(citySaveFileName('Depot / West'),'Depot _ West.adigun-city.json');assert.equal(citySaveFileName('CON'),'_CON.adigun-city.json');assert.equal(citySaveFileName('Trip. '),'Trip.adigun-city.json');assert.throws(()=>citySaveFileName(''),/invalid-name/);
});
