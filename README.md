# Abigaiu Porto Beauty

Sistema web de apoio à gestão de um negócio de beleza, desenvolvido para
organizar serviços, atendimentos e despesas em uma interface simples e
responsiva.

## Sobre o projeto

O **Abigaiu Porto Beauty** reúne recursos administrativos para
acompanhar os serviços prestados e os valores recebidos. O projeto
utiliza Supabase como serviço de autenticação e banco de dados.

## Tecnologias

-   HTML5
-   CSS3
-   JavaScript
-   Supabase (autenticação e banco de dados PostgreSQL)

## Funcionalidades

As funcionalidades disponíveis dependem da versão dos arquivos
instalados. O projeto foi estruturado para oferecer:

-   Tela de login e autenticação de usuários.
-   Cadastro e consulta de serviços e preços.
-   Registro de atendimentos.
-   Associação de serviços a cada atendimento.
-   Registro de valores e pagamentos.
-   Controle de despesas.
-   Interface responsiva para computador e celular.
-   Identidade visual Editorial Clean, com tons de marfim, areia,
    champagne e café.

## Estrutura de arquivos

Uma organização possível para os arquivos do projeto:

``` text
abigaiu-porto-beauty/
├── index.html
├── styles.css
├── app.js
├── README.md
└── assets/
    └── (imagens, ícones e outros recursos, se houver)
```

Mantenha os nomes e caminhos usados nos arquivos HTML e JavaScript. Se a
estrutura real do seu projeto for diferente, adapte esta seção.

## Configuração

### 1. Requisitos

-   Navegador atualizado.
-   Um servidor local para abrir o projeto.
-   Projeto criado no Supabase.

### 2. Configurar o Supabase

No painel do Supabase, obtenha a URL do projeto e a chave pública
(*publishable key* ou chave `anon`, conforme a configuração do projeto).

Confira se a configuração do cliente Supabase no JavaScript utiliza os
dados do seu próprio projeto.

**Importante:** nunca coloque a chave `service_role` no navegador, no
HTML ou no JavaScript público. Essa chave concede privilégios elevados.
A chave pública só deve ser usada com políticas de segurança (RLS)
corretamente configuradas nas tabelas.

### 3. Banco de dados

O projeto pode utilizar tabelas como:

  -----------------------------------------------------------------------
  Tabela                              Finalidade
  ----------------------------------- -----------------------------------
  `services`                          Serviços cadastrados e seus preços

  `attendances`                       Registros de atendimentos

  `attendance_items`                  Serviços e valores associados a
                                      cada atendimento

  `expenses`                          Despesas do negócio
  -----------------------------------------------------------------------

Os nomes acima descrevem a estrutura prevista e devem ser conferidos no
banco Supabase antes de executar scripts ou alterações. **Não exclua nem
recrie tabelas existentes sem fazer backup e confirmar as dependências
do sistema.**

### 4. Executar localmente

Abra a pasta do projeto em seu editor de código e inicie um servidor
local. Por exemplo, se utilizar a extensão Live Server do Visual Studio
Code, clique em **Go Live** e abra o endereço local apresentado pelo
editor.

Não é necessário abrir o arquivo HTML diretamente pelo sistema de
arquivos quando o projeto depende de autenticação ou requisições ao
Supabase.

## Segurança e boas práticas

-   Não compartilhe links de retorno de autenticação que contenham
    `access_token`, `refresh_token` ou outros dados de sessão.
-   Não publique senhas, tokens ou chaves privadas no repositório.
-   Mantenha o RLS habilitado e revise as políticas de acesso de todas
    as tabelas.
-   Faça backup antes de executar comandos SQL que alterem ou removam
    dados.
-   Não altere a estrutura do banco sem verificar como o `app.js`
    utiliza as tabelas e colunas.

## Personalização visual

A identidade visual Editorial Clean utiliza uma composição clara e
minimalista, com tons neutros e tipografia editorial. Para ajustes
visuais, edite o `styles.css`, preservando os seletores e
identificadores utilizados pelo JavaScript.

## Status do projeto

Projeto em desenvolvimento. Antes de publicar para uso real, teste
login, recuperação de acesso, cadastro de serviços, lançamento de
atendimentos, pagamentos, despesas e permissões de acesso.

## Autoria

**Abigaiu Porto**\
Projeto: **Abigaiu Porto Beauty**
