# Fitness Coach App - Guia de Instalação e Utilização

## 📋 Visão Geral

Aplicação completa de fitness coaching personalizado, inspirada na UpCoach (upcoach.pt), que liga treinadores pessoais aos seus clientes.

### Stack Tecnológico

**Backend:**
- Node.js + Express + TypeScript
- PostgreSQL + Prisma ORM
- Socket.io para chat em tempo real
- JWT para autenticação

**Frontend:**
- React Native (Expo)
- TypeScript
- Zustand para state management
- React Navigation
- Axios para API calls

---

## 🚀 Instalação

### Pré-requisitos

- Node.js >= 18.x
- PostgreSQL >= 14.x
- npm ou yarn
- Expo CLI (para o frontend)

### 1. Configurar Base de Dados

```bash
# Criar base de dados PostgreSQL
createdb fitness_coach
```

### 2. Configurar Backend

```bash
cd backend
npm install
cp .env.example .env
# Editar .env com as suas credenciais
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

### 3. Configurar Frontend

```bash
cd frontend
npm install
echo "EXPO_PUBLIC_API_URL=http://localhost:3000/api" > .env
npm start
```

---

## 🔑 Endpoints da API

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/auth/register` | Registar novo utilizador |
| POST | `/api/auth/login` | Login |
| GET | `/api/coaches/dashboard` | Dashboard do coach |
| GET | `/api/training/today` | Treino do dia |
| POST | `/api/checkins` | Criar check-in |
| POST | `/api/chat/message` | Enviar mensagem |

---

## 🎨 Funcionalidades

### Cliente
- ✅ Treinos personalizados
- ✅ Plano nutricional
- ✅ Check-in diário
- ✅ Chat com coach
- ✅ Progresso e medidas

### Coach
- ✅ Dashboard de clientes
- ✅ Alertas de inatividade
- ✅ Criação de planos
- ✅ Acompanhamento de check-ins

---

## 🛠️ Comandos Úteis

### Backend
```bash
npm run dev          # Desenvolvimento
npm run prisma:studio  # GUI da base de dados
```

### Frontend
```bash
npm start           # Expo dev server
```

---

Inspirado na UpCoach (upcoach.pt)
