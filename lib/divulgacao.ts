export const plans = [
  {tier:1,name:"Impulsionamento",days:7,cents:990,description:"Prioridade nas buscas da sua categoria e região."},
  {tier:2,name:"Destaque",days:15,cents:1990,description:"Prioridade nas buscas e presença na faixa de destaques da página inicial."},
  {tier:3,name:"Premium",days:30,cents:3990,description:"Maior prioridade nas buscas e nos destaques da página inicial."},
] as const;
export const partnerPlans = [
  {name:"Local",days:7,cents:4990},
  {name:"Parceiro",days:15,cents:8990},
  {name:"Mensal",days:30,cents:14990},
] as const;
export const money=(cents:number)=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(cents/100);
export const dateLabel=(value:string)=>new Intl.DateTimeFormat("pt-BR",{dateStyle:"short",timeZone:"America/Sao_Paulo"}).format(new Date(value));
export const daysLeft=(value:string)=>Math.max(0,Math.ceil((Date.parse(value)-Date.now())/86400000));
