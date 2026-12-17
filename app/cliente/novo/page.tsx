"use client";

import { AppFrame } from "@/components/conectaserv-ui";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Category = { id: string; name: string };

const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const maxFileSize = 15 * 1024 * 1024;
const maxFiles = 5;
const maxTotalSize = 40 * 1024 * 1024;

export default function NewClientRequestPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("SP");
  const [neighborhood, setNeighborhood] = useState("");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Category/service chosen on the discovery page is filled automatically.
  // Avoid asking the client to know a professional's name or retype the service.
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    const selectedCategory=params.get("categoria")||"";
    const selectedService=(params.get("servico")||"").trim().slice(0,100);
    if(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(selectedCategory)){
      setCategoryId(selectedCategory);
    }
    if(selectedService)setTitle(selectedService);
  },[]);

  useEffect(() => {
    const supabase = createClient();
    supabase.from("service_categories").select("id,name").eq("is_active", true).order("name")
      .then(({ data, error }) => {
        if (error) setMessage("Não foi possível carregar as categorias.");
        else setCategories(data ?? []);
      });
  }, []);

  function validateFiles(selected: File[]) {
    if (selected.length > maxFiles) return "Selecione até 5 arquivos por pedido.";
    if (selected.some(file => file.size === 0)) return "Não envie arquivos vazios.";
    if (selected.reduce((total,file)=>total+file.size,0)>maxTotalSize) return "Os anexos podem ter até 40 MB no total.";
    if (selected.some(file => !allowedTypes.includes(file.type))) return "Envie somente imagens JPG, PNG, WebP ou arquivos PDF.";
    if (selected.some(file => file.size > maxFileSize)) return "Cada arquivo pode ter no máximo 15 MB.";
    return "";
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const fileError = validateFiles(files);
    if (fileError) { setMessage(fileError); return; }
    if (budgetMin && budgetMax && Number(budgetMin) > Number(budgetMax)) {
      setMessage("O orçamento mínimo não pode ser maior que o máximo.");
      return;
    }

    if (busy) return;
    setBusy(true);
    const supabase = createClient();
    const uploadedPaths: string[] = [];
    let requestId = "";
    let draftCreated = false;
    let publicationAttempted = false;
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("Sua sessão expirou. Entre novamente.");
      requestId = crypto.randomUUID();
      // Keep the request private until files and their references are ready.
      const { error: requestError } = await supabase.from("service_requests").insert({
        id: requestId, client_id: user.id, category_id: categoryId,
        title: title.trim(), description: description.trim(), city: city.trim(),
        state: state.trim().toUpperCase(), neighborhood: neighborhood.trim() || null,
        budget_min: budgetMin ? Number(budgetMin) : null,
        budget_max: budgetMax ? Number(budgetMax) : null, status: "draft",
      });
      if (requestError) throw new Error("Não foi possível preparar o pedido.");
      draftCreated = true;
      for (const file of files) {
        const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100);
        const path = `${user.id}/${requestId}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from("request-files").upload(path, file, {
          contentType: file.type, upsert: false,
        });
        if (uploadError) throw new Error(`Falha ao enviar ${file.name}.`);
        uploadedPaths.push(path);
      }
      if (uploadedPaths.length) {
        const { error: attachmentError } = await supabase.from("request_attachments").insert(
          uploadedPaths.map(storage_path => ({ request_id: requestId, storage_path }))
        );
        if (attachmentError) throw new Error("Não foi possível vincular os anexos ao pedido.");
      }
      publicationAttempted = true;
      const {data:published,error:publishError}=await supabase.rpc("publish_my_service_request",{p_request_id:requestId});
      if(publishError||published!==true)throw new Error("Não foi possível confirmar a publicação.");
      router.replace("/cliente?criado=1");
      router.refresh();
    } catch (error) {
      if(publicationAttempted){
        // A connection failure can occur after the server commits. Never erase
        // uploaded files or retry with a new ID until the actual state is known.
        try{
          const {data}=await supabase.from("service_requests").select("status").eq("id",requestId).maybeSingle();
          if(data?.status==="published"){router.replace("/cliente?criado=1");router.refresh();return;}
        }catch{/* Preserve the draft when network state is uncertain. */}
        setMessage("Não foi possível confirmar a publicação. Confira seus pedidos antes de tentar novamente; os arquivos foram preservados.");
        return;
      }
      let cleanupFailed=false;
      if (uploadedPaths.length) {
        try{const {error:cleanupError}=await supabase.storage.from("request-files").remove(uploadedPaths);cleanupFailed=!!cleanupError;}catch{cleanupFailed=true;}
      }
      if (draftCreated && !cleanupFailed) {
        try{const {error:cleanupError}=await supabase.from("service_requests").delete().eq("id",requestId).eq("status","draft");cleanupFailed=!!cleanupError;}catch{cleanupFailed=true;}
      }
      setMessage((error instanceof Error ? error.message : "Não foi possível publicar seu pedido.")+(cleanupFailed?" Confira seus pedidos ou procure o suporte para revisar o rascunho.":" Tente novamente."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppFrame title="Publicar pedido" active="inicio"><div className="cs-request-form-shell">
      <section className="client-form-wrap">
        <div className="eyebrow"><span className="eyebrow-dot" /> NOVO PEDIDO</div>
        <h1>O que você precisa?</h1>
        <p className="client-form-intro">Descreva o serviço. Seu anúncio será visível publicamente, inclusive para visitantes sem cadastro. Não informe telefone, e-mail, endereço exato ou dados pessoais; o contato acontece dentro do MandaFazer. Os anexos podem ser vistos por profissionais autorizados; não envie documentos pessoais ou dados sensíveis.</p>
        <form className="client-request-form" onSubmit={submit}>
          <label>Categoria do serviço
            <select required value={categoryId} onChange={e => setCategoryId(e.target.value)}>
              <option value="">Selecione uma categoria</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label>Título do pedido<input required maxLength={100} value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex.: Instalação de câmeras em residência" /></label>
          <label>Conte os detalhes<textarea required minLength={15} maxLength={3000} rows={5} value={description} onChange={e => setDescription(e.target.value)} placeholder="Explique o que precisa, quantidades, medidas e qualquer detalhe importante." /></label>
          <div className="client-form-grid">
            <label>Cidade<input required value={city} onChange={e => setCity(e.target.value)} placeholder="Sua cidade" /></label>
            <label>Estado<input required maxLength={2} value={state} onChange={e => setState(e.target.value)} placeholder="SP" /></label>
            <label>Bairro (opcional)<input value={neighborhood} onChange={e => setNeighborhood(e.target.value)} placeholder="Seu bairro" /></label>
          </div>
          <div className="client-form-grid">
            <label>Orçamento mínimo (R$)<input type="number" min="0" step="0.01" value={budgetMin} onChange={e => setBudgetMin(e.target.value)} placeholder="Opcional" /></label>
            <label>Orçamento máximo (R$)<input type="number" min="0" step="0.01" value={budgetMax} onChange={e => setBudgetMax(e.target.value)} placeholder="Opcional" /></label>
          </div>
          <label>Fotos ou documentos (opcional)
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e => setFiles(Array.from(e.target.files ?? []))} />
            <small>JPG, PNG, WebP ou PDF. Até 5 arquivos, 15 MB por arquivo e 40 MB no total.</small>
          </label>
          {files.length > 0 && <p className="selected-files">{files.length} arquivo(s) selecionado(s)</p>}
          {message && <p className="access-message" role="alert">{message}</p>}
          <button className="access-submit" disabled={busy || categories.length === 0}>{busy ? "Publicando pedido..." : "Publicar pedido grátis →"}</button>
        </form>
      </section>
    </div></AppFrame>
  );
}
