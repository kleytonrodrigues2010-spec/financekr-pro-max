// Cursos gratuitos completos no app (2026-12-14): Claude Master 4 semanas +
// Analista de Dados (Word, Excel, Sheets, SQL, Tableau, Power BI, Python).
// Cada módulo tem aulas com texto simples, tarefa prática, busca de vídeo
// gratuito, roteiro de podcast/audiobook (lido pela voz do aparelho) e o
// curso inteiro pode ser baixado como ebook. Sem certificado inventado:
// certificado só nas plataformas oficiais gratuitas indicadas.
export interface Aula { titulo: string; texto: string; tarefa: string; video: string }
export interface ModuloCurso { id: string; emoji: string; nome: string; resumo: string; oficial: string; aulas: Aula[] }
export interface CursoCompleto { id: string; emoji: string; nome: string; resumo: string; semanas: string; modulos: ModuloCurso[] }

const v = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
const aula = (titulo: string, texto: string, tarefa: string, video: string): Aula => ({ titulo, texto, tarefa, video: v(video) })

export const CURSO_CLAUDE: CursoCompleto = {
  id: 'claude-master-completo', emoji: '🤖', nome: 'Claude Master — 4 semanas grátis',
  resumo: 'Do zero ao projeto real: conversar com a IA, automatizar tarefas, criar ferramentas e usar no FinanceKR e no Achadinhos. 15 minutos por dia.',
  semanas: '4 semanas · 15 min/dia',
  modulos: [
    { id: 'claude-s1', emoji: '💬', nome: 'Semana 1 — Fundamentos do Claude', resumo: 'Comunicar com a IA e obter resultados úteis e precisos.', oficial: 'https://anthropic.skilljar.com/', aulas: [
      aula('O que é o Claude', 'Claude é um assistente de IA da Anthropic. Ele lê, escreve, resume, explica e ajuda a criar. Não é pessoa e pode errar: confira números e fatos importantes.', 'Abra o Claude e peça: "Explique juros compostos como se eu tivesse 12 anos, com um exemplo de R$ 100".', 'Claude IA para iniciantes tutorial português'),
      aula('Prompt bom = pedido claro', 'Um bom prompt tem 4 partes: quem você é, o que quer, em que formato e o limite. Ex.: "Sou iniciante, monte uma lista de compras da semana até R$ 300, em tabela".', 'Reescreva um pedido seu usando as 4 partes e compare a resposta.', 'como fazer prompts IA iniciantes português'),
      aula('Dar contexto e exemplos', 'A IA acerta mais quando você mostra um exemplo do que quer. Cole um texto seu e peça "escreva outro no mesmo estilo".', 'Cole a descrição de um produto do Achadinhos e peça 3 versões mais chamativas.', 'prompt engineering exemplos práticos português'),
      aula('Corrigir sem começar do zero', 'Se a resposta veio errada, não apague: diga o que mudar. "Mais curto", "sem termos difíceis", "só os valores". A conversa guarda o contexto.', 'Pegue uma resposta longa e peça: "resume em 3 linhas, linguagem simples".', 'dicas usar ChatGPT Claude melhor português'),
      aula('Segurança: o que nunca colar', 'Nunca cole senha, código, número completo de cartão ou documento em nenhuma IA. Para finanças, use valores de exemplo ou só o necessário.', 'Revise: o que você já colou em IA? Anote sua regra pessoal de segurança.', 'segurança dados inteligência artificial dicas'),
    ] },
    { id: 'claude-s2', emoji: '⚙️', nome: 'Semana 2 — Claude Code e automação', resumo: 'Deixar a IA tratar de tarefas e automatizar fluxos simples.', oficial: 'https://docs.anthropic.com/', aulas: [
      aula('O que é o Claude Code', 'É o Claude trabalhando dentro de uma pasta do computador: lê arquivos, cria e corrige código com sua aprovação. É assim que apps como o FinanceKR são construídos.', 'Assista ao vídeo e anote 3 tarefas que você delegaria.', 'Claude Code tutorial iniciantes português'),
      aula('Automatizar tarefas repetidas', 'Liste o que você repete toda semana: conferir contas, montar lista, responder cliente. Cada repetição é candidata a automação com IA.', 'Escreva sua lista de 5 tarefas repetidas e escolha 1 para automatizar.', 'automação com IA tarefas repetitivas'),
      aula('Planilhas e documentos com IA', 'A IA monta tabelas, fórmulas e textos a partir de uma descrição. Peça a estrutura, confira os números e só depois use.', 'Peça uma tabela de controle de comissões do mês e confira as fórmulas.', 'IA criar planilha Excel fórmulas tutorial'),
      aula('Agentes pessoais', 'Agente pessoal é uma IA que lembra, agenda e executa tarefas por você — como a Pipa. Comece simples: lembretes e registros por mensagem.', 'Use o formato "@KR gasolina 40" por 3 dias seguidos e confira os registros.', 'agentes de IA pessoais o que são'),
    ] },
    { id: 'claude-s3', emoji: '🛠️', nome: 'Semana 3 — Criar com o Claude', resumo: 'Ferramentas, páginas e soluções simples sem programar.', oficial: 'https://www.claude.com/', aulas: [
      aula('Criar uma página simples', 'Descreva a página: título, botões e cores. A IA gera o código; você publica grátis no GitHub Pages, igual ao Achadinhos.', 'Descreva uma página de ofertas e peça o código completo em um arquivo.', 'criar site com IA sem programar tutorial'),
      aula('Calculadoras e ferramentas', 'Qualquer conta que você faz sempre pode virar ferramenta: juros, comissão, custo por km. Descreva a conta e os campos.', 'Peça uma calculadora de comissão Shopee com valor e percentual.', 'criar calculadora com IA HTML tutorial'),
      aula('Textos que vendem', 'Descrição de produto, legenda de Reels e resposta a cliente: a IA escreve a base, você ajusta com sua voz. Nunca prometa o que o produto não faz.', 'Gere 5 legendas para um produto real seu e escolha a melhor.', 'copywriting com IA vender online português'),
      aula('Imagens e vídeos com IA', 'IA cria capa, fundo e roteiro. Para Reels: roteiro curto, gancho nos 3 primeiros segundos e chamada para o link.', 'Monte o roteiro de um Reel de 20 segundos de um produto seu.', 'criar reels com IA tutorial português'),
    ] },
    { id: 'claude-s4', emoji: '🏆', nome: 'Semana 4 — Projetos reais', resumo: 'Aplicar o Claude a tarefas reais e criar coisas utilizáveis.', oficial: 'https://anthropic.skilljar.com/', aulas: [
      aula('Projeto 1: seu dinheiro', 'Use a IA para revisar o mês: maiores gastos, contas esquecidas e um plano simples para a reserva de R$ 10 mil.', 'Peça a análise do seu mês e anote 1 corte possível.', 'IA organizar finanças pessoais tutorial'),
      aula('Projeto 2: suas vendas', 'Calendário de postagens, descrições e respostas prontas para Shopee, Mercado Livre e TikTok Shop.', 'Monte o calendário de 7 dias de postagens do Achadinhos.', 'vender Shopee afiliados IA tutorial'),
      aula('Projeto 3: seu app', 'Peça uma melhoria pequena no FinanceKR, teste e aprove. Você já faz isso: agora entenda o passo a passo.', 'Escolha 1 melhoria e descreva com as 4 partes do prompt bom.', 'criar aplicativo com IA passo a passo'),
      aula('Revisão e próximo nível', 'Releia suas tarefas das 4 semanas. O que ficou fácil? O próximo nível é a trilha oficial gratuita da Anthropic e o curso de Analista de Dados da Academy.', 'Marque os módulos concluídos e escolha seu próximo curso.', 'Anthropic cursos gratuitos Claude Skilljar'),
    ] },
  ],
}

export const CURSO_DADOS: CursoCompleto = {
  id: 'analista-dados-completo', emoji: '📈', nome: 'Analista de Dados — completo e grátis',
  resumo: 'Word, Excel, Google Sheets, SQL, Tableau, Power BI e Python, do zero, com tarefas usando suas finanças e vendas como exemplo. 80% prática, no seu ritmo.',
  semanas: '7 módulos · no seu ritmo',
  modulos: [
    { id: 'dados-word', emoji: '📝', nome: '01 · Word e documentos', resumo: 'Relatórios, currículos e documentos bem feitos.', oficial: 'https://www.ev.org.br/', aulas: [
      aula('Formatar sem bagunça', 'Título, subtítulo e texto normal usando estilos prontos. Documento organizado passa confiança e é fácil de corrigir.', 'Monte um relatório de 1 página das suas vendas do mês com título e tópicos.', 'Word para iniciantes formatação tutorial português'),
      aula('Tabelas e listas', 'Tabela organiza números; lista organiza passos. Use tabela para comissões e lista para tarefas.', 'Crie uma tabela com produto, preço e comissão dos seus 10 produtos.', 'Word tabelas tutorial iniciantes português'),
      aula('Currículo que funciona', 'Currículo simples: nome, contato, experiência e habilidades. Sem enfeite demais e sem inventar experiência.', 'Escreva seu currículo de 1 página incluindo o Achadinhos e o FinanceKR.', 'como fazer currículo simples Word tutorial'),
      aula('Salvar, PDF e compartilhar', 'PDF é o formato para enviar sem desformatar. Salve uma cópia na nuvem para não perder.', 'Exporte seu relatório em PDF e envie para você mesmo no WhatsApp.', 'salvar documento PDF Word tutorial'),
    ] },
    { id: 'dados-excel', emoji: '📊', nome: '02 · Excel (40 tarefas)', resumo: 'Planilhas, fórmulas, gráficos e tabelas dinâmicas.', oficial: 'https://www.ev.org.br/', aulas: [
      aula('Células, linhas e colunas', 'Planilha é uma grade: cada quadradinho é uma célula. Organize uma informação por coluna: data, descrição, valor, categoria.', 'Monte a planilha das suas despesas da semana com 4 colunas.', 'Excel para iniciantes aula 1 português'),
      aula('SOMA, MÉDIA e contagem', '=SOMA(A1:A10) soma valores. =MÉDIA tira a média. São as fórmulas que você mais vai usar.', 'Some suas comissões do mês e tire a média por venda.', 'fórmulas Excel SOMA MÉDIA tutorial português'),
      aula('SE: a planilha que decide', '=SE(valor>100;"alto";"baixo") faz a planilha responder sozinha conforme a regra que você define.', 'Crie uma coluna que marca "meta batida" quando a comissão passar de R$ 50.', 'função SE Excel tutorial português'),
      aula('PROCV e busca de valores', 'PROCV procura um nome e traz o valor dele de outra tabela. Serve para preço de produto e comissão.', 'Monte uma tabela de produtos e busque o preço pelo nome.', 'PROCV Excel tutorial passo a passo português'),
      aula('Gráficos que contam história', 'Gráfico de barras compara valores; gráfico de linha mostra evolução no tempo. Título claro vale mais que enfeite.', 'Faça um gráfico de barras dos gastos por categoria do mês.', 'gráficos Excel tutorial iniciantes português'),
      aula('Tabela dinâmica', 'A tabela dinâmica resume milhares de linhas em segundos: total por categoria, por mês, por produto. É a ferramenta nº 1 do analista.', 'Resuma suas despesas por categoria com tabela dinâmica.', 'tabela dinâmica Excel tutorial português'),
      aula('Limpar dados bagunçados', 'Antes de analisar, limpe: valores repetidos, espaços a mais, datas erradas. Dado sujo gera conclusão errada.', 'Pegue uma lista sua e remova duplicados usando a ferramenta do Excel.', 'limpar dados Excel remover duplicados tutorial'),
    ] },
    { id: 'dados-sheets', emoji: '🟢', nome: '03 · Google Sheets (12 tarefas)', resumo: 'Planilha grátis na nuvem, no celular e no computador.', oficial: 'https://www.google.com/sheets/about/', aulas: [
      aula('Sheets é o Excel grátis da nuvem', 'Funciona no navegador e no celular, salva sozinho e compartilha por link. Quase tudo do Excel vale aqui.', 'Recrie sua planilha de despesas no Sheets pelo celular.', 'Google Sheets para iniciantes tutorial português'),
      aula('Compartilhar sem medo', 'Compartilhe só para visualizar quando não quer que mexam. Quem edita pode apagar: cuidado com o link aberto.', 'Compartilhe uma planilha de exemplo em modo leitura.', 'compartilhar Google Sheets permissões tutorial'),
      aula('Fórmulas úteis do Sheets', 'SOMA, MÉDIA, SE e PROCV funcionam igual. O Sheets ainda importa extrato e formulário direto para a planilha.', 'Importe uma lista de gastos e some por categoria.', 'fórmulas Google Sheets tutorial português'),
      aula('Formulário que vira planilha', 'Google Forms coleta respostas e joga na planilha. Serve para pedidos, pesquisas e controle de entregas.', 'Crie um formulário simples de pedidos e veja cair na planilha.', 'Google Forms planilha tutorial português'),
    ] },
    { id: 'dados-sql', emoji: '🗄️', nome: '04 · SQL (25 tarefas)', resumo: 'Perguntar ao banco de dados e receber a resposta.', oficial: 'https://www.freecodecamp.org/', aulas: [
      aula('O que é banco de dados', 'É uma planilha gigante e organizada em tabelas: clientes, pedidos, produtos. SQL é a língua para perguntar a ele.', 'Desenhe no papel as tabelas de uma loja: clientes, produtos, vendas.', 'SQL para iniciantes o que é tutorial português'),
      aula('SELECT: pedir dados', 'SELECT nome, preco FROM produtos; significa "me mostre nome e preço da tabela produtos". É o comando mais usado.', 'Escreva 3 SELECTs imaginando sua tabela de produtos do Achadinhos.', 'SELECT SQL tutorial iniciantes português'),
      aula('WHERE: filtrar', 'WHERE preco > 50 mostra só produtos acima de R$ 50. Filtrar é separar o que importa do resto.', 'Escreva a consulta dos produtos com comissão maior que R$ 10.', 'WHERE SQL filtrar tutorial português'),
      aula('GROUP BY: resumir', 'GROUP BY categoria com SUM(valor) soma por categoria — igual à tabela dinâmica, mas no banco de dados.', 'Escreva a consulta do total de vendas por categoria.', 'GROUP BY SQL tutorial português'),
      aula('JOIN: juntar tabelas', 'JOIN liga vendas ao nome do produto e do cliente. É como um PROCV gigante entre tabelas.', 'Desenhe como ligar pedidos e produtos por um código comum.', 'JOIN SQL tutorial iniciantes português'),
    ] },
    { id: 'dados-tableau', emoji: '🎨', nome: '05 · Tableau (12 tarefas)', resumo: 'Gráficos bonitos arrastando e soltando.', oficial: 'https://www.tableau.com/learn/training', aulas: [
      aula('Tableau em 1 frase', 'Você arrasta campos e ele desenha o gráfico. Ótimo para apresentar números de um jeito que qualquer um entende.', 'Assista ao vídeo e anote 2 gráficos que você faria com suas vendas.', 'Tableau para iniciantes tutorial português'),
      aula('Escolher o gráfico certo', 'Barras para comparar, linha para tempo, mapa para lugar. Gráfico errado confunde mais que tabela.', 'Para cada pergunta sua (vendas por mês, por produto), escolha o gráfico.', 'tipos de gráficos quando usar cada um'),
      aula('Dashboard: tudo numa tela', 'Dashboard junta os gráficos importantes numa tela só, como a página inicial do FinanceKR.', 'Desenhe no papel seu dashboard de vendas ideal.', 'dashboard Tableau tutorial português'),
    ] },
    { id: 'dados-powerbi', emoji: '📈', nome: '06 · Power BI (43 tarefas)', resumo: 'Dashboards profissionais da Microsoft, versão grátis para estudar.', oficial: 'https://learn.microsoft.com/pt-br/training/powerplatform/power-bi', aulas: [
      aula('Power BI em 1 frase', 'É a ferramenta de dashboards mais pedida em vagas no Brasil. A versão Desktop é grátis para aprender e praticar.', 'Veja o vídeo e liste o que um dashboard seu mostraria.', 'Power BI para iniciantes tutorial português'),
      aula('Importar e tratar dados', 'Você importa a planilha, corrige tipos (data, valor, texto) e só depois monta o gráfico. Tratar antes evita erro depois.', 'Importe sua planilha de despesas e confira os tipos das colunas.', 'Power BI importar Excel tratar dados tutorial'),
      aula('Medidas com DAX', 'DAX é a fórmula do Power BI: Total Vendas = SUM(Vendas[Valor]). Comece com soma, média e contagem.', 'Crie a medida de total de comissões do seu exemplo.', 'DAX Power BI iniciantes tutorial português'),
      aula('Montar o dashboard', 'Cartões com números grandes, gráfico de barras e filtro por mês. Pouco e claro vence bonito e confuso.', 'Monte um dashboard com total do mês, gráfico por categoria e filtro.', 'criar dashboard Power BI passo a passo português'),
      aula('Publicar e compartilhar', 'Publicar gera um link para ver no celular. Confira sempre o que está compartilhando: dado pessoal não vai para link aberto.', 'Publique um dashboard de exemplo sem dados pessoais.', 'publicar Power BI compartilhar tutorial'),
    ] },
    { id: 'dados-python', emoji: '🐍', nome: '07 · Python (12 tarefas)', resumo: 'Programação simples para automatizar e analisar.', oficial: 'https://www.freecodecamp.org/', aulas: [
      aula('Python em 1 frase', 'É a linguagem mais usada em dados e IA, com escrita parecida com inglês simples. Dá para praticar grátis no navegador.', 'Abra um editor Python online e rode: print("Olá, Kleyton!")', 'Python para iniciantes aula 1 português'),
      aula('Variáveis e contas', 'salario = 3200 guarda um valor. Depois você soma, divide e compara. É a base de tudo.', 'Calcule em Python quanto falta para sua reserva de R$ 10 mil.', 'variáveis Python tutorial iniciantes português'),
      aula('Listas e repetição', 'Lista guarda vários valores: gastos = [40, 30, 25]. O for repete a conta para cada um sem você digitar tudo.', 'Some uma lista de gastos da semana com Python.', 'listas Python for tutorial português'),
      aula('Pandas: planilha no código', 'Pandas lê Excel/CSV e resume dados com poucas linhas. É o Excel dos programadores.', 'Veja o vídeo e anote o comando que soma uma coluna.', 'pandas Python análise de dados tutorial português'),
      aula('Projeto final do curso', 'Junte tudo: planilha das suas vendas, gráfico no Power BI ou Sheets e um resumo escrito no Word. Isso vira portfólio.', 'Monte seu projeto final e guarde na pasta do curso.', 'projeto análise de dados portfólio iniciante'),
    ] },
  ],
}

export const CURSOS_COMPLETOS: CursoCompleto[] = [CURSO_CLAUDE, CURSO_DADOS]

export const totalAulas = (c: CursoCompleto) => c.modulos.reduce((s, m) => s + m.aulas.length, 0)

/** Roteiro de podcast/audiobook do módulo (lido pela voz do aparelho). */
export function roteiroAudio(curso: CursoCompleto, modulo: ModuloCurso): string {
  const partes = [
    `${curso.nome}. ${modulo.nome}. ${modulo.resumo}`,
    ...modulo.aulas.map((a, i) => `Aula ${i + 1}: ${a.titulo}. ${a.texto} Tarefa prática: ${a.tarefa}`),
    'Fim do módulo. Marque as aulas concluídas na Academy e siga para o próximo. Um passo de cada vez.',
  ]
  return partes.join('\n\n')
}

/** Ebook completo do curso em texto (baixável no app). */
export function ebookCurso(curso: CursoCompleto): string {
  const linhas = [`# ${curso.emoji} ${curso.nome}`, '', curso.resumo, '', `Duração: ${curso.semanas} · Grátis · FinanceKR PRO MAX Academy`, '']
  for (const m of curso.modulos) {
    linhas.push(`## ${m.emoji} ${m.nome}`, '', m.resumo, '', `Material oficial gratuito: ${m.oficial}`, '')
    m.aulas.forEach((a, i) => {
      linhas.push(`### Aula ${i + 1} — ${a.titulo}`, '', a.texto, '', `**Tarefa prática:** ${a.tarefa}`, '', `**Vídeo gratuito (busca):** ${a.video}`, '')
    })
    linhas.push('---', '')
  }
  linhas.push('Certificado: só nas plataformas oficiais gratuitas indicadas em cada módulo, conforme as regras delas. Este ebook é material de estudo do FinanceKR PRO MAX.')
  return linhas.join('\n')
}
