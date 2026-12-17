import {foreignMutation} from "@/lib/security/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if(foreignMutation(request.headers,request.nextUrl.origin))return NextResponse.json({error:"Origem inválida."},{status:403,headers:{"Cache-Control":"no-store"}});
  const supabase = await createClient();
  const id=request.cookies.get("mf_push_device")?.value;
  if(id){try{const {data:{user}}=await supabase.auth.getUser();if(user)await supabase.from("mf_push_devices").delete().eq("id",id).eq("user_id",user.id);}catch{}}
  await supabase.auth.signOut();
  const response=NextResponse.redirect(new URL("/", request.url), { status: 303 });
  response.cookies.delete("mf_push_device");
  return response;
}
