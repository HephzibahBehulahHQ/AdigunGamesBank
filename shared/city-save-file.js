// Product-owned City native file envelope. It contains progress, never account
// credentials/owner claims. Preparing a download is not disk-save confirmation.
import {CITY_NATIVE_CODEC_ID,validateCityNativeState} from './city-native-codec.js';
const bytes=new TextEncoder();
function title(name){if(typeof name!=='string'||!name.trim()||[...name].length>120||bytes.encode(name).length>480||/\p{Cc}/u.test(name))throw Error('invalid-name');return name;}
export function citySaveFileName(name){title(name);let safe=name.replace(/[\\/:*?"<>|]/g,'_').replace(/[. ]+$/g,'').trim();if(!safe)safe='City progress';if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(safe))safe='_'+safe;return safe+'.adigun-city.json';}
export function encodeCitySaveFile(name,nativeState){
 const value={format:'adigun-city-save',version:1,gameId:'game26',codecId:CITY_NATIVE_CODEC_ID,name:title(name),nativeState:validateCityNativeState(nativeState)};
 const content=JSON.stringify(value,null,2)+'\n';if(bytes.encode(content).length>270336)throw Error('native-file-too-large');return Object.freeze({fileName:citySaveFileName(name),content,mimeType:'application/json',durable:false});
}
export function decodeCitySaveFile(content){
 if(typeof content!=='string'||bytes.encode(content).length>270336)throw Error('invalid-native-file');let value;try{value=JSON.parse(content);}catch{throw Error('invalid-native-file');}
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['format','version','gameId','codecId','name','nativeState'].includes(key)))throw Error('invalid-native-file');
 if(value.format!=='adigun-city-save'||value.version!==1||value.gameId!=='game26'||value.codecId!==CITY_NATIVE_CODEC_ID)throw Error('unsupported-native-format');
 return Object.freeze({...value,name:title(value.name),nativeState:validateCityNativeState(value.nativeState)});
}
