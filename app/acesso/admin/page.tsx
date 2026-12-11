import Link from "next/link";
import {redirect} from "next/navigation";
import {Brand,Icon,ThemeSwitch} from "@/components/conectaserv-ui";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
export const metadata={title:"Acesso administrativo | MandaFazer",robots:{index:false,follow:false}};

async function loginAdmin(form:FormData){
  "use server";
  const email=String(form.get("email")||"").trim();
  const password=String(form.get("password")||"");
  if(!email||email.length>254||!password||password.length>1024)redirect("/acesso/admin?erro=1");
  const db=await createClient();
  const {data,error}=await db.auth.signInWithPassword({email,password});
  if(error||!data.user)redirect("/acesso/admin?erro=1");
  const [{data:member,error:memberError},{data:profile,error:profileError}]=await Promise.all([
    db.from("admin_members").select("user_id").eq("user_id",data.user.id).maybeSingle(),
    db.from("profiles").select("account_type").eq("id",data.user.id).maybeSingle(),
  ]);
  if(memberError||profileError||!member||profile?.account_type!=="admin"){
    await db.auth.signOut({scope:"local"});
    redirect("/acesso/admin?erro=1");
  }
  redirect("/admin");
}
export default async function AdminAccess({searchParams}:{searchParams:Promise<{erro?:string;senha?:string;sessao?:string}>}){
  const {erro,senha,sessao}=await searchParams;
  return <main className="cs-auth-shell">
    <section className="cs-auth-main">
      <div className="cs-auth-top-actions"><Link className="cs-small-link" href="/">← Voltar</Link><ThemeSwitch/></div>
      <div className="cs-auth-card">
        <Brand centered/>
        <span className="cs-eyebrow"><Icon name="lock" size={16}/> Acesso restrito</span>
        <h1>Administração</h1>
        <p className="cs-auth-sub">Entre com o e-mail e a senha da conta administrativa já autorizada. Não é necessário criar outra conta.</p>
        <form action={loginAdmin} className="cs-auth-form">
          <label className="cs-label" htmlFor="admin-email">E-mail administrativo</label>
          <div className="cs-auth-field"><Icon name="mail" size={18}/><input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={254}/></div>
          <label className="cs-label" htmlFor="admin-password">Senha</label>
          <div className="cs-auth-field"><Icon name="lock" size={18}/><input id="admin-password" name="password" type="password" autoComplete="current-password" required maxLength={1024}/></div>
          <button type="submit" className="cs-button cs-button-primary">Entrar na administração</button>
        </form>
        {senha==="alterada"&&<p className="cs-success" role="status">Senha atualizada. Entre com sua nova senha.</p>}
        {sessao==="1"&&<p className="cs-error" role="alert">A senha mudou, mas não foi possível confirmar o encerramento de todas as sessões. Revogue as sessões antigas pelo Supabase.</p>}
        {erro&&<p role="alert" className="cs-error">Não foi possível acessar a administração. Confira o e-mail e a senha da conta autorizada. Contas comuns não têm acesso a esta área.</p>}
        <p className="cs-hint">Apenas administradores previamente autorizados podem acessar o painel.</p>
      </div>
    </section>
  </main>;
}
