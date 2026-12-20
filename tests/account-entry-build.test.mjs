import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deferNativeEntries} from '../scripts/defer-native-entries.mjs';
test('native entry deferral keeps legal closing whitespace and original content inert',()=>{
 for(const end of ['</script>','</script >','</SCRIPT\n >']){
  const result=deferNativeEntries('<script type="module" src="./app.js">original source text'+end);
  assert.ok(result.includes('type="application/x-gamesbank-native"'));assert.ok(result.includes('data-gamesbank-native-type="module"'));assert.ok(result.includes('data-gamesbank-native-src="./app.js"'));assert.ok(result.endsWith('original source text'+end));
 }
 assert.ok(deferNativeEntries("<SCRIPT data-title='a > b' SRC = './app.js'></SCRIPT>").includes('data-gamesbank-native-type="classic"'));
 assert.equal(deferNativeEntries('<script src="/product-bot-ui.mjs"></script >'),'<script src="/product-bot-ui.mjs"></script >');
 assert.throws(()=>deferNativeEntries('<script>unowned inline code</script>'));
});
