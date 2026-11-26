import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {mergeRules} from "../tools/setup-enter.mjs";
const fragment=await readFile(new URL("../tools/fighttab.rules.fragment",import.meta.url),"utf8");
for(const [variable,eol] of [["database","\n"],["db","\r\n"]]){
  test("merge preserves existing unrelated rules and is repeatable for "+variable,()=>{
    const source=["rules_version = '2';","// match /databases/{wrong}/documents {",
      "service cloud.firestore {","  match /databases/{"+variable+"}/documents {",
      "    match /argportal/{doc} { allow read: if true; }","  }","}"].join(eol);
    const updated=mergeRules(source,fragment),idx=source.indexOf("documents {",source.indexOf("service cloud.firestore"))+"documents {".length;
    assert.ok(updated.startsWith(source.slice(0,idx)));assert.ok(updated.endsWith(source.slice(idx)));
    assert.ok(updated.includes("$("+variable+")"));assert.equal(mergeRules(updated,fragment),updated);
  });
}
test("ambiguous and locally edited rules stop cleanly",()=>{
  const source="service cloud.firestore { match /databases/{database}/documents { } }";
  assert.throws(()=>mergeRules(source+source,fragment));assert.throws(()=>mergeRules("{}",fragment));
  const deployed=mergeRules(source,fragment);assert.throws(()=>mergeRules(deployed.replace("20000","21000"),fragment));
});
