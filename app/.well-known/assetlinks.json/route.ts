import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(){
  const fingerprints=(process.env.ANDROID_APP_SHA256_FINGERPRINTS||"").split(",").map(v=>v.trim().toUpperCase()).filter(v=>/^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(v));
  if(!fingerprints.length)return NextResponse.json([],{status:503,headers:{"Cache-Control":"no-store"}});
  return NextResponse.json([{relation:["delegate_permission/common.handle_all_urls"],target:{namespace:"android_app",package_name:"br.com.mandafazer.app",sha256_cert_fingerprints:[...new Set(fingerprints)]}}],{headers:{"Cache-Control":"public, max-age=300"}});
}
