# MandaFazer Android (candidato TWA)
Package ID proposto: br.com.mandafazer.app. Confirmar antes de registrar a primeira versão no Play Console, pois depois não pode ser alterado para o mesmo aplicativo.
A TWA utiliza a versão online de mestre-rho.vercel.app. A compilação automatizada gera APK debug e AAB release sem assinatura. O AAB sem assinatura NÃO é publicável.
Para iniciar localmente, use JDK 17, Gradle 8.13 e Android SDK 36: gradle :app:assembleDebug :app:bundleRelease :app:lintDebug.
O certificado debug é apenas de teste. Para o aplicativo final, criar ou utilizar chave de upload sob custódia do titular e Google Play App Signing. Não publicar chaves privadas no GitHub.
Configurar ANDROID_APP_SHA256_FINGERPRINTS no ambiente do site com o SHA-256 do certificado de assinatura da Play (e opcionalmente um certificado de teste autorizado, somente em homologação). A rota /.well-known/assetlinks.json retorna 503 até haver uma impressão digital válida. Sem esta associação o navegador poderá mostrar sua barra de endereço.
A versão candidata usa a URL de produção; não valida funções ainda não publicadas. Não redistribuir APK debug como produto final. Testar abertura, navegação, autenticação, uploads, chat, push, bloqueios, exclusão e retorno de links em aparelho. Testar também indisponibilidade de rede e navegador compatível.
