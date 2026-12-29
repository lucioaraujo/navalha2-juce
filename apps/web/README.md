# Navalha 2 no navegador

Prévia local do Navalha 2 JUCE para tocar em uma única janela. Usa o
`AudioEngine` de `src/core` e a saída protegida do aplicativo, compilados
para WebAssembly. A interface em HTML usa um AudioWorklet para executar o
motor à taxa de amostragem do navegador.

## Abrir

Na raiz do repositório, com Emscripten 4.0.10 ativo:

```sh
bash apps/web/build.sh
python3 -m http.server 8766 --bind 127.0.0.1 --directory .local-build/web
```

Também é possível apontar `EMSDK_DIR` para o SDK instalado antes de executar
o primeiro comando. Abra [a prévia](http://127.0.0.1:8766/) e use **Carregar
exemplo** ou importe as fontes. A página precisa de localhost ou HTTPS para
usar áudio. [Documentação do AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet).

## Tocar e gravar

1. Abra uma faixa em **Carregar áudio** ou arraste um arquivo para a Fonte
   A/B. Para trabalhar com várias faixas, use **Biblioteca → Escolher
   pasta**, selecione uma faixa e use **Carregar em A** ou **Carregar em B**.
   A biblioteca lista até 512 áudios da pasta escolhida e das subpastas.
2. Arraste sobre a forma de onda ou defina início e fim da região. Escolha
   até 64 divisões. Em **Fatias**, selecione a fonte A/B e o índice, ajuste
   os limites na escala de 0,000 a 1,000 e pressione **Aplicar fatia**.
   Use **Ouvir fatia** para conferir o corte. Monte o padrão
   de oito passos. Em **ORDER**, RANDOM A/B/A+B, INTERLEAVE, 0→7, 7→0,
   ZERO e GAP preenchem o padrão. **MEMORY** protege o passo escolhido contra as
   transformações **Mutation**, **Erosion** e **Deconstruct**. **Commit**
   incorpora a transformação ao padrão; **Restore base** recupera a versão
   anterior. Use **PLAY** ou ouça uma fatia. No **Mixer das fontes**, A e B
   têm controles de nível, mute e solo, além de balanço A/B e master criativo.
   Abra **Avançado** para ajustar PAN, largura, trim e mute de saída.
   Os ajustes contínuos aceitam slider e entrada numérica. A faixa de estado
   acompanha o AudioContext do navegador: pronto antes de iniciar, conectado
   enquanto executa, suspenso quando o navegador pausa o áudio e desconectado
   após fechar ou falhar. Clique no estado para iniciar ou retomar o áudio; o
   controle fica desativado se o navegador não oferecer AudioWorklet. O estado
   conectado também indica a taxa de amostragem no tooltip. Os medidores mostram RMS, true peak, redução de ganho, posição,
   MASTER SAFE e amostras não finitas. As fatias são numeradas a partir de
   zero, como no JUCE.
   Ajuste **BPM** e **Pitch** pelo slider ou pelo campo numérico pareado; os
   dois controles permanecem sincronizados. O blend **HERITAGE** também aceita
   slider e valor numérico.
   Para editar a forma de onda, ative **BLADE** e clique para criar um corte;
   **UNDO CUT** remove o último corte. **MICRO ×8** acrescenta subdivisões ao
   banco e preserva as fatias existentes. **STUTTER ×4** usa a fatia do passo
   selecionado em GESTOS.
   Um único canvas desenha as duas lanes A/B com os canais esquerdo e direito
   sobrepostos, os cortes numerados e a duração. A fonte ativa recebe contorno
   e fundo na cor A/B; ao
   arrastar um arquivo, a faixa de destino ganha o realce correspondente.
   O desenho interno respeita o recuo de 4 px na horizontal e 3 px na vertical
   usado pela faixa de onda JUCE, mantém os alvos de edição alinhados e mostra
   duração/posição no canto superior direito de cada onda, como no app. A mesma
   leitura permanece acessível por texto para leitores de tela.
   Durante a reprodução, o cursor e o tempo indicam a posição de leitura de
   cada fonte.
3. Escolha **PCM16**, **PCM24** ou **FLOAT32** em **Formato de gravação**.
   Use **REC** para gravar a saída estéreo do instrumento. Pressione **REC**
   novamente ou **STOP** para concluir. **Salvar WAV** aparece quando o take
   está pronto.
   O seletor de gravação permite escolher pasta e nome quando disponível.
   Nos demais navegadores, o arquivo segue as preferências de download.
4. **Salvar neste navegador** guarda a sessão atual e os dois arquivos
   originais no IndexedDB. **Restaurar sessão** recupera esse estado na
   mesma origem, com o mesmo perfil de navegador.
5. Selecione **EN / PT / FR / ES** no cabeçalho para mudar o idioma da
   interface; a escolha fica salva neste navegador. A interface, mensagens de
   estado, tutorial, informações do app e ajuda LEARN acompanham a seleção.
   Nomes acessíveis de controles e regiões também mudam com o idioma. Siglas e
   nomes compartilhados entre idiomas, como BPM, PAN, LEARN e os identificadores
   musicais A/B, permanecem iguais. O seletor atualiza ainda o idioma do
   documento, o título da aba e a descrição usada por navegadores e mecanismos
   de busca.
   Ative **LEARN** no cabeçalho e passe o ponteiro ou mova o foco por teclado
   sobre um controle para ver a ajuda correspondente no inspetor. As 49 entradas
   de ajuda são geradas de `src/app/UiHelp.h`, para manter os quatro idiomas
   alinhados com o JUCE; a descrição do próprio botão LEARN é adaptada ao nome
   do painel web. A preferência LEARN fica salva neste navegador.
6. **Abrir projeto** aceita ZIP portátil e arquivos `.navalha`. Use o ZIP
   para levar o projeto e os áudios juntos. **Salvar projeto .navalha**
   exporta os controles e as referências às fontes. Para reabrir com as
   fontes na web, escolha primeiro a pasta de áudios na biblioteca.

### Formatos e limites

| Entrada | Suporte nesta prévia |
|---|---|
| WAV | PCM mono ou estéreo |
| AIFF / AIFC | PCM inteiro de 8, 16, 24 ou 32 bits, com conversão local para RIFF quando necessário |
| FLAC, Ogg Vorbis e MP3 | Decodificação do navegador, verificada no Chrome e no Firefox em Linux |

O limite por fonte é de 32 MiB e 3.000.000 frames decodificados, cerca de
62 segundos a 48 kHz. A gravação termina em 120 segundos ou 6.000.000 frames,
o que vier primeiro. Na biblioteca, filtre por nome ou caminho, selecione uma
faixa para conferir formato e tamanho, use PREVIEW/STOP ou arraste a seleção
para a onda A ou B. A lista pesquisa entre as primeiras 512 faixas ordenadas;
a busca avisa quando há mais arquivos. A pré-escuta usa o limite de arquivo e
de frames decodificados da versão web. O navegador pede novamente a pasta se a
página for recarregada. O áudio da biblioteca e da sessão fica no navegador.

O ZIP portátil inclui as duas fontes e a edição de padrões, cortes, timing,
pitch, mix e vozes virtuais. Um ZIP vindo do desktop mantém os WAVs embutidos
byte por byte quando a faixa não foi trocada. As demais fontes são incluídas
como WAV float estéreo na taxa de amostragem do navegador. FORM, Assisted
Performer e Motif Memory usam o schema compartilhado com o desktop. Abrir
um projeto recupera os ajustes e a posição do gerador de decisões do
Assisted Performer. Para retomar a automação, ative ASSISTED após abrir.
Ao abrir um `.navalha`, o navegador procura as referências na pasta
selecionada para a biblioteca. Se uma fonte estiver ausente ou ilegível,
o projeto abre e a interface indica a pista que precisa receber áudio.

O trim e o mute de saída atuais são preservados ao abrir um ZIP de projeto.
A sessão local do navegador também pode guardar esses dois ajustes.

## Relação com o app e o plugin JUCE

O app standalone e os plugins VST3/LV2 compartilham a interface JUCE e o
motor C++; no plugin, a DAW fornece o áudio. A versão web usa esse
`AudioEngine` via WebAssembly, com interface própria de janela única.

A edição web expõe reprodução das fontes, sequenciador principal, recortes e
mixagem, timing/pitch, edição e aplicação da seed hexadecimal de timing,
controle do blend HERITAGE com liga/desliga, zero de pitch e audição de pitch,
gravação, projetos portáteis, duas vozes virtuais,
macros ORDER, memória e transformação dos padrões, BLADE/UNDO/MICRO ×8,
gravação e loop de XY MOD, FORM e telemetria/segurança de saída. FORM oferece
cenas, parâmetros musicais, perfis dos bancos A/B, captura do banco manual,
trava, adição/cópia/remoção/reordenação, desfazer/refazer e transporte de cena.
Barras, energia e variação ficam na faixa da cena. Abaixo do XY ficam os
perfis dos bancos, os demais parâmetros e as ações de edição. Os parâmetros
numéricos podem ser alterados pelo slider ou pelo campo de valor.
Ao abrir um projeto, FORM restaura a cena, o compasso, o estado de conclusão
e as travas, com reprodução parada e FORM desarmado, como no JUCE. Desfazer
e refazer editam as cenas sem voltar ao compasso anterior.
Os bancos A/B guardam separadamente o perfil ativo, os perfis capturados
e as fatias em uso. A ordem das fatias permanece a mesma quando seu índice
difere da posição na linha do tempo.
As duas vozes mostram fonte, divisão, pitch, nível e PAN nas linhas
principais. DETALHE DA VOZ seleciona qual voz editar na faixa de comprimento,
foco, ataque e release e na linha de 16 células. O comprimento determina
quais células estão habilitadas.
No XY MOD, arraste para mudar BPM e pitch ao vivo. Com foco no pad, as
setas também mudam os dois valores. RECORD TRACE registra o próximo gesto,
TRACE LOOP repete o traço e move o cursor com os valores do motor, e STOP
encerra o loop. O projeto salva os pontos gravados e reabre com o loop parado.
Assisted Performer oferece controle de decisões e seed; Motif Memory oferece
oito slots, captura, recall, variação e travas. LEGACY I/O usa os parsers e
encoders C++ compartilhados com o desktop: importa `.nvl` e `.ptn` juntos ou
separados, aplica cortes e padrões e exporta ambos os formatos. O botão LEGACY
I/O abre um menu de ações paralelo ao popup do JUCE. As referências
de áudio gravadas no `.nvl` não incorporam a mídia; a fonte A deve ser carregada
manualmente. Cada arquivo legado tem limite web de 1 MiB. A localização
EN/PT/FR/ES cobre as ações, estados, erros, opções FORM, tutorial, informações
do app e ajuda contextual presentes na interface web. O ciclo de QA também
verifica nomes acessíveis em botões e campos; os dois menus de navegação têm
nomes distintos e cada slot de motivo anuncia seu número e função.

**TRACK MASTER** aceita uma faixa mono ou estéreo nos formatos decodificáveis
descritos acima, com até 3.000.000 frames e 8–192 kHz. A análise e o render
offline rodam em WebAssembly usando `MasteringAnalysis` e `MasteringProcessor`
do JUCE, num worker dedicado, com limite de 120 segundos por operação e até
3.000.000 frames. Os controles expõem trim, HPF, low shelf, presença, high
shelf, threshold, ratio, largura estéreo, saturação e ceiling; análise de fonte
e saída mostra peak, RMS, LUFS estimado, crest, correlação e headroom. **Render
PCM24** baixa um WAV estéreo na taxa decodificada da fonte. LUFS e headroom são
estimativas internas, não uma medição BS.1770 certificada. LOAD RECIPE e SAVE
RECIPE importam/exportam JSON `navalha-master-recipe` v1 compatível com JUCE;
os dez parâmetros e os limites são validados antes de aplicar uma receita.
PREPARE A/B renderiza
uma comparação offline; PLAY ORIGINAL e PLAY MASTER iniciam cada excerto do
começo. MATCH LOUDNESS, ativo por padrão, só atenua o lado mais alto e informa
o ganho aplicado. STOP A/B interrompe a prévia; alterar qualquer parâmetro
invalida o master preparado e exige nova preparação. A prévia para o motor de
performance antes de tocar e é bloqueada durante REC. A comparação ainda usa
estimativas internas de loudness e requer validação auditiva em dispositivos
reais.

**TAKE TIMELINE** arquiva automaticamente cada gravação WAV concluída no
IndexedDB desta origem; o arquivo permanece separado do estado musical da
sessão. Também importa WAVs de uma pasta, lista duração/formato/data e permite
editar título, artista, projeto/álbum, ano, comentário, estado, nota, etiquetas
e notas de revisão. O catálogo dá acesso a download, reutilização como SOURCE A
ou B, envio ao TRACK MASTER e exportação da receita JSON capturada antes da
gravação. Um REC PRESET aplica metadados às gravações futuras. O limite é 512
takes e 36 MiB por arquivo gerado; importações de pasta aceitam até 32 MiB por
WAV. WRITE RIFF TAGS + BACKUP grava título, artista, projeto/álbum, ano e
comentário no bloco INFO, preservando os dados de áudio. O WAV etiquetado é
baixado; o original permanece como um único backup por take no IndexedDB e pode
ser baixado pelo botão DOWNLOAD ORIGINAL BACKUP. Isso não sobrescreve o arquivo
da pasta de origem.

**ALBUM PROJECT** usa takes do catálogo como faixas do álbum. Permite adicionar,
remover e reordenar takes; editar título, artista, notas e ajustes de trim,
intervalo e fades por faixa; e importar/exportar JSON compatível com
`navalha-album-project` v1 do JUCE. **MATCH RELATIVE LEVELS** analisa cada take
sequencialmente e propõe trim relativo ao TARGET LUFS EST., limitado a ±6 dB.
Esses LUFS são estimativas internas, não medição BS.1770 certificada. O projeto
fica no IndexedDB, acompanha o estado da sessão e é incluído nos projetos
portáteis.

**RENDER ALBUM** usa a cadeia atual de TRACK MASTER e o trim individual; gera
uma WAV PCM24 por take e baixa todas as faixas com o JSON do projeto num único
ZIP. Os WAVs de origem não são alterados. Em linha com o render atual do JUCE,
intervalos e fades são preservados no projeto, mas não aplicados a cada WAV
separado. O navegador limita cada entrada a 32 MiB/3.000.000 frames, o projeto
a 99 faixas e o áudio renderizado agregado a 128 MiB por ZIP.

**LOAD MANIFEST** também abre o manifesto `navalha-album-master` v1 exportado
pelo JUCE. Antes do render, importe os WAVs correspondentes para TAKE TIMELINE;
as fontes são vinculadas pelo nome de arquivo (e pelo ID do take quando
disponível). **RENDER MANIFEST** aplica a cadeia do manifesto e o trim de cada
faixa, gera WAVs PCM24 estéreo com tags e inclui o manifesto no ZIP. O processo
é sequencial e limitado a 4 MiB por manifesto, 256 MiB agregados de entrada,
128 MiB agregados de saída e dez minutos. Intervalos e fades permanecem no
manifesto, como no render JUCE de faixas separadas. A saída usa estimativas
internas e não substitui medição externa certificada.

A prévia também oferece o tutorial de dez capítulos e o painel Sobre do app
JUCE, dentro de diálogos da mesma janela do navegador. Capítulos, metadados e
informações de autoria/licença acompanham EN/PT/FR/ES. O inspetor inclui um
Activity Log com as quatro mensagens mais recentes, COPY e CLEAR; o conteúdo
acompanha o idioma selecionado. LEARN oferece ajuda por ponteiro e foco logo
abaixo do histórico, com os tópicos web correspondentes às 49 entradas de
`src/app/UiHelp.h`; os títulos e as descrições localizadas vêm dessa fonte. A
descrição do próprio LEARN se adapta ao nome do painel web. Dual monitor e
janelas destacadas permanecem fora do alvo web de janela única.

Em viewports desktop, a escala tipográfica foi reduzida para aproximar botões,
labels e headings da `ArcadeLookAndFeel` JUCE; a regra começa em 901 px e
mantém a escala móvel separada.

No desktop de janela única, os controles de timing e pitch ficam junto ao
sequenciador; em larguras de 1480 px ou mais, o seletor PATTERN ocupa a mesma
linha de BPM e divisão. A partir de 901 px, o título visual duplicado é
ocultado, mas seu nome semântico permanece disponível para leitores de tela.
Entre 1060 e 1199 px, os nove controles principais ocupam uma faixa, e jitter,
seed e aplicação ocupam outra, seguindo a organização da captura do VST3 JUCE
hospedado em 1092 px.
Entre 1480 e 1599 px, logo e ações do projeto permanecem numa faixa compacta,
com o status abaixo. O fluxo vertical
segue a ordem do JUCE, mas FORM e os painéis posteriores podem exigir rolagem;
os 12 parâmetros FORM foram verificados como alcançáveis nessa rolagem, não
como simultaneamente visíveis na primeira tela.

A hierarquia visual foi aproximada ao app: até 1799 px a faixa superior oferece
os atalhos EDIT/PREPARE, COMPOSE/FORM, PLAY/PERFORM, MIX/VOICES e TAKES/MASTER.
Em 1800 px ou mais, o cabeçalho segue o JUCE em monitor único: faixa superior
com os cinco workspaces, idioma, tutorial, LEARN e SOBRE; marca à esquerda,
abrir/salvar/exportar/LEGACY I/O no centro e HERITAGE/AUDITION à direita.
O seletor JUCE de modo dual-monitor não é reproduzido. Salvamento no navegador,
restauração e exemplo web ficam em MAIS, localizado em EN/PT/FR/ES.
Os quatro primeiros atalhos seguem a navegação JUCE: EDIT, PLAY e MIX retornam
ao topo da área de trabalho; COMPOSE/FORM posiciona ORDER e FORM no início da
área visível. TAKES/MASTER conduz à área TAKE TIMELINE e, logo abaixo, ao TRACK
MASTER com análise, processamento e exportação PCM24; TAKE TIMELINE também
oferece gravação de tags RIFF com backup, ALBUM PROJECT e render de álbum em
ZIP. A prévia A/B do TRACK MASTER ainda não tem paridade com o JUCE. Ao repetir
um atalho selecionado, a página retorna ao topo.
Os painéis continuam acessíveis. Transporte, biblioteca, atividade e mixer
ocupam uma faixa lateral fixa de 340 px que preenche a altura visível em telas
largas, com medidas pareadas às do JUCE. Em janelas mais baixas, a lista da
biblioteca rola dentro do próprio painel. A área de criação fica ao centro e
navegação à esquerda; as fontes A/B são empilhadas e a paleta usa as cores
Arcade do JUCE. O sequenciador precede as
fontes e ORDER/memória vêm após as formas de onda, como no fluxo do JUCE. A
partir de 1480 px, os painéis centrais seguem a sequência do JUCE standalone
single monitor: ORDER, FORM, XY, Assisted Performer e vozes virtuais em uma
coluna. ASSISTED tem uma faixa de ações e outra com semente, BPM e
variação. MOTIF MEMORY reúne os oito slots e as ações na mesma faixa,
com as travas na linha seguinte. Em telas estreitas, essas faixas
quebram em linhas. A régua vertical acompanha os quatro módulos nativos: transporte,
forma de onda, performance/criação e vozes. Biblioteca e mixer permanecem no
inspetor lateral. O painel FORM também está presente. A comparação desktop
pareada em 1920×1006 confirmou a ordem dos módulos e a linha completa FORM,
incluindo CAPTURE A/B, visível com o cabeçalho. A interface web mantém controles
HTML e distribuição responsiva, portanto não é uma réplica pixel a pixel dos
widgets JUCE. A adaptação de largura
móvel continua disponível; o inspetor limita os painéis à própria largura e
quebra o texto do medidor sem rolagem horizontal. Em telas largas, o editor
de fatias A/B ocupa uma faixa única de 46 px entre as ondas e ORDER, e a linha
PREPARE/ondas ocupa 270 px como no JUCE. FORM mede 44 px e XY mede 176 px,
com cabeçalho de 44 px e área de controle de 130 px. Essas medidas foram
verificadas em Chrome a 1920×1006, incluindo overflow dos controles FORM e a
permanência da segunda onda e da faixa WAVE EDIT dentro do PREPARE. O
sequenciador usa 40 px para controles principais, 36 px para timing e 42 px
para os oito passos; ORDER e GESTURES medem 44 e 48 px.
O rodapé fixo preserva os créditos de
NAVALHA/Glerm Soares, a atualização de Lúcio Araújo, a referência PD, a versão
WebAssembly e a licença GPL; o inspetor termina antes dessa faixa.
Na rolagem, a navegação de workspaces fica presa no topo e o rodapé permanece
visível, como no app. Em desktop largo (a partir de 1480×700), o deck central
tem uma área rolável própria com a altura útil da janela; COMPOR e TAKES levam
ao módulo correspondente, e clicar novamente no workspace ativo volta ao topo.
Os botões agora usam o contorno arredondado de 3 px e gradiente Arcade do JUCE;
hover e foco por teclado usam os realces amarelo e amarelo-claro. Os selects
usam fundo escuro e seta amarela; sliders usam trilho steel de 4 px e thumb
amarelo de 12 px. Campos numéricos usam fundo preto e campos textuais recebem
tom dourado suave, borda dessaturada e cursor amarelo-claro. Em telas menores,
a rolagem continua sendo a do documento. A prévia inclui barras lineares L/R
alimentadas pelos picos reais do motor, com rótulo dBFS, envelope de decaimento
e aviso temporário do limitador. O Chrome confirmou atividade nas duas barras
durante reprodução. As duas lanes A/B agora compartilham um canvas, como o
`WaveformComponent` JUCE; o seletor acessível continua ajustando a altura de
cada lane.

## Organização

- `NavalhaWeb.cpp` conecta o motor autoral C++ ao navegador. O executável
  WebAssembly tem memória fixa e usa o mesmo render de áudio do desktop.
- `navalha-worklet.js` recebe amostras e comandos e captura a saída renderizada
  em blocos. `instrument.js` controla a interface, decodificação e sessão.
  `audio-files.js` contém a leitura PCM do AIFF, a escrita PCM24 e o exemplo
  sonoro sintetizado para a prévia.
- `NavalhaProject.cpp` e `project-worker.js` reutilizam o codec ZIP e o
  validador de projetos do desktop em um worker separado do áudio. O worker
  termina ao concluir cada operação.
- `generate-learn-data.py` exporta a tabela de ajuda localizada de
  `src/app/UiHelp.h` para `learn-data.js` durante o build. O script também copia
  `tutorials.js` junto aos demais módulos estáticos da interface.
- A arquitetura segue o port navegador do Rasgo Modular, consultado no commit
  `f9233c5`. O código deste alvo é próprio do Navalha 2 e usa os elementos
  gráficos que já acompanham o projeto. O SDK de build é uma ferramenta
  externa. Veja o histórico e o escopo em
  [Plano de distribuição](../../docs/PLANO_DISTRIBUICAO_PLUGIN_WEB.md).
