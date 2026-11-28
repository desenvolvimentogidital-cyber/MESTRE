/** Resolve common trade names to the actual registered service category.
 * Other searches retain their text so names and specific activities still work.
 */
export type SearchCategory={id:string;name:string;slug?:string};
export function normalizeTrade(value:string){
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR").replace(/[^a-z0-9]+/g," ").trim();
}
const aliases:Record<string,string[]>={
 "reformas-construcao":["pedreiro","pedreira","pedreiros","pedreiras","construcao","construcao civil","reforma","reformas","obras","alvenaria"],
 "eletricista":["eletricista","eletricistas","eletrica","servicos eletricos"],
 "encanador":["encanador","encanadora","encanadores","encanadoras","hidraulica","bombeiro hidraulico"],
 "ar-condicionado":["ar condicionado","climatizacao","tecnico de ar condicionado"],
};
export function resolveTradeCategory(query:string,categories:SearchCategory[]){
 const term=normalizeTrade(query);
 if(!term)return undefined;
 return categories.find(c=>normalizeTrade(c.name)===term||normalizeTrade(c.slug||"")===term)
   ||categories.find(c=>Object.entries(aliases).some(([slug,names])=>names.includes(term)&&normalizeTrade(c.slug||c.name)===normalizeTrade(slug)));
}
export function isDirectProfessionalSearch(query:string,category:string,city:string,submitted=false){
 return submitted||Boolean(query.trim()||category||city.trim());
}
