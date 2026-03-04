# Assunção Engine - Test Frontend

Frontend temporário para testar os endpoints da API Assunção Engine.

## Instalação

```bash
npm install
```

## Executar

```bash
npm run dev
```

A aplicação será aberta automaticamente em `http://localhost:3000`

## Configuração

A URL da API está configurada em `src/services/api.js`. Por padrão, aponta para:
- `http://localhost:8000`

Se sua API estiver rodando em outra porta, edite o arquivo `src/services/api.js` e altere a constante `API_BASE_URL`.

## Funcionalidades

### 1. Debt Transfer Listings
- Calcular listings para cotas elegíveis
- Listar listings com filtros (cotaInfoID, debtTransferID, availableOnly, activeOnly, idComissionado)
- Visualizar resultados em tabela

### 2. Debt Transfers
- Criar novos DebtTransfers
- Listar DebtTransfers com filtros
- Visualizar status e informações

### 3. DL Connector
- Carregar cotas do Data Lake
- Visualizar resultados da importação

### 4. Health Check
- Verificar se a API está respondendo

## Estrutura

```
src/
  components/
    DebtTransferListingPanel.jsx  # Painel para testar listings
    DebtTransferPanel.jsx         # Painel para testar transfers
    DLConnectorPanel.jsx           # Painel para testar DL connector
  services/
    api.js                        # Cliente API
  App.jsx                         # Componente principal
  main.jsx                        # Entry point
```

