# Deploy — angular-ui-consultas-medicas

Este projeto é uma **SPA Angular 19 pura** (sem SSR). O `npm run build` gera arquivos
estáticos em `dist/angular-consultas-medicas/browser/`, que podem ser servidos por
qualquer host de conteúdo estático.

O repositório já vem com configuração pronta para **3 alvos de deploy**. O build é o
mesmo para todos — só muda o arquivo que faz o *fallback de SPA*.

> **Fallback de SPA:** as rotas do Angular usam lazy loading. O host **precisa** reescrever
> qualquer path desconhecido (ex.: `/doctors`) para `/index.html`, senão um acesso direto
> a uma rota profunda retorna 404. Todos os arquivos abaixo já tratam isso.

---

## 1. Antes de publicar — apontar para o back-end

O build de produção lê a URL da API de `src/environments/environment.prod.ts`
(o `angular.json` troca `environment.ts` por `environment.prod.ts` via `fileReplacements`).

Edite o `apiHost` antes de gerar o build de produção:

```ts
const apiHost = 'https://api.SEU-DOMINIO.com'; // <- URL real do Spring
```

Lembre-se de habilitar **CORS** no back-end Spring para o domínio do front
(ex.: `https://angular-consultas-medicas.vercel.app`).

---

## 2. Vercel  *(recomendado para frontend-only)*

Melhor opção para uma SPA pura: detecção automática de Angular, CDN global e setup mínimo.

Config: **`vercel.json`** (na raiz).

Passos:
1. Importe o repositório em <https://vercel.com/new>.
2. A Vercel lê o `vercel.json` — não é preciso configurar build/output manualmente.
3. Deploy. As rotas profundas funcionam pelo `rewrites` para `/index.html`.

CLI alternativa: `npm i -g vercel && vercel --prod`.

---

## 3. Render

Boa opção se quiser hospedar o **front + back-end Spring na mesma plataforma**.

Config: **`render.yaml`** (Blueprint de Static Site, na raiz).

Passos:
1. Em <https://dashboard.render.com> → **New** → **Blueprint**.
2. Conecte o repositório; o Render lê o `render.yaml` e cria o Static Site.
3. Deploy. O `routes` com `rewrite` cobre o fallback de SPA.

---

## 4. Docker / Nginx  *(100% portável)*

Roda em qualquer lugar — VPS, Cloud Run, ECS, etc.

Configs: **`Dockerfile`** (multi-stage: build Node + serve Nginx), **`nginx.conf`**
(fallback de SPA + cache de assets), **`.dockerignore`**.

```bash
# build da imagem
docker build -t consultas-front .

# executa o container (front em http://localhost:8081)
docker run -p 8081:80 consultas-front
```

---

## Qual escolher?

| Alvo          | Quando usar                                                       |
|---------------|-------------------------------------------------------------------|
| **Vercel**    | Frontend isolado; quer o setup mais simples e a CDN mais rápida.  |
| **Render**    | Quer front + back-end Spring na mesma plataforma.                 |
| **Docker**    | Precisa de portabilidade total ou de hospedar em infra própria.   |

Os três config files podem coexistir no repositório sem conflito — cada plataforma lê
apenas o seu.

---

## Verificação local do build

```bash
npm run build
npx http-server dist/angular-consultas-medicas/browser -p 4300
# abra http://localhost:4300/doctors — deve carregar (fallback), não dar 404
```
