# Alencar's Home

O app da casa: finanças, tarefas, agenda, atividades, **inglês** e **mandarim**, num lugar só.
Cada pessoa entra com o próprio login, e tudo que um lança o outro vê, com o nome de quem lançou.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html` | Início, Finanças, Tarefas, Agenda e Atividades |
| `ingles.html` | Inglês: prova de nível, trilha, jogos, fala e leitura |
| `mandarim.html` | Mandarim do zero: mesma trilha, jogos, fala e leitura do Inglês |
| `biblia.html` | Bíblia em 1 ano: AT em ordem histórica, NT diário, ligações e provinha |
| `store.js` | Login e dados (Supabase no GitHub; banco do Claude no claude.ai) |
| `config.js` | URL e chave do Supabase e e-mails de login |
| `schema.sql` | Cria a tabela e as regras de acesso no Supabase |

## Ligar o Supabase

1. No Supabase, **SQL Editor** → cole `schema.sql` (com os dois e-mails) → **Run**.
2. **Authentication → Users → Add user**: crie o login da Julia e o do Paulinho (e-mail e senha).
3. **Authentication → Sign In / Providers**: desligue “Allow new users to sign up”.
4. **Project Settings → API**: copie a *Project URL* e a chave *anon public* para `config.js`, junto com os dois e-mails.

## Publicar

**Settings → Pages** → Branch `main`, pasta `/ (root)` → Save.
O app fica em `https://juscavazza.github.io/home/`. No celular, abra o link e use “Adicionar à tela de início”.
