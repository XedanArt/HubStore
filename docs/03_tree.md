.
└── HubStore/
    ├── dist/
    │   ├── ipc/
    │   │   ├── auth.js
    │   │   ├── auth.js.map
    │   │   ├── dbhandlers.js
    │   │   └── dbhandlers.js.map
    │   ├── renderer/
    │   ├── main.js
    │   ├── main.js.map
    │   ├── preload.js
    │   └── preload.js.map
    ├── docs
    ├── node_modules
    ├── prisma/
    │   ├── migrations/
    │   ├── dev.db
    │   └── schema.prisma
    ├── release
    ├── scripts/
    │   ├── build-ipc.mjs
    │   ├── build-main.mjs
    │   ├── build-preload.mjs
    │   ├── build-renderer.mjs
    │   ├── createAdmin.mjs
    │   └── seed.ts
    ├── src/
    │   ├── main/
    │   │   ├── ipc/
    │   │   │   ├── attachments.ts          (handlers attachment:* — pièces jointes jpeg/png, fichiers sur disque)
    │   │   │   ├── auth.ts
    │   │   │   ├── dbhandlers.ts
    │   │   │   ├── docs.ts                 (handlers doc:list / doc:add / doc:get / doc:delete — documentation PDF)
    │   │   │   └── park.ts                 (handlers park:* — parc informatique par franchise)
    │   │   ├── database.ts
    │   │   ├── index.ts
    │   │   └── security.ts        (session main + secureHandle + RBAC — voir 15_security.md)
    │   ├── preload/
    │   │   └── preload.ts
    │   ├── renderer/
    │   │   ├── public/
    │   │   ├── src/
    │   │   │   ├── assets/
    │   │   │   ├── components/
    │   │   │   ├── config/
    │   │   │   ├── hooks/
    │   │   │   ├── layout/
    │   │   │   │   ├── AppLayout.tsx
    │   │   │   │   ├── Header.tsx
    │   │   │   │   ├── MainView.tsx
    │   │   │   │   └── Sidebar.tsx
    │   │   │   ├── services/
    │   │   │   │   ├── attachment.service.ts    (window.hubstore.attachments.* — pièces jointes)
    │   │   │   │   ├── document.service.ts
    │   │   │   │   ├── franchise.service.ts
    │   │   │   │   ├── intervention.service.ts
    │   │   │   │   ├── park.service.ts           (window.hubstore.park.* — parc informatique)
    │   │   │   │   ├── site.service.ts
    │   │   │   │   └── user.service.ts
    │   │   │   ├── store/
    │   │   │   │   ├── attachment.store.ts       (pièces jointes de l'intervention courante, Blob URLs révoquées)
    │   │   │   │   ├── auth.store.ts
    │   │   │   │   ├── document.store.ts
    │   │   │   │   ├── franchise.store.ts
    │   │   │   │   ├── intervention.store.ts
    │   │   │   │   ├── park.store.ts             (appareils du parc de la franchise sélectionnée)
    │   │   │   │   ├── site.store.ts
    │   │   │   │   ├── theme.store.ts
    │   │   │   │   ├── ui.store.ts
    │   │   │   │   └── user.store.ts
    │   │   │   ├── types/
    │   │   │   │   ├── database.ts
    │   │   │   │   ├── index.ts
    │   │   │   │   └── ipc.ts
    │   │   │   ├── utils/
    │   │   │   ├── views/
    │   │   │   │   ├── auth/
    │   │   │   │   │   └── LoginPage.tsx
    │   │   │   │   ├── create/
    │   │   │   │   │   ├── CreateCard.tsx
    │   │   │   │   │   ├── CreateEntryPage.tsx
    │   │   │   │   │   ├── CreateFranchiseForm.tsx
    │   │   │   │   │   ├── CreateInterventionForm.tsx
    │   │   │   │   │   └── CreateSiteForm.tsx
    │   │   │   │   ├── dashboard/
    │   │   │   │   │   ├── DashboardPage.tsx
    │   │   │   │   │   ├── DocumentationPage.tsx
    │   │   │   │   │   ├── InterventionsPage.tsx
    │   │   │   │   │   ├── LogsPage.tsx
    │   │   │   │   │   ├── ManagePage.tsx
    │   │   │   │   │   ├── ParkPage.tsx          (« Parcs informatiques » : franchises → canevas + barre d'outils)
    │   │   │   │   │   └── UsersPage.tsx
    │   │   │   │   ├── home/
    │   │   │   │   │   └── HomePage.tsx
    │   │   │   │   ├── intervention/
    │   │   │   │   │   └── InterventionPage.tsx
    │   │   │   │   └── site/
    │   │   │   │       └── SitePage.tsx
    │   │   │   ├── App.tsx
    │   │   │   ├── global.d.ts
    │   │   │   └── main.tsx
    │   │   ├── .gitignore
    │   │   ├── index.css
    │   │   ├── index.html
    │   │   ├── postcss.config.cjs
    │   │   ├── tailwind.config.cjs
    │   │   └── vite.config.ts
    │   └── shared
    │       └── ipc.ts             (contrat IPC typé — source unique de vérité, voir 08_ipc.md)
    ├── .gitignore
    ├── package-lock.json
    ├── package.json
    └── tsconfig.json