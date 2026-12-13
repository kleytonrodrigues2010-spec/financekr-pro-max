# 💎 FINANCEKR PRO MAX — Galaxy OS 2027–2030 (Fase 1)

App pessoal, gratuito e instalável (PWA): abre igual app baixado, funciona **online e offline**,
com salvamento automático, temas, sons de dinheiro e backup. De moeda em moeda, construindo patrimônio. 👻

## O que a Fase 1 faz
- 🔐 Abertura com PIN (modo local) ou **e-mail e senha** via Supabase gratuito, quando conectado.
- 🏠 Painel: saldo total, receitas/despesas do mês, falta pagar, reserva R$ 10 mil, gráfico de rosca e barras por categoria.
- ➕ Lançar receita, despesa ou transferência entre contas (transferência não vira receita/despesa).
- 🧾 Minhas Despesas: 🟢 pago · 🟠 a vencer · 🔴 vencido, busca, filtros, editar/excluir, marcar "Paguei ✓".
- 🏦 Contas: Caixa, Itaú, Inter, Mercado Pago, PicPay, Nubank, Santander, C6, carteira e outras, com saldo editável.
- 😎 Caixinhas do Kreito: metas, guardar/retirar e progresso.
- 🎨 12 temas trocáveis (Galaxy OS, Rosa Fantasminha 👻, Tio Patinhas Gold e mais), salvos ao reabrir.
- 🔊 Som de moedas ao lançar, com modo silencioso.
- 💾 Backup: exportar e importar arquivo JSON.
- 📴 Offline: o app abre sem internet e tudo salva no aparelho na hora.

O app começa **vazio** — nenhum saldo inventado. Você cadastra suas contas e lançamentos reais.

## Instalar no iPhone (igual app baixado)
1. Abra o link do app no **Safari**.
2. Toque em **Compartilhar** (quadrado com seta para cima).
3. Toque em **Adicionar à Tela de Início** e confirme.
4. O ícone do fantasminha 👻 aparece na tela inicial. Abra por ele: tela cheia, sem barra do navegador.
5. O Face ID do iPhone protege a abertura do aparelho; dentro do app, use seu PIN ou e-mail/senha.
   (Face ID *dentro* do app só existe em app nativo da App Store.)

No Android: Chrome → menu ⋮ → **Instalar app**. No notebook: ícone de instalar na barra de endereço.

## Rodar no computador
```bash
npm install
npm run dev
```

## Publicar de graça no GitHub Pages
1. Crie um repositório no GitHub (ex.: `financekr-pro-max`) e envie esta pasta `app/` para a branch `main`.
2. No repositório: **Settings → Pages → Source: GitHub Actions**.
3. O workflow `.github/workflows/deploy-pages.yml` testa, compila com o caminho certo e publica sozinho.
4. O link fica `https://SEU-USUARIO.github.io/financekr-pro-max/` — é esse link que você instala no iPhone.

## Ligar e-mail/senha e sincronização (Supabase gratuito, opcional)
1. Crie um projeto grátis em supabase.com.
2. No **SQL Editor**, rode `supabase/migrations/20261213000000_financekr_max.sql`
   (tabelas `accounts`, `transactions`, `pots` com RLS: cada usuário só vê os próprios dados).
3. Em **Authentication**, crie seu usuário com e-mail e senha e desligue o cadastro público.
4. Copie a **Project URL** e a chave pública **anon/publishable** (nunca a `service_role`).
5. No GitHub: **Settings → Secrets and variables → Actions → Variables**, crie
   `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Publique de novo e o login por e-mail/senha aparece.

> Estado honesto: a estrutura de sincronização (tabelas + RLS + login) está pronta.
> A sincronização automática dos lançamentos locais para a nuvem entra na próxima etapa,
> depois de testar o login na sua conta. Até lá, o salvamento local + backup JSON protegem seus dados.

## Testes
```bash
npm test          # cálculos: status, totais, transferências, categorias, caixinhas
npm run typecheck
VITE_BASE_PATH=/financekr-pro-max/ npm run build
```

## Próximas fases (plano completo em ../PLANO-FINANCEKR-PRO-MAX.md)
2 Patrimônio · 3 Vida · 4 Academy/Biblioteca · 5 Inteligência (Gasparzinho IA, scanner, voz).

## Atualização 2026-12-13 — visual aprovado + 20 Melhorias
Visual Galaxy OS premium (drawer com logo KR coroado, Gasparzinho flutuante com lançamento rápido, capa FinanceKR PRO 👑 Galaxy Premium 2027–2030, resumo roxo com limite mensal e gasto por dia, navegação Início/Contas/Lançar/Metas/Menu), 41 temas (referências + recuperados + Garage Studio), 6 layouts e tela ✨ 20 Melhorias com dados reais. Importação CSV/JSON com fila de revisão e anti-duplicata; PDF/Excel/OFX/fotos ficam para fases seguintes. Nada publicado ainda.
