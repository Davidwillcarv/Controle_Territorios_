<div align="center">

# Controle de Territórios | Gestão Operacional

**Plataforma full stack para gestão de áreas operacionais, alocação de recursos e controle de prazos.**

[![Release](https://img.shields.io/github/v/release/Davidwillcarv/Controle_Territorios_?label=release)](https://github.com/Davidwillcarv/Controle_Territorios_/releases)
![Java](https://img.shields.io/badge/Java-17-ED8B00)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2.3-6DB33F)
![React](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1)

[Aplicação em produção](https://controle-territorios-snnb.vercel.app) · [Releases](https://github.com/Davidwillcarv/Controle_Territorios_/releases) · [CI / GitHub Actions](https://github.com/Davidwillcarv/Controle_Territorios_/actions)

</div>

## Visão geral

O Controle de Territórios é uma solução de gestão operacional voltada à organização de áreas, distribuição de responsabilidades e acompanhamento de prazos. Seu modelo pode ser aplicado a equipes de campo, operações regionais e processos internos que exigem alocação exclusiva de áreas e rastreabilidade das atribuições.

A aplicação possui interface responsiva em tema escuro, dashboard com indicadores e acesso administrativo autenticado.

> A aplicação em produção exige autenticação. O código é público, mas os dados operacionais e as credenciais não são disponibilizados para demonstração.

## Cenários de aplicação

- Distribuição de áreas de atendimento entre equipes de campo.
- Controle de disponibilidade de regiões operacionais.
- Acompanhamento de atribuições temporárias e seus vencimentos.

Esses cenários ilustram possibilidades de aplicação do modelo, não clientes ou integrações comerciais existentes.

## Funcionalidades

| Módulo | Recursos |
| --- | --- |
| Dashboard | Indicadores de ocupação, registros recentes e alertas de prazo |
| Colaboradores | Cadastro, consulta, edição e exclusão |
| Áreas operacionais | Cadastro, identificação e controle de disponibilidade |
| Atribuições | Registro, filtros, renovação, liberação e correção de datas |
| Experiência de uso | Layout responsivo, datas DD/MM/AAAA e notificações de operações |

### Regras de negócio

- Uma área em utilização não pode ser atribuída simultaneamente a outro colaborador.
- A previsão de renovação corresponde a quatro meses após a atribuição original.
- A entrega obrigatória corresponde a oito meses após a atribuição original.
- A renovação registra sua data efetiva sem reiniciar os prazos originais.
- A correção da data original recalcula os prazos; a liberação torna a área novamente disponível.

## Arquitetura

```mermaid
flowchart TD
    U[Usuário] --> F[React + TypeScript / Vercel]
    F -->|HTTPS / proxy API| B[Spring Boot / Render]
    B -->|Spring Data JPA / JDBC| D[(PostgreSQL / Supabase)]
    G[GitHub Actions] -. validação de builds .-> F
    G -. validação de builds .-> B
```

| Camada | Tecnologias |
| --- | --- |
| Backend | Java 17, Spring Boot 3.2.3, Spring Web, Spring Security, Spring Data JPA, Maven |
| Frontend | React 19, TypeScript, Vite 8, Axios, Tailwind CSS, Lucide React, Sonner |
| Persistência | PostgreSQL |
| Infraestrutura | Docker Compose, GitHub Actions, Render, Vercel, Supabase |

## Segurança

- Autenticação administrativa com Spring Security e BCrypt.
- Proteção CSRF para operações que alteram dados.
- Credenciais de autenticação mantidas em memória no frontend.
- Configuração de CORS e proxy de API.
- Credenciais do banco e do administrador fornecidas por variáveis de ambiente.

Esses mecanismos não substituem uma auditoria de segurança independente.

## Executando localmente

### Pré-requisitos

JDK 17, Maven, Node.js 22.12+ (ou 24 LTS), npm e Docker com Compose.

```bash
git clone https://github.com/Davidwillcarv/Controle_Territorios_.git
cd Controle_Territorios_
```

### 1. Banco de dados e backend

No PowerShell, na raiz do projeto, configure valores **locais** próprios. O hash deve ser um BCrypt válido correspondente à senha escolhida para o administrador.

```powershell
$env:POSTGRES_DEV_PASSWORD='SUA_SENHA_LOCAL'
$env:SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:5433/territorios_dev'
$env:SPRING_DATASOURCE_USERNAME='territorios_dev'
$env:SPRING_DATASOURCE_PASSWORD=$env:POSTGRES_DEV_PASSWORD
$env:APP_ADMIN_USERNAME='admin_local'
$env:APP_ADMIN_PASSWORD_HASH='SEU_HASH_BCRYPT'

docker compose up -d
docker compose ps
mvn spring-boot:run
```

O Compose inicia o PostgreSQL 16 na porta local 5433. O backend fica disponível na porta 8080. Use aspas simples no hash BCrypt no PowerShell. Se já existir um volume PostgreSQL, utilize a senha com que foi inicializado.

### 2. Frontend

Em outro terminal:

```bash
cd frontend-territorios
npm ci
npm run dev
```

Acesse [http://localhost:5173](http://localhost:5173) e autentique-se com as credenciais locais configuradas.

Nunca utilize credenciais de produção no ambiente de desenvolvimento ou em commits.

## API REST

Os nomes técnicos das rotas são mantidos conforme a implementação atual; na documentação funcional, representam colaboradores, áreas e atribuições.

Principais rotas do backend (o frontend utiliza o proxy de API):

| Método | Rota | Finalidade |
| --- | --- | --- |
| GET / POST | /usuarios | Consultar / cadastrar colaboradores |
| PUT / DELETE | /usuarios/{id} | Editar / excluir colaborador |
| GET / POST | /territorios | Consultar / cadastrar territórios |
| PUT / DELETE | /territorios/{id} | Editar / excluir território |
| POST | /retiradas | Registrar atribuição |
| GET | /retiradas/busca | Consultar registros com filtros |
| PUT | /retiradas/{id} | Corrigir registro |
| PUT | /retiradas/{id}/renovar | Registrar renovação |
| PUT | /retiradas/{id}/devolver | Registrar liberação |

A criação de uma atribuição recebe `usuarioId`, `territorioId` e, opcionalmente, `dataRetirada`. A edição também aceita `dataRetirada`, `dataRenovacao` e `limparRenovacao`. As datas enviadas à API utilizam o formato ISO `AAAA-MM-DD`.

As operações protegidas exigem autenticação e, quando aplicável, token CSRF.

## Organização do código

```text
.
├── src/main/java/com/sistema/territorios/
│   ├── config/          # Configurações
│   ├── controller/      # Endpoints REST
│   ├── model/           # Entidades e regras de domínio
│   └── repository/      # Acesso a dados
├── src/main/resources/  # Configuração da aplicação
├── frontend-territorios/
│   └── src/             # Interface e serviços de API
├── .github/workflows/   # Integração contínua
├── docker-compose.yml   # Banco local
└── pom.xml              # Dependências e build Java
```

## Qualidade e evolução

```bash
# Backend (na raiz)
mvn clean test

# Frontend
cd frontend-territorios
npm ci
npm run lint
npm run build
```

O GitHub Actions automatiza verificações de build. A ampliação da cobertura de testes automatizados e a adoção de migrações versionadas de banco de dados são oportunidades de evolução.

## Versionamento

| Versão | Destaques |
| --- | --- |
| [v1.1.0](https://github.com/Davidwillcarv/Controle_Territorios_/releases/tag/v1.1.0) | Dashboard modernizado, notificações e correção das regras de datas |
| [v1.0.0](https://github.com/Davidwillcarv/Controle_Territorios_/releases/tag/v1.0.0) | Autenticação, segurança, infraestrutura e integração contínua |

## Autor

**David Willian** — [GitHub](https://github.com/Davidwillcarv)

Projeto full stack com foco em gestão operacional, integridade de dados, segurança e automação de processos.

## Licença

O código está disponível para consulta pública. Não há licença de código aberto especificada neste README.
