"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
type Banner={id:string;company:string;headline:string;target_url:string};
export function PartnerBanner(){
  const [banners,setBanners]=useState<Banner[]>([]);
  const [index,setIndex]=useState(0);
  useEffect(()=>{
    let live=true;
    void createClient().rpc("active_partner_banners").then(({data})=>{if(live)setBanners((data||[]) as Banner[]);});
    return()=>{live=false;};
  },[]);
  useEffect(()=>{if(banners.length<2||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;const timer=window.setInterval(()=>setIndex(i=>i+1),15000);return()=>window.clearInterval(timer);},[banners.length]);
  if(!banners.length)return <div style={{textAlign:"center",padding:"8px 0"}}><Link className="cs-small-link" href="/anunciar">Anuncie sua empresa</Link></div>;
  const b=banners[index%banners.length];
  return <aside aria-label="Publicidade" className="cs-card" style={{margin:"12px 14px",padding:12,display:"flex",gap:8,alignItems:"center"}}>
    <div style={{flex:1,minWidth:0}}><small className="cs-hint">Publicidade · {b.company}</small><p style={{margin:"3px 0",fontSize:14,fontWeight:700}}>{b.headline}</p>
    <a className="cs-small-link" href={b.target_url} target="_blank" rel="noopener noreferrer sponsored">Conhecer empresa</a></div>
    {banners.length>1&&<button type="button" className="cs-button cs-button-outline" onClick={()=>setIndex(i=>i+1)} aria-label="Próximo anúncio">›</button>}
    <Link className="cs-small-link" href="/anunciar">Anuncie</Link>
  </aside>;
}
