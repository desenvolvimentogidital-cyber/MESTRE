import { supabaseUrl, supabasePublishableKey } from "@/lib/supabase/config";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  // Cadastro e login nunca devem aguardar uma sessão existente para abrir.
  if(request.nextUrl.pathname==="/api/auth/registrar" || request.nextUrl.pathname==="/acesso")return response;
  // The administrative sign-in page is separate from public registration.
  const adminAccess=request.nextUrl.pathname==="/acesso/admin" || request.nextUrl.pathname==="/acesso/admin/";
  const adminPath=request.nextUrl.pathname==="/admin" || request.nextUrl.pathname.startsWith("/admin/");
  function privateHeaders(res:NextResponse){
    res.headers.set("Cache-Control","private, no-store");
    res.headers.set("X-Robots-Tag","noindex, nofollow, noarchive");
    return res;
  }
  if(adminAccess)return privateHeaders(response);
  // Retired admin routes remain unavailable; never revive owner registration.
  if(/^\/admin\/(?:ativar|teste)\/?$/.test(request.nextUrl.pathname))return privateHeaders(response);
  // All real admin routes refresh the session below. The server pages still
  // require an authenticated administrator and return 404 otherwise.
  const protectedPath = /^\/(painel|cliente|prestador|admin|conversas|propostas|perfil|notificacoes|avaliar|denuncias)(\/|$)/.test(request.nextUrl.pathname);
  const url = supabaseUrl;
  const key = supabasePublishableKey;

  if (!url || !key) {
    if(adminPath)return privateHeaders(response);
    return protectedPath
      ? NextResponse.redirect(new URL("/acesso?erro=configuracao", request.url))
      : response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        response.headers.set("Cache-Control", "private, no-store");
      },
    },
  });

  let user = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    user = data.user;
  } catch {
    if(adminPath)return privateHeaders(response);
    if (protectedPath) {
      return privateHeaders(NextResponse.redirect(new URL("/acesso?erro=configuracao", request.url)));
    }
    return response;
  }

  if(adminPath)return privateHeaders(response);
  if (protectedPath && !user) {
    const destination = new URL("/acesso", request.url);
    destination.searchParams.set("redirectTo", request.nextUrl.pathname + request.nextUrl.search);
    return privateHeaders(NextResponse.redirect(destination));
  }
  return protectedPath?privateHeaders(response):response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
