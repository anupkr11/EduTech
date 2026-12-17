import test from "node:test";
import assert from "node:assert/strict";
import {revision} from "../src/components/revision.js";

test("revision follows the latest results and stays scoped to the course",()=>{
 const lesson={id:"sql"};
 const checks=[{id:"props",last:{passed:false}}];
 assert.deepEqual(revision([lesson],checks),[]);
 checks.push({id:"sql",last:{passed:false}});
 lesson.tests=[{input:18,actual:false,expected:true,passed:false}];
 lesson.score=6;
 assert.deepEqual(revision([lesson],checks).map(t=>t.mode),["code","interview","lesson"]);
 lesson.score=7;
 lesson.tests=[{passed:true}];
 assert.deepEqual(revision([lesson],checks).map(t=>t.mode),["lesson"]);
 checks[1].last.passed=true;
 assert.deepEqual(revision([lesson],checks),[]);
});
