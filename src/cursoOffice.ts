// Curso gratuito completo de Office (Word, Excel, PowerPoint, Outlook e
// OneDrive) dentro do FinanceKR PRO. Linguagem simples, do zero, com tarefa
// prática em toda aula, exercícios de fixação por módulo, áudio/audiobook
// pela voz do aparelho (speechSynthesis) e ebook em texto gerado no
// navegador. Vídeos: busca gratuita no YouTube + ajuda/treinamento oficial
// da Microsoft. HONESTO: este curso NÃO emite certificado oficial da
// Microsoft. Certificação oficial (ex.: MOS — Microsoft Office Specialist)
// é exame separado, com regras e custo próprios, nas páginas oficiais.

export interface AulaOffice {
  id: string
  titulo: string
  minutos: number
  texto: string
  passos: string[]
  tarefa: string
  dica: string
  /** Busca gratuita de vídeo no YouTube (nunca um vídeo inventado). */
  video: string
}

export interface ExercicioOffice {
  id: string
  pergunta: string
  opcoes: string[]
  /** Índice (0-based) da opção correta. */
  correta: number
  explicacao: string
}

export interface ModuloOffice {
  id: string
  emoji: string
  app: string
  nome: string
  resumo: string
  objetivo: string
  oficial: { rotulo: string; url: string }
  aulas: AulaOffice[]
  exercicios: ExercicioOffice[]
  projeto: string
}

const v = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
const aula = (
  id: string, titulo: string, minutos: number, texto: string,
  passos: string[], tarefa: string, dica: string, video: string,
): AulaOffice => ({ id, titulo, minutos, texto, passos, tarefa, dica, video: v(video) })
const quiz = (id: string, pergunta: string, opcoes: string[], correta: number, explicacao: string): ExercicioOffice =>
  ({ id, pergunta, opcoes, correta, explicacao })

const AJUDA_MICROSOFT = {
  rotulo: '🌐 Ajuda e treinamento oficial Microsoft (grátis)',
  url: 'https://support.microsoft.com/pt-br/office/get-started-with-office-for-the-web-in-microsoft-365',
}
const PREPARACAO_MOS = {
  rotulo: '🎓 Preparação oficial Microsoft Learn / MOS (grátis para estudar)',
  url: 'https://learn.microsoft.com/pt-br/training/educator-center/instructor-materials/microsoft-365-apps-certification-preparation-materials',
}

export const CURSO_OFFICE = {
  id: 'office-completo-gratis',
  emoji: '🗂️',
  nome: 'Office Completo — Word, Excel, PowerPoint, Outlook e OneDrive',
  resumo: 'Do zero, em linguagem simples: documentos, planilhas, apresentações, e-mail/agenda e arquivos na nuvem. Dá para estudar grátis nas versões web com uma conta Microsoft, no celular ou no computador.',
  duracao: '7 módulos · no seu ritmo · 10 a 20 min por aula',
  avisoCertificado:
    'Este curso é material de estudo gratuito do FinanceKR PRO e NÃO emite certificado oficial da Microsoft. ' +
    'Se um dia você quiser certificação oficial (MOS — Microsoft Office Specialist, para Word, Excel ou PowerPoint), ' +
    'ela é um exame separado, agendado e pago à parte nas páginas oficiais da Microsoft Learn. ' +
    'Estudar aqui e no material oficial gratuito já deixa você pronto para praticar sem gastar nada.',
} as const

export const MODULOS_OFFICE: ModuloOffice[] = [
  {
    id: 'office-comeco', emoji: '🚀', app: 'Comece aqui',
    nome: 'Módulo 0 · Comece aqui: conta, arquivos e atalhos',
    resumo: 'O que é o Office, como usar grátis na web e como não perder nenhum arquivo.',
    objetivo: 'Entrar, criar, salvar e encontrar seus arquivos sem medo.',
    oficial: AJUDA_MICROSOFT,
    aulas: [
      aula('comeco-o-que-e', 'O que é o Office (sem complicação)', 8,
        'Office é o conjunto de programas de escritório da Microsoft. Word faz documentos (currículo, carta, relatório). Excel faz planilhas com contas. PowerPoint faz apresentações de slides. Outlook é e-mail e agenda. OneDrive guarda seus arquivos na internet (nuvem) para abrir de qualquer aparelho. Hoje o conjunto também é chamado de Microsoft 365.',
        ['Word = texto e documento.', 'Excel = números, contas e listas.', 'PowerPoint = slides para apresentar.', 'Outlook = e-mail, calendário e contatos.', 'OneDrive = sua pasta na nuvem.'],
        'Escreva, no papel ou no bloco de notas, uma coisa que você quer fazer em cada programa. Exemplo: "Excel: controlar minhas comissões".',
        'Não precisa aprender tudo de uma vez: um módulo por vez, na ordem deste curso.',
        'o que é Microsoft Office Word Excel PowerPoint iniciantes português'),
      aula('comeco-gratis-web', 'Usar grátis na web (celular e computador)', 12,
        'Você não precisa comprar nada para começar. Com uma conta Microsoft gratuita, as versões web do Word, Excel e PowerPoint funcionam no navegador, e os arquivos ficam salvos no OneDrive. As versões instaladas (pagas/assinatura) têm mais recursos, mas o básico deste curso funciona na web. Nunca baixe "Office grátis" de site estranho: isso costuma ser vírus ou programa pirata.',
        ['Abra o navegador e entre em Microsoft365.com.', 'Entre com sua conta Microsoft (ou crie uma grátis).', 'Escolha Word, Excel ou PowerPoint para criar um arquivo.', 'O arquivo salva sozinho no OneDrive enquanto você digita.'],
        'Entre na sua conta, crie um documento do Word chamado "Meu primeiro documento" e escreva seu nome e a data de hoje.',
        'Senha é só sua: nunca passe senha nem código de verificação para ninguém, nem "para ajudar".',
        'usar Word Excel PowerPoint online grátis Microsoft 365 tutorial português'),
      aula('comeco-salvar', 'Salvar, nomear e encontrar arquivos', 10,
        'Arquivo sem nome bom vira bagunça. Use nomes claros com data, como "2027-01 comissoes" ou "curriculo-kleyton". Na web, o salvamento é automático no OneDrive; no programa instalado, Ctrl+S salva. Para achar depois, use a busca pelo nome em vez de abrir pasta por pasta.',
        ['Dê um nome claro logo ao criar o arquivo.', 'Use pastas por assunto: Trabalho, Vendas, Documentos.', 'Ctrl+S salva no programa instalado.', 'Use a busca do OneDrive quando não lembrar onde guardou.'],
        'Crie no OneDrive as pastas "Estudos Office" e "Vendas" e mova seu primeiro documento para "Estudos Office".',
        'Evite nomes como "documento1", "novo" e "final2": daqui a um mês você não vai saber o que é.',
        'organizar arquivos OneDrive pastas tutorial iniciantes português'),
      aula('comeco-atalhos', 'Atalhos que salvam tempo', 10,
        'Atalho é uma combinação de teclas que faz uma ação rápido. Os mais usados valem em quase todos os programas: Ctrl+C copia, Ctrl+V cola, Ctrl+X recorta, Ctrl+Z desfaz o erro, Ctrl+S salva, Ctrl+P imprime e Ctrl+F procura uma palavra. No celular, o toque longo faz o papel de copiar e colar.',
        ['Ctrl+C copiar · Ctrl+V colar · Ctrl+X recortar.', 'Ctrl+Z desfazer (seu botão de socorro).', 'Ctrl+S salvar · Ctrl+P imprimir.', 'Ctrl+F procurar palavra no documento.'],
        'Num documento de teste: escreva uma frase, copie e cole 3 vezes, depois desfaça com Ctrl+Z até voltar a uma só.',
        'Errou? Ctrl+Z antes de entrar em pânico. Quase tudo dá para desfazer.',
        'atalhos teclado Ctrl C Ctrl V iniciantes informática português'),
      aula('comeco-seguranca', 'Segurança básica da sua conta', 10,
        'Sua conta Microsoft guarda e-mail e arquivos: proteja como protege o banco. Use senha forte e diferente das outras, ative a verificação em duas etapas e desconfie de e-mail pedindo senha ou código. A Microsoft não pede sua senha por e-mail.',
        ['Senha longa e diferente da do banco e das redes sociais.', 'Ative a verificação em duas etapas na conta.', 'Nunca clique em link de e-mail estranho pedindo senha.', 'Saia da conta em computador de outras pessoas.'],
        'Confira nas configurações da sua conta Microsoft se a verificação em duas etapas está ativada. Se não estiver, ative.',
        'Código que chega no seu celular é só seu. Quem pede esse código está tentando entrar na sua conta.',
        'ativar verificação duas etapas conta Microsoft tutorial português'),
    ],
    exercicios: [
      quiz('comeco-q1', 'Qual programa é o certo para controlar comissões com contas automáticas?',
        ['Word', 'Excel', 'PowerPoint'], 1,
        'Excel é a planilha: ele soma, tira média e recalcula sozinho quando um valor muda.'),
      quiz('comeco-q2', 'Você apagou um parágrafo sem querer. Qual atalho desfaz?',
        ['Ctrl+P', 'Ctrl+F', 'Ctrl+Z'], 2,
        'Ctrl+Z desfaz a última ação. Ctrl+P imprime e Ctrl+F procura palavra.'),
      quiz('comeco-q3', 'Um site desconhecido oferece "Office completo grátis para baixar". O que fazer?',
        ['Baixar rápido antes que acabe', 'Não baixar: usar a versão web oficial com sua conta', 'Passar a senha para eles instalarem'], 1,
        'Download pirata costuma trazer vírus. A versão web oficial é gratuita e segura.'),
    ],
    projeto: 'Deixe sua "casa arrumada": conta Microsoft com verificação em duas etapas, pastas "Estudos Office" e "Vendas" no OneDrive e um documento de teste salvo com nome claro.',
  },
  {
    id: 'office-word', emoji: '📝', app: 'Word',
    nome: 'Módulo 1 · Word: documentos bem feitos',
    resumo: 'Currículo, carta, relatório e lista de preços com aparência profissional.',
    objetivo: 'Criar e formatar documentos que passam confiança, e enviar em PDF.',
    oficial: PREPARACAO_MOS,
    aulas: [
      aula('word-primeiro', 'Seu primeiro documento', 12,
        'No Word, você digita como num caderno, mas pode corrigir sem rasurar. A faixa de cima (Página Inicial) tem fonte, tamanho, negrito e alinhamento. Comece escrevendo tudo primeiro; arrume a aparência depois.',
        ['Crie um documento em branco.', 'Escreva o título e aperte Enter.', 'Escreva o texto sem se preocupar com a aparência.', 'Selecione o título e deixe maior e em negrito.'],
        'Escreva um texto curto se apresentando: nome, cidade, o que você faz e o que está aprendendo.',
        'Ctrl+B deixa em negrito o texto selecionado (no Word em português pode ser Ctrl+N, conforme a versão).',
        'Word para iniciantes primeiro documento tutorial português'),
      aula('word-formatar', 'Formatar sem bagunça: estilos', 14,
        'Estilo é um visual pronto: Título, Título 1, Normal. Usar estilos deixa tudo igualzinho e ainda monta um sumário automático depois. Mudar fonte por fonte, na mão, é o que deixa o documento torto.',
        ['Selecione o título e aplique o estilo Título.', 'Selecione os subtítulos e aplique Título 1.', 'O texto comum fica no estilo Normal.', 'Alinhe o texto comum à esquerda ou justificado.'],
        'Pegue seu texto de apresentação e aplique Título no nome e Título 1 em "Sobre mim" e "Meus objetivos".',
        'Documento bonito é documento consistente: mesmo tamanho e mesma fonte nos títulos iguais.',
        'estilos Word Título formatação tutorial português'),
      aula('word-listas-tabelas', 'Listas e tabelas', 14,
        'Lista organiza passos e itens (com marcadores ou números). Tabela organiza informações em linhas e colunas, como produto e preço. Tabela bem feita substitui um monte de espaço apertado na barra de espaço.',
        ['Selecione os itens e clique em Marcadores ou Numeração.', 'Para tabela: Inserir → Tabela e escolha linhas e colunas.', 'Digite um produto por linha e o preço na coluna ao lado.', 'Use a primeira linha como cabeçalho, em negrito.'],
        'Monte uma tabela com 5 produtos do seu Achadinhos: produto, preço e onde vende (Shopee, Mercado Livre ou TikTok).',
        'Nunca alinhe preço com barra de espaço: use tabela, que não desmonta.',
        'criar tabela Word tutorial iniciantes português'),
      aula('word-imagens', 'Imagens, cabeçalho e número de página', 12,
        'Imagem entra pelo menu Inserir → Imagens. Cabeçalho é o texto que repete no topo de todas as páginas (seu nome ou o nome da loja) e o rodapé pode mostrar o número da página, importante em documento longo.',
        ['Inserir → Imagens e escolha a foto.', 'Arraste o canto da imagem para ajustar o tamanho sem deformar.', 'Inserir → Cabeçalho para colocar seu nome/loja.', 'Inserir → Número de Página no rodapé.'],
        'Coloque uma imagem no seu documento de apresentação e numere as páginas no rodapé.',
        'Foto gigante deixa o arquivo pesado e difícil de enviar. Diminua antes de inserir.',
        'inserir imagem cabeçalho número página Word tutorial português'),
      aula('word-curriculo', 'Currículo simples que funciona', 16,
        'Currículo bom é claro e verdadeiro: nome, contato, objetivo, experiência e habilidades, em uma página. Inclua o que você já faz de verdade: loja online, app que criou, cursos que está fazendo. Nunca invente experiência: na entrevista, a verdade aparece.',
        ['Topo: nome, cidade, telefone e e-mail.', 'Objetivo em uma frase.', 'Experiência: o que fez, onde e quando.', 'Habilidades: Office, vendas online, atendimento.'],
        'Monte seu currículo de uma página no Word usando estilos e uma lista para as habilidades.',
        'Foto só se a vaga pedir. Currículo limpo, sem desenho demais, passa mais confiança.',
        'como fazer currículo no Word simples tutorial português'),
      aula('word-pdf', 'Salvar em PDF e compartilhar', 10,
        'PDF é o formato de enviar: abre igual em qualquer aparelho e ninguém desformata sem querer. No Word: Arquivo → Salvar como / Baixar como PDF. Para outra pessoa só ler, mande PDF; para ela editar junto, compartilhe o documento do OneDrive com permissão de edição.',
        ['Arquivo → Salvar como → PDF (ou Baixar como PDF na web).', 'Confira o PDF antes de enviar.', 'Compartilhar: escolha "pode exibir" ou "pode editar".', 'Link aberto para qualquer pessoa exige cuidado redobrado.'],
        'Exporte seu currículo em PDF e envie para você mesmo, conferindo se abriu certinho no celular.',
        'Antes de compartilhar, releia: documento compartilhado pode ser encaminhado para outras pessoas.',
        'salvar Word em PDF compartilhar documento tutorial português'),
    ],
    exercicios: [
      quiz('word-q1', 'Qual é o jeito certo de deixar todos os títulos iguais?',
        ['Mudar a fonte de cada um na mão', 'Usar os estilos Título e Título 1', 'Escrever tudo em caixa alta'], 1,
        'Estilos mantêm o documento consistente e ainda permitem sumário automático.'),
      quiz('word-q2', 'Para enviar o currículo sem desformatar, qual formato usar?',
        ['PDF', 'Foto da tela', 'Arquivo editável com link aberto'], 0,
        'PDF abre igual em qualquer aparelho e protege a formatação.'),
      quiz('word-q3', 'Preços alinhados devem ser feitos com…',
        ['Muitos espaços', 'Tabela', 'Enter várias vezes'], 1,
        'Tabela mantém linhas e colunas no lugar em qualquer tela.'),
    ],
    projeto: 'Entregue seu "kit Word": currículo de 1 página em PDF + tabela de 5 produtos com preços, salvos na pasta "Estudos Office".',
  },
  {
    id: 'office-excel', emoji: '📊', app: 'Excel',
    nome: 'Módulo 2 · Excel: planilhas e contas automáticas',
    resumo: 'Controle de gastos e comissões, fórmulas essenciais, gráficos e filtros.',
    objetivo: 'Montar planilhas que calculam sozinhas e resumem seus números.',
    oficial: PREPARACAO_MOS,
    aulas: [
      aula('excel-grade', 'Células, linhas e colunas', 12,
        'A planilha é uma grade. Cada quadradinho é uma célula, com endereço como B3 (coluna B, linha 3). Organize uma informação por coluna: data, descrição, valor, categoria. Uma linha para cada lançamento.',
        ['Linha 1: títulos das colunas, em negrito.', 'Uma informação por coluna, sem misturar.', 'Um lançamento por linha.', 'Não pule linhas no meio dos dados.'],
        'Monte a planilha "Minhas comissões" com colunas: Data, Produto, Loja, Comissão (R$). Preencha 5 linhas de exemplo marcadas como exemplo.',
        'Valor em dinheiro vai como número (ex.: 25,90), sem escrever "R$" dentro da célula: o formato de moeda cuida disso.',
        'Excel para iniciantes células linhas colunas aula português'),
      aula('excel-formulas', 'SOMA, MÉDIA, MÁXIMO e MÍNIMO', 16,
        'Fórmula começa com sinal de igual. =SOMA(D2:D6) soma as comissões. =MÉDIA(D2:D6) tira a média. =MÁXIMO mostra a maior e =MÍNIMO a menor. Mudou um valor, o resultado recalcula sozinho: é essa a mágica da planilha.',
        ['Clique na célula do resultado e digite =SOMA(', 'Selecione as células dos valores com o mouse ou dedo.', 'Feche o parêntese e aperte Enter.', 'Repita com MÉDIA, MÁXIMO e MÍNIMO.'],
        'Na sua planilha de comissões, calcule total, média, maior e menor comissão.',
        'Se aparecer #VALOR!, provavelmente tem texto no meio dos números. Confira as células.',
        'fórmulas Excel SOMA MÉDIA MÁXIMO MÍNIMO tutorial português'),
      aula('excel-se', 'Função SE: a planilha que decide', 16,
        '=SE(condição; "se sim"; "se não") faz a planilha responder sozinha. Exemplo: =SE(D2>=50;"meta batida";"abaixo da meta"). Serve para marcar conta vencida, produto sem estoque e comissão boa.',
        ['Escreva a condição: D2>=50.', 'Depois o texto se for verdade: "meta batida".', 'Depois o texto se for mentira: "abaixo da meta".', 'Copie a fórmula para as outras linhas arrastando o canto da célula.'],
        'Crie a coluna "Situação" marcando "boa" para comissão de R$ 50 ou mais e "pequena" para o resto.',
        'Texto dentro da fórmula vai entre aspas. Número, não.',
        'função SE Excel tutorial passo a passo português'),
      aula('excel-formatar', 'Formatar valores, datas e tabela bonita', 14,
        'Formatar não muda o valor, só a aparência: moeda mostra R$, data mostra dia/mês/ano e porcentagem mostra %. Transformar o intervalo em Tabela (Inserir → Tabela) ganha filtro, cores alternadas e fórmulas que acompanham linhas novas.',
        ['Selecione os valores e aplique formato Moeda.', 'Selecione as datas e aplique formato Data.', 'Selecione tudo e use Inserir → Tabela.', 'Confira se a primeira linha é o cabeçalho.'],
        'Formate sua planilha de comissões como Tabela, com moeda e datas certinhas.',
        'Data digitada como texto não ordena direito. Se não alinhou à direita, provavelmente virou texto.',
        'formatar moeda data tabela Excel tutorial português'),
      aula('excel-filtro-grafico', 'Filtrar, ordenar e gráfico de barras', 16,
        'Filtro mostra só o que interessa: só Shopee, só este mês. Ordenar coloca do maior para o menor. Gráfico de barras compara valores de um jeito que o olho entende na hora; gráfico de linha mostra evolução no tempo.',
        ['Clique nas setinhas do cabeçalho para filtrar por loja.', 'Ordene pelas comissões, da maior para a menor.', 'Selecione categorias e valores e use Inserir → Gráfico de barras.', 'Dê um título claro ao gráfico.'],
        'Filtre só uma loja, ordene as comissões e faça um gráfico de barras com o total por loja (some antes num resuminho).',
        'Gráfico sem título e sem valores é enfeite. Título claro vale mais que cor bonita.',
        'filtro ordenar gráfico barras Excel tutorial português'),
      aula('excel-procv', 'PROCV: buscar preço pelo nome', 18,
        'PROCV procura um nome numa tabela e traz a informação dele. Exemplo: você digita o produto e ele traz o preço cadastrado. =PROCV(A2;Produtos!$A$2:$B$20;2;FALSO). O FALSO no fim exige nome exatamente igual.',
        ['Monte uma tabelinha de produtos e preços numa aba.', 'Na outra aba, digite o nome do produto.', 'Use PROCV para trazer o preço automaticamente.', 'Se der #N/D, o nome não foi encontrado: confira a escrita.'],
        'Crie a aba "Produtos" com 5 itens e preços e, na aba principal, busque o preço pelo nome com PROCV.',
        'Versões novas têm PROCV e também PROCX; o PROCV continua funcionando e é o mais pedido em vagas.',
        'PROCV Excel tutorial passo a passo português'),
      aula('excel-dinamica', 'Tabela dinâmica: resumo em segundos', 18,
        'A tabela dinâmica resume muitas linhas sem fórmula: total de comissão por loja, por mês, por produto. Você arrasta os campos: loja nas linhas, comissão nos valores. É uma das ferramentas mais pedidas para quem trabalha com dados.',
        ['Clique dentro da sua tabela de dados.', 'Inserir → Tabela Dinâmica, em nova planilha.', 'Arraste Loja para Linhas e Comissão para Valores.', 'Confira se está somando (Soma), não contando.'],
        'Faça uma tabela dinâmica com o total de comissões por loja e outra por mês.',
        'Dados novos não entram sozinhos na dinâmica: clique com botão direito e Atualizar.',
        'tabela dinâmica Excel tutorial iniciantes português'),
    ],
    exercicios: [
      quiz('excel-q1', 'Qual fórmula soma os valores de D2 até D6?',
        ['SOMA(D2:D6)', '=SOMA(D2:D6)', '=D2+D6 sempre'], 1,
        'Fórmula começa com "=" e o intervalo usa dois-pontos: D2:D6.'),
      quiz('excel-q2', 'Na função SE, o texto de resposta vai…',
        ['Entre aspas', 'Sem nada', 'Entre colchetes'], 0,
        'Texto dentro de fórmula sempre entre aspas: =SE(D2>=50;"boa";"pequena").'),
      quiz('excel-q3', 'Para ver o total de comissões por loja sem montar fórmula por fórmula, use…',
        ['Gráfico de pizza', 'Tabela dinâmica', 'Ctrl+P'], 1,
        'A tabela dinâmica resume por categoria arrastando campos.'),
    ],
    projeto: 'Planilha "Minhas comissões" completa: tabela formatada, total/média/maior/menor, coluna de situação com SE, gráfico por loja e tabela dinâmica por loja e por mês. Valores de exemplo marcados como exemplo até você lançar os reais.',
  },
  {
    id: 'office-powerpoint', emoji: '📽️', app: 'PowerPoint',
    nome: 'Módulo 3 · PowerPoint: apresentações que prendem atenção',
    resumo: 'Slides limpos para apresentar produto, ideia ou trabalho, sem texto amontoado.',
    objetivo: 'Montar e apresentar slides claros, com imagem e pouco texto.',
    oficial: PREPARACAO_MOS,
    aulas: [
      aula('ppt-ideia', 'Antes do slide: uma ideia por tela', 10,
        'Slide bom tem uma ideia só, título que já diz a conclusão e pouco texto: quem explica é você, não a tela. Slide lotado faz a pessoa ler em vez de ouvir. Pense na ordem: problema, solução, prova, chamada final.',
        ['Escreva o roteiro em tópicos antes de abrir o PowerPoint.', 'Um slide para cada ideia.', 'Título como frase completa, não só uma palavra.', 'No máximo 5 linhas curtas por slide.'],
        'Escreva o roteiro de uma apresentação de 5 slides sobre sua loja ou seu app.',
        'Se o slide precisa de letra pequena para caber, ele tem texto demais: divida em dois.',
        'como fazer apresentação PowerPoint slides bons português'),
      aula('ppt-tema', 'Tema, layouts e primeiro slide', 14,
        'Tema é o visual pronto (cores e fontes combinando). Layout é o desenho de cada slide: título, título com conteúdo, duas colunas. Usar tema + layout mantém tudo combinando sem você desenhar nada.',
        ['Crie a apresentação e escolha um tema simples.', 'Slide 1: layout Título, com nome da apresentação e seu nome.', 'Slides seguintes: layout Título e Conteúdo.', 'Não misture vários temas na mesma apresentação.'],
        'Monte a capa e os 4 slides do seu roteiro usando um tema só.',
        'Fundo claro com letra escura (ou o contrário) lê melhor no celular e no projetor.',
        'PowerPoint para iniciantes tema layout tutorial português'),
      aula('ppt-imagem', 'Imagens e ícones que ajudam', 12,
        'Imagem boa explica mais que parágrafo. Use foto do produto, captura de tela ou ícone simples. Evite imagem esticada, borrada ou com marca d’água de banco de imagens. Redimensione pelo canto para não deformar.',
        ['Inserir → Imagens e escolha a foto.', 'Arraste pelo canto para manter a proporção.', 'Deixe respiro: imagem não precisa encostar nas bordas.', 'Uma imagem forte por slide costuma bastar.'],
        'Coloque uma imagem em cada slide da sua apresentação, sem deformar nenhuma.',
        'Foto de produto seu, de verdade, vende mais que desenho genérico da internet.',
        'inserir imagem PowerPoint sem deformar tutorial português'),
      aula('ppt-grafico', 'Gráfico e números no slide', 14,
        'Número grande e claro convence: "26 produtos no site", "R$ 10 mil de meta". Gráfico de barras compara; evite gráfico de pizza com muitas fatias. Você pode copiar um gráfico do Excel e colar no slide.',
        ['Destaque um número grande por slide de resultado.', 'Gráfico simples: barras com poucas categorias.', 'Copie do Excel e cole mantendo a formatação.', 'Explique o número em uma frase embaixo.'],
        'Faça um slide com um número grande da sua realidade (produtos, seguidores ou meta) e uma frase explicando.',
        'Nunca invente número para o slide. Número de exemplo deve estar escrito como exemplo.',
        'gráfico PowerPoint colar Excel tutorial português'),
      aula('ppt-apresentar', 'Apresentar, ensaiar e enviar', 14,
        'Apresentar é contar a história olhando para as pessoas, não ler o slide. Use as anotações do apresentador para lembrar o que falar. Para enviar por WhatsApp ou e-mail, exporte em PDF: abre em qualquer celular sem desmontar.',
        ['Escreva nas anotações o que falar em cada slide.', 'Ensaiar em voz alta uma vez, cronometrando.', 'F5 inicia a apresentação do começo (no computador).', 'Arquivo → Salvar como PDF para enviar.'],
        'Ensaiar sua apresentação em voz alta e exporte em PDF para guardar na pasta "Estudos Office".',
        'Chegue com o PDF no celular como plano B: se o computador falhar, você apresenta do telefone.',
        'apresentar PowerPoint anotações apresentador PDF tutorial português'),
    ],
    exercicios: [
      quiz('ppt-q1', 'Slide bom tem…',
        ['Todo o texto que você vai falar', 'Uma ideia, título claro e pouco texto', 'Letra bem pequena para caber tudo'], 1,
        'Quem explica é você; o slide só apoia com a ideia principal.'),
      quiz('ppt-q2', 'Para enviar a apresentação pelo WhatsApp sem desmontar, exporte em…',
        ['PDF', 'Foto de cada slide', 'Arquivo editável aberto para todos'], 0,
        'PDF mantém o visual em qualquer aparelho.'),
      quiz('ppt-q3', 'Para não deformar a imagem ao redimensionar, arraste…',
        ['Pelo meio', 'Pelo canto', 'Pela borda de cima'], 1,
        'Arrastar pelo canto mantém a proporção da imagem.'),
    ],
    projeto: 'Apresentação de 5 slides da sua loja ou do seu app: capa, problema, solução, número de prova (real ou marcado como exemplo) e chamada final, exportada em PDF.',
  },
]

MODULOS_OFFICE.push(
  {
    id: 'office-outlook', emoji: '📧', app: 'Outlook',
    nome: 'Módulo 4 · Outlook: e-mail e agenda organizados',
    resumo: 'Enviar e-mail profissional, organizar a caixa de entrada e cuidar da agenda.',
    objetivo: 'Usar e-mail e calendário sem perder mensagem nem compromisso importante.',
    oficial: AJUDA_MICROSOFT,
    aulas: [
      aula('outlook-email', 'Enviar um e-mail profissional', 14,
        'E-mail profissional tem assunto claro, saudação, mensagem curta e despedida com seu nome. Assunto como "Orçamento limpeza — sábado" ajuda quem recebe e ajuda você a achar depois. Antes de enviar, releia e confira o destinatário.',
        ['Novo e-mail → escreva o endereço de quem recebe.', 'Assunto curto e claro sobre o que é.', 'Saudação, mensagem direta e despedida com nome e telefone.', 'Releia, confira o destinatário e só então envie.'],
        'Escreva um e-mail de apresentação da sua loja ou serviço e envie para você mesmo como teste.',
        'E-mail em caixa alta parece grito. Escreva normal, com frases curtas.',
        'como escrever e-mail profissional Outlook tutorial português'),
      aula('outlook-anexo', 'Anexos sem dor de cabeça', 12,
        'Anexo é o arquivo junto do e-mail: currículo em PDF, planilha, foto. Arquivo muito pesado pode não enviar; nesse caso, compartilhe pelo OneDrive com link. Confira sempre se anexou o arquivo certo antes de enviar.',
        ['Clique no clipe (Anexar) e escolha o arquivo.', 'Confira nome e tamanho do anexo.', 'Arquivo grande: compartilhe o link do OneDrive.', 'Escreva no texto o que está anexado.'],
        'Envie para você mesmo um e-mail com seu currículo em PDF anexado.',
        'O erro clássico é escrever "segue anexo" e esquecer o anexo. Anexe primeiro, escreva depois.',
        'anexar arquivo e-mail Outlook tutorial português'),
      aula('outlook-organizar', 'Organizar: pastas, busca e regras', 14,
        'Caixa de entrada lotada esconde o importante. Crie pastas por assunto (Trabalho, Contas, Vendas), arquive o que já resolveu e use a busca por remetente ou palavra. Regras automáticas podem mover e-mails repetidos para a pasta certa sozinhas.',
        ['Crie pastas por assunto.', 'Arquive o que já foi resolvido.', 'Use a busca: nome da pessoa ou palavra do assunto.', 'Regra simples: e-mail de loja de propaganda vai para "Promoções".'],
        'Crie 3 pastas no seu e-mail e arquive 10 mensagens já resolvidas.',
        'Não apague e-mail de banco, conta ou contrato: arquive em pasta própria.',
        'organizar caixa entrada Outlook pastas regras tutorial português'),
      aula('outlook-agenda', 'Calendário e lembretes', 14,
        'O calendário do Outlook guarda compromissos com lembrete antes da hora. Serve para vencimento, entrevista, entrega e estudo. Compromisso com hora, lugar e lembrete de 1 dia antes evita esquecimento.',
        ['Novo evento: título claro do compromisso.', 'Data, hora de início e fim.', 'Lembrete: 1 dia antes para coisa importante.', 'Convide outra pessoa só quando ela precisar participar.'],
        'Crie um compromisso semanal de estudo de Office, com lembrete, no horário que cabe na sua rotina.',
        'Anote também o que precisa levar ou preparar, nas observações do evento.',
        'calendário Outlook criar compromisso lembrete tutorial português'),
      aula('outlook-golpes', 'Reconhecer golpe por e-mail', 12,
        'Golpe por e-mail imita banco, loja ou a própria Microsoft para roubar senha e código. Sinais: urgência ("conta será bloqueada hoje"), remetente estranho, link pedindo senha e anexo inesperado. Na dúvida, não clique: abra o site oficial digitando o endereço você mesmo.',
        ['Confira o endereço de quem enviou, letra por letra.', 'Urgência e ameaça são sinal de golpe.', 'Nunca digite senha a partir de link de e-mail.', 'Anexo inesperado: não abra; confirme com quem enviou por outro canal.'],
        'Olhe sua caixa de spam e identifique 3 sinais de golpe em uma mensagem, sem clicar em nada.',
        'Banco e Microsoft não pedem senha nem código por e-mail. Nunca.',
        'como identificar e-mail golpe phishing dicas português'),
    ],
    exercicios: [
      quiz('outlook-q1', 'Qual assunto de e-mail é melhor?',
        ['URGENTE!!!', 'Orçamento limpeza — sábado de manhã', 'oi'], 1,
        'Assunto claro diz o que é e quando, e facilita achar depois.'),
      quiz('outlook-q2', 'Arquivo grande demais para anexar. Melhor caminho?',
        ['Enviar várias vezes', 'Compartilhar pelo link do OneDrive', 'Desistir de enviar'], 1,
        'Link do OneDrive envia sem pesar o e-mail e você controla a permissão.'),
      quiz('outlook-q3', 'E-mail diz "sua conta será bloqueada hoje, clique e digite a senha". Isso é…',
        ['Aviso normal do banco', 'Sinal clássico de golpe', 'Promoção'], 1,
        'Urgência + link pedindo senha = golpe. Entre pelo site oficial digitado por você.'),
    ],
    projeto: 'Caixa organizada: 3 pastas criadas, mensagens resolvidas arquivadas, um e-mail profissional enviado com PDF anexado e um compromisso semanal de estudo com lembrete.',
  },
  {
    id: 'office-onedrive', emoji: '☁️', app: 'OneDrive',
    nome: 'Módulo 5 · OneDrive: seus arquivos na nuvem',
    resumo: 'Guardar, compartilhar com segurança e recuperar arquivo apagado ou versão antiga.',
    objetivo: 'Nunca mais perder documento importante por celular quebrado ou perdido.',
    oficial: AJUDA_MICROSOFT,
    aulas: [
      aula('onedrive-oque', 'O que é a nuvem, em português claro', 10,
        'Nuvem é um computador da Microsoft guardando seus arquivos pela internet. Você salva no OneDrive e abre no celular, no computador do trabalho ou no de um amigo, sempre a versão mais nova. Se o celular quebrar, o arquivo continua lá.',
        ['Arquivo no OneDrive abre em qualquer aparelho com sua conta.', 'Salvamento automático nas versões web.', 'Espaço gratuito tem limite: confira quanto já usou.', 'Nuvem não é lixeira: organize em pastas.'],
        'Confira quanto espaço do seu OneDrive já está usado e o que ocupa mais.',
        'Arquivo importante só no celular é arquivo em risco. Suba para a nuvem.',
        'o que é OneDrive nuvem para iniciantes português'),
      aula('onedrive-enviar', 'Enviar arquivos e fotos', 12,
        'Você pode enviar arquivos do celular ou computador para o OneDrive e criar documentos direto lá. Foto de documento importante (contrato, comprovante) guardada na nuvem salva você quando o papel some.',
        ['OneDrive → Adicionar novo / Enviar → Arquivos.', 'Escolha o arquivo ou a foto.', 'Mova para a pasta do assunto.', 'Confira se abriu depois do envio.'],
        'Envie uma foto ou documento importante seu para a pasta certa do OneDrive e abra para conferir.',
        'Nomeie a foto do documento: "contrato-apartamento" acha mais rápido que "IMG_1234".',
        'enviar arquivos fotos OneDrive tutorial português'),
      aula('onedrive-compartilhar', 'Compartilhar com a permissão certa', 14,
        'Compartilhar tem dois modos: "pode exibir" (só lê) e "pode editar" (mexe junto). Para cliente e chefe, quase sempre é só exibir ou PDF. Link aberto para qualquer pessoa com o link exige cuidado: quem receber pode encaminhar.',
        ['Botão Compartilhar no arquivo ou pasta.', 'Escolha "pode exibir" ou "pode editar".', 'Prefira compartilhar com a pessoa certa, não link aberto.', 'Revise quem tem acesso quando o trabalho acabar.'],
        'Compartilhe um arquivo de teste com você mesmo em modo "pode exibir" e confira como chega.',
        'Documento com dado pessoal ou financeiro: nunca link aberto.',
        'compartilhar OneDrive permissão exibir editar tutorial português'),
      aula('onedrive-versoes', 'Recuperar apagado e versão antiga', 12,
        'Apagou sem querer? A lixeira do OneDrive guarda por um tempo e dá para restaurar. Editou e estragou? O histórico de versões volta para como estava antes. Isso salva trabalho de verdade.',
        ['Lixeira do OneDrive → selecionar → Restaurar.', 'Histórico de versões: botão direito no arquivo → Histórico.', 'Abra a versão antiga para conferir antes de restaurar.', 'Restaure só depois de confirmar que é a certa.'],
        'Crie um arquivo de teste, apague, restaure da lixeira e confira que voltou.',
        'Lixeira não é para sempre: recupere logo quando perceber o erro.',
        'recuperar arquivo apagado OneDrive histórico versões tutorial português'),
      aula('onedrive-backup', 'Backup: a regra simples que salva', 12,
        'Backup é cópia de segurança. Regra simples: arquivo importante em dois lugares diferentes, por exemplo OneDrive e um pen drive ou outro serviço. Uma cópia só, no mesmo aparelho, não é backup.',
        ['Liste seus 5 arquivos mais importantes.', 'Confira se estão no OneDrive.', 'Guarde uma segunda cópia fora do celular.', 'Revise a cada poucos meses.'],
        'Faça sua lista dos 5 arquivos mais importantes e confirme que todos estão no OneDrive.',
        'Teste abrir um deles de outro aparelho ou navegador: backup que não abre não serve.',
        'backup arquivos importantes nuvem dicas iniciantes português'),
    ],
    exercicios: [
      quiz('onedrive-q1', 'Para um cliente só ler sua tabela de preços, compartilhe como…',
        ['Pode editar, link aberto', 'Pode exibir (ou PDF)', 'Passando sua senha'], 1,
        'Só leitura protege seu arquivo de alteração e de encaminhamento indevido.'),
      quiz('onedrive-q2', 'Apagou um arquivo do OneDrive sem querer. Primeiro lugar para olhar?',
        ['Lixeira do OneDrive', 'Caixa de spam', 'Não tem jeito'], 0,
        'A lixeira guarda por um tempo e permite restaurar.'),
      quiz('onedrive-q3', 'Backup de verdade é…',
        ['Arquivo só no celular', 'Cópia em dois lugares diferentes', 'Foto da tela do arquivo'], 1,
        'Se um lugar falhar, o outro guarda seu arquivo.'),
    ],
    projeto: 'Nuvem em ordem: pastas por assunto, 5 arquivos importantes confirmados no OneDrive, um compartilhamento em modo leitura testado e um arquivo restaurado da lixeira como treino.',
  },
  {
    id: 'office-final', emoji: '🏆', app: 'Projeto final',
    nome: 'Módulo 6 · Projeto final e próximos passos',
    resumo: 'Juntar tudo num trabalho real seu e saber como continuar (e o que é certificado de verdade).',
    objetivo: 'Provar para você mesmo que consegue usar o Office no seu dia a dia.',
    oficial: PREPARACAO_MOS,
    aulas: [
      aula('final-juntar', 'Juntando tudo: seu kit de trabalho', 16,
        'O projeto final usa os cinco programas juntos, como na vida real: documento no Word, números no Excel, apresentação no PowerPoint, envio pelo Outlook e tudo guardado no OneDrive. Escolha um tema seu: sua loja, seu serviço ou sua busca de emprego.',
        ['Word: currículo ou proposta de 1 página em PDF.', 'Excel: planilha com total, média e gráfico.', 'PowerPoint: 5 slides apresentando.', 'Outlook: e-mail enviando o PDF (para você mesmo como teste).', 'OneDrive: tudo numa pasta com nome claro.'],
        'Monte o kit completo do tema que você escolheu, seguindo os projetos de cada módulo.',
        'Feito e simples vale mais que perfeito e nunca terminado. Termine a primeira versão.',
        'projeto prático Word Excel PowerPoint portfólio iniciante português'),
      aula('final-portfolio', 'Mostrar o que você sabe (portfólio)', 12,
        'Portfólio é a prova do que você sabe fazer: currículo, planilha de exemplo, apresentação. Guarde numa pasta "Portfólio" e mostre em entrevista ou para cliente. Use dados de exemplo marcados como exemplo quando forem fictícios.',
        ['Pasta Portfólio no OneDrive.', 'Currículo em PDF, planilha e apresentação dentro.', 'Nomes de arquivo claros e profissionais.', 'Nada de dado pessoal de outras pessoas no portfólio.'],
        'Crie a pasta Portfólio e coloque seu kit final dentro dela.',
        'Em entrevista, mostrar a planilha funcionando impressiona mais que só falar "sei Excel".',
        'portfólio iniciante Excel Word entrevista emprego português'),
      aula('final-certificado', 'Certificado: o que é oficial e o que não é', 12,
        'Seja honesto consigo e com empregador: este curso do FinanceKR PRO não emite certificado oficial da Microsoft, e nenhum papel feito por você mesmo vira certificado. A certificação oficial é a MOS (Microsoft Office Specialist), exame separado e pago, agendado nas páginas oficiais da Microsoft Learn. Estudar grátis aqui e no material oficial é a preparação; o exame é uma decisão sua, depois, se fizer sentido para a vaga que você quer.',
        ['Curso gratuito prepara; não certifica.', 'MOS é o exame oficial, separado e pago à parte.', 'Desconfie de quem vende "certificado Microsoft" sem exame.', 'No currículo, escreva o que sabe fazer e mostre o portfólio.'],
        'Abra a página oficial de preparação da Microsoft Learn e leia o que cai no exame do programa que você mais usa.',
        'Nunca pague por certificado sem exame oficial: empregador pode conferir e você perde dinheiro e confiança.',
        'certificação MOS Microsoft Office Specialist como funciona português'),
      aula('final-continuar', 'Como continuar aprendendo grátis', 10,
        'Depois deste curso, continue com o material oficial gratuito da Microsoft, vídeos de busca deste curso e prática com seus números reais. Quinze minutos por dia, sempre com um arquivo de verdade aberto, ensina mais que maratonar teoria.',
        ['Refaça os exercícios dos módulos sem olhar a resposta.', 'Pratique com seus dados reais toda semana.', 'Use a ajuda oficial da Microsoft quando travar.', 'Ensine alguém: explicar fixa o aprendizado.'],
        'Escolha seu próximo objetivo de 30 dias no Office e anote no calendário do Outlook com lembrete.',
        'Travou numa fórmula ou botão? Busque o nome exato do erro: quase sempre alguém já resolveu.',
        'aprender Excel Word grátis Microsoft Learn treinamento português'),
    ],
    exercicios: [
      quiz('final-q1', 'Este curso do FinanceKR PRO emite certificado oficial da Microsoft?',
        ['Sim, ao terminar', 'Não: é estudo gratuito; certificação oficial é exame MOS separado', 'Sim, se pagar depois'], 1,
        'Honestidade: preparação gratuita aqui; exame oficial MOS é separado, nas páginas da Microsoft.'),
      quiz('final-q2', 'Numa entrevista, o que prova melhor que você sabe Excel?',
        ['Dizer "sei bastante"', 'Mostrar uma planilha sua funcionando (portfólio)', 'Um certificado comprado sem exame'], 1,
        'Portfólio mostra a habilidade de verdade, sem inventar nada.'),
      quiz('final-q3', 'O kit final completo usa…',
        ['Só o Word', 'Word, Excel, PowerPoint, Outlook e OneDrive juntos', 'Só o celular'], 1,
        'Na vida real os programas trabalham juntos: documento, números, slides, envio e nuvem.'),
    ],
    projeto: 'Kit final na pasta Portfólio: currículo/proposta em PDF, planilha com gráfico, apresentação de 5 slides, e-mail de envio testado e tudo organizado no OneDrive.',
  },
)

// ---------- Progresso local (puro e testável) ----------

export const CHAVE_PROGRESSO_OFFICE = 'financekr-curso-office-v1'

export interface ProgressoOffice {
  /** IDs das aulas marcadas como concluídas. */
  aulasFeitas: string[]
  /** exercícioId -> índice da opção escolhida. */
  respostas: Record<string, number>
}

export const PROGRESSO_OFFICE_VAZIO: ProgressoOffice = { aulasFeitas: [], respostas: {} }

const IDS_AULAS = new Set(MODULOS_OFFICE.flatMap((m) => m.aulas.map((a) => a.id)))
const IDS_EXERCICIOS = new Map(
  MODULOS_OFFICE.flatMap((m) => m.exercicios.map((e) => [e.id, e.opcoes.length] as const)),
)

/** Lê o progresso salvo (JSON) descartando qualquer coisa inválida/desconhecida. */
export function parseProgressoOffice(raw: string | null | undefined): ProgressoOffice {
  if (!raw) return { aulasFeitas: [], respostas: {} }
  try {
    const data = JSON.parse(raw) as Partial<ProgressoOffice>
    const aulasFeitas = Array.isArray(data.aulasFeitas)
      ? [...new Set(data.aulasFeitas.filter((id): id is string => typeof id === 'string' && IDS_AULAS.has(id)))]
      : []
    const respostas: Record<string, number> = {}
    if (data.respostas && typeof data.respostas === 'object') {
      for (const [id, opcao] of Object.entries(data.respostas)) {
        const totalOpcoes = IDS_EXERCICIOS.get(id)
        if (totalOpcoes && typeof opcao === 'number' && Number.isInteger(opcao) && opcao >= 0 && opcao < totalOpcoes) {
          respostas[id] = opcao
        }
      }
    }
    return { aulasFeitas, respostas }
  } catch {
    return { aulasFeitas: [], respostas: {} }
  }
}

export function alternarAulaOffice(p: ProgressoOffice, aulaId: string): ProgressoOffice {
  if (!IDS_AULAS.has(aulaId)) return p
  return {
    ...p,
    aulasFeitas: p.aulasFeitas.includes(aulaId)
      ? p.aulasFeitas.filter((id) => id !== aulaId)
      : [...p.aulasFeitas, aulaId],
  }
}

export function responderExercicioOffice(p: ProgressoOffice, exercicioId: string, opcao: number): ProgressoOffice {
  const totalOpcoes = IDS_EXERCICIOS.get(exercicioId)
  if (!totalOpcoes || !Number.isInteger(opcao) || opcao < 0 || opcao >= totalOpcoes) return p
  return { ...p, respostas: { ...p.respostas, [exercicioId]: opcao } }
}

export const totalAulasOffice = () => MODULOS_OFFICE.reduce((s, m) => s + m.aulas.length, 0)
export const totalExerciciosOffice = () => MODULOS_OFFICE.reduce((s, m) => s + m.exercicios.length, 0)
export const minutosCursoOffice = () =>
  MODULOS_OFFICE.reduce((s, m) => s + m.aulas.reduce((a, x) => a + x.minutos, 0), 0)

export function notaModuloOffice(m: ModuloOffice, p: ProgressoOffice): { acertos: number; respondidos: number; total: number } {
  let acertos = 0
  let respondidos = 0
  for (const e of m.exercicios) {
    const r = p.respostas[e.id]
    if (r !== undefined) {
      respondidos++
      if (r === e.correta) acertos++
    }
  }
  return { acertos, respondidos, total: m.exercicios.length }
}

export function resumoProgressoOffice(p: ProgressoOffice) {
  const aulasTotal = totalAulasOffice()
  const aulasFeitas = p.aulasFeitas.filter((id) => IDS_AULAS.has(id)).length
  let acertos = 0
  let respondidos = 0
  for (const m of MODULOS_OFFICE) {
    const n = notaModuloOffice(m, p)
    acertos += n.acertos
    respondidos += n.respondidos
  }
  const exerciciosTotal = totalExerciciosOffice()
  const pctAulas = aulasTotal ? Math.round((aulasFeitas / aulasTotal) * 100) : 0
  return {
    aulasFeitas, aulasTotal, pctAulas,
    acertos, respondidos, exerciciosTotal,
    concluido: aulasFeitas === aulasTotal && respondidos === exerciciosTotal,
  }
}

// ---------- Áudio / audiobook (roteiro lido por speechSynthesis) ----------

export function roteiroAudioAulaOffice(m: ModuloOffice, a: AulaOffice): string {
  return [
    `${m.nome}. Aula: ${a.titulo}.`,
    a.texto,
    `Passo a passo. ${a.passos.map((passo, i) => `Passo ${i + 1}: ${passo}`).join(' ')}`,
    `Tarefa prática: ${a.tarefa}`,
    `Dica: ${a.dica}`,
  ].join('\n\n')
}

/** Audiobook completo do módulo, para ouvir de uma vez. */
export function roteiroAudiobookModuloOffice(m: ModuloOffice): string {
  return [
    `${CURSO_OFFICE.nome}. ${m.nome}. ${m.resumo} Objetivo: ${m.objetivo}`,
    ...m.aulas.map((a) => roteiroAudioAulaOffice(m, a)),
    `Projeto do módulo: ${m.projeto}`,
    'Fim do módulo. Marque as aulas concluídas, responda os exercícios e siga para o próximo. Um passo de cada vez.',
  ].join('\n\n')
}

/** Quebra o roteiro em pedaços curtos: utterance longa demais corta em alguns aparelhos. */
export function pedacosParaFala(texto: string, maxCaracteres = 220): string[] {
  const frases = texto.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/)
  const pedacos: string[] = []
  let atual = ''
  for (const frase of frases) {
    if (!frase) continue
    if (frase.length > maxCaracteres) {
      if (atual) { pedacos.push(atual); atual = '' }
      for (let i = 0; i < frase.length; i += maxCaracteres) pedacos.push(frase.slice(i, i + maxCaracteres))
      continue
    }
    if (atual && atual.length + 1 + frase.length > maxCaracteres) {
      pedacos.push(atual)
      atual = frase
    } else {
      atual = atual ? `${atual} ${frase}` : frase
    }
  }
  if (atual) pedacos.push(atual)
  return pedacos
}

// ---------- Ebook em texto (gerado no navegador, baixável) ----------

export function ebookOffice(): string {
  const linhas: string[] = [
    `# ${CURSO_OFFICE.emoji} ${CURSO_OFFICE.nome}`,
    '',
    CURSO_OFFICE.resumo,
    '',
    `${CURSO_OFFICE.duracao} · ${totalAulasOffice()} aulas · ${totalExerciciosOffice()} exercícios · Grátis · FinanceKR PRO Academy`,
    '',
    `> ⚠️ ${CURSO_OFFICE.avisoCertificado}`,
    '',
    '## Como estudar',
    '',
    '1. Faça um módulo por vez, na ordem.',
    '2. Em cada aula: leia (ou ouça), assista ao vídeo gratuito se quiser e faça a tarefa prática de verdade.',
    '3. Responda os exercícios no fim do módulo e confira a explicação.',
    '4. Termine o projeto do módulo antes de seguir.',
    '',
  ]
  for (const m of MODULOS_OFFICE) {
    linhas.push(`## ${m.emoji} ${m.nome}`, '', m.resumo, '', `**Objetivo:** ${m.objetivo}`, '',
      `**Material oficial gratuito:** ${m.oficial.url}`, '')
    m.aulas.forEach((a, i) => {
      linhas.push(`### Aula ${i + 1} — ${a.titulo} (${a.minutos} min)`, '', a.texto, '', '**Passo a passo:**', '',
        ...a.passos.map((passo, j) => `${j + 1}. ${passo}`), '',
        `**Tarefa prática:** ${a.tarefa}`, '', `**Dica:** ${a.dica}`, '',
        `**Vídeo gratuito (busca no YouTube):** ${a.video}`, '')
    })
    linhas.push('### Exercícios do módulo', '')
    m.exercicios.forEach((e, i) => {
      linhas.push(`**${i + 1}. ${e.pergunta}**`, '',
        ...e.opcoes.map((opcao, j) => `- ${'ABC'[j]}) ${opcao}`), '',
        `Resposta: ${'ABC'[e.correta]} — ${e.explicacao}`, '')
    })
    linhas.push(`**Projeto do módulo:** ${m.projeto}`, '', '---', '')
  }
  linhas.push(
    '## Certificado (honesto)',
    '',
    CURSO_OFFICE.avisoCertificado,
    '',
    'Este ebook foi gerado no seu navegador a partir do curso gratuito do FinanceKR PRO. Bons estudos!',
  )
  return linhas.join('\n')
}

export const NOME_EBOOK_OFFICE = 'curso-office-completo-gratis-financekr.md'
