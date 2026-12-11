"use client";
import {useEffect,useRef} from "react";
import {createClient} from "@/lib/supabase/client";
export function trackPromotion(id:string,kind:"view"|"contact"){
  void createClient().rpc("record_promotion_event",{p_provider:id,p_session:null,p_kind:kind}).then(()=>{},()=>{});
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
