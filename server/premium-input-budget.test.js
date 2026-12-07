import assert from "node:assert/strict";
import test from "node:test";
import {prepareReport} from "./report.js";
import {compactGroups,compactRequest,premiumFocus} from "./premium-compact.js";

for(const person of [{birth:"1992-06-15",time:"11:50",gender:"female"},{birth:"2009-02-02",timeUnknown:true,gender:"male"}]){
  test("compact request removes out-of-scope payload while retaining selected evidence: "+person.birth,()=>{
    const prepared=prepareReport("premium",{person},"2026-12-07");
    const focus=premiumFocus(prepared);
    for(const group of compactGroups){
      const {input,schema}=compactRequest(prepared,group,focus);
      assert.deepEqual(Object.keys(schema.properties.sections.properties),group.keys);
      assert.equal(Object.hasOwn(input.charts[0],"luck"),false);
      assert.deepEqual(input.charts[0].analysis,prepared.evidence.charts[0].analysis);
      assert.deepEqual(input.profiles,prepared.evidence.profiles);
      const before={...input,charts:prepared.evidence.charts,life:prepared.adaptation.people[0]};
      assert(JSON.stringify(input).length<JSON.stringify(before).length);
      if(group.id==="identity"){
        assert.deepEqual(input.past,focus.past);
        assert.deepEqual(input.life.talent,prepared.adaptation.people[0].talent);
      }else assert.equal(Object.hasOwn(input.life,"talent"),false);
      if(group.id==="timing"){
        assert.deepEqual(input.decade,[focus.current,focus.next].filter(Boolean));
        assert.deepEqual(input.annual,focus.years);
        assert.deepEqual(input.monthly,focus.months);
        assert.equal(Boolean(input.birthTimeUnknown),Boolean(person.timeUnknown));
      }
    }
  });
}
