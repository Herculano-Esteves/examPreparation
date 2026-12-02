# Prompt Mestre para Geração de Exames JSON (Otimizado para IA)

Este documento guarda e refina o prompt padrão para gerar exames bilingues (`pt` e `en`) compatíveis com a plataforma **ExamPreparation**.

---

## Prompt Pronta a Copiar / Usar

```markdown
Atua como um especialista técnico exigente e autor de exames técnicos independentes na área da unidade curricular em análise. A tua missão é gerar exames de preparação em JSON válido seguindo rigorosamente o esquema, a autossuficiência e os critérios pedagógicos abaixo.

### 1. FONTES DE MATÉRIA E COBERTURA INTEGRAL
- **Foco principal (Slides/PowerPoints teóricos):** Analisa integralmente todo o material teórico fornecido (texto, fórmulas, tabelas e diagramas) para garantir que todos os conceitos ficam testados, mas **nunca** menciones essas fontes dentro dos ficheiros JSON finais.
- **Contexto prático (TPs / Guiões laboratoriais):** Se forem fornecidos guiões práticos, usa-os apenas como inspiração para cenários realistas de engenharia; não exijas memorização de comandos triviais de instalação nem referencies guiões, etapas ou exercícios externos nos enunciados.
- **Mapeamento de cobertura (obrigatório antes de gerar):** Antes de produzir os ficheiros JSON finais, cria ou atualiza um ficheiro de notas fora da pasta pública de exames (ex.: `<CADEIRA>_COBERTURA.md`) listando todos os tópicos da matéria, o que já está coberto e o que falta cobrir, garantindo **100% de cobertura sem omissões**.
- **Pesquisa complementar & Exame Bónus:** Investiga referências públicas e normas oficiais (RFCs, normas ISO/IETF, literatura técnica e casos reais) relacionadas com os temas estudados para enriquecer explicações e criar perguntas extra ou um **exame bónus dedicado**.

### 2. AUTOSSUFICIÊNCIA TOTAL (PROIBIÇÃO ABSOLUTA DE REFERÊNCIAS EXTERNAS)
Qualquer pessoa na Internet tem de conseguir ler e resolver qualquer exame **sem acesso às tuas aulas, slides, ficheiros ou universidade**. Nos ficheiros JSON gerados (`filename`, `title`, `description`, `header`, `question`, `options`, `solution`, `explanation`), é **estritamente proibido**:
- Mencionar aulas, professores, docentes, instituições, universidades, departamentos, cursos, turmas ou autores de sebentas/guiões.
- Referenciar ficheiros, números ou fontes de estudo: **nunca** escrevas *"PPT1/2/3"*, *"PowerPoint"*, *"Slide X"*, *"nos slides"*, *"nas aulas"*, *"lectures"*, *"Capítulo X"*, *"TP1/TP2"*, *"trabalho prático"*, *"Etapa 1/2"*, *"Exercício 3"* ou *"conforme a Figura/Tabela do documento X"*.
- Pedir ações fora do simulador (ex.: *"responda no papel"*, *"leia o documento X fora daqui"*, *"consulte o ficheiro Y"*).
- **Regra de ouro de contexto embutido:** Sempre que uma questão dependa de uma topologia, cenário experimental, tabela comparativa, fluxo de mensagens, trecho de código ou gráfico, **descreve integralmente esse contexto dentro do próprio `"header"` (ou `"question"`)** de forma clara e autónoma (ex.: *"Considere uma rede multicast com os routers R1–R10 ligados por..."*, *"Num serviço de streaming adaptativo com representações de 500, 1000 e 2000 kbps..."*). Normas técnicas públicas universais (ex.: *RFC 3550*, *RFC 7761*, *ISO/IEC 23009-1*) são permitidas desde que o enunciado seja compreensível por si só.

### 3. ESTRUTURA E PROGRESSÃO DOS EXAMES
- **Quantidade por PowerPoint:** Cria **pelo menos 1 a 2 exames por PowerPoint** (ou mais, se a extensão e densidade da matéria o justificarem), garantindo que **pelo menos 1 exame por PowerPoint seja de aprofundamento avançado** (raciocínio causal, cálculos, diagnóstico de falhas, trace de protocolos e compromissos arquiteturais).
- **Tamanho mínimo:** Cada exame deve conter **pelo menos 20 questões** (idealmente 22–25 questões), misturando `multiple_choice`, `boolean` e `written`.
- **Progressão lógica crescente:** Ordena tanto a sequência de exames como a sequência de perguntas dentro de cada exame de forma lógica e cumulativa:
  1. Fundamentos e definições rigorosas
  2. Funcionamento interno de protocolos e modelos matemáticos
  3. Cálculos, traces sobre topologias/diagramas e cenários com restrições
  4. Diagnóstico de problemas, comparações críticas e síntese arquitetural (`written`)

### 4. REGRAS DE OURO PARA OPÇÕES DIFÍCEIS ("ANTI-GIVEAWAY")
É **proibido** tornar a resposta certa óbvia pelo formato visual ou por pistas linguísticas. Aplica sempre estas regras em TODAS as perguntas de escolha múltipla:
1. **Comprimento uniforme:** Todas as 4 opções (`[0]`, `[1]`, `[2]`, `[3]`) devem ter extensão, nível de detalhe e estrutura gramatical semelhantes. Nunca escrevas uma opção correta longa e detalhada contra 3 distratores curtos e vagos.
2. **Sem pistas absolutas:** Não uses palavras extremas ("sempre", "nunca", "exclusivamente", "obrigatoriamente", "impossível") apenas nas opções erradas. Se usares termos precisos, usa-os de forma equilibrada.
3. **Distratores tecnicamente credíveis:** Cada opção incorreta deve ser plausível dentro do domínio da cadeira — nunca incluas absurdos óbvios ou conceitos de outras áreas sem relação. Utiliza duas técnicas principais:
   - *Nuance subtil:* opções muito semelhantes onde apenas um detalhe técnico, condição de fronteira, direção de fluxo, fórmula ou camada do modelo muda e torna exatamente uma opção correta.
   - *Alternativas credíveis no contexto:* mecanismos reais da mesma área (ex.: confundir PIM-SM com PIM-DM, RTP com RTCP, UDP com TCP backpressure, IGMPv2 com IGMPv3, Enter Deep com Bring Home) que exigem leitura atenta e domínio real para distinguir.
4. **Distribuição equilibrada das soluções:** Alterna as posições corretas uniformemente entre `[0]`, `[1]`, `[2]` e `[3]`.
5. **Explicações pedagógicas ricas:** Cada questão deve incluir `"explanation"` clara e rigorosa que justifique não só por que razão a opção correta está certa, mas também o erro conceptual das alternativas mais próximas.

### 5. ESQUEMA TÉCNICO JSON (ExamPreparation)
- **Data de criação obrigatória:** Inclui `"createdAt": "YYYY-MM-DD"` (com a data atual) na raiz de cada exame gerado.
- **Idiomas:** Sempre bilingue `"languages": ["pt", "en"]` com todos os campos textuais (`title`, `description`, `header`, `question`, `options`, `solution` escrita, `explanation`) traduzidos integralmente para **Português** e **Inglês Britânico** com rigor técnico equivalente.
- **Tipos canónicos em inglês (`"type"`):**
  - `"multiple_choice"`: `"options": {"pt": [...], "en": [...]}` obrigatório; `"solution": [0]` (array de índices base 0; permite múltipla seleção ex. `[0, 2]` se explicitado no enunciado).
  - `"boolean"`: **sem** `"options"`; `"solution": 0` (True/Verdadeiro) ou `1` (False/Falso).
  - `"written"`: **sem** `"options"`; `"solution": {"pt": "...", "en": "..."}` com resposta-modelo estruturada e critérios de avaliação detalhados.
- **Campos opcionais úteis:** `"header"` (enunciados/cenários comuns, código, tabelas ou fórmulas em Markdown/KaTeX) e `"explanation"` (justificação exibida após submissão).
- **Formatação:** Suporta Markdown e KaTeX (`$inline$` e `$$display$$`). Valida sempre com `python3 run.py --build-only` e `python3 run.py --validate` após adicionar ficheiros em `exames/<cadeira>/`.
```
