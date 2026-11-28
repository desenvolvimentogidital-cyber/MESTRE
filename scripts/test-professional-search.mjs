import assert from "node:assert/strict";
import {resolveTradeCategory,isDirectProfessionalSearch} from "../lib/professional-search.ts";
const categories=[{id:"a",name:"Reformas e Construção",slug:"reformas-construcao"},{id:"b",name:"Eletricista",slug:"eletricista"},{id:"c",name:"Encanador",slug:"encanador"},{id:"d",name:"Ar-condicionado",slug:"ar-condicionado"}];
for(const [query,id] of [["Pedreiro","a"],["PEDREIROS","a"],["Elétrica","b"],["eletricista","b"],["Encanador","c"],["hidráulica","c"],["ar condicionado","d"]]){
 assert.equal(resolveTradeCategory(query,categories)?.id,id,query);
 assert.equal(isDirectProfessionalSearch(query,"",""),true);
}
assert.equal(resolveTradeCategory("João",categories),undefined);
assert.equal(resolveTradeCategory("assentamento de porcelanato",categories),undefined);
assert.equal(isDirectProfessionalSearch("","a",""),true);
assert.equal(isDirectProfessionalSearch("","","São Paulo"),true);
assert.equal(isDirectProfessionalSearch("","","",true),true);
assert.equal(isDirectProfessionalSearch("","",""),false);
console.log("Pesquisa direta: profissões, nomes, cidade e categorias OK");
