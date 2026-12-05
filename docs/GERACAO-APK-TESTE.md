# APK de homologação Android

Este build roda exclusivamente na branch `build/apk-android`, sem modificar a aplicação publicada.

O workflow em `.github/workflows/apk-android.yml` executa a verificação TypeScript, gera os arquivos nativos com Expo Prebuild, compila `:app:assembleRelease` e publica o arquivo `app-release.apk` como artefato na guia **Actions**.

O APK de teste utiliza a assinatura definida pelo projeto Android gerado automaticamente. Não é uma publicação para Google Play; não substitui a identidade de assinatura de uma distribuição definitiva.

Para instalar, baixe o artefato do workflow concluído e transfira o `.apk` ao celular Android. Ao substituir uma instalação com assinatura diferente, pode ser necessário desinstalar a anterior. Não confunda registros armazenados no Supabase com dados locais do aplicativo.
