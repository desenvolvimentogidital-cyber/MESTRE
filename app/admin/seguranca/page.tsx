import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {hasKnownLeakedPassword} from "@/lib/security/password-breach";
export const dynamic="force-dynamic";

async function authorizedAdmin(){
  const db=await createClient();
  const {data:{user},error}=await db.auth.getUser();
  if(error||!user)notFound();
  const [member,profile]=await Promise.all([
    db.from("admin_members").select("user_id").eq("user_id",user.id).maybeSingle(),
    db.from("profiles").select("account_type").eq("id",user.id).maybeSingle()
  ]);
  if(member.error||profile.error||!member.data||profile.data?.account_type!=="admin")notFound();
  return {db,user};
}

async function changePassword(form:FormData){
  "use server";
  const {db,user}=await authorizedAdmin();
  const current=String(form.get("current")||"");
  const password=String(form.get("password")||"");
  const confirmation=String(form.get("confirmation")||"");
  if(!current||current.length>1024||password.length<12||new TextEncoder().encode(password).length>72||!/[a-zA-ZÀ-ÿ]/.test(password)||!/[0-9]/.test(password)||!/[!@#$%^&*()_+=.?-]/.test(password)||password===current||password!==confirmation)
    redirect("/admin/seguranca?erro=form");
  let leaked:boolean;
  try{leaked=await hasKnownLeakedPassword(password);}catch{redirect("/admin/seguranca?erro=verificacao");}
  if(leaked)redirect("/admin/seguranca?erro=vazada");
  if(!user.email)redirect("/admin/seguranca?erro=atual");
  const {data,error}=await db.auth.signInWithPassword({email:user.email,password:current});
  if(error||data.user?.id!==user.id)redirect("/admin/seguranca?erro=atual");
  const result=await db.auth.updateUser({password});
  if(result.error)redirect("/admin/seguranca?erro=salvar");
  const {error:logoutError}=await db.auth.signOut({scope:"global"});
  if(logoutError){await db.auth.signOut({scope:"local"});redirect("/acesso/admin?senha=alterada&sessao=1");}
  redirect("/acesso/admin?senha=alterada");
}
export default async function AdminSecurity({searchParams}:{searchParams:Promise<{erro?:string}>}){
  await authorizedAdmin();
  const {erro}=await searchParams;
  const errors:Record<string,string>={form:"Confira os campos. Use uma senha nova de 12 a 72 caracteres, com letras, números e símbolo.",vazada:"Essa senha já apareceu em vazamentos. Escolha outra.",verificacao:"A verificação de segurança está indisponível. Tente novamente.",atual:"A senha atual não confere.",salvar:"Não foi possível atualizar a senha."};
  return <main className="mf-admin-console"><div className="mf-admin-content">
    <Link href="/admin" className="cs-small-link">← Administração</Link>
    <h1 className="cs-top-title">Segurança da conta</h1>
    <p>Escolha uma senha exclusiva para a administração. A alteração encerra as sessões e exige novo login.</p>
    <form action={changePassword} className="cs-card cs-proposal-card">
      <label className="cs-form-label">Senha atual<input name="current" type="password" autoComplete="current-password" required maxLength={1024}/></label>
      <label className="cs-form-label">Nova senha<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={72}/></label>
      <label className="cs-form-label">Confirme a nova senha<input name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={72}/></label>
      <p className="cs-hint">Use pelo menos 12 caracteres com letras, números e símbolo. Não envie sua senha pelo suporte.</p>
      {erro&&<p className="cs-error" role="alert">{errors[erro]||"Não foi possível alterar a senha."}</p>}
      <button type="submit" className="cs-button cs-button-orange">Alterar senha</button>
    </form>
  </div></main>;
}
