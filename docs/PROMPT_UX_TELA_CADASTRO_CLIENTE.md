# Prompt para IA de UX: Tela de Cadastramento do Cliente

Use o texto abaixo ao solicitar a uma IA especializada em UX o desenho da tela de cadastramento do cliente.

---

## Contexto do produto

Sistema de **crédito com garantias imobiliárias**. O usuário que usa a tela é um **comissionado** (corretor/operador) já logado. Ele cadastra **clientes** e suas **garantias** (imóveis) para liberar crédito. O crédito total do cliente é a **soma do valor de avaliação** de todas as garantias aprovadas.

---

## Objetivo da tela

Uma **tela (ou fluxo) de cadastramento do cliente** que permita:

1. **Verificar** se o cliente já tem crédito pré-aprovado (whitelist ativa).
2. **Criar** o cadastro do cliente (whitelist) quando ainda não existir.
3. **Adicionar e gerenciar garantias** (imóveis) desse cliente via upload de documentos e acompanhamento de análise.
4. **Editar e desativar** o cadastro quando necessário.

O comissionado **não** escolhe seu próprio ID: ele já está logado e o sistema usa esse vínculo automaticamente. Não deve haver campo “CommissionedID” em filtros ou formulários.

---

## Funcionalidades obrigatórias

### 1. Verificação rápida (antes do cadastro)

- **Campo único:** Documento do cliente (CPF ou CNPJ).
- **Ação:** Consultar se existe whitelist ativa para esse documento.
- **Resultado esperado na UX:**
  - Se **existe whitelist ativa:** mostrar resumo (ex.: “Cliente já possui crédito pré-aprovado”, link ou botão para “Ver detalhes” / “Gerenciar garantias”).
  - Se **não existe:** indicar que pode prosseguir para “Cadastrar novo cliente”.

Evitar duplicar cadastro; a verificação deve ser o primeiro passo sugerido.

---

### 2. Cadastro do cliente (criar whitelist)

- **Campos:**
  - **Documento do cliente (CPF/CNPJ)** – obrigatório.
  - **Valor máximo de parcela** – opcional (número decimal).
  - **Data de expiração** – opcional (data do crédito pré-aprovado).
  - **Ativo** – sim/não (checkbox ou toggle), padrão “Sim”.
- **Comportamento:** Após criar, informar que o **crédito será definido pelas garantias** que forem adicionadas depois (upload de laudos). Não há campo “valor total de crédito” na criação.
- **Pós-cadastro:** Redirecionar ou destacar a área de “Garantias” dessa whitelist para o usuário adicionar o primeiro documento.

---

### 3. Listagem das whitelists do comissionado

- **Filtros:** apenas “Status” (Ativo / Inativo / Todos). Paginação (página, tamanho da página).
- **Colunas sugeridas:** Documento do cliente, Status (Ativo/Inativo), Data de criação (ou expiração), Ações (Ver garantias, Editar, Excluir/Desativar).
- **Ações por linha:**
  - **Ver garantias (entries):** abrir detalhes da whitelist e lista de garantias.
  - **Editar:** abrir formulário de edição (campos da whitelist, exceto documento do cliente).
  - **Excluir (ou desativar):** com confirmação; explicar se é exclusão lógica (desativar) ou física.

---

### 4. Garantias (entries) do cliente

Cada **garantia** é um imóvel vinculado à whitelist. Uma whitelist pode ter **várias garantias**; o crédito total é a soma dos valores de avaliação aprovados.

- **Como surge uma garantia:** upload de um **documento PDF** (laudo de avaliação). O sistema envia o arquivo para **análise (IA)** e cria uma “entry” com status inicial “Análise em andamento”.
- **Dados opcionais no upload:** endereço do imóvel, documento do imóvel (matrícula, escritura, etc.). Podem ajudar a análise ou só ficar como informação.
- **Status possíveis de cada garantia (entry):**
  - **Análise em andamento** – documento enviado, aguardando resultado da IA.
  - **Disponível** – aprovada; valor de avaliação definido; entra no crédito total.
  - **Em uso** – vinculada a uma operação de aquisição em andamento.
  - **Usada** – já utilizada em operação concluída.
  - **Negada** – análise rejeitou (ex.: documento inválido); pode exibir motivo e opção “Reenviar” ou “Tentar novamente”.

**Na tela de garantias da whitelist:**

- Listar todas as entries com: endereço (se houver), valor de avaliação (quando aprovado), status com indicação visual (cor/ícone).
- **Ação “Adicionar garantia”:** abrir fluxo de upload (arquivo PDF + campos opcionais).
- Para entry **Negada** ou com falha: ação **“Tentar novamente”** (reenvio para análise), se o produto permitir.
- **Crédito total:** exibir a soma dos valores de avaliação das garantias com status “Disponível” (e eventualmente “Em uso”, conforme regra de negócio).

---

### 5. Upload de documentos

Dois contextos:

- **Upload que cria garantia (entry):**  
  - Arquivo: **PDF** (obrigatório).  
  - Opcionais: endereço do imóvel, documento do imóvel.  
  - Resultado: cria uma nova entry e inicia análise automática. Mensagem de sucesso: “Documento enviado. A análise será processada em breve.”

- **Upload de documento adicional** (para whitelist ou para uma entry já existente):  
  - Tipos: **Laudo de avaliação (APPRAISAL)** ou **Comprovante de renda (INCOME_PROOF)**.  
  - Seleção: whitelist e, se for laudo, qual garantia (entry).  
  - Arquivo: PDF.

Garantir feedback claro: nome do arquivo, progresso (se houver), mensagem de sucesso ou erro (ex.: “Apenas PDF permitido”).

---

### 6. Edição da whitelist

- **Editáveis:** valor máximo de parcela, data de expiração, ativo (sim/não).
- **Não editável:** documento do cliente (CPF/CNPJ). Se precisar alterar, orientar a criar nova whitelist ou fluxo específico.
- Confirmação ao salvar e retorno à listagem ou à tela de detalhes.

---

### 7. Exclusão / desativação

- Botão ou ação “Excluir” (ou “Desativar”) na listagem ou na tela de detalhes.
- **Modal de confirmação:** explicar o efeito (ex.: “O cliente não poderá mais ser usado em novas operações” ou “Os dados serão removidos permanentemente”).
- Após sucesso: retorno à listagem e mensagem de sucesso.

---

## Fluxo sugerido (para a IA de UX)

1. **Entrada:** comissionado acessa “Cadastro de clientes” ou “Whitelist”.
2. **Verificação:** campo “Documento do cliente” + botão “Verificar”. Resultado: “Já cadastrado” (com link para detalhes) ou “Pode cadastrar”.
3. **Cadastro:** se não existir, formulário “Criar cliente” (documento, valor máx. parcela, expiração, ativo). Após criar, destacar “Adicionar primeira garantia”.
4. **Listagem:** tabela/cards das whitelists com filtro Ativo/Inativo e ações (Ver garantias, Editar, Excluir/Desativar).
5. **Detalhes da whitelist:** dados do cliente + lista de garantias + “Adicionar garantia” (upload) + crédito total.
6. **Upload:** modal ou passo a passo: seleção de arquivo PDF, opcionais (endereço, documento do imóvel), envio e feedback.
7. **Estados visuais:** para cada garantia, deixar claro o status (análise em andamento, disponível, em uso, usada, negada) e ações permitidas (ex.: “Tentar novamente” quando negada).

---

## Restrições e notas para o desenho

- **Mobile:** considerar uso em tablet/celular (formulários enxutos, tabelas responsivas ou cards).
- **Acessibilidade:** labels, contraste, foco em upload e mensagens de erro.
- **Feedback:** loading em consultas e uploads; mensagens de erro objetivas (ex.: “Informe o CPF/CNPJ”, “Envie apenas PDF”).
- **Hierarquia:** “Cliente” (whitelist) em primeiro nível; “Garantias” como subfluxo daquele cliente; documentos como parte do fluxo de garantias ou da whitelist.
- Não expor “CommissionedID” ao usuário; o sistema usa o usuário logado automaticamente.

---

## Resumo para copiar e colar (versão curta)

**Tela de cadastramento do cliente:** (1) Verificar por CPF/CNPJ se já existe crédito ativo. (2) Se não existir, cadastrar cliente (documento, valor máx. parcela, expiração, ativo). (3) Listar clientes do comissionado com filtro ativo/inativo; ações: ver garantias, editar, excluir/desativar. (4) Em cada cliente, listar garantias (imóveis); cada garantia é criada por upload de PDF (laudo) com análise por IA; status: análise em andamento, disponível, em uso, usada, negada; exibir crédito total (soma das aprovadas). (5) Upload: PDF obrigatório; opcionais endereço e documento do imóvel; feedback claro. (6) Documentos adicionais: tipo Laudo ou Comprovante de renda, vinculados à whitelist ou a uma garantia. (7) Editar whitelist (parcela, expiração, ativo); excluir/desativar com confirmação. Usuário é comissionado logado; não mostrar campo CommissionedID. Desenhar fluxo claro: verificar → cadastrar → adicionar garantias → acompanhar status.
