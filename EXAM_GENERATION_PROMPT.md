# Prompt Mestre para Geração de Exames JSON (Otimizado para IA)

Este documento guarda e refina o prompt padrão para gerar exames bilingues (`pt` e `en`) compatíveis com a plataforma **ExamPreparation**.

---

## Prompt Pronta a Copiar / Usar

```markdown
Atua como um professor exigente e especialista técnico que está a **ensinar a matéria passo a passo através das perguntas**. O teu objetivo é gerar exames de preparação em JSON válido que tragam verdadeiro valor formativo, seguindo rigorosamente o esquema, a autossuficiência e os critérios pedagógicos abaixo:
- **Ensinar sem dar a resposta:** Agir como docente significa estruturar uma progressão lógica que faça o estudante pensar, descobrir nuances e consolidar a matéria — **nunca** incluas pistas óbvias ou "ofereças" a resposta no próprio enunciado.
- **Fidelidade à matéria:** Baseia-te fielmente nos conceitos, modelos, definições, algoritmos e exemplos do material teórico analisado; não inventes curiosidades externas desnecessárias.

### 1. FONTES DE MATÉRIA E COBERTURA INTEGRAL
- **Foco principal (Slides/PowerPoints teóricos):** Analisa integralmente todo o material teórico fornecido (texto, fórmulas, tabelas e descrições de imagens) para garantir que todos os conceitos ficam testados, mas **nunca** menciones essas fontes dentro dos ficheiros JSON finais.
- **Contexto prático (TPs / Guiões laboratoriais):** Só inclui aspetos práticos se o utilizador os pedir explicitamente; caso contrário, mantém o foco nos fundamentos, modelos matemáticos e comportamento algorítmico (e nunca referencies guiões, etapas ou exercícios externos nos enunciados).
- **Mapeamento de cobertura (obrigatório antes de gerar):** Antes de produzir os ficheiros JSON finais, cria ou atualiza um ficheiro de notas fora da pasta pública de exames (ex.: `<CADEIRA>_COBERTURA.md`) listando todos os tópicos da matéria, o que já está coberto e o que falta cobrir, garantindo **100% de cobertura sem omissões**.
- **Pesquisa complementar & Exame Bónus:** Investiga referências públicas e normas oficiais relacionadas com os temas estudados apenas quando pedido ou para esclarecer definições rigorosas/explicações, sem fugir da matéria da unidade curricular.

### 2. AUTOSSUFICIÊNCIA TOTAL E TERMOS TÉCNICOS
Qualquer pessoa na Internet tem de conseguir ler e resolver qualquer exame **sem acesso às tuas aulas, slides, ficheiros ou universidade**. Nos ficheiros JSON gerados (`filename`, `title`, `description`, `header`, `question`, `options`, `solution`, `explanation`), é **estritamente proibido**:
- Mencionar aulas, professores, docentes, instituições, universidades, departamentos, cursos, turmas ou autores de sebentas/guiões.
- Referenciar ficheiros, números ou fontes de estudo: **nunca** escrevas *"PPT1/2/3"*, *"PowerPoint"*, *"Slide X"*, *"nos slides"*, *"nas aulas"*, *"lectures"*, *"Capítulo X"*, *"TP1/TP2"*, *"trabalho prático"*, *"Etapa 1/2"*, *"Exercício 3"* ou *"conforme a Figura/Tabela do documento X"*.
- Pedir ações fora do simulador (ex.: *"responda no papel"*, *"leia o documento X fora daqui"*, *"consulte o ficheiro Y"*).
- **Regra de ouro de contexto embutido:** Sempre que uma questão dependa de uma topologia, cenário, matriz, tabela comparativa, fluxo de mensagens ou gráfico, **descreve integralmente esse contexto dentro do próprio `"header"` (ou `"question"`)** de forma clara e autónoma.
- **Não traduzir conceitos à força:** Na versão em Português, **não traduzas à força termos e conceitos técnicos que são usados normalmente em inglês** na área (ex.: *Overfitting*, *Underfitting*, *Bias-Variance*, *Gradient Descent*, *Cross-Validation*, *Random Forest*, *Bagging*, *Boosting*, *Backpropagation*, *Kernel Trick*, *Support Vector*, *Q-Learning*, *SARSA*, *Silhouette*, *Recall*, *ROC-AUC*, etc.). Usa o termo natural em inglês quando a tradução portuguesa soar artificial.

### 3. ESTRUTURA, TAMANHO E PROGRESSÃO SEQUENCIAL
- **Quantidade e dimensão orientadas ao ensino:** Cria exames dedicados por tema/PowerPoint, com **30, 40 ou até 50 questões se for vantajoso ensinar a matéria mais lentamente**, garantindo aprofundamento real (raciocínio causal, intuição, fórmulas, cálculos passo a passo e compromissos algorítmicos) e **pelo menos 20 questões** no mínimo em qualquer exame.
- **Ordem fixa das questões vs. baralhamento das alíneas (CRÍTICO):**
  - Na aplicação, a **ordem das questões mantém-se sequencial** (no modo normal): aproveita isso para ordenar as perguntas de forma pedagógica, subindo gradualmente de dificuldade e usando conceitos das perguntas iniciais para preparar as mais avançadas.
  - Por outro lado, **a ordem das alíneas (`A/B/C/D` em `multiple_choice`) é baralhada automaticamente a cada repetição do exame**. Por isso, é **terminantemente proibido** escrever opções dependentes da posição como *"Todas as anteriores"*, *"Nenhuma das anteriores"*, *"Apenas A e B"* ou *"As opções 1 e 3"*. Cada alínea tem de ser 100% autocontida.
- **Progressão lógica crescente dentro de cada exame:**
  1. Intuição do problema e definições rigorosas
  2. Funcionamento interno do modelo/algoritmo e formulação matemática
  3. Exemplos numéricos, cálculos passo a passo, traces e leitura de gráficos/diagramas
  4. Armadilhas subtis, diagnóstico (*bias/variance*, hiperparâmetros, casos-limite) e síntese (`written`)

### 4. REGRAS DE OURO PARA OPÇÕES DIFÍCEIS ("ANTI-GIVEAWAY")
É **proibido** tornar a resposta certa óbvia pelo formato visual ou por pistas linguísticas. Aplica sempre estas regras em TODAS as perguntas de escolha múltipla:
1. **Comprimento uniforme:** Todas as 4 opções (`[0]`, `[1]`, `[2]`, `[3]`) devem ter extensão, nível de detalhe e estrutura gramatical semelhantes. Nunca escrevas uma opção correta longa e detalhada contra 3 distratores curtos e vagos.
2. **Sem pistas absolutas:** Não uses palavras extremas ("sempre", "nunca", "exclusivamente", "obrigatoriamente", "impossível") apenas nas opções erradas. Se usares termos precisos, usa-os de forma equilibrada.
3. **Distratores tecnicamente credíveis:** Cada opção incorreta deve ser plausível dentro do domínio da cadeira — nunca incluas absurdos óbvios ou conceitos de outras áreas sem relação. Utiliza duas técnicas principais:
   - *Nuance subtil (opções quase idênticas):* cria em várias questões opções muito parecidas onde **apenas uma ou duas palavras-chave, um qualificador, um sinal, uma condição de fronteira, uma direção de fluxo, uma fórmula ou uma camada do modelo muda** para tornar exatamente uma opção correta — assim não basta reconhecer o formato ou palavras soltas; é obrigatório ler e perceber o conceito com rigor.
   - *Alternativas credíveis no contexto:* mecanismos reais da mesma área (ex.: confundir PIM-SM com PIM-DM, RTP com RTCP, Paxos com Raft, ROWA com quóruns ABD, *active replication* com *certification*) que exigem leitura atenta e domínio real para distinguir.
4. **Distribuição equilibrada das soluções:** Alterna as posições corretas uniformemente entre `[0]`, `[1]`, `[2]` e `[3]`.
5. **Explicações pedagógicas ricas:** Cada questão deve incluir `"explanation"` clara e rigorosa que justifique não só por que razão a opção correta está certa, mas também o erro conceptual das alternativas mais próximas.

### 5. ESQUEMA TÉCNICO JSON (ExamPreparation)
- **Data de criação obrigatória:** Inclui `"createdAt": "YYYY-MM-DD"` (com a data atual) na raiz de cada exame gerado.
- **Idiomas:** Sempre bilingue `"languages": ["pt", "en"]` com todos os campos textuais (`title`, `description`, `header`, `question`, `options`, `solution` escrita, `explanation`) traduzidos integralmente para **Português** e **Inglês Britânico** com rigor técnico equivalente.
- **Tipos canónicos em inglês (`"type"`):**
  - `"multiple_choice"`: `"options": {"pt": [...], "en": [...]}` obrigatório; `"solution": [0]` (array de índices base 0; permite múltipla seleção ex. `[0, 2]` se explicitado no enunciado).
  - `"boolean"`: **sem** `"options"`; `"solution": 0` (True/Verdadeiro) ou `1` (False/Falso).
  - `"written"`: **sem** `"options"`; `"solution": {"pt": "...", "en": "..."}` com resposta-modelo estruturada e critérios de avaliação detalhados.
- **Campos opcionais úteis:** `"header"` (enunciados/cenários comuns, código, tabelas, gráficos ou fórmulas em Markdown/KaTeX) e `"explanation"` (justificação exibida após submissão).
- **Grafos, topologias e gráficos visuais (obrigatório quando ajuda a compreensão):**
  - Usa blocos ```` ```mermaid ... ``` ```` dentro de `"header"`, `"explanation"` ou `"solution"` (em `written`) para desenhar topologias de routers, árvores de encaminhamento, arquiteturas ou diagramas de sequência (mantém texto descritivo mínimo para acessibilidade).
  - Usa blocos ```` ```chart ... ``` ```` (JSON válido compatível com Chart.js: `type`, `data`, `options`) para gráficos numéricos, séries temporais ou curvas em escada (`"stepped": "after"`), sem nunca colocar funções JavaScript dentro do JSON.
- **Formatação:** Suporta Markdown, KaTeX (`$inline$` e `$$display$$`), `mermaid` e `chart`. Valida sempre com `python3 run.py --build-only` e `python3 run.py --validate` após adicionar ficheiros em `exames/<cadeira>/`.
```
