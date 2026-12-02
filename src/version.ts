export const CURRENT_VERSION = '0.1.14';
export const VERSION_STORAGE_KEY = 'app_last_seen_version';

export interface Change {
  type: 'feat' | 'fix' | 'improvement';
  description: string;
}

export interface VersionEntry {
  version: string;
  date: string;
  label?: string;
  changes: Change[];
}

export const CHANGELOG: VersionEntry[] = [
  {
    version: '0.1.14',
    date: '2026-12-01',
    label: '',
    changes: [
      { type: 'improvement', description: 'Comentário no card: a caixa de texto cresce conforme o texto, sem barra de rolagem; o mesmo vale para os campos dos modelos (como o de Conclusão de Demanda), que agora também têm a barra de formatação ao clicar neles' },
      { type: 'improvement', description: 'Listas no comentário: Enter continua a lista (ou as etapas) e Enter num item vazio encerra; Tab e Shift+Tab mudam o nível do item' },
      { type: 'improvement', description: 'Card aberto: a lateral direita virou um trilho de ícones na borda, com o nome ao passar o mouse e contadores (vínculos, etapas feitas, mensagens); clicar no ícone do painel aberto recolhe o painel para dar mais espaço à descrição e aos comentários, e ele continua recolhido nos próximos cards' },
      { type: 'improvement', description: 'Painel Informações mais enxuto (coluna, responsáveis, labels, milestone e datas): os cards vinculados e os possivelmente relacionados foram para o painel novo "Vínculos"' },
      { type: 'improvement', description: 'Tela dividida ao escrever um comentário (telas largas): a descrição e os comentários ficam à esquerda, com rolagem própria (em abas ou juntos, como você escolheu), e o editor à direita, com a barra de formatação e o botão Comentar sempre à vista; o painel da direita sai da frente enquanto você escreve (o trilho abre de novo se precisar)' },
      { type: 'improvement', description: 'Descrição e comentários "Separado" (em abas, como antes) ou "Junto" (numa rolagem só): escolha no topo do card, que fica salva e vale também enquanto você escreve' },
      { type: 'improvement', description: 'O botão grande "Escrever um comentário" deu lugar a um botão "Comentar" no topo do card, ao lado das abas' },
      { type: 'improvement', description: 'Etapas mostra todas as etapas do card, da descrição e de cada comentário, agrupadas por origem ("Descrição", "Comentário de fulano · data"), com o total de feitas no trilho; marcar, remover ou adicionar uma etapa num comentário edita aquele comentário no GitHub. O painel fica sempre disponível no trilho' },
      { type: 'improvement', description: 'Etapas: cada grupo recolhe e abre com um clique, e os comentários com todas as etapas feitas já vêm recolhidos e marcados como concluídos; o botão ao lado do grupo mostra o comentário (ou a descrição) no próprio card, com um destaque, sem abrir o GitHub' },
      { type: 'improvement', description: 'No quadro, o progresso de etapas do card soma a descrição e os comentários (o detalhe aparece ao passar o mouse); a contagem dos comentários é buscada em segundo plano e guardada até o card mudar' },
      { type: 'improvement', description: 'Visão compacta: os cards ficam sempre compactos, sem abrir ao passar o mouse (o card não "pula" mais); os detalhes ficam no card aberto' },
      { type: 'improvement', description: 'Lembretes no card aberto: as notas flutuam no canto inferior esquerdo, sobre o card, em vez de empurrar o card para o lado; o botão "–" recolhe tudo num selo pequeno ("2 lembretes"), que abre de novo com um clique, e a escolha vale para os próximos cards' },
      { type: 'feat', description: 'Atalhos de formatação no comentário e nos campos dos modelos: Ctrl+B negrito, Ctrl+I itálico, Ctrl+E código, Ctrl+K link, Ctrl+Shift+X tachado, Ctrl+Shift+. citação, Ctrl+Shift+8 lista, Ctrl+Shift+7 lista numerada e Ctrl+Shift+9 lista de etapas (também com botão novo na barra); repetir o atalho tira a formatação' },
      { type: 'feat', description: 'Buscar card, dentro do card aberto: acha qualquer card da organização, do quadro ou não, pelo número, título ou descrição; dá para abrir o card e voltar (Alt+← ou a trilha no topo, com a busca guardada), vincular ao card aberto (sub-issue, pai, bloqueia ou é bloqueado) ou citá-lo no comentário' },
      { type: 'feat', description: 'Citar no comentário: ao selecionar um trecho da descrição ou de um comentário, a caixinha do texto selecionado ganhou "Citar no comentário", que coloca o trecho como citação onde está o cursor (e abre o editor, se ainda não estiver aberto)' },
      { type: 'feat', description: 'Editor de comentário em tela cheia: botão "Ver descrição e comentários" mostra os dois num painel flutuante para consultar rápido (e citar um trecho), e esconde de novo com um clique' },
      { type: 'fix', description: 'Ctrl+Z desfaz a formatação aplicada pelos botões e atalhos (antes apagava o histórico do desfazer)' },
    ],
  },
  {
    version: '0.1.13',
    date: '2026-11-30',
    label: '',
    changes: [
      { type: 'improvement', description: 'No canto inferior esquerdo, "Lembretes" e "Fixados" são painéis separados: cada um recolhe para a sua aba, abre ao passar o mouse e fica aberto sem mexer no outro. Os lembretes de cards que não estão no quadro também aparecem lá' },
      { type: 'improvement', description: 'Os lembretes são só seus e ficam guardados neste navegador, como os cards fixados' },
      { type: 'improvement', description: 'Conversa no card avisa quem está ligado ao card (quem abriu a issue, os responsáveis, quem comentou e quem já falou na conversa), sem precisar de @; o @ fica para chamar quem não está no card. Embaixo da caixa de mensagem aparece quem vai ser avisado' },
      { type: 'improvement', description: 'Os avisos da conversa vêm um por card, com quantas mensagens chegaram, e dispensar o aviso não perde a conversa: ela continua em Conversas como não lida. A aba Conversa do card também fica destacada quando tem mensagem nova' },
      { type: 'feat', description: 'Lembretes no card: no botão de nota adesiva do cabeçalho do card, anote algo para lembrar ("cobrar o retorno do cliente"), com ou sem hora (daqui 1 hora, hoje às 17h, amanhã às 9h ou escolher); com o card aberto, eles ficam como notas adesivas do lado esquerdo, fora do card, sobre um fundo escuro desfocado (em telas estreitas, logo abaixo do cabeçalho), e somem ao marcar "Feito"' },
      { type: 'feat', description: 'Na hora marcada, o git-calm avisa na tela (e com notificação do sistema, se a aba estiver em segundo plano e as notificações liberadas), com atalhos para abrir o card, adiar ou concluir' },
      { type: 'feat', description: 'No quadro, ao lado da última atualização, o card com lembrete ganha um selo amarelo com a nota adesiva e o número de lembretes (vermelho e piscando quando a hora já passou) e o fixado um selo laranja com alfinete e contorno laranja; abaixo do título aparece o texto do lembrete com a hora' },
      { type: 'feat', description: 'Conversas: botão no canto inferior direito, ao lado de quem está online, com as conversas dos cards dos últimos 30 dias ("Minhas" ou de toda a "Equipe") e quantas não foram lidas; um clique abre o card direto na conversa' },
      { type: 'fix', description: '"Abrir e responder" no aviso agora abre o card já na aba Conversa (abria na aba de informações)' },
    ],
  },
  {
    version: '0.1.12',
    date: '2026-11-27',
    label: '',
    changes: [
      { type: 'feat', description: 'Conversa no card: nova aba "Conversa" para a equipe falar sobre o card sem comentar no GitHub; as mensagens ficam guardadas por 30 dias e só quem é da organização vê' },
      { type: 'feat', description: 'Menção na conversa: quem é chamado com @ recebe um aviso na tela na hora (ou ao abrir o git-calm, se estava fora), com um botão que abre o card direto na conversa' },
      { type: 'feat', description: 'Modo daily: quem conduz clica em "Conduzir daily" (na lista de quem está online) e os outros podem seguir; quem segue vê no próprio git-calm a tela, a aba, os filtros e os cards que quem conduz abrir, e ao parar de seguir volta para onde estava' },
      { type: 'feat', description: 'Quem está vendo o card: as fotos de quem está com o card aberto aparecem no próprio card do quadro e, dentro do card, um aviso mostra quem mais está nele' },
      { type: 'feat', description: 'Aviso de edição: quem abre um card vê quando outra pessoa está escrevendo um comentário ou adicionando uma etapa nele, para ninguém trabalhar por cima do outro' },
      { type: 'feat', description: 'Quem está online: no canto inferior direito, como nos chats, aparece quem da organização está com o git-calm aberto agora, e a lista mostra em que tela cada um está ou qual card tem aberto; clicar numa pessoa mostra só os cards dela' },
      { type: 'feat', description: 'Só membros da organização veem a lista, conferido pelo GitHub; quem não quiser aparecer desliga "Aparecer como online" em Configurações › Conta' },
    ],
  },
  {
    version: '0.1.11',
    date: '2026-11-27',
    label: '',
    changes: [
      { type: 'improvement', description: 'Os filtros continuam ativos ao recarregar a página: filtro por pessoa (clique na foto) ou etiqueta, agrupamento, a tela aberta (quadro, dashboard ou devTools) e os filtros dos gráficos do dashboard' },
      { type: 'improvement', description: 'Seguem a opção "Salvar preferências entre sessões" e são apagados ao sair, para quem entrar depois no mesmo navegador não herdar os filtros' },
      { type: 'improvement', description: 'Com o filtro por pessoa (clique na foto) ou por etiqueta, as colunas com cards do filtro ficam abertas (mesmo as que você minimizou) e as sem nenhum ficam minimizadas; um clique inverte a coluna enquanto o filtro durar (e isso também é lembrado ao recarregar), e sem filtro volta o que você tinha minimizado' },
    ],
  },
  {
    version: '0.1.10',
    date: '2026-11-24',
    label: '',
    changes: [
      { type: 'improvement', description: 'Cards relacionados mais certeiros: nomes técnicos em comum (tabela, arquivo, rota) pesam mais, e campos do quadro (Sistema, Área, cidade, repositório) reforçam a semelhança e aparecem como "mesmo Sistema: …"' },
      { type: 'improvement', description: 'Configurações › Backup explica quando o servidor está sem o repositório de padrões configurado, em vez de dizer que a organização não tem padrão' },
      { type: 'feat', description: 'Cards possivelmente relacionados (issue #11): na aba Info, o card mostra os cards parecidos pelo título e pela descrição, do quadro e da organização (abertos e fechados), com os termos em comum e o aviso de possível duplicidade; dá para vincular (sub-issue, card pai, dependência) ou ignorar a sugestão' },
      { type: 'feat', description: 'Glossário da equipe (Configurações › Glossário): palavras que querem dizer a mesma coisa, como "DAM = guia = boleto", para os cards relacionados ligarem cards com vocabulário diferente; entra na configuração padrão da organização' },
      { type: 'feat', description: 'Glossário inicial: "Sugerir a partir dos cards" procura siglas definidas no texto, siglas com as mesmas iniciais de uma expressão e jeitos diferentes de escrever a mesma palavra, nos cards do quadro e na descrição dos repositórios; você marca o que entra' },
      { type: 'feat', description: 'Publicar como padrão da equipe direto pelo git-calm (Backup e Glossário), sem gerar arquivo e subir à mão; só aparece para quem tem permissão de escrita no repositório de padrões' },
    ],
  },
  {
    version: '0.1.9',
    date: '2026-11-23',
    label: '',
    changes: [
      { type: 'improvement', description: 'Ícone de vínculo e progresso numa linha própria abaixo do título do card, para não apertar o cabeçalho com tipo e cidade' },
      { type: 'improvement', description: 'Abas do card reorganizadas: "Branches" virou "Código", com branches, commits e pull requests juntos; o milestone foi para a aba Info (só quando existe); a aba Links saiu' },
      { type: 'improvement', description: '"O que há de novo" já mostra as novidades do devTools na aba dele' },
      { type: 'feat', description: 'Aba Etapas no card (quando a descrição tem tarefas): marcar, desmarcar, adicionar e remover etapas sem editar a descrição; cada mudança lê a descrição atual no GitHub antes de gravar, para não apagar o que outra pessoa mudou' },
      { type: 'feat', description: 'Progresso no card do quadro, como no GitHub: sub-issues concluídas e tarefas marcadas na descrição (checkboxes), com "1/2", uma barrinha e o percentual ao passar o mouse' },
      { type: 'feat', description: 'Cards vinculados no card (issue #12): na aba Info aparecem o card pai, as sub-issues (com quantas estão concluídas) e as dependências (bloqueado por / bloqueia), com número, título, estado e Status no quadro; o clique abre o card no app'},
      { type: 'feat', description: 'No quadro, card com vínculo mostra um ícone ao lado do número: sub-issues concluídas (ex.: 1/3) e, em vermelho, quando está bloqueado por um card ainda aberto; passar o mouse mostra o card pai, as sub-issues e as dependências' },
      { type: 'feat', description: 'Caixinha do texto selecionado com as ferramentas novas do devTools calculando ali mesmo: revisar script SQL (UPDATE/DELETE sem WHERE, sem BEGIN/COMMIT...), anonimizar, extrair CPFs/CNPJs/e-mails/telefones, limpar texto colado, entidades HTML, formatos de uma data, tirar e contar repetidos de uma lista' },
      { type: 'feat', description: 'Receitas salvas no devTools aparecem na caixinha e se aplicam ao texto selecionado' },
      { type: 'feat', description: 'Traduzir, corrigir ortografia e consultar CNPJ na caixinha: como mandam o texto para um serviço de fora, só rodam no clique e o botão avisa para onde o texto vai' },
      { type: 'feat', description: 'Notificações do devTools (issue nova nas tarefas, card registrado...) exibidas pelo git-calm, com o clique abrindo a tela certa na aba devTools; dá para desligar em Configurações › Notificações' },
      { type: 'feat', description: 'Fixar cards: o alfinete no cabeçalho do card guarda ele numa barra lateral de fixados, no canto inferior esquerdo, que abre o card com um clique e recolhe para uma aba; recolhida, passar o mouse na aba mostra a barra até o mouse sair' },
      { type: 'feat', description: 'Criar nota no devTools a partir de um card (título com número e título do card, e o link) ou de um texto selecionado (com a opção de incluir o link do card aberto)' },
    ],
  },
  {
    version: '0.1.8',
    date: '2026-11-11',
    label: '',
    changes: [
      { type: 'improvement', description: 'Configurações › Backup mostra por que a configuração padrão da organização não chegou: token sem permissão para confirmar a organização, token do servidor sem acesso ao repositório de padrões ou arquivo da organização ainda não publicado' },
      { type: 'improvement', description: 'A configuração padrão da organização inclui a visão compacta dos cards e o layout em lista; ao aplicar, o aviso diz em quais modos os cards ficaram e que dá para mudar no menu Opções' },
      { type: 'feat', description: 'Configuração padrão da organização: quem entra pela primeira vez já recebe as abas, mapeamentos, templates e demais configurações da equipe publicadas para a organização (só membros recebem), com o número do projeto preenchido no login' },
      { type: 'feat', description: 'Aviso ao abrir o git-calm quando a organização publica uma configuração padrão ou a atualiza, perguntando se a pessoa quer usar; "Agora não" vale só para aquela versão' },
      { type: 'feat', description: 'Em Configurações › Backup: aplicar ou atualizar com a configuração padrão da organização e gerar o arquivo da configuração da equipe para publicar' },
    ],
  },
  {
    version: '0.1.7',
    date: '2026-11-10',
    label: '',
    changes: [
      { type: 'improvement', description: 'Todas as ferramentas do devTools já aparecem abertas na caixinha do texto selecionado, sem precisar de "Mais…": as reconhecidas pelo formato vêm primeiro, em destaque' },
      { type: 'improvement', description: 'A ferramenta aberta no modal vem preenchida com o texto selecionado (quando o devTools permitir); até lá, o texto selecionado fica no topo do modal com um botão para copiar' },
      { type: 'improvement', description: 'O modal de ferramenta pede ao devTools para mostrar só a ferramenta, sem o menu (passa a valer quando o devTools suportar)' },
      { type: 'feat', description: 'A caixinha do texto selecionado sugere as ferramentas novas do devTools 1.0.23 que combinam com o texto (SELECT → UPDATE/DELETE, Gerar DDL, Leitor de log, Anonimizar, Extrair do texto, Limpar texto colado, Array → JSON, Entidades HTML), abrindo a tela delas no modal com o texto copiado' },
      { type: 'feat', description: 'Grid colado do banco ou da planilha (colunas separadas por tab) vira tabela em Markdown direto na caixinha' },
      { type: 'feat', description: 'Texto de imagem: ao passar o mouse numa imagem do card aparece o botão "Texto da imagem", que manda a imagem para a leitura de texto (OCR) do devTools; por enquanto a imagem vai copiada e a tela dele abre no modal, pronta para colar, e quando o devTools permitir o texto aparece direto na caixinha' },
      { type: 'feat', description: 'Texto de só uma parte da imagem: "Só uma parte" deixa marcar, arrastando sobre a imagem, o trecho que tem o texto, e só ele vai para o devTools' },
      { type: 'fix', description: 'A caixinha não confunde mais texto comum ou grid com expressão cron' },
    ],
  },
  {
    version: '0.1.6',
    date: '2026-11-09',
    label: '',
    changes: [
      { type: 'improvement', description: 'Ações da área devTools (sobre, recarregar e abrir em nova aba) agora ficam flutuando sobre o próprio devTools, sem alterar o cabeçalho ao trocar de aba' },
      { type: 'improvement', description: 'A área devTools agora abre na tela Início dele' },
      { type: 'improvement', description: 'A busca de branches e commits passa a abrir com Alt+B, no lugar da tecla B sozinha' },
      { type: 'improvement', description: 'Menu de opções mais enxuto: a busca de branches e commits fica na busca de cards e no atalho Alt+B e as notas do devTools no atalho Alt+N' },
      { type: 'feat', description: 'Painel flutuante de notas do devTools (Alt+N): consulta e busca as notas sem sair do card, com cópia de cada bloco, e cria ou edita notas na tela do próprio devTools dentro do painel, com a lista atualizada na hora; notas sem título aparecem pelo rótulo do primeiro bloco, como no devTools' },
      { type: 'feat', description: 'Caixinha sobre o texto selecionado na descrição ou nos comentários de um card, com copiar, buscar branch/commit e as ferramentas do devTools; ao selecionar um JWT, CPF/CNPJ, boleto, Pix, cron, SQL, XML, Base64 ou texto com acentuação quebrada, já mostra o resultado calculado pelo devTools; Alt+T abre a caixinha para texto selecionado em qualquer lugar, e "Abrir no devTools" mostra a tela completa da ferramenta num modal, sem sair do git-calm' },
      { type: 'feat', description: '"O que há de novo" com abas git-calm e devTools: as novidades do devTools aparecem assim que ele passar a compartilhá-las' },
      { type: 'feat', description: 'Mapa de atalhos de teclado: tecla ? ou "Atalhos" no rodapé' },
      { type: 'feat', description: '"Reportar bug" do rodapé agora pergunta o projeto: git-calm ou devTools' },
      { type: 'feat', description: 'Token do GitHub compartilhado com o devTools: o token configurado no git-calm é enviado automaticamente para ele, sem precisar cadastrar de novo (requer a versão do devTools com suporte à integração)' },
    ]
  },
  {
    version: '0.1.5',
    date: '2026-11-05',
    label: '',
    changes: [
      { type: 'improvement', description: 'Cabeçalho mais enxuto: os cards vistos recentemente agora aparecem ao clicar na busca, antes de digitar, em vez de um botão próprio' },
      { type: 'improvement', description: 'Troca de tema movida para o menu de opções do cabeçalho, com a lista de temas aberta no próprio menu' },
      { type: 'improvement', description: 'Atualizações automáticas (board, notificações e menções) pausadas enquanto a aba do app está em segundo plano, retomando ao voltar para ela, para economizar requisições ao GitHub' },
      { type: 'feat', description: 'Busca de branches e commits em todos os repositórios da organização, por parte do nome da branch, palavras da mensagem do commit (inclusive em develop/homolog e em branches de feature recentes, antes de chegar na principal) ou hash: mostra o repositório, em quais branches base (develop, homolog, master...) já está, os commits, PRs e o card relacionado (#10)' },
      { type: 'feat', description: 'Atalhos de teclado: / ou Ctrl+K abre a busca de cards e B abre a busca de branches e commits (reabrindo a última busca)' },
      { type: 'feat', description: 'Menções pendentes de resposta no cabeçalho: lista os cards em que você foi mencionado e ainda não comentou depois, com opção de marcar como respondida (#7)' },
      { type: 'feat', description: 'Nova área devTools ao lado de Board e Dados: exibe dentro do git-calm o devTools, kanban pessoal de cards, notas e ferramentas (projeto independente), com opção de abrir em nova aba' },
      { type: 'fix', description: 'A retomada das atualizações após atingir o limite de requisições do GitHub não gera mais atualizações duplicadas' },
    ]
  },
  {
    version: '0.1.4',
    date: '2026-11-04',
    label: '',
    changes: [
      { type: 'improvement', description: 'Temas visuais reformulados: Claro, Claro quente, Escuro suave, Escuro, Escuro quente e Violeta, com mais contraste entre fundo, colunas, cards e textos. Temas antigos são migrados automaticamente para o equivalente' },
      { type: 'improvement', description: 'Tema claro mais confortável, com superfícies em tom suave em vez de branco puro e labels legíveis em qualquer cor' },
      { type: 'improvement', description: 'Fonte Inter como padrão, carregada junto com o app (não depende mais de serviço externo)' },
      { type: 'improvement', description: 'Novo visual dos cards: tarja de tipo mais discreta e rodapé simplificado, com última atividade e responsáveis na mesma linha' },
      { type: 'improvement', description: 'Cores dos tipos de card (Erro, Problema, Adequação e Melhoria) mais fáceis de diferenciar' },
      { type: 'improvement', description: 'Cards sem responsável agora são destacados com borda tracejada, em vez da animação piscante' },
      { type: 'improvement', description: 'Títulos escritos em CAIXA ALTA são exibidos como frase normal nos cards, preservando siglas (o título original aparece ao passar o mouse)' },
      { type: 'improvement', description: 'Avatares maiores e sem cortes, inclusive na visão compacta' },
      { type: 'improvement', description: 'Atualização das bibliotecas do sistema e correção de vulnerabilidades' },
      { type: 'feat', description: 'Seletor rápido de tema no cabeçalho, sem precisar abrir as configurações' },
      { type: 'feat', description: 'Novo layout em lista (menu de opções), com cards em linhas contínuas e colunas em painéis, combinável com a visão compacta' },
      { type: 'feat', description: 'Ordenação dos cards por prioridade nas colunas, usando o campo "Priority" do Project ou labels de prioridade, configuráveis em Configurações › Mapeamentos › Prioridade' },
      { type: 'feat', description: 'Trilha de navegação no card aberto por link, mostrando de qual card você veio, com botão Voltar e atalho Alt+←' },
      { type: 'feat', description: 'Histórico dos últimos cards visualizados no cabeçalho, para reabrir um card fechado sem querer; com nenhum card aberto, Alt+← reabre o último (#6)' },
      { type: 'feat', description: 'Sugestão de usuários ao digitar @ nos comentários, priorizando quem participa do card e do board (#8)' },
      { type: 'feat', description: 'Adicionar responsável com sugestão de usuários (sem precisar digitar o username completo) e atalho "atribuir a mim" em cards sem responsável' },
      { type: 'fix', description: 'Gráfico "Cards por status" do Dashboard em barras ordenadas, com quantidade e percentual, legível mesmo com muitos status (#9)' },
      { type: 'fix', description: 'Edição de mapeamentos Guia → Repos agora carrega a guia e os repositórios salvos ao clicar em "Editar", sem precisar selecionar de novo (#3)' },
      { type: 'fix', description: 'Links para outros cards na descrição e nos comentários agora abrem o card dentro do app, em vez de sair para o GitHub (Ctrl+clique continua abrindo no GitHub) (#5)' },
    ]
  },
  {
    version: '0.1.3',
    date: '2026-07-24',
    label: '',
    changes: [
      { type: 'improvement', description: 'Adição de accordion para exibir detalhes de cada versão' },
      { type: 'improvement', description: 'Possibilidade de gerar relatório diário apenas para 1 usuário a definir no momento' },
      { type: 'feat', description: 'Ordenação visual de cards por coluna, com possibilidade de salvar preferências entre sessões' },
      { type: 'feat', description: 'Nova configuração para mapeamento de colunas de retorno' },
      { type: 'feat', description: 'Mapeado as colunas de retorno para exibir os cards retornados por usuário' },
      { type: 'feat', description: 'Nova configuração para mapeamento de colunas de bloqueio/retorno' },
      { type: 'feat', description: 'Nova seção de planejamento semanal, com intuito de facilitar a visão geral das atividades que precisam de tomadas de decisão' },
    ]
  },
  {
    version: '0.1.2',
    date: '2026-07-08',
    label: '',
    changes: [
      { type: 'fix', description: 'Removida a exigência de versionamento para cards com repositórios secundários detectados durante a geração do release.' },
      { type: 'improvement', description: 'Redução da quantidade de dados de atividades armazenados no localStorage, melhorando a performance e a privacidade.' },
      { type: 'improvement', description: 'As notificações agora são agrupadas por card, reduzindo a quantidade de notificações e a poluição visual.' },
      { type: 'improvement', description: 'As atividades agora são agrupadas por card, facilitando a visualização e reduzindo a poluição visual.' },
      { type: 'improvement', description: 'As configurações de notificações e atividades foram centralizadas nas configurações gerais e receberam uma nova interface.' },
      { type: 'feat', description: 'As notificações da aplicação agora também podem ser exibidas diretamente no sistema operacional.' }
    ]
  },
  {
    version: '0.1.1',
    date: '2026-06-26',
    label: '',
    changes: [
      { type: 'fix', description: 'Corrigido filtros de tags para guias/colunas de acordo com as labels do GitHub' },
      { type: 'improvement', description: 'Melhorias diversas geração de release' },
      { type: 'improvement', description: 'Melhorias diversas para seção de comentários nos cards' },
      { type: 'feat', description: 'Adicionado configuração de repositório personalizado para geração de release' },
      { type: 'feat', description: 'Adicionado opção de reportar bugs e solicitar features diretamente no app' },
      { type: 'feat', description: 'Adicionado numero da versão com modal para detalhes' },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-05-28',
    label: 'Lançamento Beta',
    changes: [
      { type: 'improvement', description: 'Suporte a múltiplos temas visuais (claro, escuro e variantes)' },
      { type: 'improvement', description: 'Visão compacta dos cards para boards com muitos itens' },
      { type: 'feat', description: 'Board kanban integrado ao GitHub Projects com drag & drop entre colunas' },
      { type: 'feat', description: 'Filtros por label, status e responsável com clique direto nos cards' },
      { type: 'feat', description: 'Atualizações em tempo real com polling automático a cada 3 minutos' },
      { type: 'feat', description: 'Notificações do GitHub com alertas para menções e comentários' },
      { type: 'feat', description: 'Relatório diário gerado automaticamente a partir dos cards ativos' },
      { type: 'feat', description: 'Geração de notas de release com cards concluídos' },
      { type: 'feat', description: 'Agrupamento de cards por pessoa, tag ou prioridade' },
    ],
  },
];
