"use client";
import {useEffect,useRef} from "react";
import {createClient} from "@/lib/supabase/client";
function sessionId(){
  try{let id=sessionStorage.getItem("mf-promotion-session");if(!id){id=crypto.randomUUID();sessionStorage.setItem("mf-promotion-session",id);}return id;}catch{return null;}
}
export function trackPromotion(id:string,kind:"view"|"contact"){
  const session=sessionId();if(!session)return;
  void createClient().rpc("record_promotion_event",{p_provider:id,p_session:session,p_kind:kind}).then(()=>{},()=>{});
}
export function PromotionImpression({id}:{id:string}){
  const ref=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const node=ref.current;if(!node)return;
    const parent=node.parentElement;if(!parent)return;
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=0.5)){
        trackPromotion(id,"view");observer.disconnect();
      }
    },{threshold:0.5});
    observer.observe(parent);return()=>observer.disconnect();
  },[id]);
  return <span ref={ref} aria-hidden="true" style={{display:"none"}}/>;
}
