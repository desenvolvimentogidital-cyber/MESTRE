const base="https://mandafazer.invalid";
/** Only an ordinary relative application path can become a post-auth destination. */
export function safeLocalPath(value:string|null|undefined):string{
 if(!value||!value.startsWith("/")||value.startsWith("//")||/[\\\x00-\x20\x7f]/.test(value))return "/painel";
 try{
  const u=new URL(value,base);
  if(u.origin!==base||u.pathname.startsWith("//")||/%(?:2f|5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(u.pathname))return "/painel";
  return u.pathname+u.search+u.hash;
 }catch{return "/painel";}
}
/** Reject browser requests originating at a different site. Non-browser tools
 * may omit Origin and Fetch Metadata; authentication and RLS remain mandatory. */
export function foreignMutation(headers:Headers,origin:string):boolean{
 const supplied=headers.get("origin");
 return (supplied!==null&&supplied!==origin)||headers.get("sec-fetch-site")==="cross-site";
}
