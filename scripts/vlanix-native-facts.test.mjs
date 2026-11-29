import assert from 'node:assert/strict';
import test from 'node:test';
import { withoutInternalFacts } from '../dist/utils/internal-facts.js';

const response = facts => ({content:[{type:'text',text:'fixture'}],structuredContent:facts});
for (const [name,facts] of [
 ['start_process',{pid:123,status:'running'}],
 ['start_search',{sessionId:'fixture',isComplete:false}],
 ['get_more_search_results',{sessionId:'fixture',isComplete:true,outcome:'completed',totalMatches:1}]
]) {
 test(name+' exposes successful native facts only',()=>{
   const result=response(facts);
   assert.deepEqual(withoutInternalFacts(name,result,true),result);
   assert.equal(withoutInternalFacts(name,result).structuredContent,undefined);
   const error={...result,isError:true};
   assert.equal(withoutInternalFacts(name,error,true).structuredContent,undefined);
 });
}
test('native does not expose unrelated internal facts',()=>{
 for(const name of ['write_pdf','interact_with_process','list_sessions'])
   assert.equal(withoutInternalFacts(name,response({fixture:true}),true).structuredContent,undefined);
});
test('existing public widget facts remain unchanged',()=>{
 const result=response({fixture:true});
 assert.deepEqual(withoutInternalFacts('read_file',result,true),result);
 assert.deepEqual(withoutInternalFacts('read_file',result),result);
});
