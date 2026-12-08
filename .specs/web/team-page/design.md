# Design: Team Page

## Pencil references

- Team page dark frame: `n4YNV`
- Team page light frame: `a0eA8`
- Profile card component: `e3Drx`

## Screen contract

1. **Intro**
   - Eyebrow em caixa alta.
   - Headline principal da página.
   - Texto curto de contexto.

2. **Section model**
   - Header da seção com título + descrição à esquerda.
   - Contagem de pessoas alinhada à direita.
   - Grid de cards de perfil abaixo.

3. **Profile card anatomy**
   - Container com `bg-card`, borda `border-border`, raio `rounded-m`.
   - Avatar circular centralizado.
   - Nome (heading), função em destaque com `text-primary`.
   - Bio em `text-muted-foreground`.
   - Ícones sociais em botões circulares com foco visível.

## Responsive behavior

- Desktop: 3 colunas.
- Tablet: 2 colunas.
- Mobile: 1 coluna.
- Sem overflow horizontal em 390px.

## Theme behavior

- Mesma estrutura em claro/escuro.
- Sem duplicação de componentes por tema.
- Superfícies, textos e foco apenas por tokens semânticos já existentes.

## Integration seam

- Seção `Team members` usa `GET /api/v1/public/team-members` via camada de serviço (`features/team/services`).
- Seção `GitHub contributors` permanece fixture local.
- A futura integração real de contributors deve trocar apenas a leitura de dados em serviço, sem mover responsabilidade para `app/`.
