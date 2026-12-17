# Relatório de QA — Navigation & Profile UX Refinement (`prd-navigation-profile-ux`)

- **Data:** 2026-12-17
- **Branch:** `ux/header-profile`
- **Ambiente de QA isolado:** Backend `http://localhost:3056` (`next_binge_watch_test`) + Frontend `http://localhost:5156`
- **Ferramenta de navegador:** Headless Chromium (Playwright) com inspeção visual de todas as 6 capturas em `tasks/prd-navigation-profile-ux/evidences/` (o diálogo interativo do Chrome Remote Debugging não pôde ser aprovado durante a execução autônoma `/goal`).
- **Veredito:** **APROVADO**

## Validação dos Critérios de Aceitação

| Critério | Status | Resumo & Evidência |
| :--- | :--- | :--- |
| **AC-01** (Header desktop linha única + sincronização ao vivo do Avatar) | **PASS** | Header de linha única (`67px`, `scrollWidth <= innerWidth`), logo clicável (`/`), exatamente 4 links primários (`Watchlist`, `Collaborations`, `Friends`, `Shared`), botão Avatar sem role pill externa; edição de `displayName` (`Lucas QA`) + cor `Emerald` atualiza o header instantaneamente sem reload (`02-desktop-admin-dropdown.png`, `03-desktop-my-profile-owner-admin.png`). |
| **AC-02** (Avatar Dropdown — Conta, Administração, Idioma e Sair) | **PASS** | Menu acessível (`role="menu"`, `aria-expanded`, `aria-haspopup="menu"`) exibe identidade + badge `ADMIN`/`USER`, grupo `My Account`, grupo `Administration` exclusivamente para `ADMIN` (oculto para `USER`), `LanguageSwitcher` inline e `Sign Out`; fecha por `Escape`, clique externo e navegação (`02-desktop-admin-dropdown.png`, `04-desktop-user-dropdown-no-admin.png`). |
| **AC-03** (Header não autenticado) | **PASS** | Visitantes anônimos visualizam logo + `EN / PT-BR` inline + botão `Sign In` em linha única (`67px`), sem links autenticados nem dropdown (`01-desktop-guest-header.png`). |
| **AC-04** (Mobile `375px` compacto + ponto de notificação + Drawer) | **PASS** | Em `375x812`, topo exibe apenas logo + botão hambúrguer (`65px`, zero overflow) com ponto vermelho (`mobile-menu-dot`) quando há convite pendente; drawer em portal (`role="dialog"`, `aria-modal="true"`) agrupa `Navigation` (badge `1`), `My Account`, `Administration` (`ADMIN`), `Language` e `Sign Out` (`05-mobile-header-with-dot.png`, `06-mobile-drawer-ptbr.png`). |
| **AC-05** (Meu Perfil Hub do Dono & Isolamento de Visitantes) | **PASS** | Dono vê `Change Password` ao lado de `Edit Profile & Privacy`, painel `My Account`, link `Manage subscriptions` e card discreto `Administration` (apenas para `ADMIN`). Visitantes (mesmo `ADMIN` visitando `/u/qa-viewer`) não veem nenhum controle do dono ou administrativo (`03-desktop-my-profile-owner-admin.png`). |
| **AC-06** (Bilíngue `en`/`pt-BR`, Acessibilidade & Regressão) | **PASS** | Localização completa em `en` e `pt-BR`, foco/teclado (`Escape`), zero erros de console e zero falhas de rede `>= 400`. |

## Bugs Encontrados e Corrigidos Durante o QA

1. **Dropdown do Avatar com fundo transparente e bordas claras (Visual — Alta):**
   - **Causa raiz:** `tailwind.config.js` mapeia `ds-surface` e `ds-border` para variáveis CSS `var(--ds-*)` (sem canais RGB separados), fazendo modificadores de opacidade Tailwind (`/95`, `/85`, `/70`) e `rounded-panel` falharem silenciosamente.
   - **Correção:** Aplicado fundo sólido `bg-[#0d1324]` + `rounded-hud` em `UserAccountDropdownMenu.tsx`, `bg-[#0b101e]` em `MobileNavDrawer.tsx`, e tokens válidos (`bg-ds-surface`, `bg-ds-elevated`, `border-ds-border`, `rounded-hud`) em `Header.tsx`, `UserAccountDropdown.tsx`, `MobileNavDrawerSections.tsx`, `ProfileHeaderCard.tsx`, `ProfileSubscriptionsCard.tsx`, `ProfileOwnerQuickActions.tsx` e `ProfileAdminCard.tsx`.
   - **Regressão:** Adicionada asserção em `UserAccountDropdown.test.tsx` garantindo fundo sólido `bg-[#0d1324]`.

2. **Ponto de notificação mobile e badges de contagem invisíveis (Visual — Alta):**
   - **Causa raiz:** `Header.tsx` e `MobileNavDrawerSections.tsx` usavam a classe inexistente `bg-ds-accent-2`, deixando o ponto de notificação do hambúrguer e o pill numérico sem cor de fundo.
   - **Correção:** Substituído por `bg-rose-500 text-white` (e `bg-rose-500 ring-2 ring-ds-void` no `mobile-menu-dot`), garantindo contraste imediato sobre o tema escuro.
   - **Regressão:** Adicionada asserção em `UserAccountDropdown.test.tsx` verificando `bg-rose-500` em `mobile-menu-dot`.

## Evidências Visuais

- `evidences/01-desktop-guest-header.png`
- `evidences/02-desktop-admin-dropdown.png`
- `evidences/03-desktop-my-profile-owner-admin.png`
- `evidences/04-desktop-user-dropdown-no-admin.png`
- `evidences/05-mobile-header-with-dot.png`
- `evidences/06-mobile-drawer-ptbr.png`
