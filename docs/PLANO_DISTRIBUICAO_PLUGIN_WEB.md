# Navalha 2 JUCE — distribuição em plugins e web

## Escopo

Este plano trata da migração JUCE em `NAVALHA2_JUCE`. A aplicação Pure
Data/Web em `NAVALHA2_PD` continua sendo uma versão paralela e a referência
funcional existente. A branch de trabalho parte de `origin/main` em
`0314003` (Navalha 2 JUCE 0.2.2). Os arquivos locais modificados no checkout
`release-0.2.0` foram preservados e não fazem parte desta branch.

## Ponto de retomada

A adaptação web do motor C++ tem uma prévia local em
[`apps/web/`](../apps/web/README.md), na branch local `navalha2-web`.
O modo navegador usa uma única janela
e tem biblioteca por pasta, edição de fontes A/B, sequenciamento, mixer,
gravação WAV, ajuste de cortes individuais, duas vozes virtuais, memória e
transformação estrutural, macros ORDER, edição BLADE/UNDO/MICRO ×8, gravação e
loop de XY MOD, FORM, telemetria/segurança de saída e projetos portáteis ZIP
com o desktop. A hierarquia de transporte/biblioteca/saída à direita e a paleta
Arcade seguem a organização de monitor único do app. A composição de tela
larga aproxima-se do cabeçalho JUCE; recursos exclusivos de navegador ficam
recolhidos em MAIS. Assisted
Performer e memória de motivos já têm interface web ligada ao motor C++. A web
oferece EN/PT/FR/ES, tutorial e LEARN, além das três ações de LEGACY I/O.
O mixer reúne A/B na mesma área e abre os ajustes técnicos em ADVANCED.
As ondas A/B já exibem os extremos por canal, os cortes numerados e o cursor.
O transporte, o cabeçalho, os trilhos e a faixa de gestos acompanham a
organização de monitor único do JUCE. A web grava PCM16, PCM24 e FLOAT32,
abre e salva `.navalha` e trabalha com as referências da pasta autorizada.
A edição PD/Web permanece como referência histórica.

A branch `navalha2-plugin-distribution`, baseada em `origin/main`, contém a
prévia Linux x86-64 em VST3/LV2 e os alvos de pacote desktop Windows/macOS. O
VST3 Linux foi aberto no Ardour 8.4 com o layout Arcade do standalone, duas
fontes restauradas, reprodução, roteamento do master e escuta física
confirmada pelo autor. O LV2 foi instanciado e teve estado A/B salvo e
restaurado em sessões de teste via `ardour8-lua`; a interface gráfica LV2 e a
saída pelo dispositivo do Ardour ainda não foram verificadas.

O plugin recebe o callback do host e entrega duas saídas de áudio. Nesta
prévia, o transporte é operado pelo PLAY do Navalha. A sincronização de
transporte da DAW e a entrada MIDI ainda não foram implementadas. O estado
da sessão incorpora os WAVs dos bancos A/B. A biblioteca aceita também
AIFF, FLAC, Ogg Vorbis e MP3, que entram no estado como WAV float de 32 bits.
O projeto portátil conserva o limite de 256 MiB.

Os pacotes candidatos verificados em
`.local-build/jammy-compat.3CN3eD/qa/dist-verified/` exigem glibc 2.35.
No Ubuntu 22.04, o VST3 passou pelo Ardour 6.9. O LV2 passou pelo teste
de recursos em Ubuntu 22.04 e pela sessão de estado no Ardour 8.4.
No Ardour 6.9, use o VST3. A pré-release desktop
`plugins-desktop-v0.2.2-preview.2` contém os pacotes recém-validados e já está
ligada às páginas de instalação EN/PT/FR/ES nesta branch; o deploy das páginas
atualizadas já concluiu. Windows VST3 e macOS VST3/AU passaram pelos
validadores automatizados; a abertura, reprodução e
round-trip de estado A/B em DAWs nativas Windows/macOS ainda não foram
confirmados. A prévia Linux segue disponível separadamente.

Instruções para instalar, carregar A/B e ligar o master do Ardour estão no
[guia de instalação](INSTALLATION.md#prévia-dos-plugins-no-linux).

### Gerar a prévia Linux

Na raiz deste repositório, use um checkout externo do JUCE 9.0.3 e um
diretório de saída vazio para os arquivos da prévia.

```bash
CMAKE_BUILD_PARALLEL_LEVEL=1 cmake -S . -B .local-build/plugin-preview \
  -DCMAKE_BUILD_TYPE=Release \
  -DNAVALHA_JUCE_PATH=/caminho/para/JUCE-9.0.3 \
  -DNAVALHA_ENABLE_WEBVIEW=OFF \
  -DNAVALHA_BUILD_TESTS=OFF -DNAVALHA_BUILD_TOOLS=OFF
cmake --build .local-build/plugin-preview --parallel 1 \
  --target Navalha2Plugin_VST3 Navalha2Plugin_LV2
bash packaging/linux/empacotar-plugins.sh \
  .local-build/plugin-preview .local-build/plugin-preview-packages
(cd .local-build/plugin-preview-packages && sha256sum --check SHA256SUMS)
```

O empacotador aceita `2.35` como último argumento para verificar o teto de
glibc planejado para o release. O teste de abertura no host complementa
essa verificação. A rotina de Ubuntu 22.04 é definida no
[workflow de prévia](../.github/workflows/package-linux-plugins.yml).

## Diagnóstico de partida

Registro da situação antes da implementação.

- O produto JUCE é atualmente um aplicativo standalone criado com
  `juce_add_gui_app` e `juce::AudioAppComponent`.
- `navalha_core` contém `AudioEngine`, sessão, sequenciador, mixer estéreo e
  estágio de saída. O motor processa blocos sem alocar no callback e já tem
  preparação de sample rate, transporte e telemetria de segurança.
- A aplicação e o motor são acoplados pelo estado de sessão, carregamento de
  fontes, restauração de projetos, comandos, gravação e controles do editor.
  Não há hoje uma classe `juce::AudioProcessor`, alvos de plugin no CMake ou
  estado de parâmetros serializado pela API de plugin.
- `MainComponent` herda de `juce::AudioAppComponent`, cria seu próprio
  `SessionModel` e `AudioEngine`, e inicia o dispositivo standalone por
  `setAudioChannels()`. O callback em
  `MainComponent::getNextAudioBlock()` também inclui preview de biblioteca e
  a saída Maestruc. Um plugin precisa ligar o callback da DAW ao mesmo fluxo
  de áudio sem iniciar o dispositivo, acoplar o estado de sessão à vida do
  editor ou exigir que a janela do plugin permaneça aberta para tocar.
- Os bancos A/B são buffers estéreo carregados de WAV ou restaurados de
  projetos portáteis. A cópia e leitura do conteúdo no `AudioProcessor` devem
  ocorrer fora do callback. A troca de fontes precisa suspender e retomar o
  motor com segurança, e o estado hospedado deve restaurar arquivos incorporados
  ou indicar fontes externas ausentes.
- O JUCE está fixado em 9.0.3. O projeto documenta código Navalha sob
  GPL-3.0-or-later e JUCE sob AGPL-3.0-only. Antes de distribuir plugins,
  revisar avisos, oferta de código-fonte, licenças de SDK e condições de cada
  formato no pacote específico.
- A versão PD/Web já roda no navegador como instrumento próprio. O site JUCE
  atual informa e distribui os pacotes da migração nativa. Um build web JUCE
  será tratado como alvo de produto separado, com UX offline, armazenamento,
  importação de áudio e limites do navegador definidos antes da paridade.

## Alvos de distribuição

| Alvo | Plataformas | Estado atual | Próxima validação |
|---|---|---|---|
| Standalone | Linux, Windows, macOS | release desktop existente e alvo Linux recompilado na branch | manter os instaladores e repetir a validação do standalone no próximo release |
| VST3 | Linux | prévia com reprodução no Ardour 8.4 e abertura e estado A/B em Ubuntu 22.04 com Ardour 6.9 | janela estreita e publicação do pacote |
| LV2 | Linux | pacote glibc 2.35 com abertura e estado A/B testados em Ubuntu 22.04 e no Ardour 8.4 local | editor, reprodução pelo dispositivo no host e publicação do pacote |
| VST3, AU | Windows, macOS | pré-release `plugins-desktop-v0.2.2-preview.2` publicada e ligada ao site; CI 47573698637 passou nos gates automatizados | validar abrir, reproduzir e salvar/restaurar fontes A/B em DAWs nativas Windows/macOS |
| Web | navegador | prévia local do motor C++ em WASM com biblioteca, WAV, sessão local e troca de projetos portáteis ZIP | ensaiar o uso musical, verificar compatibilidade restante e preparar a rota web |

VST3 é o primeiro protótipo por poder exercitar a fronteira de plugin em mais
de um sistema. LV2 é a primeira prioridade de distribuição livre no Linux.
AU pode acompanhar os builds macOS. O alvo web precisa preservar o fluxo
criativo com duas fontes, recorte, gesto, sequenciamento e projetos portáteis,
respeitando permissões de áudio e arquivos do navegador.

## Sequência proposta no início do trabalho

1. Extrair o ciclo de vida do áudio, os buffers de fontes e a sessão de
   `MainComponent` para um núcleo de execução sem dispositivo. A aplicação
   standalone e o `AudioProcessor` devem compartilhar essa autoridade e o
   estágio de segurança.
2. Construir o primeiro VST3 como instrumento estéreo, com processamento
   offline sem GUI, estado de projeto restaurável, editor com carregamento de
   fontes A/B e sincronização de transporte quando o host oferecer essa
   informação.
3. Testar VST3 com validação automatizada de plugin e pelo menos um host Linux,
   preservar o standalone e verificar gravação/saída no Maestruc.
4. Adicionar LV2 e AU sobre a mesma fronteira de áudio, com pacotes e
   metadados próprios, e validar cada formato em hosts disponíveis.
5. Auditar o site atual para apresentar separadamente instalação standalone,
   formatos de plugin e execução web, com disponibilidade real por sistema.
6. Definir o escopo do JUCE WebAssembly depois de um protótipo de áudio,
   importação de arquivos e persistência. A versão PD/Web existente continua
   acessível durante essa avaliação.

## Registro desta etapa

- Objetivo: iniciar a distribuição do Navalha 2 JUCE como plugin e ampliar as
  formas de acesso, incluindo web.
- Fonte examinada: branch `origin/main` do repositório público
  `navalha2-juce`, commit `0314003`.
- Validação executada: inspeção de CMake, alvo de áudio JUCE, estado do motor,
  documentação de licença, site e formatos de distribuição existentes.
- Build e testes não executados nesta etapa de arquitetura.
- Próximo marco: criar a fronteira de processamento compartilhável e o
  protótipo VST3 no branch `navalha2-plugin-distribution`.

## Retomada — 2 de dezembro de 2026

- Implementados no branch local `navalha2-plugin-distribution` os alvos JUCE
  de VST3 e LV2 Linux e um `AudioProcessor` estéreo que hospeda a interface
  Navalha. O callback do host alimenta o `AudioEngine`; nenhum dispositivo
  standalone é iniciado no plugin.
- A troca de fontes e a serialização do estado suspendem os callbacks do host
  e aguardam os blocos ativos terminarem. O estado usa um projeto portátil ZIP
  com dados de fontes A/B. O acesso ao editor durante salvar/restaurar usa
  `MessageManagerLock`.
- VST3 e LV2 foram compilados em Release com JUCE 8.0.13. VST3 está em
  `.local-build/plugin-build/src/app/Navalha2Plugin_artefacts/Release/VST3/`;
  LV2 em `.../Release/LV2/`. A checagem de recursos estava em 17 GiB
  disponíveis, swap sem uso e 951 GiB livres no volume.
- A reconstrução do alvo standalone começou para confirmar a compilação do
  caminho sem plugin. Foi interrompida a pedido do autor antes do reinício,
  durante `juce_graphics_Harfbuzz.cpp`, em aproximadamente 81%. Retomar com:

  ```sh
  cmake --build .local-build/plugin-build --target Navalha2Juce --parallel 1
  ```

- Não havia `pluginval` nem `lv2info` instalados. Não foi feita validação de
  abertura em DAW, teste de reprodução hospedada ou validação visual do editor.
  Não foi feito commit nem push. A versão web JUCE continua sem protótipo.
- Depois do build standalone, validar bundles por inspeção e procurar um host
  local disponível. Rever a gravação/restauração do estado com fontes A/B,
  corrigir achados e então avançar empacotamento e documentação do site.

## Retomada — 3 de dezembro de 2026

- Seguidas as governanças de entrada do `VM_STUDIO_ARCHIVE` e do RASGO; consulta
  do Painel Mestre, governança RASGO, estratégia/inventário de instrumentos e
  Atlas. O Navalha 2 permanece instrumento independente, com autoria original
  de Glerm Soares e desenvolvimento atual de Lúcio Araújo.
- Preflight: 23 GiB RAM, 19 GiB disponíveis, swap de 2 GiB sem uso e 959 GiB
  livres no volume; sem build concorrente. Build retomado exatamente com
  `cmake --build .local-build/plugin-build --target Navalha2Juce --parallel 1`.
  Standalone Release concluiu com sucesso (100%).
- Bundle VST3 presente em
  `.local-build/plugin-build/src/app/Navalha2Plugin_artefacts/Release/VST3/Navalha 2.vst3/`
  com módulo Linux x86_64; bundle LV2 presente em
  `.local-build/plugin-build/src/app/Navalha2Plugin_artefacts/Release/LV2/Navalha 2.lv2/`
  com biblioteca e descritores TTL. Ardour 8.4 foi localizado. `DISPLAY=:0`;
  nenhum `pluginval` ou `lv2info` encontrado. Ainda não foi feita abertura real
  em sessão Ardour, reprodução hospedada ou round-trip do projeto com fontes
  A/B; não declarar esses critérios validados.
- Nenhuma alteração no checkout `release-0.2.0`; as alterações locais desta
  branch seguem preservadas. Não houve commit nem push.
- Próximo passo: executar validação no Ardour pela sessão gráfica local (sem
  Xephyr), carregar fontes A/B, reproduzir e salvar/reabrir o projeto; então
  corrigir achados. Depois, definir pacote de plugins por formato e artefato
  web/site. A versão JUCE Web ainda não tem protótipo, e publicação no site ou
  release remoto não foi executada.

### Incidente de host e correção — 3 de dezembro de 2026

- Durante o primeiro arraste de um arquivo da Audio Library para SOURCE A/B,
  Ardour 8.4 fechou com SIGSEGV. O core dump confirmou o topo da pilha em
  `AudioLibraryList::refreshComponentForRow` (`lambda #1`), chamado por
  `RowComponent::mouseDown`; portanto a falha ocorreu na seleção da linha,
  antes da conclusão do carregamento do WAV. A hipótese técnica é invalidação
  do callback da linha durante o refresh provocado por `ListBox::selectRow`.
- `RowComponent::mouseDown` foi alterado para manter cópia própria da ação de
  seleção durante o refresh e usar `SafePointer` antes de repintar. O alvo
  `Navalha2Plugin_VST3` compilou em Release com sucesso. A correção ainda não
  foi testada no Ardour. O bundle em `~/.vst3` continua sendo a versão anterior
  até ser substituído e o host reiniciado.
- Próximo passo: substituir o bundle instalado pela versão recém-compilada,
  reabrir o Ardour e verificar seleção/arraste. Só depois testar carregamento
  pelas ações LOAD A/B, áudio conectado, reprodução e salvar/restaurar projeto.
  Preservar a sessão recuperada e evitar nova tentativa com a versão antiga.
- Em seguida, o bundle novo foi instalado em `~/.vst3` após preservar a versão
  anterior como `.pre-fix`; o SHA-256 do módulo instalado coincide com o build
  Release. O scanner VST3 do Ardour primeiro identificou cache obsoleto; após
  revarredura autorizada, encontrou `Navalha 2` (VST3, Instrument|Synth,
  0.2.2, 0 entradas de áudio/2 saídas) e salvou o cache. Falta fechar e abrir
  Ardour para confirmar a presença no seletor e então testar interação. A
  revarredura não carregou a interface nem testou áudio.

### Revisão de consistência e falha da Audio Library — 3 de dezembro de 2026

- Confirmada outra divergência na descoberta de fontes: o `DirectoryIterator`
  do JUCE usa comparação sensível à caixa no Linux, mas a biblioteca buscava
  com curingas minúsculos (`*.wav`, `*.aiff`). Isso ocultava `.WAV`/`.AIFF`,
  embora o decoder aceitasse essas extensões sem diferenciar caixa. A varredura
  agora percorre arquivos em fluxo e valida extensões via `hasFileExtension`,
  mantendo limite de 512 listados, ordenação determinística dos selecionados e
  aviso explícito quando há mais arquivos e a busca fica limitada.
- Corrigida a ação de seleção da Audio Library para preservar uma cópia do
  callback enquanto a ListBox atualiza suas linhas; usa `SafePointer` antes de
  repintar. A hipótese é sustentada pelo core dump do Ardour em `mouseDown`,
  porém precisa de validação gráfica após instalar o build mais recente.
- `loadSource` agora retoma o motor de áudio se uma exceção ocorrer depois da
  suspensão; erro inesperado também recebe estado visível.
- `test_core.sh` falhava no link por omitir `src/core/LegacyFormat.cpp`; a
  lista de fontes foi corrigida. `./test_core.sh` passou: “Navalha JUCE
  migration core contracts: OK”.
- Standalone, VST3 e LV2 Linux foram recompilados em Release com as mudanças;
  os três alvos passaram. O scanner VST3 do Ardour encontrou o build atual,
  mas cache para o caminho do build não pôde ser escrito no sandbox. O bundle
  instalado/hash-validado é anterior às mudanças mais recentes da biblioteca;
  ainda falta copiar o build atual para `~/.vst3`, reiniciar o Ardour e validar
  GUI, seleção/arraste, áudio, reprodução e round-trip de estado.
- Limitação de biblioteca: diretórios com mais de 512 fontes exibem um conjunto
  limitado e a busca só cobre esse conjunto; a interface agora informa essa
  condição. Não foi possível confirmar se isso explica a pasta escolhida pelo
  autor. Formatos aceitos permanecem WAV/AIFF.
- Não houve commit, push ou publicação web. Distribuição web e teste com áudio
  ativo permanecem pendentes; não declarar pronto antes dessas validações.

### Ampliação dos formatos de fonte

- `src/app/AudioSourceImport.{h,cpp}` reúne a lista usada pela Audio Library,
  pelo arraste, pelos seletores de fonte e pelo importador. WAV/WAVE e AIFF/AIF
  continuam disponíveis. FLAC, Ogg Vorbis (`.ogg`) e MP3 foram acrescentados
  com os decodificadores JUCE já compilados no aplicativo e nos plugins. Os
  filtros aceitam maiúsculas e minúsculas. M4A/AAC e Ogg Opus ficam fora
  desta etapa. A lista permanece limitada a 512 arquivos.
- A troca de pasta limpa filtro e seleção anterior e indica quando não há
  fontes compatíveis. O editor do plugin agora contém o componente JUCE
  necessário ao arraste. O duplo clique da biblioteca usa uma cópia da ação
  pelo mesmo motivo da correção de seleção. A ajuda integrada explica os
  formatos em quatro línguas.
- O WAV original entra no projeto portátil byte por byte. As outras fontes
  são decodificadas em blocos e guardadas como WAV float de 32 bits no ZIP,
  preservando o sinal decodificado sem alterar o arquivo de origem. O ZIP
  mantém o limite existente de 256 MiB. Nos dois MP3 de teste o JUCE retornou
  23.040 quadros para um original PCM de 21.168 a 44,1 kHz. A importação
  MP3 conserva o atraso e preenchimento que o leitor entrega.
- A prova local em `.local-build/audio-import-check.rTYWgt/` usou WAV, WAVE,
  AIFF, FLAC, Ogg Vorbis, MP3 estéreo CBR e MP3 mono VBR sintéticos. Passaram
  no filtro, na abertura do leitor de prévia, na decodificação, na recuperação
  de A/B e de um passo do padrão pelo ZIP e na reprodução das fontes pelo
  motor offline. MP3 inválido, M4A e Ogg Opus foram rejeitados. Os SHA-256
  confirmaram que os originais ficaram intactos.
- No Ardour 8.4 via `ardour8-lua`, LV2 e VST3 foram instanciados em sessões
  temporárias. Para cada formato, o Ardour reabriu uma sessão com um estado
  de teste contendo MP3 em A e Ogg Vorbis em B e salvou outro estado. Os WAVs
  recuperados nos dois bancos são idênticos byte por byte. A prova de Ardour
  cobre o estado do plugin. A reprodução foi exercitada pelo motor offline.
- Os três alvos Linux Release passaram com JUCE 8.0.13 e um job por vez.
  O VST3 novo foi instalado em `~/.vst3` com o backup anterior preservado.
  O Ardour salvou o cache da última varredura. O módulo instalado coincide
  com o build (SHA-256
  `15d47c0d85a4d84ba38681571e774df37517db1847951ede8df55e8c0029ba26`).
- Próximo marco no Ardour gráfico: testar a pasta com formatos mistos,
  seleção, prévia, arraste e saída pelo dispositivo em sessão descartável.
  O checkout `release-0.2.0` permanece fora desta etapa.
- Antes da distribuição, incorporar ao pacote os avisos do JUCE e dos codecs
  usados e atualizar a documentação do site para a versão efetivamente
  lançada. O código de MP3 deste checkout do JUCE tem um aviso específico no
  cabeçalho de `juce_MP3AudioFormat.cpp`. O site atual continua descrevendo
  o release público anterior.

### Validação gráfica e prévia Linux

- Ardour 8.4 gráfico, no X11 do desktop, com sessão e preferências separadas
  em `.local-build/distribution-qa.IWpMQ7/gui/`. A primeira abertura por
  caminho de snapshot fez o Ardour criar uma sessão vazia no diretório padrão
  `~/Untitled-2026-12-03-22-17-14/`. Fechada essa instância, o procedimento
  foi corrigido para abrir o diretório da sessão e usar um diretório de teste
  como padrão. O cache isolado precisou catalogar o VST3 no mesmo caminho que
  o Ardour gráfico varre, `~/.vst3/Navalha 2.vst3`.
- No editor VST3 aberto, CHOOSE FOLDER encontrou três arquivos (FLAC, OGG e
  MP3). O arraste colocou `source.FLAC` em A. O filtro por MP3, o duplo
  clique para prévia e LOAD B carregaram `stereo.MP3` em B. As capturas
  `library.png`, `drag-flac.png` e `source-b.png` mostram as etapas.
- O Ardour exibiu sinal nos medidores da faixa e do master. A sessão gerada
  inicialmente pelo host offline tinha saídas JACK persistidas e nenhuma
  conexão ativa no ALSA. No Audio Connection Manager, Master L/R foi ligado
  a Hardware Out Left/Out Right do HDA Intel PCH. `device-routed.png` e
  `routed-playback.png` mostram as duas conexões e o sinal estéreo. A
  confirmação de escuta física depende do dispositivo e do autor.
- A sessão foi salva pelo Ardour gráfico. A cópia aberta e salva novamente
  via `ardour8-lua` com o VST3 extraído do pacote preservou byte por byte
  a fonte A (FLAC, 169.486 bytes no WAV portátil) e B (MP3, 184.462 bytes).
- O editor exibia AUDIO DISCONNECTED consultando o dispositivo do standalone.
  `src/app/Main.cpp` agora mostra HOST AUDIO quando o host prepara o
  processamento e WAITING FOR HOST após liberar os recursos. O botão orienta
  sobre a saída do host. O layout hospedado reserva mais espaço para os
  arquivos da biblioteca. Standalone, VST3 e LV2 recompilados em Release.
  A sessão gráfica aberta manteve o binário anterior durante a escuta.
- `packaging/linux/empacotar-plugins.sh` gera dois arquivos de prévia e
  SHA256SUMS. A saída local ficou em
  `.local-build/distribution-qa.IWpMQ7/packages/`. Ambos foram extraídos,
  comparados com os módulos Release e carregados em sessões temporárias do
  Ardour. A análise dos símbolos apontou glibc 2.38 como mínimo dos dois
  módulos. Recompilar e testar numa distribuição base antes de anunciar a
  mesma cobertura Linux dos instaladores standalone.
- As quatro páginas de instalação em `docs/site/` distinguem downloads
  desktop, prévia VST3/LV2 e a linhagem Pure Data/Web. A checagem de SEO
  passou nas 17 páginas. O gerador de idiomas apontou três páginas iniciais
  já defasadas. As fontes e as versões geradas dessas páginas iniciais
  não foram alteradas nesta etapa.
- Próximo marco: retestar a interface do build empacotado e confirmar escuta
  física. Preparar o build Linux para a base de compatibilidade de release
  e ligar os downloads do site aos arquivos e fontes correspondentes quando
  houver versão pública.

### Layout do standalone no editor VST3

- O autor confirmou a escuta no Ardour após ligar as duas saídas do master.
  Na abertura do build empacotado, confirmou-se o indicador HOST AUDIO. A
  inspeção encontrou duas diferenças. O editor incorporava o painel sem
  `NavigationContainer` e a restauração com álbum tentava escrever nas
  preferências do standalone. A exceção podia interromper a ligação das
  fontes ao motor, embora os bytes já estivessem carregados.
- `src/app/Main.cpp` passou a usar o mesmo `NavigationContainer` nos dois
  modos, com o estado do plugin ainda no processador. Voltaram o estilo
  Arcade, as abas, a seleção de idioma, o rodapé, a rolagem e as janelas
  auxiliares. A janela larga mostra o painel em duas colunas. Em janelas
  estreitas o editor usa o painel vertical e permite rolar nos dois eixos.
  A abertura de uma sessão conserva os dados do álbum na instância e
  desliga as referências antigas do motor antes de trocar os buffers.
- VST3, LV2 e standalone Release recompilados com JUCE 8.0.13. No Ardour
  gráfico, em janela de 1.840 px, a captura `gui/arcade-final-pt.png`
  mostra a moldura compartilhada em português, HOST AUDIO, PROJECT OPENED
  e as duas formas de onda restauradas. Foram exercitados a seleção da pasta,
  o arraste de Ogg, a reprodução e a abertura de TAKES / MASTER. A janela
  estreita e as ferramentas internas de masterização não foram verificadas
  nesta etapa.
- Prévia Linux atualizada em
  `.local-build/distribution-qa.IWpMQ7/packages-arcade/`, com SHA256SUMS.
  O binário VST3 instalado coincide com o Release e foi conferido no Ardour.
  Reabrir a sessão de teste com o VST3 extraído do pacote e salvar outra vez
  preservou o álbum e os dois WAVs incorporados. O LV2 extraído também foi
  instanciado e salvo pelo Ardour.
  Os pacotes locais ainda dependem de glibc 2.38.
- `.github/workflows/package-linux-plugins.yml` prepara uma execução manual
  em Ubuntu 22.04 com JUCE 9.0.3 fixado pelo commit. Empacota VST3 e LV2,
  verifica os módulos extraídos e anexa as fontes exatas dos dois projetos.
  O limite glibc 2.35 recusou corretamente o build local, sem deixar pacote
  parcial. Sintaxe YAML e shell verificadas. O workflow ainda não foi
  executado numa máquina Ubuntu 22.04. A previsão é uma execução por
  candidato de release, num único runner Linux com limite de 45 minutos.
- O build local separado `.local-build/plugin-build-juce9/` usou o
  checkout JUCE 9.0.3 fixado para o release. VST3 e LV2 compilaram em série.
  Os sete formatos/variações das amostras sintéticas passaram no importador,
  na prévia e na restauração de A/B pelo motor offline. O Ardour 8.4
  instanciou os plugins dos dois pacotes em `packages-juce9/` e o VST3 restaurou e
  salvou outra vez o álbum e os dois WAVs da sessão criada com JUCE 8,
  sem diferenças nesses dados. A interface aberta para o autor é o VST3
  testado graficamente de `packages-arcade/`, com o conteúdo sintético.
- Retomada: conferir a apresentação em janela estreita, executar a prévia
  em Ubuntu 22.04 quando o workflow manual estiver na branch padrão e
  confirmar a abertura do pacote em host de áudio nessa base. Atualizar os
  links do site quando os arquivos e as fontes correspondentes estiverem
  disponíveis no release.

### Downloads e guias do site — 4 de dezembro de 2026

- A implementação e o primeiro guia de instalação dos plugins subiram para
  `origin/navalha2-plugin-distribution` no commit `a3d95e6`.
- A página inicial leva aos downloads desktop na língua escolhida.
  `docs/site/instalacao.html` e as versões PT, FR e ES agrupam por sistema
  os seis arquivos publicados no release desktop v0.2.2, conferidos no
  GitHub. A organização dos downloads do Rasgo Modular serviu de referência.
- As quatro páginas de instalação registram o estado da prévia VST3/LV2,
  apontam para as instruções de compilação e descrevem instalação, abertura
  no Ardour, reprodução e salvamento de A/B. A edição Pure Data/Web mantém
  o link para seu repositório. Tutorial e Learn indicam a versão desktop
  que documentam e oferecem o atalho para a prévia.
- `gerar_idiomas.py` preserva os caminhos na mesma língua para Tutorial,
  Learn e Instalação. Conferidos nas quatro línguas os links e âncoras de
  16 páginas, dez capítulos de Tutorial e 49 entradas de Learn por língua.
  As checagens do gerador e de SEO passaram. O Chrome abriu as duas âncoras
  de distribuição a 390 e 1.280 px em EN, PT, FR e ES. As capturas em
  português ficaram em `.local-build/site-audit.KJGboX/`.
- O site separa os downloads VST3 e LV2, lista SHA256SUMS e oferece as
  fontes do Navalha 2 e do JUCE 9.0.3. As páginas de instalação nas quatro
  línguas mostram a compatibilidade testada com Ardour 6.9 e 8.4.

### Pré-release Linux em Ubuntu 22.04.5 — 4 de dezembro de 2026

- Ubuntu Base oficial x86-64, verificado por assinatura e SHA-256, em um
  sistema de arquivos isolado por Bubblewrap. O build Release usou as
  fontes de `c9dfe50`, JUCE 9.0.3 em `be29c81`, GCC 11.4 e CMake 3.22.
  Configuração e compilação em série de `Navalha2Plugin_VST3` e
  `Navalha2Plugin_LV2`. A instalação foi retomada dos arquivos em cache
  após o limite de tempo, com o grupo da pasta de fontes ajustado apenas
  no ambiente de teste. A compilação terminou com cerca de 20 GiB de
  memória disponíveis e sem usar swap.
- Os dois módulos extraídos passaram pelo teto glibc 2.35, pelos exames de
  símbolos e por `ldd -r` dentro do Ubuntu. Um teste do motor na mesma base
  importou WAV/WAVE, AIFF, FLAC, Ogg Vorbis e MP3 mono e estéreo, tocou as
  fontes restauradas A/B no renderizador offline e conferiu a integridade
  dos arquivos originais.
- No `ardour6-lua` do Ubuntu, o VST3 passou pela varredura, abertura,
  salvamento e reabertura da sessão. Os WAVs incorporados de A (MP3) e B
  (Ogg Vorbis) permaneceram idênticos byte a byte.
- O Ardour 6.9 cataloga o LV2, mas omite `boundedBlockLength` ao abrir a
  instância. O wrapper JUCE exige o recurso. O teste em Jammy confirmou a
  recusa sem ele e, com ele, abertura, processamento de blocos e
  restauração e salvamento de A/B com WAVs idênticos. O mesmo módulo
  extraído do pacote passou pelo teste via `ardour8-lua` 8.4 no Linux Mint
  local. [Ardour 6.9](https://github.com/Ardour/ardour/blob/6.9/libs/ardour/lv2_plugin.cc#L447-L475)
  [Ardour 8.4](https://github.com/Ardour/ardour/blob/8.4/libs/ardour/lv2_plugin.cc#L502-L533)
- O empacotador inclui os avisos dos SDKs VST3 e LV2, das bibliotecas
  incorporadas e, quando presente, o aviso de MP3 da versão de JUCE usada.
  A receita foi conferida com pacotes JUCE 8.0.13 e 9.0.3. As páginas de
  instalação em EN, PT, FR e ES e o guia do repositório registram qual
  formato usar no Ardour 6.9 e o teste com Ardour 8.4.
- Os pacotes binários extraídos e verificados ficam em
  `.local-build/jammy-compat.3CN3eD/qa/dist-verified/`. Os seis arquivos
  publicados foram preparados em
  `.local-build/jammy-compat.3CN3eD/qa/release-assets/`. O release contém
  os dois pacotes, as fontes correspondentes do Navalha 2 e do JUCE, o
  `build-info.txt` e `SHA256SUMS`.
  Os logs de compilação e das checagens ficaram no diretório de trabalho
  `.local-build/jammy-compat.3CN3eD/`.
- Publicado como [pré-release Linux VST3/LV2](https://github.com/lucioaraujo/navalha2-juce/releases/tag/plugins-linux-v0.2.2-preview.1),
  usando a tag `plugins-linux-v0.2.2-preview.1`, fora do padrão `v*`
  que aciona builds desktop de Windows e macOS.
- As quatro páginas de instalação têm links diretos para os dois plugins,
  checksums, fontes e informações do build. Retomada: conferir os links
  do release publicamente. Os seis arquivos responderam HTTP 200. Promover
  a atualização das páginas para `main`, para o deploy do site. A validação
  gráfica do LV2 e a escuta dos binários Jammy pelo dispositivo do host
  permanecem pendentes.

### Expansão da prévia para Windows e macOS — 4 de dezembro de 2026

- Escopo: Windows x64 VST3; macOS Universal 2 VST3 e AU. O CMake já declara
  VST3 nas duas plataformas e AU no macOS. O release publicado continua
  contendo apenas os pacotes Linux até que os novos bundles sejam gerados,
  inspecionados e testados em hosts das plataformas correspondentes.
- Criado `packaging/plugins/package_plugins.py` para empacotar bundles VST3/AU
  com os avisos de licença do projeto/JUCE, instruções, fontes arquivadas dos
  commits exatos, informações do alvo e checksums. Os nomes seguem o padrão
  de distribuição multiplataforma do RASGO.
- Criado `.github/workflows/package-desktop-plugins.yml`, manual e cancelável
  por concorrência: Windows valida que o VST3 não depende do runtime dinâmico
  MSVC; macOS valida os bundles VST3/AU, Universal 2, deployment targets
  10.15 (Intel) e 11.0 (Apple Silicon), e assinatura ad-hoc completa.
  Os artefatos ficam como Actions artifacts por 30 dias, sem publicar uma
  release automaticamente.
- Validação local desta preparação: sintaxe Python e `git diff --check`
  passaram. Não houve build Windows/macOS, execução de workflow ou teste em
  DAW nessas plataformas.
- Custo estimado para uma execução completa, usando os limites do workflow:
  até 45 min Windows ×2 e 60 min macOS ×10 = 690 minutos equivalentes Linux.
  A conta/repositório é público, sem consumo da cota mensal indicada na regra
  §9.1 de `RASGO_DOCUMENTATION/GOVERNANCA_E_TRANSVERSALIDADE.md`; os runners
  continuam consumindo recursos externos. O workflow é somente manual.
- Próximos passos: publicar o workflow nesta branch, executar uma vez após
  autorização registrada para o uso dos runners; corrigir falhas; conferir
  arquivos, checksums e bundles. Testar VST3 no Windows e VST3/AU em um host
  macOS real. Só depois anexar os pacotes ao pré-release e atualizar as quatro
  páginas do site com os links e os requisitos confirmados.

### Prévia de plugins Windows/macOS — 4 de dezembro de 2026

- Com a autorização do autor, o workflow foi promovido à `main` e executado
  manualmente na branch `navalha2-plugin-distribution`. Run
  [47432588433](https://github.com/lucioaraujo/navalha2-juce/actions/runs/47432588433)
  concluiu verde: Windows x64 VST3 compilou, empacotou e passou a guarda do
  runtime estático; macOS compilou VST3/AU Universal 2 e passou pela validação
  de ambas as arquiteturas, deployment target e assinatura ad hoc.
- Os artifacts foram baixados e conferidos: três ZIPs íntegros, executável PE
  x64 no pacote Windows, Mach-O Universal 2 nos dois pacotes macOS, sete
  checksums corretos por conjunto e arquivos de fonte/build-info. Os notices de
  licença ficam dentro dos pacotes. A verificação física de host ainda não foi
  executada em Windows/macOS.
- Publicada a pré-release
  [plugins-desktop-v0.2.2-preview.1](https://github.com/lucioaraujo/navalha2-juce/releases/tag/plugins-desktop-v0.2.2-preview.1)
  com oito assets: Windows VST3; macOS Universal 2 VST3 e AU; fontes Navalha 2
  e JUCE; `SHA256SUMS`; e build-info de cada plataforma. As notas identificam
  a prévia como não validada ainda em hosts Windows/macOS. A assinatura macOS
  é ad hoc e não notarizada.
- Atualizados localmente `docs/INSTALLATION.md`, as quatro páginas de
  instalação e os quatro tutoriais. As páginas explicam os formatos por SO,
  requisitos de arquitetura, instalação e primeiro uso, assinatura macOS e
  limites dos testes. Nenhuma página ainda foi publicada por deploy depois
  desta inclusão.
- Continuidade: revisar as traduções e âncoras; fazer a validação estática dos
  links das quatro páginas; registrar estas alterações; promover à `main` e
  conferir o deploy. Depois obter teste de varredura, áudio e salvar/restaurar
  em host Windows e macOS antes de sair da pré-release.

### Release e páginas Windows/macOS — 4 de dezembro de 2026

- A pré-release desktop foi criada e publicada. Os oito assets estão com
  estado `uploaded`; as somas locais passaram e os oito downloads redirecionam
  para respostas HTTP 200. Os Linux VST3/LV2 permanecem na release Linux
  separada.
- `docs/INSTALLATION.md`, as páginas de instalação EN/PT/FR/ES e os tutoriais
  EN/PT/FR/ES agora apontam para as prévias por plataforma. As instruções
  distinguem VST3 Windows, VST3/AU macOS e Linux, informam a assinatura ad hoc
  sem notarização e registram que falta testar os hosts nativos de desktop.
- A revisão estática dos quatro idiomas confirmou as âncoras `top`,
  `desktop-plugins`, `plugins`, oito links de release e a ligação dos tutoriais.
  Corrigido também o alvo `#top` ausente nos cabeçalhos internos de Instalação,
  Tutorial e Learn nas quatro línguas. `gerar_idiomas.py --check`, `seo.py
  --verificar` e `git diff --check` passaram.
- O deploy público concluiu com sucesso no run
  [47436808778](https://github.com/lucioaraujo/navalha2-juce/actions/runs/47436808778).
  Os HTMLs publicados de EN, PT, FR e ES foram consultados; cada um contém os
  três links Windows/macOS e cada download da pré-release responde HTTP 200
  depois do redirecionamento.
- Pendência de release: validar varredura, reprodução e round-trip de estado A/B
  num host Windows e num host macOS; manter a release como prévia até esses
  testes.

### Validação automatizada adicional — pluginval

- O run [47439269581](https://github.com/lucioaraujo/navalha2-juce/actions/runs/47439269581)
  compilou Windows x64 VST3 e macOS Universal 2 VST3/AU; as verificações de
  runtime estático, arquitetura, deployment target e assinatura passaram. A
  etapa `pluginval` 1.0.4 falhou ao instanciar os dois bundles VST3
  (Windows e macOS: `Unable to load VST-3 plug-in file`; o job macOS parou antes
  de validar AU). O plugin foi descoberto e identificado como Navalha 2 v0.2.2,
  mas não criado pelo host de teste. Portanto, esses resultados não demonstram
  incompatibilidade de áudio nem validação bem-sucedida.
- Diagnóstico: `pluginval` 1.0.4 foi construído com JUCE 8.0.3, enquanto os
  plugins são compilados com JUCE 9.0.3. O [release oficial v2.0.0-beta3](https://github.com/Tracktion/pluginval/releases/tag/v2.0.0-beta3)
  usa JUCE 9.0.3 e mantém suporte headless a VST3/AU; a hipótese é que a
  diferença de versão tenha causado a falha de carregamento, mas isso só será
  confirmado se a nova execução conseguir abrir os bundles. A beta é
  pré-release; foi escolhida para alinhar a versão do host de validação à do
  plugin, não como dependência do produto distribuído.
- O workflow foi atualizado para `pluginval validate --strictness-level 5`
  com o beta3 e hashes verificados localmente nos arquivos oficiais: Windows
  `da158e918b60430c6a5223cd99cc2e746bda604e583258c400898caf4e95c523`;
  macOS `d13c260110e9a1d375e9130e79d20439dcdc9f7d0cfcad74a29197dd78d84ac3`.
  O nível 5 é indicado pelo projeto como nível inicial para compatibilidade de
  host; no AU o validator também executa `auval`. Mesmo se passar, isso não
  substitui abertura, reprodução e round-trip de estado A/B em DAW real.
- Próximo passo: repetir uma execução manual após publicar a correção do
  workflow na branch e avaliar logs e relatórios. Manter a pré-release atual
  sem alegar validação do host enquanto isso; Windows/macOS ainda precisam de
  teste em DAW nativa.

### Retomada — 5 de dezembro de 2026

- Commit `596b0e2` foi enviado à branch `navalha2-plugin-distribution`. O run
  [47550821852](https://github.com/lucioaraujo/navalha2-juce/actions/runs/47550821852)
  compilou Windows x64 VST3 e macOS Universal 2 VST3/AU. As verificações do
  runtime estático Windows, arquitetura, deployment target e assinatura ad hoc
  macOS passaram. Porém `pluginval` 2.0.0-beta3 encontrou os bundles VST3 e
  falhou em abri-los nos dois sistemas (`Unable to load VST-3 plug-in file`,
  cold e warm). A validação AU foi interrompida antes de iniciar. Como os passos
  seguintes só rodam após validação bem-sucedida, nenhum pacote foi montado nem
  enviado como artifact neste run. A troca de versão do validator não resolveu
  a falha; a causa ainda está aberta.
- Revisão do site ao vivo em 5 dez. nas rotas EN, PT, FR e ES confirmou que os
  seis itens de validação e os três próximos passos aparecem em todas as
  versões. O estado publicado está coerente com as evidências locais: soak de
  10 min sintético não equivale a performance humana prolongada; o cross-check
  FFmpeg usa fixtures matemáticas locais e não os WAVs oficiais EBU; reconnect
  automático é testado no modelo de callbacks, mas desconexão física/xrun
  continuam sem ensaio; TRACK/ALBUM têm implementação e testes, mas a aceitação
  auditiva e o perfil de qualidade seguem abertos; existe um screenshot limpo,
  não uma galeria final. A tradução da página está disponível nos quatro
  idiomas, enquanto a localização completa da interface nativa permanece
  parcial; não há ainda console de performance.
- A revisão de idioma encontrou duas traduções ambíguas de “Future performance
  console research” (FR e ES). A fonte `docs/site/assets/site-locales.js` foi
  corrigida e as páginas `fr/index.html` e `es/index.html` foram regeneradas;
  `gerar_idiomas.py --check` passou. A página pública ainda contém os textos
  anteriores, pois não foi feito deploy.
- Foi identificada uma inconsistência documental: `MasteringAnalysis` já
  implementa K-weighting/gating BS.1770-4, mas ainda não passou por fixtures
  externas nem reanálise do WAV codificado; a medição também é limitada aos
  primeiros 1.500.000 frames contíguos. `MASTER_AB_MATCHING_v0.1.0.md` e
  `DITHER_TPDF.md` foram corrigidos para separar algoritmo implementado de
  validação externa e para registrar o limite de duração.
- Alterados neste passe: `docs/MASTER_AB_MATCHING_v0.1.0.md`,
  `docs/DITHER_TPDF.md`, `docs/site/assets/site-locales.js`, as páginas FR/ES
  geradas e este plano. As páginas publicadas não foram alteradas. Não houve
  segunda execução de CI. O teste em DAW nativa Windows/macOS também continua
  pendente.
- Próximo passo: investigar por que o processor JUCE não pode ser instanciado
  pelo host de validação em Windows/macOS; preservar como falha, sem declarar
  compatibilidade ou publicar novo pacote, até haver evidência de abertura e
  validação bem-sucedidas.

### Correção provável do manifesto VST3 e revisão do site — 5 de dezembro de 2026

- Causa identificada no JUCE 9.0.3: `juce_add_plugin` gera `moduleinfo.json`
  com um helper separado, que lê as definições do alvo compartilhado
  `Navalha2Plugin`. `JUCE_VST3_CAN_REPLACE_VST2=0` estava somente no alvo
  específico `Navalha2Plugin_VST3`; o helper, sem a definição compartilhada,
  usava o padrão `1`. Assim, os CIDs do manifesto divergiam dos CIDs que o
  módulo VST3 exportava, impedindo sua instanciação em hosts JUCE.
- A definição foi movida para `Navalha2Plugin`, que alimenta tanto o módulo
  quanto o helper. Build local Release do alvo `Navalha2Plugin_VST3` concluiu
  com sucesso (48 passos); `shared_defs_Release.txt` contém o valor `0` e o
  `moduleinfo.json` resultante usa os CIDs JUCE `ABCDEF01…`, correspondentes à
  configuração sem substituição VST2. O alvo LV2 também foi religado. Os dois
  módulos são ELF x86-64 e `ldd -r` não reporta dependências ou símbolos
  ausentes. Ardour 8.4 está disponível localmente; a abertura interativa do
  scanner VST3 do Ardour encontrou `Navalha 2` no novo bundle usando cache
  isolado. A tentativa de round-trip com `ardour8-lua` falhou antes de criar a
  sessão (`create_session`/`load_session` sem taxa de amostragem); ela não
  valida nem invalida o plugin. Falta repetir pluginval nos runners Windows/
  macOS e concluir a validação de sessão em host após essa correção.
- A página pública agora descreve recursos já implementados e a distribuição
  Linux. Foram removidas as colunas de validação/próximos passos e as
  referências a testes futuros. As páginas de instalação EN/PT/FR/ES deixam de
  oferecer os bundles desktop VST3/AU que falharam ao abrir no pluginval; a
  prévia Linux testada no Ardour permanece. O tópico de pesquisa de console de
  performance continua somente nesta documentação interna como tarefa futura.
- `gerar_idiomas.py`, `seo.py` e `gerar_idiomas.py --check` foram executados;
  as versões PT/FR/ES estão sincronizadas com a fonte inglesa. `git diff
  --check` passou. A página publicada ainda não foi atualizada; o deploy ocorre
  após integrar esta alteração à `main`.
- Próximos passos: repetir pluginval em Windows/macOS; se passar, validar uma
  sessão host com fontes A/B e estado salvo/restaurado; atualizar a página
  pública; então avançar pelas validações humanas, externas e de hardware que
  não podem ser substituídas por testes sintéticos.

### Resultado do pluginval após corrigir o manifesto — 5 de dezembro de 2026

- O run [47558665376](https://github.com/lucioaraujo/navalha2-juce/actions/runs/47558665376)
  confirmou que a divergência de CIDs do manifesto foi corrigida: o pluginval
  encontrou e abriu o VST3 em macOS e Windows, abriu os editores e concluiu os
  testes de processamento, estado, automação e buses. Os dois jobs falharam
  somente no `vst3 validator`, que apontou `Programlist 000->Program 000: has
  no name`. O wrapper JUCE apresentava um único programa sem nome.
- `NavalhaPluginProcessor::getProgramName()` agora retorna `Default`, nome
  explícito para o programa padrão sem alterar o estado de sessão A/B. O alvo
  `Navalha2Plugin_VST3` compilou localmente em Release com sucesso. Esse
  diretório de build usa JUCE 8.0.13; a compilação e a validação de distribuição
  em JUCE 9.0.3 dependem da próxima execução CI.
- Próximo passo: executar pluginval novamente em Windows/macOS. Se os gates
  passarem, testar o bundle corrigido em host e revisar o fluxo de estado; só
  então preparar os previews desktop.

### Diagnóstico dos gates VST3/AU — 5 de dezembro de 2026

- O run [47559995431](https://github.com/lucioaraujo/navalha2-juce/actions/runs/47559995431)
  confirmou que o VST3 Windows passou a validação interna e o `vst3 validator`
  (`SUCCESS`, código 0), inclusive com programa nomeado. O job ainda falhou
  depois disso: o wrapper PowerShell recebeu `$LASTEXITCODE` vazio e tratou o
  valor como falha. A checagem foi trocada para `Start-Process -Wait -PassThru`
  e compara o `ExitCode` explícito; validar no próximo CI.
- No macOS, o VST3 passou. O AU foi entregue ao pluginval pelo caminho do build,
  mas o Audio Unit Component Manager não o havia registrado no sistema, então
  o pluginval reportou `No types found`. O workflow agora copia o bundle para
  `~/Library/Audio/Plug-Ins/Components`, reinicia o `AudioComponentRegistrar`
  antes do `auval`. Isso revelou uma incompatibilidade de tipo: `aumu`
  (MusicDevice) obriga a unidade a aceitar eventos MIDI, mas o Navalha é um
  instrumento sequenciado internamente e não implementa entrada MIDI. O alvo
  AU agora declara tipo Generator (`augn`), mantendo VST3 na categoria
  Instrument; o `auval` passou a usar `augn Nvl2 Nv2a`. Confirmar a seleção de
  tipo no próximo runner; não há ainda pacote AU publicado.
- Próximo passo: revisar os dois jobs após a mudança do workflow. Só montar os
  artifacts quando os gates Windows VST3, macOS VST3 e AU passarem.
- A configuração local foi ajustada com `AU_MAIN_TYPE
  kAudioUnitType_Generator` dentro de `juce_add_plugin`, que é o ponto em que
  JUCE consome essa opção. A tentativa de religar `Navalha2Plugin_VST3` foi
  encerrada com código 143 enquanto compilava `juce_graphics_Harfbuzz.cpp`;
  portanto, essa tentativa não valida a nova configuração. O `auval augn`, o
  pluginval AU e os pacotes seguem pendentes do próximo CI.

### Revisão do PAN estéreo — 5 de dezembro de 2026

- A conferência do fluxo comparou `AudioEngine::syncMixerParameters()` e
  `StereoSourceMixer` com a implementação PD/Web (`StereoPannerNode`). O
  controle A/B chegava corretamente ao motor e era persistido, mas o DSP JUCE
  tratava PAN como atenuação de canal, enquanto a versão PD/Web desloca a
  imagem estéreo com crossfeed equal-power. Nos extremos, o código anterior
  descartava um dos canais em vez de somar L/R no lado escolhido.
- `StereoChannelProcessor` agora usa a mesma curva estéreo que a versão PD/Web
  após WIDTH: centro transparente, crossfeed progressivo ao deslocar e soma
  dos dois canais no extremo escolhido. Os quatro coeficientes permanecem
  suavizados pelas rampas existentes de 15 ms; seno/cosseno são calculados em
  atualizações de parâmetros, não por amostra.
- `tests/SessionModelTests.cpp` cobre centro, PAN total à esquerda/direita,
  posições intermediárias e o estado persistido pelo comando do mixer.
  `./test_core.sh` passou: `Navalha JUCE migration core contracts: OK`.
  O alvo VST3 Linux Release também foi religado com sucesso no checkout de
  build JUCE 8.0.13.
  Isso valida as saídas numéricas e o contrato do core; ainda não substitui
  audição A/B no Ardour ou teste manual do controle na interface.
- O detalhe do algoritmo foi registrado em `docs/FLUXO_DE_SINAL.md`. A
  próxima validação em host deve escutar fonte estéreo com correlação conhecida
  em center/left/right, e checar que a interface mostra os valores salvos.

### Auditoria do artefato web — 5 de dezembro de 2026

- Objetivo: manter nas rotas públicas somente capacidades implementadas.
- Encontrado: `relatorio-migracao.html`, sem link na navegação principal, ainda
  constava no sitemap e exibia estados antigos de revisão humana e aprovação.
- Mudança: o workflow Pages agora prepara `site-dist` sem esse relatório; o
  sitemap deixou de listá-lo e a cópia-fonte histórica recebeu `noindex`. O
  conteúdo permanece no checkout para proveniência. As páginas de produto,
  tutorial, aprendizagem e instalação nos quatro idiomas continuam no artefato.
- Verificações: `gerar_idiomas.py --check`, `seo.py --verificar`, parsing do
  workflow Pages, busca dos estados de roadmap nas rotas públicas e confirmação
  de ausência do relatório no sitemap passaram. Ainda não há deploy; a mudança
  depende de merge em `main` e execução do workflow Pages.

### Atualização documental — 5 de dezembro de 2026

- Corrigido o resumo inicial deste plano para refletir o estado posterior à
  publicação da prévia desktop: os assets Windows/macOS existem na release,
  mas os links não são oferecidos nas páginas enquanto os gates de validação
  desses formatos não passarem. A disponibilidade Linux e as limitações
  específicas de VST3/LV2 estão descritas separadamente.
- O comportamento do PAN foi registrado em `docs/FLUXO_DE_SINAL.md` e na seção
  “Revisão do PAN estéreo” acima: deslocamento estéreo com crossfeed equal-power
  compatível com a concepção PD/Web, depois de WIDTH. Testes numéricos e de
  estado passaram; falta audição manual A/B no Ardour.
- Limitação atual: a correção AU para `augn` está no checkout, mas o build local
  terminou interrompido (código 143) durante `juce_graphics_Harfbuzz.cpp`, e o
  novo CI ainda não foi executado. Não declarar o AU validado nem restaurar os
  links desktop no site antes dos gates verdes.
- Próximos passos: concluir o build/CI AU; depois validar o plugin em host
  macOS, atualizar as páginas públicas somente com downloads efetivamente
  oferecidos e executar o deploy após integrar à `main`.

### Resultado da validação desktop — 5 de dezembro de 2026

- Commit `4a1ea4e` declara `AU_MAIN_TYPE kAudioUnitType_Generator` no alvo
  JUCE e troca o identificador do `auval` para `augn`. O commit foi enviado a
  `navalha2-plugin-distribution`.
- O run [47573698637](https://github.com/lucioaraujo/navalha2-juce/actions/runs/47573698637)
  concluiu com sucesso nos dois jobs. Windows x64 VST3 passou pelo build,
  verificação do runtime, pluginval 2.0.0-beta3, empacotamento e upload. macOS
  Universal 2 VST3/AU passou pelo build, selagem/arquitetura, registro do AU,
  `auval augn Nvl2 Nv2a`, pluginval, empacotamento e upload.
- Os artifacts `navalha2-windows-x64-plugins` (31.7 MB) e
  `navalha2-macos-universal-plugins` (49.1 MB) estão disponíveis no run. Isso
  valida os gates automatizados e a criação dos pacotes; não substitui a
  abertura, reprodução e salvar/restaurar fontes A/B em DAW nativa Windows e
  macOS. O build local anterior encerrado com código 143 não altera esta
  evidência, pois a compilação completa ocorreu nos dois runners.
- Os artifacts do workflow não são ainda assets de uma release para usuários.
  Os links desktop permanecem fora das páginas públicas. Próximo passo: baixar
  e inspecionar os artifacts, executar validação em DAWs nativas quando esses
  hosts estiverem disponíveis e então promover pacotes e links com proveniência
  e checksums correspondentes. A validação auditiva manual do PAN no Ardour
  também permanece aberta; os testes de core já cobrem o algoritmo e o estado.
- A varredura das páginas encontrou links de tutorial EN/PT/FR/ES para a âncora
  `#desktop-plugins`, que não existe mais depois da retirada dos downloads
  desktop. Os quatro textos foram corrigidos para apontar somente ao guia Linux
  disponível. `git diff --check` passou e não restaram referências à âncora
  removida ou à prévia desktop nessas rotas.

### Deploy público após integração — 5 de dezembro de 2026

- PR #1 foi integrado em `main` pelo squash commit `d797d65`. O deploy Pages
  [47574755694](https://github.com/lucioaraujo/navalha2-juce/actions/runs/47574755694)
  concluiu com sucesso.
- A consulta pós-deploy recebeu HTTP 200 para homepage, instalação e tutorial
  EN/PT/FR/ES. A página pública ainda oferece plugins Linux e o standalone
  desktop; não oferece pacotes VST3/AU Windows/macOS. O tutorial nos quatro
  idiomas aponta para a âncora Linux válida e não contém o link desktop removido.
- O sitemap público foi atualizado e não lista `relatorio-migracao.html`. A
  busca nas rotas baixadas não encontrou estados `IN VALIDATION`/`NEXT`, a
  âncora antiga nem a referência ao relatório. O conteúdo de homepage mantém a
  disponibilidade real do standalone em Windows/macOS e liga a prévia de
  plugins Linux.
- Próximo marco: validar abrir, reproduzir e salvar/restaurar A/B em DAW
  Windows/macOS; então promover os artifacts automatizados da run
  `47573698637` a uma pré-release com checksums, ou manter os downloads desktop
  ocultos caso a validação de host encontre incompatibilidades. Em paralelo,
  concluir audição manual do PAN no Ardour.

### Publicação da pré-release desktop validada — 5 de dezembro de 2026

- Os artifacts da run `47573698637` foram baixados e conferidos: os três ZIPs
  passaram `unzip -t`, os manifests SHA-256 individuais conferiram, e os
  `build-info` registram o commit validado `4a1ea4e86486f68bb24535974641647645952e59`
  com JUCE 9.0.3. As fontes Navalha/JUCE diferem entre runners Windows/macOS;
  por isso os arquivos de fonte foram mantidos separados e identificados por
  plataforma.
- Publicada a pré-release
  [plugins-desktop-v0.2.2-preview.2](https://github.com/lucioaraujo/navalha2-juce/releases/tag/plugins-desktop-v0.2.2-preview.2)
  no commit validado, com VST3 Windows, VST3/AU macOS Universal 2, fontes de
  cada build, dois arquivos de build-info e checksum combinado. A pré-release
  anterior `.preview.1` foi preservada sem alteração. Os links diretos para os
  três pacotes e o manifesto concluíram o download com HTTP 200 após o redirecionamento do GitHub.
- Em `docs/site/instalacao.html` e edições PT/FR/ES foram acrescentadas as
  opções de download dos três formatos, instalação nos caminhos padrão, nota
  sobre assinatura ad hoc macOS e checksums/fontes. Os tutoriais e os links da
  homepage foram atualizados para expor downloads Windows/macOS e Linux. O
  `docs/INSTALLATION.md` aponta para a pré-release atual e separa os gates CI da
  validação manual em DAW.
- Estado naquele ponto: as páginas ainda não estavam publicadas; a publicação
  e verificação ao vivo foram concluídas na etapa seguinte.

### Deploy dos downloads desktop — 5 de dezembro de 2026

- PR #3 foi integrado em `main` pelo squash commit `8c883df`. O deploy Pages
  [47576636523](https://github.com/lucioaraujo/navalha2-juce/actions/runs/47576636523)
  concluiu com sucesso (build e deploy).
- Baixadas com HTTP 200 as páginas de instalação, tutorial e homepage EN/PT/FR/ES,
  além do sitemap público. As quatro páginas de instalação contêm os links dos
  formatos da pré-release `.preview.2`; os quatro tutoriais e homepages levam às
  âncoras correspondentes. A home apresenta downloads desktop e plugins por SO.
- Uma busca nos HTMLs publicados não encontrou `IN VALIDATION`, `NEXT`, a antiga
  âncora ou o relatório histórico. Os downloads diretos de Windows VST3, macOS
  VST3/AU e `SHA256SUMS` completaram com HTTP 200 após o redirecionamento do GitHub.
- O deploy dos links desktop está completo. Permanecem a validação de host
  Windows/macOS (abrir, reproduzir e salvar/restaurar fontes A/B) e a audição
  manual do PAN no Ardour; a validação automatizada atual não cobre esses usos.

### Primeira execução do Navalha 2 JUCE no navegador — 6 de dezembro de 2026

- O trabalho parte do conteúdo de `origin/main` no commit `a057300`, na
  branch local `navalha2-web` da cópia isolada. A interface segue o recorte
  single monitor pedido pelo autor. Foi implementada em HTML/CSS/JS com os
  ativos do Navalha. A arquitetura WebAssembly/AudioWorklet foi consultada
  em Rasgo Modular `f9233c5`. O alvo não depende desse repositório, de
  `NAVALHA2_PD` nem dos componentes de janela/dispositivo do JUCE.
- `apps/web/NavalhaWeb.cpp` conecta `SessionModel` e `AudioEngine` ao
  AudioWorklet. O motor usa o perfil `liveSafe` e processa sem copiar as
  fontes por bloco. O build `apps/web/build.sh` gera uma pasta estática em
  `.local-build/web` com o módulo WebAssembly, interface, ativos e créditos.
- A interface implementa duas formas de onda, seleção de região e divisão,
  dez padrões de oito passos, GRID/FREE/JITTER, BPM, pitch, audição,
  reverse, stutter, burst e mixer A/B com PAN da implementação nativa.
  Biblioteca por pasta/subpastas e importação direta usam arquivos locais.
  Gravação captura a saída renderizada em WAV estéreo PCM24. A sessão salva
  os arquivos originais e os controles no IndexedDB.
- Evidência local em `.local-build/web-qa/` com fixtures sintéticas próprias.
  Build com Emscripten 4.0.10 em um único job, módulo autônomo de 112.213
  bytes. O ambiente tinha de 14 a 15 GiB de RAM disponível durante o trabalho,
  swap praticamente vazia e 957 GiB livres no volume de trabalho.
- Chrome 158 em Linux, servido em localhost. Passaram demo A/B, transporte
  e indicação de passo. A biblioteca encontrou cinco arquivos, incluindo um
  em subpasta. Carregaram WAV PCM16, AIFF PCM24, FLAC, Ogg Vorbis e MP3.
  Recarregar a página e restaurar a sessão recuperou arquivos A/B, BPM e
  padrão. A gravação por download gerou WAV PCM24 estéreo de 1,12 s/48 kHz
  com PCM não nulo. O PAN à esquerda com B mudo deu picos de 3.007.013/30
  unidades PCM após a acomodação inicial do DSP. Verificada a interface
  a 1440 px e a largura sem transbordamento horizontal a 390 px.
- Limites da prévia: 32 MiB/3.000.000 frames por fonte e até 120 s ou
  6.000.000 frames por take. A escuta humana do exemplo A/B foi confirmada no
  Firefox em Linux. No Chrome em Linux, a gravação pela interface abriu o
  seletor nativo e salvou o WAV no destino escolhido. A persistência é local
  ao perfil/origem do navegador. FORM, vozes
  virtuais, edição avançada e o projeto portátil interoperável com o
  aplicativo desktop ficam fora deste primeiro recorte.
- Próximo marco: ensaiar arquivos do repertório do autor e revisar a
  publicação em rota web. Firefox foi validado. Safari fica para etapa
  posterior, conforme orientação do autor.

### Portabilidade desktop ↔ navegador — 6 de dezembro de 2026

- A web abre e exporta o ZIP portátil do Navalha 2. `NavalhaProject.cpp`
  compila o codec portátil e o validador JSON existentes em um módulo WASM
  separado (`190.194` bytes). `project-worker.js` opera fora do áudio e
  encerra após cada leitura ou escrita. O leitor ZIP do core compara os
  tamanhos à sobra do buffer antes de somar os offsets, inclusive em wasm32.
- A tela carrega e edita os cortes do projeto com posição exata, sequenciamento,
  timing, pitch, mix e vozes virtuais. Ao exportar, mantém os dados nativos adicionais e
  preserva byte por byte o WAV embarcado de uma fonte que permaneceu no
  projeto. Arquivos comuns importados na página entram no ZIP como WAV
  float estéreo na taxa do navegador. O navegador também guarda o estado
  importado ao salvar em IndexedDB.
- Em Linux, com Emscripten 4.0.10 e um job por vez, os dois módulos WASM
  compilaram. No Chrome 158, a regressão de biblioteca, formatos, sessão
  local, PAN e gravação PCM24 passou. Um ZIP criado no navegador foi aberto
  pelo leitor nativo `openPortableProject` com as duas fontes. Outro ZIP,
  gerado pelo codec do desktop, foi aberto no Chrome, salvo no IndexedDB,
  restaurado após recarregar e reexportado com o BPM alterado. O leitor
  nativo confirmou BPM, padrão, cortes irregulares, fatias acima de 16,
  semente, pitch e dados de vozes virtuais. A comparação dos dois WAVs
  embutidos confirmou igualdade byte por byte. Evidências locais em
  `.local-build/web-qa/`.
- No Firefox 161 em Linux, passaram a demo A/B, PLAY/STOP, a importação
  direta de WAV, AIFF PCM, FLAC, Ogg Vorbis e MP3 e a abertura do ZIP
  nativo com as fontes e o padrão. O percurso de exportação foi verificado
  no Chrome. Na repetição de 6 de dezembro, Chrome 158 gravou WAV estéreo
  PCM24 não silencioso (1,11 s/48 kHz), confirmou PAN totalmente à esquerda
  com B em mute (picos PCM 3.007.013/10), exportou o ZIP web e concluiu a
  verificação de layout móvel e ausência de exceções JS. Firefox 161 repetiu
  a importação dos cinco formatos e a abertura do ZIP desktop. O autor ouviu
  o exemplo no navegador. Safari fica para etapa posterior, conforme
  orientação do autor.
- O aplicativo JUCE standalone abriu o ZIP exportado pela web com `--abrir`.
  A captura da interface confirmou o estado importado
  (BPM 139, padrão 03/B21, ondas das fontes A/B, timing, pitch e metadados
  nativos); o log mostrou `PROJECT OPENED | Navalha2-Projeto.zip`. A abertura
  gráfica está validada. No Chrome, o usuário concluiu REC/PLAY/STOP e
  **Salvar WAV**; a página informou `WAV gravado no local escolhido`, após o
  diálogo nativo e a gravação do arquivo. O fallback de download já passou.
- A prévia respeita 32 MiB e 3.000.000 frames decodificados por fonte.
  Intercâmbio confirmado no codec C++ do desktop. Dados avançados do desktop
  permanecem no ZIP, com execução na web limitada aos controles da tela.

### Paridade web — vozes virtuais e cortes — 6 de dezembro de 2026

- A web agora edita e executa as duas vozes virtuais do `SessionModel` pelo
  `AudioEngine` compartilhado. Cada voz expõe ativação, fonte A/B, divisão,
  tamanho e 16 passos de padrão, foco, pitch, nível, PAN, ataque e release.
  A sessão IndexedDB inclui esses controles; o ZIP serializa os valores no
  schema nativo `dsp.virtualVoices`.
- A edição de fatias agora oferece divisões uniformes até 64 e limites
  individuais por fatia, implementados com `setSlice` do motor compartilhado.
  Os cortes irregulares permanecem na sessão IndexedDB e no schema nativo.
- No Chrome 158, foram importados valores de voz do ZIP desktop, alterados
  todos os parâmetros da segunda voz, salvos na sessão local, recarregados e
  exportados novamente. O codec C++ reabriu o ZIP e confirmou ativação, fonte,
  divisão, padrão, foco, envelope, nível, PAN e pitch. O teste de render deixou
  a faixa principal em GAP e só a segunda voz ativa; o WAV estéreo PCM24 teve
  pico 594.380, confirmando áudio não silencioso da voz. O teste também alterou
  o segundo corte A de 31–55% para 32–54%, salvou e restaurou a sessão, e
  confirmou a edição no leitor C++ do desktop. Chrome e Firefox abriram os
  controles e parâmetros das vozes e os limites das fatias presentes no ZIP.
- Build WebAssembly Release concluído com Emscripten 4.0.10 em um único job;
  `navalha_core` recompilado após a alteração local do leitor portátil. Os
  fluxos anteriores de cinco formatos, gravação, PAN, fontes e sessão local
  continuaram passando. Nenhum commit ou push foi feito.
- A web e o app ainda não têm paridade completa. FORM, Assisted Performer,
  memória de motivos, rastros de controle, edição blade/micro-slices e
  controles técnicos adicionais de saída ainda não têm interface web. O desenho da página
  também ainda não reproduz a hierarquia e composição do layout Arcade do app.
  O critério de conclusão foi ampliado para paridade funcional e visual; manter
  janela única e adaptar o redimensionamento ao navegador.

### Paridade web — MEMORY e transformação estrutural — 6 de dezembro de 2026

- A web agora expõe proteção MEMORY por passo e os controles Mutation, Erosion
  e Deconstruct de 0 a 100, além de Commit e Restore base. O processamento usa
  `togglePatternMemory` e `applyPatternTransform` do `AudioEngine`; não há uma
  segunda implementação do algoritmo na página. A leitura de volta de padrão
  e memória consulta o `SessionModel` pelo módulo WebAssembly após o bloco de
  áudio. A faixa ORDER também recebeu RANDOM A/B/A+B, INTERLEAVE, forward,
  reverse, ZERO e GAP, conforme as macros de padrão existentes no app JUCE.
- A memória (10 padrões × 8 passos) e o estado de transformação (índice,
  padrão base e três quantidades) são guardados no IndexedDB e no schema nativo
  `gesture.memory` / `gesture.transform` do ZIP portátil. Ao restaurar, a web
  reconstrói o estado do motor a partir da base, reaplica a transformação e
  mantém as células protegidas.
- No Chrome 158, a regressão integral continuou passando. O teste importou um
  ZIP desktop, protegeu o passo 1, aplicou as três quantidades em 100%,
  confirmou a célula preservada, restaurou a base, reaplicou e salvou a sessão.
  Após recarregar, os quatro controles voltaram ativos. O codec C++ reabriu o
  ZIP exportado e confirmou proteção, base, valores 100/100/100 e célula
  preservada. No Firefox 161 passaram importação de formatos, MEMORY,
  transformação compartilhada e Restore.
- Build Emscripten Release concluído em um job. Chrome repetiu formatos,
  gravação PCM24, PAN, vozes, cortes, sessão e ZIP; Firefox repetiu abertura de
  ZIP e os novos controles. A regressão de macros confirmou forward, reverse,
  random B e GAP antes de prosseguir com a gravação. Nenhum commit ou push foi
  feito.
- A paridade segue incompleta: FORM, Assisted Performer, memória de motivos,
  rastros de controle, LEGACY I/O e controles/medidores adicionais de saída
  ainda não têm interface web. Também falta aproximar a organização
  visual do layout Arcade JUCE; esta etapa fica explicitamente dentro do
  escopo de paridade total.

### Paridade web — ORDER e telemetria de saída — 6 de dezembro de 2026

- A faixa ORDER reproduz as macros do app: RANDOM A, RANDOM B, RANDOM A+B,
  INTERLEAVE, forward, reverse, ZERO e GAP. Os comandos alteram a linha atual
  e continuam sendo enviados ao mesmo `AudioEngine`.
- A saída web agora oferece trim de −24 a 0 dB e mute, aplicados por
  `AudioEngine::setOutputTrimDb` / `setOutputMuted`. Em intervalos de 50 ms o
  worklet lê as telemetrias de transporte e de segurança: RMS, picos true peak
  de entrada/saída, redução de ganho, ceiling, modo MASTER SAFE, mute/suspensão,
  trim, PAN, playheads, passo/padrão e amostras não finitas. As preferências de
  trim/mute são locais ao browser e não entram no ZIP musical.
- A suíte Chrome passou as oito macros, trim −6/0 dB, mute/desmute, telemetria,
  teste estéreo de PAN, REC PCM24, cinco formatos, memória/transformação,
  restauração IndexedDB e exportação ZIP. O codec C++ confirmou o ZIP de ida e
  volta; Firefox 161 repetiu MEMORY/transform/restore e os cinco formatos.
- A validação encontrou e corrigiu uma corrida entre os sliders de
  transformação e o inspetor do AudioWorklet. A sequência agora é serializada,
  e a sincronização do render deixa de apagar os valores enquanto o gesto está
  em curso. A cópia estática local foi atualizada; nenhum commit, push ou
  publicação foi feito.
- Meta ativa: completar paridade de funções, controles, localização e layout.
  Permanecem FORM, Assisted Performer, memória de motivos, rastros de controle,
  LEGACY I/O, controles/medidores adicionais e a composição
  visual Arcade JUCE. Estes itens não são apresentados como implementados no
  site público.

### Wave edit web — BLADE, undo e micro-slices — 6 de dezembro de 2026

- A forma de onda aceita BLADE com clique para inserir um limite, UNDO CUT
  para remover o último corte e MICRO ×8 para subdividir a fatia selecionada.
  As mudanças chamam `addBladeCut`, `undoBladeCut` e `appendMicroSlices` do
  `AudioEngine`. BLADE reconstrói limites manuais a partir dos cortes atuais;
  desativa a operação se os cortes exatos tiverem lacunas ou sobreposição que
  o modelo de cuts não consegue representar sem perda.
- A regressão Chrome usou a fonte de exemplo, cortou a 53%, desfez o corte,
  aplicou MICRO ×8 e confirmou a sequência de contagem 8 → 9 → 8 → 15. O teste
  integral de áudio, projeto portátil, padrões, segurança de saída e largura
  móvel passou em seguida. Build Emscripten Release concluído em um job.
- A interface segue em etapa de paridade: estas operações ainda precisam ser
  integradas à organização Arcade e à localização EN/PT/FR/ES. O estado local
  de undo é transitório como no app; os limites finais de fatia são salvos no
  projeto portátil. Sem commit, push ou publicação.

### Layout web — faixa lateral Arcade — 6 de dezembro de 2026

- A página alinha a hierarquia principal do app em janela única: rail de
  navegação estreito à esquerda, área de criação ao centro e rail de transporte,
  biblioteca e saída com 340 px à direita em janelas largas. Abaixo de 900 px,
  inspector e conteúdo fluem sem sobreposição; a 390 px a navegação vira uma
  faixa horizontal. A paleta acompanha as cores de superfície, linha, texto,
  amarelo e aço declaradas em `Main.cpp`.
- A primeira captura de QA após editar HTML/CSS ainda mostrava a cópia web
  exportada antiga. Sincronizei `index.html` e `style.css` para `.local-build/web`,
  repeti a captura e confirmei visualmente os três rails e a distribuição do
  painel. A regressão completa no Chrome passou: fontes, sessão IndexedDB,
  padrões, PCM24, BLADE/UNDO/MICRO, XY MOD, ZIP, vozes, telemetria e verificação
  móvel sem overflow ou exceções JS. O relógio de transporte avançou durante
  PLAY. Firefox 161 repetiu demo, reprodução, STOP, WAV/AIFF/FLAC/Ogg/MP3,
  projeto ZIP, MEMORY e transformação estrutural. A verificação de restauração
  no Chrome passou após
  adaptar a consulta de QA a seletores explícitos de BPM, padrão e primeiro
  passo, já que a ordem do DOM mudou com o novo layout.
- A mudança aproxima a hierarquia, mas não conclui paridade visual: a tela web
  ainda não reproduz as proporções, densidade, controles JUCE, painéis FORM e
  comportamento de redimensionamento do app. A interface segue parcialmente em
  português e inglês. FORM, Assisted Performer, memória de motivos e LEGACY I/O
  permanecem sem interface web; localização EN/PT/FR/ES completa também segue
  pendente. Nenhum build WASM, commit, push ou publicação foi executado nesta
  etapa; os binários existentes foram reutilizados e os arquivos estáticos
  locais foram sincronizados apenas para a validação.

### FORM web — cenas, perfis e bancos portáteis — 6 de dezembro de 2026

- A web agora liga os comandos do `FormDirector` ao mesmo motor C++ e oferece
  edição das cenas, parâmetros de energia/variação/caracterização, transição,
  perfis de banco A/B, captura do banco manual, bloqueio, adicionar/copiar/
  excluir/reordenar, undo/redo e controles arm/hold/next/reset. O estado e os
  bancos nomeados entram no ZIP portátil com os mesmos enums em maiúsculas do
  codec desktop. O worklet drena comandos em lotes para evitar exceder a fila
  do motor ao hidratar cenas e bancos.
- Chrome 158 passou a regressão integrada de FORM: alterar valores e perfis,
  capturar o banco manual de oito fatias, bloquear/desbloquear, criar/copiar/
  mover/desfazer/refazer/excluir cena e avançar/resetar transporte. O codec C++
  desktop reabriu o ZIP e confirmou seis cenas, a cena WEB DEVELOPMENT com os
  parâmetros definidos, transição CROSSFADE, perfis MANUAL/SHORT e banco manual
  com oito fatias. A mesma rodada passou os formatos WAV/AIFF/FLAC/Ogg/MP3,
  BLADE/UNDO/MICRO, XY, reprodução/telemetria, gravação estéreo PCM24/PAN,
  sessão IndexedDB, vozes, ZIP de ida e volta e largura móvel sem exceções JS.
- O app JUCE e o codec C++ confirmam que a cena FORM e os bancos sobrevivem à
  transferência web → ZIP → desktop. Não houve nesta rodada comparação de
  comportamento de cenas durante uma performance musical longa nem de cada
  curva/parâmetro contra uma captura de referência do app. O layout inclui o
  painel FORM, porém segue aproximado: faltam correspondência exata de medidas,
  densidade, controles, tipografia e redimensionamento. Assisted Performer,
  memória de motivos, LEGACY I/O e localização completa continuam pendentes.
- A validação usou o build Emscripten Release existente, pois a correção final
  foi somente no JavaScript de importação/exportação de enums. O arquivo JS
  estático local foi sincronizado. Nenhum build nativo, commit, push ou
  publicação foi feito. Próximo: validar as cenas com áudio no app/host,
  aproximar o painel ao layout Arcade por comparação visual e seguir os
  recursos, cobertura de idiomas e comparação visual ainda pendentes.

### Estado compartilhado, localização inicial e round-trip de cortes — 6 de dezembro de 2026

- `applyRuntimeProject` mantém as chaves e os nomes das cenas FORM ao atualizar
  parâmetros do motor. A hidratação completa envia os comandos do FORM antes
  dos cortes ativos do projeto. Assim, `formReset` não substitui os cortes A/B
  que a sessão acabou de importar: UI, áudio e ZIP preservam o mesmo estado.
- A interface ganhou seletor de idioma persistente EN/PT/FR/ES e o primeiro
  catálogo de traduções para navegação, ações e rótulos principais. A troca foi
  exercitada nos quatro idiomas e PT persistiu após recarregar a sessão. A
  localização ainda é parcial: mensagens de estado, erros e textos específicos
  continuam sem tradução integral. A regressão também alternou quatro idiomas
  numa mensagem de estado dinâmica.
- Chrome passou a bateria: WAV/AIFF/FLAC/Ogg/MP3, edição e reprodução, FORM,
  Assisted Performer/Motif Memory, IndexedDB, gravação estéreo PCM24/PAN, ZIP e
  largura móvel sem exceções. O codec C++ passou `verify-performance`,
  `verify-form`, `browser` e `verify` nos ZIPs de ida e volta, incluindo banco A
  de oito cortes e cortes manuais irregulares do fixture desktop.
- A validação encontrou que a hidratação anterior aplicava `formReset` depois
  dos cortes persistidos, perdendo o estado de fatias do projeto importado. A
  ordem foi corrigida e o round-trip repetido passou. O teste browser agora
  verifica os oito cortes preservados, em vez do banco LONG imposto antes.
  Não houve build WASM, commit, push ou publicação; os arquivos estáticos foram
  sincronizados para `.local-build/web` para o teste.
- LEGACY I/O permanece sem interface; a comparação visual com Arcade JUCE está
  em andamento e a localização cobre somente o primeiro catálogo. Próximos
  passos: fechar textos e mensagens nos quatro idiomas e comparar, painel a
  painel, proporções, densidade, controles e redimensionamento contra capturas
  atuais do app JUCE.
- A captura Chrome em 1800×920 confirmou que as fontes paralelas destoavam da
  disposição A/B empilhada do editor. `#sources` agora usa uma única coluna e a
  altura das ondas acompanha a largura do editor. A suíte Chrome passou após a
  alteração, inclusive largura móvel e ausência de overflow; a aproximação
  visual continua parcial porque cada bloco de fonte ainda reúne controles que
  o JUCE distribui por painéis Arcade separados.

### Localização, regressão integral e ajuste do inspetor — 6 de dezembro de 2026

- Revisei o catálogo de quatro idiomas e corrigi a ordem das colunas em entradas
  que misturavam português e inglês como idioma de origem. `SCENE`, `BAR`,
  `ORDER`, `ADD`, `PATTERN` e estados semelhantes agora trocam para o idioma
  escolhido. Rótulos de estado dinâmico, perfil FORM capturado, cursor, voz,
  medidor de saída e mensagens de erro também passam pelo tradutor. A mudança de
  idioma preserva a mensagem original e reaplica a tradução sem alterar o
  estado musical. O observador de DOM trata somente nós recém-inseridos para
  não percorrer toda a interface nos ciclos de telemetria; preferência local
  indisponível não impede abrir o instrumento. Uma auditoria estática da
  página encontrou também os modos GRID/FREE/JITTER, o efeito Stutter e o rótulo
  Output trim sem cobertura adequada; as quatro traduções foram completadas e
  ganharam asserções por idioma no QA do Chrome.
- A regressão completa no Chrome 158 passou: EN/PT/FR/ES e troca de mensagens
  dinâmicas; BLADE/UNDO/MICRO ×8; XY MOD; reprodução e relógio; leitura WAV,
  AIFF, FLAC, Ogg Vorbis e MP3; edição, captura, trava e transporte FORM;
  Assisted Performer e Motif Memory; persistência IndexedDB; macros ORDER;
  gravação estéreo PCM24; saída com PAN hard-left (amostra direita abaixo de
  40 LSB contra pico esquerdo acima de 3 milhões); vozes virtuais; ZIP web e
  round-trip de fixture desktop; largura móvel de 390 px e zero exceções JS.
  O codec desktop passou `verify`, `verify-form`, `verify-performance` e
  `browser` em quatro arquivos de projeto específicos, confirmando fontes e
  cortes, banco FORM de oito fatias, seed/estado Assisted, snapshot/travas de
  Motif Memory e projeto criado pelo navegador. Firefox 161 passou demo,
  transporte, os cinco formatos, importação ZIP, MEMORY, transformação e
  restauração.
- A inspeção da captura 1440×1000 mostrou que o medidor de saída forçava uma
  barra horizontal no inspetor e os rótulos longos comprimiam os quatro botões
  de transporte. O CSS agora limita os filhos à largura do painel, permite
  quebra do medidor e reduz a escala dos rótulos de transporte. A suíte Chrome
  foi repetida depois dessas alterações; a captura confirmou que o inspetor
  não tem rolagem horizontal e que RESET cabe no botão.
- Os arquivos estáticos em `.local-build/web` foram atualizados para esta
  validação. Não houve recompilação WASM, alteração do projeto JUCE em
  `release-0.2.0`, commit, push ou publicação.
- A porcentagem comunicada é uma estimativa de progresso, não uma métrica
  automatizada. Funcionalmente, o navegador agora cobre a maior parte do fluxo
  musical comum e compartilha o estado portátil com o desktop. A paridade total
  segue aberta: faltam LEGACY I/O `.nvl/.ptn`, correspondência visual painel a
  painel com densidade e medidas do JUCE, revisão completa de todos os textos e
  atributos acessíveis EN/PT/FR/ES, além de ensaios musicais longos e análise
  comparativa de cada controle em DAW. Não apresentar a versão web como réplica
  completa até esses itens serem resolvidos e validados.

### LEGACY I/O web e validação cruzada — 6 de dezembro de 2026

- A edição web agora importa e exporta `.nvl` e `.ptn` pelo mesmo código C++
  `LegacyFormat` usado pelo desktop, exposto ao worker WASM. A seleção aceita
  os dois arquivos juntos ou separadamente. A importação valida todos os
  arquivos antes de alterar o instrumento, aplica cortes e padrões, limpa o
  histórico de BLADE de A e avisa quando a referência de áudio precisa ser
  carregada manualmente. Exportação gera os dois arquivos legados; o `.nvl`
  armazena referência e cortes, não incorpora o áudio. O limite web é 1 MiB por
  arquivo e a validação de `.nvl` aceita de 1 a 128 cortes operacionais.
- O painel LEGACY I/O entrou no inspetor e as ações, estados e erros novos
  receberam traduções EN/PT/FR/ES. A cobertura de localização geral ainda não é
  completa; permanecem textos de interface e atributos acessíveis a revisar.
- A checagem de localização revelou que a frase de ajuda do painel não
  correspondia literalmente à chave do catálogo e ficava no idioma original.
  Ajustei a cópia e acrescentei traduções aos atributos acessíveis de mover
  cena para cima/baixo. Chrome e Firefox agora conferem essa ajuda e esses
  atributos em EN/PT/FR/ES. Também localizei ações de importar/exportar legado,
  o nome da opção de pausa do sequenciador e os nomes das transições e perfis
  FORM; os valores internos dos enums continuam iguais para projetos e motor.
- Chrome passou importação conjunta de fixture `.nvl` + `.ptn`, conferência de
  cortes A e células, exportação, round-trip e atomicidade diante de `.nvl`
  inválido (o estado anterior permanece). Firefox 161 passou importação dos
  dois formatos e conferiu cortes e padrão; a rodada também repetiu demo A/B,
  transporte, WAV/AIFF/FLAC/Ogg/MP3, ZIP desktop, MEMORY, transformação e
  restauração. Ambos os navegadores passaram as novas verificações de idioma
  para ações legadas, opção Pausa, transições/perfis FORM e nomes acessíveis.
- A build Emscripten serial do codec inclui `LegacyFormat`; os stubs WASI sem
  filesystem permitem executar o parser no worker standalone. `node --check`
  passou para `instrument.js`, `project-worker.js` e `localization.js`;
  `git diff --check` passou. Os recursos estáticos distribuídos foram
  comparados com as fontes em `apps/web`, `docs/site/assets` e os arquivos de
  licença/autoria.
- O layout geral ainda não alcança correspondência painel a painel com o Arcade
  JUCE: faltam comparação de capturas lado a lado, proporções, tipografia,
  densidade e comportamento de redimensionamento. A localização total também
  está pendente. Não foi feita validação musical longa nem de todos os controles
  em DAW. Os harnesses locais usados nesta rodada ficam em `.local-build` e não
  são artefatos distribuíveis.
- Não houve alteração de `release-0.2.0`, commit, push ou publicação. Próximo
  passo: inventariar os rótulos e atributos acessíveis restantes, então fazer a
  comparação visual sistemática da interface web com capturas JUCE atuais e
  iterar os painéis com regressão em Chrome e Firefox.

### Hierarquia de edição e adaptação ao monitor JUCE — 6 de dezembro de 2026

- Comparei a ordem do `MainComponent::resized()` com a página: o JUCE mostra
  sequenciador, forma de onda e depois ORDER/gestos/formação. A web agrupava
  ORDER e transformação antes das fontes, deixando a Fonte A mais abaixo.
  Separei esses controles do painel do sequenciador e os coloquei depois das
  fontes A/B, antes de vozes e FORM.
- A captura Chrome em 1092×960 encontrou duas falhas de densidade: o passo 8
  quebrava para outra linha e os controles de timing/jitter se comprimiam na
  faixa lateral. O CSS agora mantém os oito passos numa linha e reserva linhas
  integrais para esses controles. A mesma captura confirma o inspetor à direita,
  as fontes A/B dentro do primeiro viewport e o seletor de timing sem corte.
  Chrome passou essa verificação geométrica e toda a regressão funcional;
  Firefox 161 repetiu o fluxo completo de importação legado, idiomas, áudio,
  transporte e projeto portátil.
- A hierarquia fica mais próxima do JUCE, mas não conclui paridade de layout:
  os controles de corte e mixer ainda permanecem agrupados dentro de cada fonte,
  medidas e tipografia ainda diferem, e a inspeção não teve uma captura JUCE
  atual lado a lado. A edição foi somente HTML/CSS; não houve recompilação WASM,
  commit, push ou publicação. Próximo passo: capturar JUCE e web nas mesmas
  dimensões e alinhar cada painel de edição de fonte com a composição Arcade.

### Ondas A/B unificadas e redimensionáveis — 6 de dezembro de 2026

- Consultei `WaveformComponent` e `MainComponent::resized()` em
  `src/app/Main.cpp`: o JUCE apresenta as duas fontes na mesma área, com
  seleção da fonte ativa e divisor vertical arrastável; os controles de edição
  aparecem depois das duas ondas. A tela web passou a seguir essa ordem, com um
  painel comum, duas ondas empilhadas, identificação A/B e controles de edição
  depois delas.
- Completei o divisor web: arrastar redimensiona a altura relativa das ondas
  dentro de limites legíveis; setas ajustam em passos de 5%, Home e duplo clique
  restauram o centro. O separador anuncia orientação e proporção a tecnologias
  assistivas, e seu rótulo foi traduzido em PT/EN/FR/ES. A fonte ativa também é
  realçada e sincronizada com a seleção do motor.
- A regressão completa Chrome 158 passou: importação/exportação e round-trip
  `.nvl/.ptn`, idiomas, edição BLADE/UNDO/MICRO, transporte, WAV/AIFF/FLAC/Ogg/
  MP3, FORM/Assisted, IndexedDB, macros, saída PAN hard-left, gravação PCM24,
  projeto ZIP, vozes virtuais, largura móvel e zero exceções JavaScript. As
  asserções novas cobriram arrasto real do ponteiro, setas, centralização,
  duplo clique e francês do divisor. Completei também as traduções de
  temporização, jitter e release, com as quatro variantes conferidas em Chrome.
  Firefox 161 repetiu demo, transporte, legado, os cinco formatos,
  projeto ZIP, MEMORY, transformação e restauração. `node --check` e
  `git diff --check` passaram.
- A captura atualizada em `.local-build/web-qa/single-monitor-1092.png` mostra
  a composição unificada e o divisor no viewport de 1092×960. É uma comparação
  geométrica contra a organização do código JUCE, ainda sem captura simultânea
  lado a lado; densidade, tipografia e medidas dos controles não estão em
  paridade total. A auditoria automática também continua encontrando rótulos
  antigos sem tradução; a localização completa permanece pendente.
- A estimativa qualitativa anterior, antes de unificar o editor e mover o
  mixer, era **75%**: o fluxo funcional
  comum está mais avançado que o alinhamento visual e a localização. Não é uma
  métrica automatizada nem critério de release. Permanecem pendentes inventário
  integral de controles/atributos, revisão sistemática de rótulos, capturas JUCE
  e web nas mesmas dimensões e comparação visual painel a painel, além de
  validação musical longa. Não houve recompilação WASM, alteração do checkout
  `release-0.2.0`, commit, push ou publicação. Próximo passo: inventariar as
  lacunas de localização e capturar a interface JUCE atual para uma comparação
  pareada de cada painel.

### Editor da fonte selecionada e mixer lateral A/B — 6 de dezembro de 2026

- A leitura detalhada de `MainComponent::resized()` mostrou que o JUCE mantém
  uma área de edição abaixo das duas ondas e um mixer compartilhado no rail
  direito. A web duplicava todo o painel de recorte sob cada fonte e deixava os
  dois mixers junto às ondas. Agora há um único painel de edição para a fonte
  ativa; clicar na onda B/A troca os controles exibidos. O título do editor
  indica a fonte selecionada. Os mixers A/B ficam juntos no inspetor, com nível,
  pan, largura, mute e solo independentes.
- Preservei a seleção e os valores individuais dos dois canais ao reparentear
  os controles do mixer. Chrome confirma a troca A/B do editor, dois grupos de
  mixer fora das fontes e pan hard-left na saída gravada. A regressão completa
  Chrome 158 passou também importação/exportação de projetos e formatos, áudio,
  gravação, vozes, estado FORM/Assisted, seletor de idioma, layout móvel e zero
  exceções. Firefox 161 passou idioma, demo, legado, os cinco formatos, projeto
  portátil, MEMORY e transformação/restauração.
- A auditoria de textos corrigiu o nome de transição `CUT` em português, o
  medidor de saída inicial e os nomes predefinidos das cenas FORM. A interface
  reapresenta esses nomes conforme PT/EN/FR/ES e mantém no projeto os nomes
  canônicos e personalizados. Chrome confere cenas, rótulos de
  temporização/jitter/release, medidor e transição nos quatro idiomas; Firefox
  também confere as cenas, o medidor e a transição.
  Os itens restantes no relatório automático são principalmente abreviações,
  nomes de produto e termos de áudio (por exemplo, BPM, A/B, Solo e Master);
  ainda falta revisar atributos e textos dinâmicos fora dos fluxos cobertos.
- A captura Chrome em `.local-build/web-qa/single-monitor-1092.png` agora mostra
  uma única edição para Fonte A abaixo das duas ondas. Uma segunda captura,
  `.local-build/web-qa/source-mixer-1092.png`, mostra o mixer A/B no inspetor
  depois de rolar o rail; o QA verifica que o painel pode ser alcançado dentro
  do rail e que ambos os grupos estão disponíveis. Chrome e Firefox conferem
  também a tradução do título do editor e do mixer nos quatro idiomas. Medidas,
  tipografia, densidade geral e comparação lado a lado com captura JUCE ainda
  estão pendentes.
- A estimativa qualitativa atual da paridade geral é **78%**. O fluxo funcional
  comum está mais verificado e a hierarquia de ondas/edição/mixer está mais
  próxima; a paridade visual integral, inventário completo de localização e
  validação musical longa continuam pendentes. Não houve recompilação WASM,
  mudança no checkout `release-0.2.0`, commit, push ou publicação. Próximo passo:
  obter capturas JUCE e web nas mesmas dimensões e alinhar posição, escala e
  densidade painel por painel.

### Ajuste visual após comparação JUCE/web — 6 de dezembro de 2026

- Capturei a interface JUCE atual e a web em 1920×1006. A página web começa
  sem fontes carregadas, enquanto o JUCE de referência estava com as fontes A/B
  preenchidas; usei as imagens para comparar geometria e hierarquia, não o
  desenho das ondas. A faixa de oito passos da web ocupava aproximadamente
  113 px e separava padrão e número numa linha própria; no JUCE, o sequenciador
  ocupa cerca de 44 px. Em telas a partir de 1200 px, reuni título, número e
  oito passos numa só faixa: agora ocupa cerca de 58 px. Em telas menores o
  arranjo anterior é preservado.
- A comparação também detectou que o estilo CSS de altura não prevalecia sobre
  a altura inline definida pelo divisor A/B. Corrigi o cálculo inicial para
  cerca de 76 px por fonte na referência de 1920 px, próximo dos cerca de 74 px
  do JUCE, mantendo o divisor por teclado/ponteiro e permitindo faixas a partir
  de 48 px. O nome da fonte e o seletor de áudio ficam juntos no cabeçalho; os
  nomes “Passo 1–8” permanecem acessíveis sem criar uma linha visual duplicada
  em desktop.
- Após os ajustes, Chrome 158 passou a regressão completa: legado `.nvl/.ptn`,
  EN/PT/FR/ES, edição e transporte, A/B, WAV/AIFF/FLAC/Ogg/MP3, FORM/Assisted,
  ZIP e round-trip, IndexedDB, PAN hard-left na gravação PCM24, vozes virtuais,
  largura móvel e nenhuma exceção JavaScript. Firefox 161 repetiu demo,
  transporte, legado, os cinco formatos, ZIP, MEMORY, transformação e
  restauração. `node --check` e `git diff --check` passaram.
- A comparação ainda mostra diferenças claras: o bloco de edição web tem mais
  linhas e controles mais largos que a barra JUCE; as proporções, rótulos e
  densidade dos painéis abaixo das ondas não coincidem, e a paridade textual
  completa não foi alcançada (a auditoria ainda encontra termos como `Solo` e
  `Master`). Por isso a estimativa qualitativa sobe apenas para **79%**; não é
  uma medição automatizada. Faltam alinhar os painéis de edição e a densidade
  visual restante, revisar integralmente textos e atributos acessíveis e
  realizar validação musical longa. Não houve rebuild WASM, alteração do
  checkout `release-0.2.0`, commit, push ou publicação. Próximo passo: compactar
  e comparar a área de edição abaixo das ondas, mantendo a regressão nos dois
  navegadores.

### Modos de edição de onda alinhados ao JUCE — 6 de dezembro de 2026

- A barra abaixo das ondas agora oferece `SELECT REGION`, `EDIT SLICE`,
  `BLADE`, `WHOLE`, `UNDO` e as divisões 4/8/16/32/64, no mesmo fluxo do JUCE.
  Arrastar em seleção de região apenas marca a faixa; o padrão de cortes só
  muda quando uma divisão é escolhida. Em `EDIT SLICE`, arrastar seleciona os
  limites e `Aplicar fatia` confirma a alteração. `WHOLE` volta a região a
  0–100%; BLADE e UNDO mantêm seus estados por fonte. Os campos e ações
  detalhados da web continuam acessíveis em `ADVANCED CUT CONTROLS`.
- A seleção, o título da fonte ativa e os nomes dos novos controles estão
  localizados em EN/PT/FR/ES. Em telas a partir de 1200 px, os títulos A/B
  sobrepõem o topo de cada onda, o divisor fica numa faixa compacta e a barra
  de edição ocupa uma linha. Capturas JUCE/web em 1920×1006 mostram as ondas
  começando praticamente na mesma altura (aprox. 234 px no JUCE e 232 px na
  web), com aproximadamente 74/76 px de altura; a barra fica a cerca de 11 px
  de diferença vertical. O visual das ondas difere porque a referência JUCE
  tinha áudio carregado e a captura web estava vazia.
- Chrome 158 validou seleção por arrasto sem divisão automática, preset de
  divisão, restauração integral, edição de limites seguida de SET, BLADE, UNDO,
  MICRO e textos de edição em quatro idiomas; a suíte completa de formatos,
  projeto, gravação, pan e layout móvel também passou. Firefox 161 validou os
  rótulos EN/PT/FR/ES e repetiu demo, transporte, legado, WAV/AIFF/FLAC/Ogg/MP3,
  ZIP, MEMORY, transformação e restauração. `node --check`, comparação das
  cópias estáticas e `git diff --check` passaram.
- A estimativa qualitativa atual é **81%**. Os gestos e a barra de preparação
  estão bem mais próximos, mas ainda divergem o cabeçalho completo, a densidade
  e organização dos painéis de performance/vozes/formação e vários textos
  restantes. A auditoria ainda lista termos como `Solo` e `Master`. Não houve
  rebuild WASM, alteração do checkout `release-0.2.0`, commit, push ou
  publicação. Próximo passo: comparar e alinhar o cabeçalho superior e os
  painéis de performance/vozes/formação, preservando o comportamento móvel.

### Composição inferior em duas colunas no desktop largo — 6 de dezembro de 2026

- Organizei a área inferior em duas colunas a partir de 1200 px, seguindo a
  composição do JUCE: ORDER/MEMORY, XY MOD e FORM à esquerda;
  ASSISTED/MOTIF à direita; vozes virtuais abaixo do traço. Abaixo desse
  breakpoint, a ordem empilhada continua igual. As 16 etapas das vozes ficam
  numa única linha no desktop, com nomes preservados para leitores de tela.
- A captura final em 1920×1006 confirma a composição lado a lado: ORDER/MEMORY
  e XY MOD ocupam a coluna esquerda; ASSISTED/MOTIF, a direita; o inspetor A/B
  permanece no rail. FORM e vozes continuam abaixo da dobra, confirmando que a
  densidade vertical ainda precisa ser reduzida. Chrome 158 passou a regressão
  completa, incluindo import/export legado, modos de edição, formatos de áudio,
  transporte, gravação e pan; Firefox 161 repetiu idiomas, demo, seleção da
  fonte/editor compartilhado, legado, formatos, ZIP e restauração. O teste de
  largura 1092 px também passou sem
  regressão de layout móvel/tablet. `node --check`, cópias estáticas e
  `git diff --check` passaram.
- A estimativa qualitativa atual é **83%**. A composição principal agora segue
  a divisão visual de duas colunas, mas a densidade vertical ainda deixa as
  vozes abaixo do primeiro viewport web, o cabeçalho superior difere e vários
  rótulos/atributos e estados ainda requerem inventário completo. Não houve
  rebuild WASM, alteração do checkout `release-0.2.0`, commit, push ou
  publicação. Próximo passo: compactar as seções de Assisted/Motif e FORM/XY
  para aproximar a densidade vertical do painel JUCE e então revisar o
  cabeçalho superior e a localização residual.

### Fluxo inferior e breakpoints aproximados ao JUCE — 7 de dezembro de 2026

- Reorganizei o desktop largo para refletir o fluxo do JUCE: ORDER/MEMORY,
  faixa principal de FORM, XY MOD e edição detalhada de FORM na coluna
  esquerda; ASSISTED/MOTIF e as duas vozes na direita. A preparação A/B
  continua acima. A partir de 1600 px a grade de duas colunas é usada; em
  1440 px a web conserva os módulos em uma coluna, evitando os rótulos cortados
  que apareciam quando a grade era ativada a partir de 1200 px.
- Compactei ORDER/MEMORY, o seletor e o campo de motivo, e alinhei controles de
  FORM numa faixa. Captura A/B permanece acionável na linha de edição, com
  nomes completos nos atributos acessíveis. Cada voz mostra seus controles
  principais; “Detalhe e padrão da voz” abre o bloco avançado, com uma voz
  expandida por vez. A primeira voz inicia aberta. O resumo é localizado em
  EN/PT/FR/ES.
- Capturas web em 1440×1000 e 1920×1006 confirmam, respectivamente, o fluxo em
  coluna única sem cortes horizontais e a composição em duas colunas alinhada à
  referência JUCE. A captura de 1920×1006 termina antes do fim dos parâmetros
  detalhados de FORM; portanto, ainda há uma diferença vertical nesse modo.
  Ambas as capturas usam fontes vazias e verificam a geometria, não a forma de
  onda com áudio carregado.
- Chrome 158 passou a regressão completa após o ajuste de 1600 px: edição de
  onda e fatia, arquivos .nvl/.ptn, EN/PT/FR/ES, formatos WAV/AIFF/FLAC/Ogg/MP3,
  projeto ZIP, transporte, FORM, Assisted/Motif, gravação estéreo PCM24,
  pan hard-left, vozes virtuais, 1440/1092/390 px e nenhuma exceção JavaScript.
  Firefox 161.0.1 passou idiomas, demo e reprodução, seleção A/B, legado, os
  cinco formatos, ZIP, MEMORY, transformação e restauração. O roteiro abre e
  encerra seu servidor local automaticamente. node --check, cópias estáticas
  e git diff --check passaram.
- A estimativa qualitativa atual é **87%**. A hierarquia inferior e a
  responsividade de monitor único/duplo estão mais próximas, mas o cabeçalho
  superior ainda difere, os parâmetros finais de FORM passam da dobra em
  1920×1006 e a auditoria de textos ainda encontra rótulos como “Solo” e
  “Master”. Falta concluir a localização textual/acessível e comparar a
  geometria com fontes carregadas. Não houve rebuild WASM, alteração do
  checkout release-0.2.0, commit, push ou publicação. Próximo passo: trazer a
  última linha de parâmetros de FORM para o primeiro viewport e alinhar o
  cabeçalho e a localização residual sem remover controles.

### FORM integral no primeiro viewport largo — 7 de dezembro de 2026

- No desktop a partir de 1600 px, reduzi espaçamentos de topo, altura das
  ondas e altura do traço XY sem ocultar controles. Os 12 parâmetros de FORM
  agora ficam inteiros na primeira tela de 1920×1006. O roteiro Chrome passou
  a verificar essa condição por limites reais dos elementos, além de salvar
  uma captura de layout.
- A captura `layout-1920-20261207-form-fit.png`, em
  `.local-build/web-qa/`, contém as formas A/B carregadas e mostra geometria
  que pode ser comparada à referência JUCE. As fontes são fixtures sintéticas
  do QA; a forma de onda ainda precisa ser comparada com um mesmo arquivo real
  aberto simultaneamente no JUCE e no navegador. A composição geral e o
  cabeçalho seguem diferentes da referência.
- Chrome 158 passou a regressão funcional e visual completa: edição e corte,
  legado, quatro idiomas, WAV/AIFF/FLAC/Ogg/MP3, ZIP e IndexedDB, FORM,
  Assisted/Motif, gravação estéreo PCM24, pan, vozes virtuais, viewports
  1920/1440/1092/390 px e ausência de exceções. Firefox 161.0.1 passou idiomas,
  reprodução, seleção A/B, legado, os cinco formatos, ZIP, MEMORY,
  transformação e restauração. No Firefox, ajustei o roteiro para aguardar a
  atualização do título do editor compartilhado, evitando uma asserção que
  corria antes da atualização da interface. `git diff --check` e a comparação
  entre o CSS-fonte e o CSS servido passaram.
- A estimativa qualitativa atual é **89%**: a última linha de FORM passou a
  caber e a comparação das ondas passou a usar fontes carregadas. Permanecem a
  diferença do cabeçalho e da composição completa, a comparação JUCE/web com o
  mesmo áudio real e a auditoria de textos/acessibilidade que distinga termos
  musicais convencionais (como `Solo` e `Master`) de strings sem tradução.
  Não houve rebuild WASM, alteração do checkout `release-0.2.0`, commit, push
  ou publicação. Próximo passo: alinhar a hierarquia do cabeçalho e comparar
  ondas A/B com um mesmo arquivo real carregado nos dois aplicativos.

### Atalhos de workspace no cabeçalho — 7 de dezembro de 2026

- Reproduzi na faixa superior os cinco atalhos JUCE: EDIT/PREPARE,
  COMPOSE/FORM, PLAY/PERFORM, MIX/VOICES e TAKES/MASTER. Cada atalho leva ao
  painel relacionado; pressionar o selecionado novamente limpa o estado e
  volta ao topo, como `configureWorkspace()` no JUCE. Todos os painéis
  permanecem disponíveis. O status foi integrado à faixa do logo e das ações
  de projeto; em 1920 px, o logo e as ações agora seguem a ordem visual da
  referência. A localização dos cinco rótulos foi adicionada em EN/PT/FR/ES.
- A captura atualizada de 1920×1006 mostra a faixa superior, cabeçalho e
  parâmetros de FORM no primeiro viewport; as formas A/B estão carregadas com
  fixtures de QA. Chrome 158 validou seleção/repetição dos atalhos, navegação
  até FORM, rótulos nos quatro idiomas, os 12 campos de FORM no viewport,
  regressão funcional e larguras 1920/1440/1092/390 px. Firefox 161.0.1
  confirmou os rótulos localizados e a regressão de idiomas, A/B, legado,
  formatos, ZIP e restauração. `node --check`, cópias estáticas e `git diff
  --check` também passaram.
- A estimativa qualitativa atual é **90%**. O cabeçalho e sua navegação se
  aproximam da hierarquia JUCE e todos os campos detalhados de FORM ficam
  visíveis no desktop largo. Restam diferenças de densidade e composição dos
  painéis, validar as ondas usando o mesmo arquivo real nos dois aplicativos,
  concluir a auditoria de textos/acessibilidade e cobrir elementos JUCE sem
  equivalente web, como janelas destacadas e dual monitor. Não houve rebuild
  WASM, alteração do checkout `release-0.2.0`, commit, push ou publicação.
  Próximo passo: comparar as ondas A/B com um mesmo áudio real e fechar a
  matriz de paridade das funções e rótulos JUCE/web.

### Rótulos FORM e mixer alinhados à localização JUCE — 7 de dezembro de 2026

- O título `FORM` agora usa FORMA/FORM/FORME/FORMA, e o controle de saída usa
  MASTER CRIATIVO/MASTER CREATIVE/MASTER CRÉATIF/MASTER CREATIVO, conforme
  `refreshLocalizedInterface()` do JUCE. Os rótulos de mixer usam os mesmos
  textos e capitalização JUCE para PAN, MUTE/SILENCIAR/COUPER e SOLO. O pan
  virtual também aparece como PAN.
- Chrome 158 e Firefox 161.0.1 verificaram os rótulos FORM, MASTER CREATIVE e
  mixer em EN/PT/FR/ES. Chrome repetiu a regressão funcional e geométrica
  completa: os atalhos superiores, os 12 campos FORM em 1920×1006, formatos,
  edição, projetos, gravação, pan e largura móvel passaram. Firefox confirmou
  alternância de idioma, demo, A/B, legado, os cinco formatos, ZIP e
  restauração. Não houve alteração de motor ou rebuild WASM.
- A estimativa qualitativa atual é **91%**. Os rótulos principais de navegação,
  FORM e mixer seguem a referência JUCE. Ainda falta completar a auditoria de
  todas as strings e nomes acessíveis, verificar ondas com o mesmo áudio real,
  alinhar os painéis de performance em detalhe e avaliar recursos JUCE sem
  correspondente web, como janelas destacadas e dual monitor. Não houve
  alteração do checkout `release-0.2.0`, commit, push ou publicação. Próximo
  passo: inventariar recursos restantes e comparar a mesma mídia A/B em ambas
  as versões.

### Ordem do cabeçalho aproximada à janela JUCE — 7 de dezembro de 2026

- Organizei a faixa do navegador na sequência visual da referência: navegação
  de workspace, marca, ações de projeto e status. Em desktop largo, as ações
  começam imediatamente depois da marca e o status ocupa a área direita. A
  sequência de ações prioriza abrir/salvar/exportar projetos antes de carregar
  o exemplo. A adaptação móvel continua sem overflow.
- A captura atualizada em `.local-build/web-qa/layout-1920-20261207-form-fit.png`
  confirma a hierarquia no viewport 1920×1006, fontes A/B carregadas e os 12
  parâmetros FORM visíveis. Chrome 158 passou a regressão funcional e
  geométrica completa; Firefox 161.0.1 passou a regressão de idiomas, A/B,
  legado, formatos e projeto. `node --check`, comparação das cópias estáticas
  e `git diff --check` passaram.
- A estimativa qualitativa atual é **92%**. A hierarquia do cabeçalho está
  mais próxima; seguem pendentes a comparação JUCE/web com o mesmo áudio real,
  a auditoria integral de textos e nomes acessíveis, diferenças de densidade
  nos painéis de performance e os recursos JUCE de janelas destacadas/dual
  monitor. Nenhuma recompilação WASM, alteração do checkout `release-0.2.0`,
  commit, push ou publicação foi feita. Próximo passo: fechar a matriz de
  recursos e rótulos faltantes e testar o mesmo áudio nas duas versões.

### Projeto portátil com áudio real restaurado no JUCE — 7 de dezembro de 2026

- Carreguei `ANTITOTEM_2026-11-17_21-03-14.wav` (60,221 s, estéreo, PCM24,
  44,1 kHz) nas fontes A e B do navegador, confirmei as duas formas de onda e
  exportei `Navalha2-Projeto.zip` (46.255.603 bytes). Abri esse ZIP no
  standalone Release com `--abrir` e caminho absoluto. O log JUCE registrou
  `PROJECT OPENED`; as duas ondas reapareceram com 01:00.221 e o motor marcou
  `AUDIO ENGINE READY`. Isso valida a transferência do áudio e do estado
  portátil web → JUCE para este projeto real.
- As capturas de referência são
  `.local-build/web-qa/real-audio-web-1920.png` e
  `.local-build/web-qa/real-audio-juce-1920.png`. A janela JUCE abriu em inglês
  com o modo DUAL MONITOR, enquanto a web estava em português e uma única
  página. A disposição geral das ondas e do editor é reconhecível, mas a
  densidade e a composição dos controles abaixo das ondas diferem bastante.
  Como o JUCE estava em Dual Monitor, essa captura é evidência da restauração,
  mas não é uma referência equivalente para medir o layout de janela única.
  Também não prova audição/saída acústica do mesmo WAV.
- A estimativa qualitativa geral passa a **93%**: a restauração do mesmo WAV
  A/B em ambas as versões agora foi observada; a comparação também delimitou
  com evidência a diferença visual restante. Faltam fechar a matriz de
  funcionalidades e rótulos/localização, aproximar a composição dos painéis
  de performance e comparar o layout com uma referência JUCE de janela única.
  Recursos JUCE de janelas separadas/dual monitor ficam fora do alvo web,
  conforme a decisão de manter o navegador como monitor único. Não houve
  rebuild WASM, alteração de
  `release-0.2.0`, commit, push ou publicação. Próximo passo: inventariar
  controles/strings restantes e priorizar as diferenças visuais concretas.
- Após a comparação, a regressão Chrome 158 foi repetida e passou: atalhos,
  ciclo EN/PT/FR/ES, importação/exportação C++ `.nvl`/`.ptn`, edição de onda,
  XY, formatos Ogg/AIFF/FLAC/MP3/WAV, FORM, Assisted/Motif, gravação estéreo
  PCM24, pan hard-left, vozes, projetos portáteis, restauração IndexedDB e
  geometrias desktop/móvel; zero exceções JavaScript. O log do teste listou
  nomes de marca, abreviações musicais e rótulos intencionalmente idênticos
  entre idiomas; essa listagem não representa falhas de tradução. O teste não
  afirma saída acústica do WAV real no JUCE.

### Metadados web acompanham o idioma selecionado — 7 de dezembro de 2026

- A seleção EN/PT/FR/ES agora atualiza também `<html lang>`, o título da aba e
  a descrição do documento; antes, título e descrição permaneciam em português
  após trocar a interface. Registrei a cobertura e seu limite no README local.
- Acrescentei asserções de título, descrição e `lang` à regressão Chrome. As
  quatro variantes passaram; a mesma execução repetiu a regressão funcional e
  visual, incluindo áudio/formats, projetos, gravação PCM24, pan, vozes, FORM,
  Assisted/Motif, os 12 controles FORM no viewport 1920×1006, largura móvel e
  zero exceções JavaScript. `node --check` também passou.
- Firefox 161.0.1 também passou as asserções adicionais de metadados nos quatro
  idiomas, além da regressão que cobre rótulos acessíveis/LEGACY I/O, reprodução,
  formatos WAV/AIFF/FLAC/Ogg/MP3, importação `.nvl/.ptn`, ZIP, MEMORY,
  transformação compartilhada e restauração. O teste requer
  `node --experimental-websocket` nesta instalação Node 20; a execução no
  sandbox sem acesso ao loopback parou antes de iniciar e foi repetida com a
  permissão local necessária.
- A paridade segue estimada em **93%**: metadados estão cobertos, mas a
  localização completa de textos e nomes acessíveis e a composição visual dos
  painéis ainda não foram fechadas. Não houve rebuild WASM, alteração do
  checkout `release-0.2.0`, commit, push ou publicação. Próximo passo: concluir
  a referência visual JUCE em monitor único e alinhar medidas e hierarquia dos
  painéis sem introduzir uma segunda janela na web.

### Tutorial e informações do app disponíveis na janela web — 7 de dezembro de 2026

- Acrescentei o tutorial JUCE de dez capítulos e o painel Sobre como diálogos
  dentro da janela única do navegador. Os capítulos oferecem sumário navegável,
  anterior/próximo e limites corretos no primeiro/último; o conteúdo, título e
  botões acompanham EN/PT/FR/ES. O painel Sobre informa versão WebAssembly
  0.2.2, referência Pure Data v0.28.1, autoria e licença do código web.
- Chrome 158 e Firefox 161.0.1 passaram abertura/fechamento dos diálogos,
  navegação para o capítulo 10, alternância de idioma enquanto o diálogo está
  aberto e textos de versão/licença. As regressões também repetiram controles,
  áudio, formatos, projeto/restauração e layout; `node --check` passou. Não foi
  necessário recompilar WASM: a alteração foi HTML/CSS/JavaScript. Os arquivos
  estáticos locais foram sincronizados para `.local-build/web`.
- Na largura móvel de 390×844, Chrome confirmou que os dois diálogos permanecem
  dentro do viewport e que o sumário do tutorial muda para uma coluna. O teste
  final passou também a checagem de exceções JavaScript.
- A estimativa qualitativa geral passa a **94%**. O recurso LEARN por foco ou
  ponteiro ainda falta; a composição visual precisa de alinhamento adicional.
  A captura JUCE existente permanece em DUAL MONITOR: a tentativa autorizada
  de alternar a janela não confirmou estado de monitor único, portanto a
  geometria não foi comparada como equivalente. A versão web segue em janela
  única, conforme a decisão do projeto. Sem alteração de `release-0.2.0`,
  commit, push ou publicação. Próximo passo: obter a referência JUCE de janela
  única e alinhar a hierarquia/medidas dos painéis, depois implementar LEARN.

### Ajuda contextual LEARN na janela web — 7 de dezembro de 2026

- Implementei o modo LEARN na janela única do navegador. O botão alterna e
  persiste a preferência; ponteiro e foco de teclado explicam o controle no
  painel do inspetor, que atualiza junto com EN/PT/FR/ES. A ajuda cobre os
  controles web correspondentes às entradas de `src/app/UiHelp.h`; o build
  gera `learn-data.js` dessa fonte canônica para evitar uma cópia manual de
  títulos e descrições. A descrição do próprio LEARN é adaptada ao nome do
  painel web. Recursos próprios do desktop, como dual monitor e
  janelas destacadas, continuam fora do alvo web.
- Corrigi o pacote web para copiar `tutorials.js` (antes ausente da lista do
  build) e removi a duplicação de STOP observada durante a inspeção, mantendo
  exatamente um controle e o handler ativo.
- As regressões Chrome 158 e Firefox 161.0.1 passaram: LEARN abre/fecha,
  responde ao ponteiro e foco,
  muda a descrição com o idioma e grava a preferência; também repetiu o fluxo
  completo de áudio, projeto/ZIP, formatos, gravação, pan, FORM, Assisted/Motif,
  layout desktop/móvel e terminou sem exceções JavaScript. Firefox também
  repetiu o ciclo EN/PT/FR/ES e os formatos. Os testes confirmaram um único
  STOP. `node --check`, geração das 49 entradas e `git diff --check` passaram.
- A estimativa qualitativa atual é **96%**. O recurso de ajuda e seu fluxo de
  localização foram implementados e cobertos nos dois navegadores. Permanece,
  sobretudo, a comparação visual objetiva com uma referência JUCE em monitor
  único e o alinhamento das densidades dos painéis. O JUCE estava em dual
  monitor na última captura, por isso ainda não há medida visual equivalente.
  Não houve rebuild WASM, alteração de `release-0.2.0`,
  commit, push ou publicação. Próximo passo: obter a captura JUCE de monitor
  único para fechar diferenças visuais mensuráveis.

### Activity Log alinhado ao inspetor JUCE — 8 de dezembro de 2026

- A faixa lateral web agora mantém as quatro mensagens mais recentes, com
  COPY e CLEAR; limpar apaga apenas o histórico visível, e a próxima mensagem
  volta a iniciar a lista. A tradução do histórico acompanha EN/PT/FR/ES. O
  Activity Log aparece depois da biblioteca e antes de LEARN, acompanhando a
  ordem do inspetor JUCE. LEARN segue abaixo do histórico.
- Corrigi o mapeamento do texto de controle em LEARN para Activity Log e mantive
  as descrições específicas de BPM e PAN. A regressão Chrome 158 verificou
  estado inicial localizado, alternância do idioma, cópia, mensagem de cópia,
  limpeza e persistência do estado vazio; Firefox 161.0.1 verificou o mesmo
  ciclo de cópia/limpeza e repetiu LEARN. As regressões completas dos dois
  navegadores passaram em áudio, cinco formatos, reprodução, transporte,
  projeto/ZIP, pan, FORM, Assisted/Motif e geometrias móveis/desktop; Chrome
  terminou sem exceções JavaScript. O teste gerou capturas web atualizadas em
  `.local-build/web-qa/single-monitor.png` e nas variantes de viewport.
- A escala desktop agora usa 12 px para texto-base, headings compactos, labels
  de 11,5 px e botões herdados de 12 px a partir de 901 px; controles móveis
  mantêm as regras anteriores. Esses tamanhos aproximam a `ArcadeLookAndFeel`
  (botões 11–15 px, labels padrão 12 px, combos 11 px). Chrome 158 e Firefox
  161.0.1 repetiram a regressão depois da alteração. A captura 1920×1006 mostra
  os 12 campos FORM na primeira viewport, e a largura 1092 continua sem
  clipping horizontal.
- Auditoria da referência: `real-audio-juce-1920.png` e os demais screenshots
  JUCE disponíveis mostram DUAL MONITOR ativo. `single-monitor.png` e
  `single-monitor-1092.png` são capturas do navegador, não do JUCE. O código
  `NavigationContainer::resized()` escolhe o ramo de layout não-dual quando
  `dualMonitorRequested` é falso; esse ramo ainda não tem captura JUCE
  equivalente. Portanto a diferença visual não está fechada, mesmo com a
  composição web em 1920×1006 aproximando a distribuição dos painéis do ramo
  largo JUCE.
- A estimativa qualitativa segue em **97%**. A escala tipográfica foi ajustada,
  mas falta a comparação final com uma captura JUCE de monitor único; a
  localização integral ainda tem textos acessíveis e mensagens por revisar.
  Não foi aberta uma instância JUCE nesta etapa, nem houve rebuild WASM,
  alteração de `release-0.2.0`, commit, push ou publicação. Próximo passo:
  fechar a auditoria de textos/nome acessíveis e obter uma referência visual
  JUCE em monitor único para identificar qualquer diferença estrutural restante.

### Auditoria de localização e nomes acessíveis — 8 de dezembro de 2026

- Diferenciei os nomes acessíveis dos dois menus de navegação: `Workspace
  modes`/`Modos de trabalho` e `Instrument sections`/`Seções do instrumento`,
  com equivalentes em francês e espanhol. Os oito botões da memória de motivos
  agora anunciam a função e o número do slot; os rótulos visuais continuam
  numerados de 1 a 8.
- A checagem Chrome percorreu EN/PT/FR/ES e verificou os dois nomes de
  navegação, o nome localizado do primeiro slot, nomes para todos os botões e
  associação de rótulo ou nome acessível para todos os campos. A varredura de
  strings identificou itens invariantes compartilhados (BPM, PAN, SOLO, nomes
  de produto/recursos, notação A/B e valores musicais); tutorial e LEARN são
  traduzidos pelos próprios catálogos, portanto não dependem da tradução de
  frases compostas do DOM. As regressões funcionais completas passaram no
  Chrome 158 e Firefox 161.0.1, incluindo áudio, WAV/AIFF/FLAC/Ogg/MP3,
  gravação, ZIP, FORM, Assisted/Motif, LEARN e Activity Log.
- Como a mudança foi apenas HTML e JavaScript, não recompilou WebAssembly. A
  cópia estática local foi sincronizada em `.local-build/web`. Não abri o app
  JUCE, não alterei `release-0.2.0`, e não houve commit, push ou publicação.
- A estimativa qualitativa permanece em **97%**: a auditoria localizada e a
  verificação automatizada de nomes acessíveis foram concluídas, mas a
  comparação visual objetiva ainda depende de uma captura JUCE em monitor
  único. Próximo passo: obter essa referência e comparar as geometrias e a
  hierarquia dos painéis, mantendo o app fechado até haver uma janela de
  captura autorizada pelo usuário.

### Layout web alinhado ao fluxo JUCE single monitor — 8 de dezembro de 2026

- A leitura de `NavigationContainer::resized()` e `MainComponent::resized()`
  confirmou que o app standalone, com `dualMonitorRequested == false`, mantém
  um conteúdo de pelo menos 1480×1366 e usa uma única coluna de trabalho: fontes,
  fatias, ORDER, memória/transformação, FORM, XY, Assisted Performer, motivos
  e vozes. A composição web anterior em duas colunas colocava Assisted ao lado
  de ORDER, refletindo o ramo dual monitor apesar de o alvo web usar uma janela.
- Em `apps/web/style.css`, o breakpoint desktop de 1600 px agora dispõe o
  conteúdo em coluna única e na ordem nativa de monitor único, incluindo FORM
  avançado depois do painel XY. A régua lateral foi alinhada aos quatro módulos
  do ramo JUCE single monitor: TOP / TRANSPORT, PREPARE / WAVEFORM,
  PERFORM / CREATE e VIRTUAL VOICES. Os atalhos de biblioteca e mixer continuam
  disponíveis como painéis do inspetor.
- Os nomes da régua foram adicionados à tradução EN/PT/FR/ES. A checagem
  automatizada capturou uma entrada ausente em `englishFirst`; corrigi o
  catálogo, e a regressão Chrome confirmou os quatro rótulos por idioma. Chrome
  158 e Firefox 161.0.1 passaram novamente na regressão completa, incluindo os
  fluxos de áudio, cinco formatos, reprodução, ZIP, gravação, FORM, Assisted,
  memória, LEARN e Activity Log. A captura web 1920×1006 foi atualizada; naquela
  revisão anterior à exposição dos controles de Heritage e seed, o teste
  confirmava os 12 parâmetros FORM na primeira viewport. A nova composição
  aumenta a altura do conteúdo e essa afirmação foi substituída pela validação
  de acesso via rolagem, registrada abaixo.
- Esta alteração foi CSS/HTML/JavaScript; os arquivos estáticos foram
  sincronizados para `.local-build/web`, sem rebuild WASM. A captura JUCE
  disponível continua em DUAL MONITOR, portanto a comparação confirma a ordem
  pelo código nativo, mas não igualdade de pixels ou proporções no single
  monitor. Nenhuma janela do instrumento foi aberta, e `release-0.2.0`, commit,
  push e publicação permanecem intactos.
- A estimativa qualitativa permanece em **97%** até a comparação visual nativa
  direta. Próximo passo: obter uma captura JUCE single monitor e medir alturas,
  larguras, densidade dos controles e pontos de quebra contra a captura web.

### Controles de timing e Heritage e acesso ao FORM — 8 de dezembro de 2026

- Completei a superfície de controle web correspondente ao estado do motor:
  seed hexadecimal de timing com aplicação explícita; blend HERITAGE com
  liga/desliga; zero de pitch e audição da fatia selecionada. Os controles
  atualizam o mesmo estado de timing/pitch usado pelo sequenciador. O ciclo
  Chrome também aplica e restaura seed e blend na sessão. Não alterei a engine
  C++ nesta etapa.
- Reexecutei a regressão Chrome 158, que exercita esses controles, mensagens e
  labels. Acrescentei os mesmos casos de execução ao harness Firefox; a primeira
  rodada encontrou uma expectativa incompatível com o formato de retorno do
  WebDriver BiDi, corrigi o harness, e Firefox 161.0.1 passou seed, blend,
  toggle, zero e audição com o exemplo A/B carregado. A regressão completa
  Firefox terminou com áudio/play/stop, seleção A/B, importação NVL/PTN,
  decodificação WAV/AIFF/FLAC/Ogg/MP3, ZIP, memória e transformação aprovados.
  Chrome também concluiu sua regressão completa: áudio/PCM24, cinco formatos,
  projetos/ZIP, FORM, Assisted/Motif, gravação, layout desktop rolável, mobile,
  diálogos e zero exceções JavaScript.
- O layout desktop recente deixa os 12 parâmetros FORM abaixo da primeira
  viewport em 1920×1006. O teste Chrome confirma que o documento rola e que o
  último controle FORM pode ser trazido à viewport; não declara que todos
  aparecem simultaneamente. O README foi corrigido para refletir esse
  comportamento. Os controles seed/Heritage aumentam a altura do painel de
  sequenciamento e ainda precisam de comparação de proporções com a referência
  JUCE single monitor.
- `node --check` passou para `instrument.js` e `localization.js`; `git diff
  --check` também passou. Comparei os quatro arquivos de entrada HTML/CSS/JS
  com `.local-build/web` e os bundles estavam sincronizados. O teste usa o
  bundle estático local existente; não foi necessário reconstruir WebAssembly.
  Não abri o app JUCE, não usei Xephyr,
  não alterei `release-0.2.0`, nem fiz commit, push ou publicação.
- A estimativa geral segue em **97%**: a superfície funcional ganhou cobertura
  nos dois navegadores, mas a paridade visual integral permanece sem uma
  captura nativa em monitor único e comparação objetiva de geometria. Próximo
  passo: fazer essa comparação autorizada, revisar densidade/pontos de quebra,
  e continuar a auditoria de textos da interface JUCE/web.

### Hierarquia do sequenciador desktop comparada ao JUCE — 8 de dezembro de 2026

- Localizei a referência de interface em
  `docs/site/assets/navalha2-juce-interface.jpg` (1920×1006). Ela documenta o
  modo DUAL MONITOR, não o single-monitor, mas permite conferir a hierarquia e
  as proporções da faixa superior. A captura JUCE de QA
  `.local-build/web-qa/real-audio-juce-1920.png` confirma a mesma organização.
- A leitura de `MainComponent::resized()` confirma que o single-monitor usa
  três faixas após o cabeçalho: controles BPM/RATE/PATTERN/TIMING/PITCH,
  jitter/seed e oito passos. A captura web tinha uma faixa extra de título e
  número antes dos controles. Reorganizei o HTML: PATTERN agora acompanha BPM
  e divisão na faixa principal, e o título visual duplicado fica oculto em
  desktop enquanto o `h2` continua associado semanticamente ao painel.
- O teste Chrome ganhou uma asserção de geometria e idioma para a ordem do
  sequenciador. Chrome 158 passou a regressão completa, incluindo o novo
  critério, controles seed/Heritage, todos os campos FORM alcançáveis, cinco
  formatos, sessão/ZIP, gravação PCM24, Assisted/Motif, mobile e ausência de
  exceções JavaScript. Firefox 161.0.1 também passou a regressão completa e os
  controles seed/Heritage. A captura atual do navegador está em
  `.local-build/web-qa/layout-1920-20261208-sequencer.png`.
- A regra de composição single-monitor passou de 1600 para 1480 px, a largura
  mínima de conteúdo definida em `NavigationContainer::resized()`. No limite,
  o teste verifica ausência de overflow horizontal, controles do sequenciador
  sem clipping e a ordem padrão → fontes → ORDER → FORM → XY → detalhes de FORM
  → Assisted. Ajustei também o cabeçalho de 1480–1599 px para manter logo e
  ações numa faixa compacta e status abaixo; a regressão confirma que o idioma
  cabe junto às ações sem quebra ou clipping. A captura de referência local é
  `.local-build/web-qa/layout-1480-20261208-single-monitor.png`.
- O bundle estático foi sincronizado com `apps/web`; `node --check` e
  `git diff --check` passaram. O README registra a faixa compacta e a rolagem
  real do FORM. Não fiz rebuild WASM nem abri o app.
- A comparação confirma a ordem, elimina a linha excedente e cobre o menor
  viewport desktop do JUCE, mas ainda não comprova igualdade visual total: a
  referência disponível é DUAL MONITOR, enquanto o alvo web segue a composição
  single-monitor. A estimativa geral passa a **98%**: a ordem e o limite desktop
  mínimo agora têm evidência visual/geométrica, mas falta referência JUCE
  single-monitor para medir alturas, larguras e densidade por painel. Não houve alteração de
  `release-0.2.0`, commit, push ou publicação.

### Localização do sequenciador após reorganização — 8 de dezembro de 2026

- Estendi as regressões Chrome e Firefox para verificar o rótulo PATTERN e o
  título semântico associado ao painel em EN/PT/FR/ES. Os quatro idiomas
  passaram: a forma do rótulo acompanha a caixa alta do controle; o heading
  conserva a capitalização natural e continua acessível quando seu desenho é
  ocultado no desktop.
- Chrome 158 concluiu a regressão completa, incluindo o breakpoint de 1480 px,
  a ordem dos módulos, áudio, gravação, sessão/ZIP, cinco formatos, FORM,
  Assisted/Motif, mobile e zero exceções JavaScript. Firefox 161.0.1 concluiu a
  regressão completa com locale, ajuda, controles seed/Heritage, áudio, formatos,
  importação legada e ZIP. O catálogo não precisou de nova tradução; esta rodada
  ampliou sua cobertura de teste.
- Os arquivos estáticos continuam sincronizados com `apps/web`; as mudanças
  desta rodada foram apenas nos harnesses locais e neste plano. A estimativa
  permanece em **98%**. Falta a comparação visual com uma captura JUCE em
  monitor único; a única referência nativa encontrada no projeto mostra o
  modo dual.

### Referência JUCE compartilhada no Ardour e viewport hospedado — 8 de dezembro de 2026

- Revisei a captura compartilhada pelo usuário nesta conversa (3288×1080). Ela
  mostra o VST3 JUCE aberto dentro do Ardour, não o standalone; portanto é
  evidência útil da interface hospedada, mas não substitui uma captura
  single-monitor do app.
- A faixa do sequenciador JUCE não usa o heading visual “Padrão” separado: o
  rótulo PATTERN identifica o seletor. Ocultei o heading duplicado em toda a
  faixa desktop (≥901 px), preservando `aria-labelledby` e o nome localizado.
  A 1092 px a regressão verifica que PATTERN continua visível e que o heading
  semântico continua presente; a captura web correspondente foi atualizada em
  `.local-build/web-qa/single-monitor-1092.png`.
- Chrome 158 passou a regressão completa com a asserção de 1092 px; Firefox
  161.0.1 passou a regressão completa após a mesma mudança CSS. `node --check`
  e `git diff --check` passaram. O bundle servido foi sincronizado; não houve
  rebuild WebAssembly nem abertura da interface JUCE nesta sessão.
- A estimativa permanece em **98%**. A captura hospedada confirma a hierarquia
  de controles, mas difere do standalone single-monitor; ainda falta a
  referência visual nativa apropriada para fechar densidade e proporções.

### Densidade compacta de ORDER e memória — 8 de dezembro de 2026

- Ajustei a composição desktop entre 901 e 1479 px para manter ORDER e os
  controles de memória numa linha cada, sem corte horizontal. O harness em
  1092 px agora inspeciona colunas e linhas computadas, além de comparar a
  largura rolável com a largura disponível.
- Chrome 158 passou novamente a regressão completa: a geometria de ORDER e
  memória em 1092 px, o single-monitor mínimo em 1480 px, os quatro idiomas,
  formatos de áudio, reprodução/gravação, FORM, Assisted/Motif, sessão/ZIP,
  importação legada, mobile e ausência de exceções JavaScript.
- Firefox 161.0.1 passou a regressão funcional após o ajuste, incluindo os
  quatro idiomas, ajuda, seed/Heritage, reprodução, importação legada, os cinco
  formatos e sessão/ZIP. A verificação geométrica específica em 1092 px é do
  harness Chrome; não foi executada pelo harness Firefox nesta rodada.
- A estimativa fica em **98%**. O teste confirma a organização do navegador
  nesses dois tamanhos, mas não permite concluir a paridade visual final sem
  uma captura do standalone JUCE em monitor único. Sem rebuild WASM, alteração
  de `release-0.2.0`, commit, push ou publicação.

### Comparação do sequenciador hospedado em 1092 px — 8 de dezembro de 2026

- Usei a captura compartilhada do VST3 aberto no Ardour (janela do plugin
  1092×898) como referência limitada ao editor hospedado. A captura anterior
  do navegador mostrava Pitch/Heritage quebrando em uma faixa adicional; no
  JUCE os nove controles principais estão alinhados numa faixa, seguidos por
  jitter/seed/aplicar e pelos passos.
- Em `apps/web/style.css`, o intervalo 1060–1199 px agora organiza os nove
  controles em nove colunas, preserva jitter/seed/aplicar em três colunas e
  reduz o tamanho mínimo dos controles para caber sem overflow. O breakpoint
  não altera a disposição móvel nem a composição single-monitor a partir de
  1480 px. O README registra esse comportamento e distingue explicitamente a
  referência VST3 hospedada da comparação pendente do standalone.
- Ampliei o harness Chrome com verificações da quantidade de colunas/linhas e
  da largura rolável em 1092 px. Chrome 158 passou a regressão completa após o
  ajuste; Firefox 161.0.1 passou a regressão funcional de idiomas, ajuda,
  áudio, formatos, importação legada e sessão/ZIP. A verificação geométrica do
  novo breakpoint foi executada pelo Chrome, não pelo harness Firefox. A nova
  captura web está em `.local-build/web-qa/single-monitor-1092.png`.
- A estimativa permanece em **98%**. Esta rodada removeu uma linha excedente
  no sequenciador hospedado, mas não prova proporções gerais nem igualdade com
  o standalone JUCE em monitor único. A captura nativa apropriada ainda está
  ausente. Sem rebuild WASM, commit, push, publicação ou alteração de
  `release-0.2.0`.

### Localização dos créditos e licença na janela Sobre — 8 de dezembro de 2026

- A revisão de textos dinâmicos encontrou dois trechos que ficavam em inglês
  após trocar o idioma: a descrição do crédito de atualização e a frase de
  escopo da licença. `webAbout` agora fornece os dois textos em EN/PT/FR/ES;
  o nome de Navalha 2, os créditos/autores e o identificador
  `GPL-3.0-or-later` permanecem intactos.
- Os harnesses Chrome e Firefox agora abrem Sobre e verificam a descrição da
  licença nos quatro idiomas e a troca enquanto o diálogo permanece aberto.
  Chrome 158 passou a regressão completa e Firefox 161.0.1 passou a regressão
  funcional completa após a mudança.
- `apps/web/instrument.js` e `apps/web/tutorials.js` foram sincronizados para
  `.local-build/web`. A estimativa geral segue em **98%**: a localização do
  conteúdo Sobre foi fechada, enquanto a comparação visual do standalone JUCE
  em monitor único continua sem captura nativa. Sem rebuild WASM, mudança em
  `release-0.2.0`, commit, push ou publicação.

### Auditoria do escopo de paridade JUCE — 8 de dezembro de 2026

- A leitura dos módulos nativos `TakeTimelineComponent` e
  `MasteringComponent` revelou uma lacuna de escopo que a estimativa de 98%
  não cobria. No web, `TAKES / MASTER` aponta para a exportação do take atual
  em WAV; o JUCE oferece catálogo/linha do tempo, metadados e revisão de takes,
  escrita explícita de tags RIFF com backup, receitas, envio para master e
  edição de álbum. A seção JUCE MASTER contém análise de áudio, comparação A/B,
  cadeia TRACK MASTER, normalização relativa e render de álbum/projeto.
- `apps/web/build.sh` já inclui `AlbumProject` e `MasteringAlbum` para codecs,
  mas não compila `MasteringProcessor.cpp` nem `MasteringAnalysis.cpp`; o
  `NavalhaProject.cpp` não expõe render ou análise de masterização. O controle
  web `MASTER CRIATIVO` é nível de saída do instrumento e não substitui essa
  cadeia. Portanto a paridade funcional total permanece incompleta.
- Retiro a estimativa agregada de **98%** para o objetivo de paridade total:
  ela descrevia a cobertura dos controles já portados e a geometria desktop
  testada, mas usava um denominador incompleto. O novo ponto de retomada é
  implementar primeiro a análise/render TRACK MASTER com os mesmos fontes C++
  num worker offline com limites explícitos; depois portar o catálogo/revisão
  de takes e o fluxo ALBUM MASTER, com testes de áudio e round-trip antes de
  recalcular uma porcentagem global.
- O preflight registrou 13 GiB de memória disponível, 70 MiB de 2 GiB de swap
  em uso e 952 GiB livres no volume do projeto. Esta rodada não iniciou build
  WASM nem alterou o app nativo; `release-0.2.0` e alterações preexistentes em
  `src/core/AudioEngine.cpp` e `src/core/PortableArchive.cpp` foram preservadas.

### Ponte TRACK MASTER e validação no navegador — 8 de dezembro de 2026

- Criei `apps/web/NavalhaMaster.cpp` como ponte WebAssembly para
  `MasteringAnalysis` e `MasteringProcessor` do JUCE, e
  `apps/web/master-worker.js` para análise e render offline fora da thread da
  interface. O build Emscripten inclui o novo módulo com um job, memória inicial
  de 64 MiB e máximo de 256 MiB. A ponte limita cada operação a 120 segundos e
  3.000.000 frames; rejeita parâmetros inválidos e amostras não finitas.
- A área TRACK MASTER agora aceita fontes mono/estéreo decodificadas pelo
  navegador, expõe os dez controles da cadeia nativa, apresenta métricas da
  fonte e do resultado e gera WAV estéreo PCM24 na taxa decodificada. LUFS e
  headroom são estimativas internas; isso não implementa certificação BS.1770,
  comparação A/B nem o fluxo ALBUM MASTER.
- Corrigi o mapeamento de locale das novas strings EN/PT/FR/ES e ajustei os
  testes de log que presumiam uma única mensagem antes da inclusão de análise e
  render. Chrome 158 passou o fluxo de carga/análise/render, cabeçalho e tamanho
  WAV, todas as verificações de nomes acessíveis e a regressão funcional e
  geométrica completa. Firefox 161.0.1 passou o fluxo TRACK MASTER, as
  verificações de idioma e a regressão de áudio, formatos, projetos/ZIP e
  interface.
- A estimativa global atualizada é **aproximadamente 67%**, como medida de
  acompanhamento e não certificação: o núcleo de instrumento, sessões, edição e
  idiomas está coberto, e TRACK MASTER avançou; catálogo/revisão/metadata de
  takes, tag RIFF com backup, receitas, comparação A/B de master, ALBUM MASTER
  e a captura comparativa do standalone JUCE em monitor único continuam por
  implementar ou validar.
- Atualizei este plano e `apps/web/README.md` para descrever o que a interface
  web já executa e seus limites. O build e os arquivos estáticos permanecem na
  cópia isolada; não houve commit, push, publicação nem alteração em
  `release-0.2.0` ou nas alterações locais de `src/core/AudioEngine.cpp` e
  `src/core/PortableArchive.cpp`.
- Próxima retomada: comparar o painel TRACK MASTER com `MasteringComponent`,
  portar catálogo/revisão e operações de takes, depois implementar ALBUM
  MASTER. A comparação visual global requer abrir o standalone JUCE em janela
  única e registrar a referência nativa equivalente à captura web.

### TAKE TIMELINE no navegador — 8 de dezembro de 2026

- A nova seção TAKE TIMELINE arquiva gravações WAV concluídas no IndexedDB e
  importa WAVs de uma pasta. O catálogo lista arquivo, data, duração, formato,
  estado de revisão e nota; permite editar metadados (título, artista,
  projeto/álbum, ano e comentário), estado, avaliação, etiquetas e notas de
  revisão. Também permite baixar o WAV, reutilizá-lo como SOURCE A/B, enviá-lo
  ao TRACK MASTER e exportar a receita JSON capturada antes de REC. REC PRESET
  aplica esses metadados a takes futuros. A sessão musical e a mídia do
  catálogo são armazenadas separadamente.
- O IndexedDB passou da versão 1 para 2 preservando o object store `sessions`
  existente e acrescentando `takes`. O catálogo respeita 512 itens, 32 MiB
  para WAVs importados, até 6.000.000 frames e 36 MiB para gravações geradas.
  A leitura valida assinatura RIFF/WAVE, tamanho dos chunks, canais, taxa,
  formato, alinhamento e tamanho dos dados antes de aceitar o take.
- Chrome 158 passou a regressão completa: uma gravação de teste entrou no
  catálogo com receita exportável; a importação WAV, gravação e persistência de
  review, REC PRESET, reutilização A, envio ao TRACK MASTER e recarga da página
  foram verificadas. A suíte também confirmou labels/estados em EN/PT/FR/ES,
  layout desktop/móvel e ausência de exceções JavaScript. Firefox 161.0.1
  passou localização, importação, edição de review, reutilização B, envio ao
  TRACK MASTER e persistência depois de recarregar.
- A estimativa de acompanhamento passa de **67% para aproximadamente 74%**;
  ela mantém o denominador ampliado pela auditoria JUCE. A revisão RIFF com
  backup, ALBUM MASTER e a comparação visual com o standalone ainda faltam.
  Essa atualização substitui o 67% registrado na seção anterior; a antiga
  estimativa de 98% já havia sido retirada por usar escopo incompleto.
- Atualizei `apps/web/README.md` e o tutorial nos quatro idiomas. Os arquivos
  estáticos em `.local-build/web` acompanham `apps/web`; o módulo WASM existente
  foi reutilizado, pois esta fatia alterou interface e lógica JS, sem C++.
  Permanecem preservadas as alterações locais de `src/core/AudioEngine.cpp` e
  `src/core/PortableArchive.cpp` e a branch `release-0.2.0`; sem commit, push,
  publicação ou Xephyr.
- Próxima retomada: completar a cadeia de take WAV com escrita RIFF explícita
  e cópia de segurança, depois o editor/projeto ALBUM MASTER e renderização; em
  paralelo, obter a captura do standalone JUCE em janela única para concluir a
  comparação visual.

### Escrita RIFF do TAKE TIMELINE no navegador — 8 de dezembro de 2026

- A web agora chama `rewriteWavInfoMetadata` e `writeWavInfoListChunk` do core
  C++ do JUCE por meio do worker WebAssembly. A ação grava `INAM`, `IART`,
  `IPRD`, `ICRD` e `ICMT`, remove a lista INFO anterior antes de escrever a
  atualizada e preserva os chunks de áudio. O worker limita a entrada a 36 MiB,
  cada campo de metadados a 16 KiB e a operação a 120 segundos; a saída também
  é validada quanto a canais, taxa, formato e número de frames.
- O WAV etiquetado é baixado sem sobrescrever o arquivo importado da pasta. A
  primeira versão do áudio permanece num backup do IndexedDB por take, com ação
  separada para baixá-la. Reescritas posteriores atualizam as tags, mas retêm o
  backup original e não acumulam cópias grandes. O limite é de um backup por
  take; o arquivo continua sujeito à quota de armazenamento do navegador.
- `apps/web/build.sh` compilou sequencialmente os três módulos WASM com um job,
  incluindo o reescritor e o escritor WAV do core; depois os arquivos estáticos
  foram sincronizados para `.local-build/web`. Preflight: 12 GiB disponíveis,
  135 MiB de swap em uso e 952 GiB livres no volume do projeto. Sem erro de
  compilação.
- Chrome 158 passou a regressão completa e validou o round-trip das cinco tags,
  igualdade dos bytes do chunk `data`, backup idêntico byte a byte ao WAV
  original, retenção de apenas um backup depois de uma segunda escrita,
  download explícito do backup e persistência após recarga. Também passaram a
  suíte de formatos WAV/AIFF/FLAC/OGG/MP3, áudio, sessão, layout e ausência de
  exceções JavaScript. Firefox 161.0.1 passou a regressão completa, incluindo
  escrita RIFF, disponibilidade e persistência do backup e labels dos dois
  botões em EN/PT/FR/ES. A comparação byte a byte do backup foi executada no
  Chrome.
- A primeira execução Chrome revelou que o harness deixava o diretório de
  download apontado para um subdiretório criado num teste anterior; o harness
  agora usa pasta RIFF própria. O teste também foi corrigido para baixar o
  backup pelo botão explícito, refletindo o fluxo implementado. Não era falha
  do rewrite.
- A estimativa de acompanhamento de paridade total permanece em **cerca de
  74%**: a escala é aproximada e ainda inclui o grande fluxo ALBUM MASTER e a
  comparação visual direta com o standalone JUCE. Este incremento fecha a
  escrita RIFF/backup anteriormente pendente, mas não permite atribuir peso
  percentual rigoroso sem uma matriz de paridade ponderada.
- Atualizei `apps/web/README.md` para refletir o recurso e seus limites. O app
  estático isolado recebeu o `instrument.js` atualizado. As alterações locais
  preexistentes em `src/core/AudioEngine.cpp` e `src/core/PortableArchive.cpp`
  permanecem preservadas. Sem commit, push, publicação, Xephyr ou alteração em
  `release-0.2.0`.
- Próxima retomada: mapear `MasteringAlbum` e `TakeTimelineComponent` para
  implementar projeto/render ALBUM MASTER no worker, com limites de duração e
  memória e round-trip de projeto; em paralelo, capturar o standalone JUCE em
  janela única para fechar a comparação visual. A pesquisa de console de
  performance permanece tarefa futura e não faz parte da página web.

### ALBUM PROJECT no navegador e round-trip portátil — 8 de dezembro de 2026

- A web agora oferece o editor ALBUM PROJECT para adicionar, reordenar e
  remover takes, editar título/artista/notas e trim, intervalo e fades de cada
  faixa, importar/exportar JSON `navalha-album-project` v1, comparar níveis
  relativos com estimativas LUFS internas e renderizar WAVs PCM24 em um ZIP.
  O projeto persiste no IndexedDB e integra o snapshot da sessão e o projeto
  portátil. Os limites de entrada/saída e a ressalva de que intervalos/fades
  permanecem como metadados — sem aplicação ao render de arquivos separados —
  estão descritos no README do app.
- Corrigi uma perda de estado: a sincronização do snapshot do motor antes de
  exportar aplicava controles de runtime que não incluem o editor de álbum e
  zerava o projeto em memória. `applyRuntimeProject` agora preserva o estado
  web do álbum ao atualizar os campos do motor. O pacote portátil resultante
  contém `hasAlbumProject` e `albumProject` novamente.
- Chrome 158 passou a regressão completa, incluindo edição, JSON, análise
  relativa, render/ZIP PCM24, exportar e reabrir projeto portátil com título e
  faixa do álbum restaurados, persistência após recarga, formatos WAV/AIFF/
  FLAC/OGG/MP3 e verificações de idioma, layout e exceções. Firefox 161.0.1
  passou a regressão completa e verificou labels EN/PT/FR/ES e persistência de
  título, faixa e gap depois de recarregar. O round-trip de álbum dentro do ZIP
  portátil foi verificado no Chrome; não foi acrescentada essa mesma asserção
  específica ao harness Firefox.
- A primeira repetição Chrome ainda falhou porque serviu o `instrument.js`
  estático anterior ao patch. Após sincronizar o arquivo fonte corrigido para
  `.local-build/web`, a regressão completa passou e o `project.navalha` do ZIP
  incluiu o álbum. `git diff --check` e `node --check` passaram.
- Não recalculo a porcentagem agregada nesta etapa: não há matriz ponderada de
  paridade que permita medir com rigor o novo escopo de edição/render de álbum.
  A auditoria anterior continua válida ao apontar diferenças ainda abertas,
  em especial prévia A/B no TRACK MASTER e comparação visual direta com o
  standalone JUCE em monitor único. A implementação web de ALBUM PROJECT não
  equivale ao painel inteiro JUCE MASTER.
- Atualizei este plano. A aplicação estática local recebeu `instrument.js`; não
  foi necessário recompilar WASM porque a correção é JavaScript. As alterações
  preexistentes em `src/core/AudioEngine.cpp` e `src/core/PortableArchive.cpp`
  seguem preservadas. Sem commit, push, publicação, Xephyr ou alteração em
  `NAVALHA2_JUCE/release-0.2.0`.
- Próxima retomada: mapear a prévia A/B e demais funções ainda exclusivas do
  `MasteringComponent`, construir uma matriz verificável de paridade, e obter
  uma captura do standalone JUCE em janela única para comparação visual direta.

### Prévia A/B do TRACK MASTER e localização — 8 de dezembro de 2026

- A área web TRACK MASTER agora oferece PREPARE A/B, PLAY ORIGINAL, PLAY
  MASTER, MATCH LOUDNESS e STOP A/B. PREPARE reutiliza o render offline da
  cadeia C++ em worker, mantendo SOURCE e MASTER com o mesmo sample rate,
  frames e alinhamento. A audição usa Web Audio a partir do início de cada
  buffer e ganho-base de 70%, como o fluxo JUCE; ao iniciar, envia STOP ao
  motor de performance, sem RESET. REC bloqueia a operação.
- MATCH LOUDNESS usa as métricas LUFS estimadas do render, preserva a regra de
  apenas atenuar o lado mais alto e mostra o ganho aplicado. Qualquer ajuste de
  parâmetro para e invalida o MASTER preparado; a interface exige PREPARE A/B
  novamente. Um novo arquivo também limpa a preparação anterior.
- Chrome 158 e Firefox 161.0.1 passaram a suíte funcional completa. Os dois
  verificaram preparar e tocar ORIGINAL/MASTER, STOP A/B, matching sem ganho
  positivo e invalidação após ajuste de parâmetro. A suíte também verificou
  nomes e textos EN/PT/FR/ES. Chrome cobriu adicionalmente render PCM24,
  round-trip portátil do álbum, catálogo/tags RIFF, formatos, áudio, interface
  móvel/desktop e ausência de exceções. Firefox verificou persistência do
  ALBUM PROJECT após recarga, formatos, áudio, idiomas e projeto portátil; o
  round-trip específico do álbum dentro do ZIP continua coberto só no Chrome.
- Ampliei o capítulo 9 do tutorial nos quatro idiomas e atualizei o README da
  aplicação. `.local-build/web` foi sincronizado com `apps/web`. Não houve
  rebuild WebAssembly: esta etapa altera interface, audição e lógica JS que usa
  o render WASM já compilado.
- A validação foi de controle e reprodução automatizada em navegadores headless
  com saída de áudio silenciada; não é aprovação auditiva humana, teste de
  interface de áudio física, desconexão/reconexão nem medição externa BS.1770.
  A comparação de layout contra captura do standalone JUCE ainda não foi
  realizada nesta etapa. Não recalculo os ~74% históricos sem matriz ponderada;
  o valor é apenas a estimativa antiga e não incorpora um denominador
  auditável.
- `git diff --check` e `node --check` passaram; `release-0.2.0`, as alterações
  locais em `src/core/AudioEngine.cpp` e `src/core/PortableArchive.cpp` e a
  branch `navalha2-web` foram preservadas. Sem commit, push, publicação,
  Xephyr ou escrita no checkout de release.
- Próxima retomada: auditar receitas e outros controles MASTER exclusivos do
  JUCE, verificar o comportamento auditivo com saída real quando disponível e
  fazer a captura/comparação visual direta do standalone em janela única. Uma
  matriz feature-a-feature com pesos deve preceder qualquer nova estimativa
  percentual.

### Receitas MASTER compartilhadas JUCE/Web — 8 de dezembro de 2026

- Acrescentei LOAD RECIPE e SAVE RECIPE ao TRACK MASTER web, no formato
  `navalha-master-recipe` v1 usado pelo JUCE. A exportação inclui os dez
  parâmetros, origem, data e a declaração de estimativa interna. A importação
  verifica formato, versão, tipo, finitude e faixa permitida de todos os dez
  campos antes de alterar qualquer controle; arquivos acima de 1 MiB são
  recusados. O arquivo seletor tem nome acessível localizado.
- Chrome 158 validou exportação JSON, os dez campos, importação com alteração
  de parâmetros e rejeição atômica de largura fora da faixa. Firefox 161.0.1
  validou importação e a mesma rejeição sem alteração parcial. Os dois
  verificaram labels EN/PT/FR/ES e rodaram a regressão completa, incluindo A/B;
  o teste de exportação/download do JSON foi realizado no Chrome.
- Ampliei o capítulo 9 do tutorial e o README da aplicação para documentar o
  intercâmbio. Sincronizei HTML, JavaScript, CSS, localização e tutorial para
  `.local-build/web`; sem rebuild WASM, pois o formato é validado no cliente e
  não alterou os módulos C++.
- `node --check` e `git diff --check` passaram. O último percentual publicado
  no histórico continua sendo ~74%, estimativa antiga sem matriz ponderada;
  não o apresento como medida atual. Persistem diferenças do ALBUM MASTER
  completo, validação auditiva em saída real e comparação visual direta com o
  standalone. `release-0.2.0`, alterações preexistentes em
  `src/core/AudioEngine.cpp` e `src/core/PortableArchive.cpp` e a branch
  `navalha2-web` foram preservadas. Sem commit, push, publicação ou Xephyr.
- Próxima retomada: confrontar o fluxo restante do painel JUCE MASTER com a
  web — em especial manifesto/render ALBUM MASTER — e obter a captura nativa em
  janela única; depois construir matriz ponderada antes de recalcular
  paridade agregada.

### Manifesto e render ALBUM MASTER JUCE/Web — 8 de dezembro de 2026

- A web agora importa o formato `navalha-album-master` v1 do JUCE. Valida a
  cadeia de dez parâmetros, os limites de faixa, caminhos relativos seguros,
  metadados e o teto de 99 faixas. Campos opcionais seguem os defaults do
  decoder nativo. A fonte é resolvida no TAKE TIMELINE pelo nome do WAV e,
  quando disponível, pelo ID exato do take; nomes repetidos sem ID inequívoco
  continuam sem resolução. É necessário importar os WAVs no catálogo local
  deste navegador antes de renderizar.
- RENDER MANIFEST aplica a cadeia do manifesto e o trim individual com o
  `MasteringProcessor` compilado em WebAssembly, processa uma faixa por vez e
  cria WAVs estéreo PCM24 etiquetados, além de incluir o manifesto v1 no ZIP.
  O limite é 4 MiB por manifesto, 256 MiB agregados de entrada, 128 MiB de
  saída, 32 MiB/3.000.000 frames por fonte e dez minutos para o lote. Intervalo
  e fade permanecem no manifesto, como no render JUCE de faixas individuais;
  não são aplicados ao arquivo separado. Fontes não são alteradas. A resolução
  é por WAV já importado, não por diretório externo relinkável.
- Chrome 158 passou a regressão completa e validou o manifesto JUCE v1,
  resolução da fonte, render PCM24/tagged, ZIP e round-trip dos campos do
  manifesto. Firefox 161.0.1 passou a regressão completa e validou importação,
  resolução e render. Os dois harnesses verificaram os controles, a descrição
  e o nome acessível do manifesto nos idiomas EN/PT/FR/ES. Uma primeira rodada
  identificou uma asserção antiga que apontava para o parágrafo de ajuda do
  álbum; o seletor foi atualizado para conferir cada texto separadamente e as
  suítes completas passaram depois disso.
- Uma repetição posterior da suíte Chrome, feita para reforçar a asserção de
  tags no WAV renderizado, parou antes do fluxo de álbum numa asserção antiga
  de status após editar uma fatia. A suíte Chrome completa anterior já havia
  validado o manifesto; inspecionei o WAV do ZIP dessa execução e confirmei os
  chunks RIFF `INFO` e as tags de título, artista e álbum. Firefox concluiu a
  suíte completa após a inclusão do fluxo de manifesto.
- Atualizei README e capítulo 9 do tutorial nos quatro idiomas, acrescentei a
  lista do manifesto ao layout e sincronizei HTML, JS, CSS, localização e
  tutorial com `.local-build/web`. `node --check`, `git diff --check` e a
  comparação dos arquivos fonte/estáticos passaram. Não houve rebuild do WASM,
  pois esta etapa altera somente interface e lógica JS que chama o worker C++
  já compilado.
- O fluxo ALBUM MASTER de manifesto está coberto nos dois navegadores; isso não
  fecha a paridade total. A comparação visual direta com o standalone JUCE em
  janela única ainda precisa de captura e auditoria, além das validações
  auditivas/hardware já identificadas. Sem percentual agregado novo: continua
  faltando uma matriz ponderada. A branch `navalha2-web`, as alterações locais
  preexistentes em `src/core/AudioEngine.cpp` e `src/core/PortableArchive.cpp`
  e o checkout `release-0.2.0` permanecem preservados. Sem commit, push,
  publicação ou Xephyr.
- Corrijo a leitura visual anterior: em `real-audio-juce-1920.png` o botão
  DUAL MONITOR está ativo; `real-audio-web-1920.png` é uma captura web de
  janela única. Portanto, a diferença de densidade/rolagem inferida entre
  aquelas imagens não é uma comparação válida do mesmo layout. A captura web
  atual `layout-1480-20261208-single-monitor.png` cobre o breakpoint mínimo de
  janela única, e o CSS reproduz a sequência de painéis single-monitor do
  `MainComponent::resized`; ainda falta uma captura JUCE equivalente no mesmo
  tamanho, idioma e estado de conteúdo. Abri e capturei o standalone Release
  no desktop real em 1920×1006: o detector de monitores ativou DUAL MONITOR por
  padrão. Guardei a evidência local em
  `.local-build/web-qa/juce-dual-monitor-active-20261209.png`; ela confirma a
  versão e estado reais do app, mas não é a referência de janela única. O
  screenshot VST3 compartilhado no histórico é de outra superfície
  (Ardour/VST3), portanto não substitui essa referência. Próximo passo: iniciar
  com preferência temporária `dualMonitorEnabled=false` (config isolada) e
  capturar o standalone no mesmo viewport, idioma e estado da web.
- Próxima retomada: capturar o standalone em monitor único e
  comparar hierarquia, dimensões, espaçamentos, tipografia, cores e estados
  contra a web; transformar cada diferença observada numa correção e teste
  geométrico localizado. Depois rever a matriz de paridade funcional antes de
  qualquer estimativa agregada.

### Captura JUCE single-monitor e revisão visual inicial — 9 de dezembro de 2026

- Capturei o standalone Release com configuração JUCE isolada e
  `dualMonitorEnabled=false`, sem tocar nas preferências do usuário. A evidência
  está em `.local-build/web-qa/juce-single-monitor-20261209.png` (1920×1006).
  A janela única mostra os painéis de preparação, edição, performance e o
  inspetor lateral esperados.
- A comparação inicial com
  `.local-build/web-qa/layout-1920-20261208-sequencer.png` confirma a presença
  da navegação, cabeçalho, controles de transporte, fontes A/B, edição e
  inspetor na web. Porém, não é uma comparação visual controlada: a captura web
  está em português, com exemplo/áudio e outro estado de controles; a captura
  JUCE está em inglês, com fontes vazias e janela nativa. Também há diferença
  perceptível de densidade e agrupamento dos controles. Não inferir paridade
  geométrica nem ajustar CSS com base nesses estados distintos.
- A estimativa de acompanhamento permanece em cerca de **80%**, sem aumento
  por esta captura. A funcionalidade e os idiomas têm cobertura ampla em
  regressões anteriores, mas não existe matriz ponderada que justifique
  precisão decimal; a paridade visual integral segue em aberto. Próximo passo:
  produzir a captura web a 1920×1006 em inglês, com o mesmo estado vazio e
  comparar limites, alturas, larguras e ordem dos grupos antes de corrigir
  layout. Sem commit, push, publicação, Xephyr ou alteração em
  `release-0.2.0`.

### Alinhamento desktop JUCE/Web e regressão — 9 de dezembro de 2026

- Produzi a captura web controlada em inglês, com fontes vazias e viewport
  1920×1006, em
  `.local-build/web-qa/web-single-monitor-en-1920x1006-20261209.png`, para
  comparar com `juce-single-monitor-20261209.png`. O perfil Chrome é isolado;
  as preferências do usuário não foram tocadas.
- A comparação mostrou que o logo web criava uma caixa 21 px mais alta que a
  arte visível e que a área A/B não tinha a faixa de estado presente no JUCE.
  No breakpoint desktop largo, ajustei o recuo superior e o recorte do logo.
  A faixa A/B agora exibe o estado do motor, REC FORMAT PCM24 e o medidor de
  saída já alimentado pela telemetria do motor; o medidor saiu do painel de
  saída para manter seu único ponto acessível/dinâmico. A faixa foi inserida
  depois das fontes na árvore DOM para preservar a seleção A/B e os seletores
  usados pelo editor.
- Reorganizei XY MOD com seus controles acima do canvas, na sequência do JUCE.
  A navegação web passa a começar em y=4, o container A/B em y≈246, o bloco de
  ordem em y≈540, o XY MOD em y≈743 e a forma avançada em y≈916. A coluna do
  inspetor começa em x=1557 e mede 340 px, coincidente com a largura do rail
  contextual nativo nesta resolução. Esta medição é do navegador; diferenças
  remanescentes de alinhamento do título/botões do cabeçalho, controles nativos
  deslizantes versus campos web e densidade ainda precisam de auditoria visual.
- Verifiquei por captura que `AUDIO ENGINE READY`, `REC FORMAT` e o nome
  acessível do status são traduzidos corretamente em PT/EN/FR/ES. A suíte
  Chrome completa passou após corrigir a inserção do status-strip, incluindo
  edição de onda, XY, reprodução, WAV/AIFF/FLAC/OGG/MP3, sessão portátil,
  TAKE TIMELINE, TRACK MASTER, ALBUM PROJECT e ALBUM MASTER, rolagem desktop,
  mínimo de 1480 px e viewport móvel. A suíte Firefox completa passou com
  `node --experimental-websocket`, exigido pelo Node 20 do ambiente; cobriu
  áudio, formatos, projeto, masters, takes e localização. `node --check` e
  `git diff --check` também passaram. Não foi necessário recompilar WASM.
- Atualizo a estimativa informal de acompanhamento de cerca de **80% para
  82%** com este alinhamento e as regressões. Não é uma medida ponderada: a
  paridade funcional é ampla, mas não total, e a inspeção visual ainda mostra
  diferenças de cabeçalho, densidade de controles e identidade de estados de
  áudio que precisam de comparação/correção. Portanto o objetivo segue aberto.
- Próximo passo: comparar caixas e controles do cabeçalho com a implementação
  `MainComponent::resized()` e a referência JUCE, corrigir os desvios restantes
  sem alterar a experiência móvel, depois rever a matriz funcional e a
  localização completa. Preservados o checkout `release-0.2.0` e as alterações
  locais anteriores em `src/core/AudioEngine.cpp` e `src/core/PortableArchive.cpp`.
  Sem commit, push, publicação ou Xephyr.

### Cabeçalho e controles superiores alinhados ao JUCE — 9 de dezembro de 2026

- Usei `NavigationContainer::resized()` e `MainComponent::resized()` como
  referência geométrica: navegação de 42 px, cabeçalho de 54 px, controles do
  sequenciador de 44 px, jitter/semente de 40 px, steps de 48 px, intervalo de
  18 px e faixa do motor de 44 px. Na captura single-monitor, ajustei somente o
  breakpoint web a partir de 1800 px: logo em y≈60, ações de projeto em y≈73,
  controles principais em y≈119, jitter em y≈163, steps em y≈203 e faixa A/B
  em y≈268. O logo e os botões agora ocupam as respectivas linhas nativas; a
  margem inferior contém os steps sem atravessar o início da faixa A/B.
- A nova captura continua em
  `.local-build/web-qa/web-single-monitor-en-1920x1006-20261209.png`. Os limites
  da navegação e os controles de topo agora coincidem aproximadamente com o
  cálculo nativo; permanecem diferenças de desenho/tipo dos controles (por
  exemplo, campos numéricos web versus sliders JUCE), da barra de ações de
  projeto e do estado real de conexão de áudio do navegador.
- Repeti a regressão Chrome completa: passou áudio, formatos, edição, estado
  portátil, masters, takes, rolagem, layout desktop mínimo e móvel. Repeti a
  regressão Firefox completa com `--experimental-websocket`: passou áudio,
  formatos, sessão, masters, takes e as verificações de idioma. O teste
  específico de 1480 px não detectou clipping ou inversão dos painéis. O ajuste
  é somente CSS; não houve rebuild WASM.
- A estimativa informal passa de **82% para 84%**: a principal diferença de
  posição do cabeçalho em desktop largo foi corrigida e conferida nos dois
  screenshots, mas a paridade visual/funcional completa ainda exige comparar a
  densidade e o desenho dos controles e concluir uma matriz funcional explícita.
  Não tratar o percentual como métrica ponderada.
- `git diff --check` permanece como validação final desta atualização. A branch
  e as alterações locais preexistentes foram preservadas; sem commit, push,
  publicação, Xephyr ou alteração em `release-0.2.0`.

### Navegação superior e ferramentas do cabeçalho — 9 de dezembro de 2026

- Na referência JUCE, idioma, tutorial, LEARN e SOBRE pertencem à navegação
  superior. Reposicionei esses mesmos elementos para a barra web em viewports
  a partir de 1800 px, mantendo seus IDs, eventos e seletor de idioma. Em telas
  menores eles retornam ao grupo de projeto. O modo navegador é de monitor
  único; a barra identifica isso sem criar um controle de dual-monitor que não
  existe no app web.
- O indicador de monitor único tem nomes PT/EN/FR/ES e rótulo acessível. A
  captura desktop 1920×1006 foi atualizada e mostra cinco espaços de trabalho,
  o indicador e os quatro utilitários sem sobreposição. A regressão de layout
  em 1480 px e a suíte móvel também passaram.
- Após a mudança, a suíte Chrome completa passou, inclusive nomes acessíveis e
  alternância EN/PT/FR/ES; a suíte Firefox completa passou, incluindo ajuda,
  idioma, áudio, formatos e persistência. A cópia estática em `.local-build/web`
  foi sincronizada para QA. `git diff --check` passou; não foi necessário
  recompilar o WASM.
- A estimativa informal de acompanhamento passa de **84% para 85%**. A barra
  superior agora segue melhor a organização nativa, porém permanecem diferenças
  visuais de controles (campos web e sliders JUCE), densidade/agrupamento em
  outras larguras e a semântica de estado do motor. O objetivo de paridade total
  continua aberto; o percentual não é uma métrica ponderada.
- Preservados os edits locais de `src/core/AudioEngine.cpp` e
  `src/core/PortableArchive.cpp`. Sem commit, push, publicação, Xephyr ou
  alteração em `release-0.2.0`.

### Preparação A/B, edição de onda e criação — 9 de dezembro de 2026

- Comparei de novo a captura JUCE e a web no mesmo viewport 1920×1006, ambos
  com fontes vazias. O principal desvio era a barra WAVE EDIT web comprimida à
  esquerda, com o botão 64 quebrando para uma segunda linha; no JUCE essa faixa
  ocupa uma linha completa. Reorganizei os controles web em colunas com as
  mesmas larguras fixas para os rótulos e ferramentas, distribuindo as cinco
  divisões pelo espaço restante. Removi dessa faixa larga o título redundante
  “SOURCE EDITOR · A”, já identificado pelo cabeçalho da fonte.
- No JUCE, a seleção da fatia e seus limites ficam sempre visíveis abaixo da
  forma de onda. No navegador, esses controles estavam dentro de um painel
  avançado recolhido. Em telas a partir de 1800 px, o painel abre
  automaticamente e mostra a fatia ativa, limites, aplicação e audição; a
  barra principal mantém divisão e edição. Em larguras menores o painel
  continua recolhido, preservando a densidade móvel e o mínimo de 1480 px.
- Ajustei os intervalos entre wave edit, slice, ORDER e GESTURES usando a
  ordem e os espaçamentos de `MainComponent::resized()` como referência. A
  captura atualizada está em
  `.local-build/web-qa/web-single-monitor-en-1920x1006-20261209.png` e mostra
  wave edit em uma faixa, controles de slice visíveis e os grupos ORDER,
  GESTURES, FORM e XY MOD na mesma sequência vertical do JUCE. Diferenças
  remanescentes incluem controles HTML em vez de widgets JUCE, apresentação
  das ferramentas duplicadas e a composição visual do inspetor.
- Depois dos ajustes finais de espaçamento, a regressão Chrome completa passou,
  incluindo áudio e formatos, projetos e estado restaurado, masters, takes,
  localização, mínimo 1480 px e viewport móvel. A regressão Firefox completa
  também passou, incluindo áudio/formats e EN/PT/FR/ES. A captura confirma o
  layout largo; não houve rebuild WASM. `node --check` e `git diff --check`
  passaram, e CSS/JS usados no QA foram sincronizados à cópia estática local.
- Atualizo a estimativa informal de **85% para 86%**: a principal faixa de
  preparação e a sequência de criação agora correspondem melhor à referência
  JUCE no monitor único. A paridade integral ainda não está comprovada; falta
  completar a comparação das outras larguras/estados, dos widgets e da matriz
  de comportamento e localizar as diferenças que ela revelar. O número não é
  ponderado nem substitui essa auditoria.
- Permanecem preservadas as alterações locais preexistentes no checkout e a
  cópia `release-0.2.0`. Sem commit, push, publicação ou Xephyr.

### Breakpoint do monitor único a partir de 1480 px — 9 de dezembro de 2026

- A captura de regressão na largura mínima desktop revelou que a navegação web
  ainda se dividia em duas linhas e que os controles de fatia ficavam ocultos
  em 1480 px, apesar de essa ser a largura mínima usada pelo layout JUCE.
  Estendi o arranjo da navegação e os controles visíveis de fatia para o mesmo
  breakpoint de 1480 px. O recorte específico do logo/cabeçalho e o ajuste fino
  do sequenciador permanecem limitados a 1800 px, preservando a geometria já
  afinada para 1920 px.
- A captura `.local-build/web-qa/layout-1480-20261208-single-monitor.png`
  confirma os utilitários na mesma linha dos espaços de trabalho, a faixa WAVE
  EDIT sem quebra e os controles da fatia expostos. Essa captura usa estado de
  sessão com áudio e idioma PT; ela verifica o reflow e não substitui a captura
  controlada JUCE/Web de fontes vazias em 1920×1006.
- Reexecutei a suíte Chrome completa após essa alteração: passou localização,
  áudio, formatos, projetos, restauração, masters, takes, largura mínima
  1480 px e viewport móvel, sem clipping horizontal. A suíte Firefox completa
  também passou, incluindo áudio, formatos e idiomas. A cópia estática usada no
  QA foi sincronizada; `node --check` e `git diff --check` passaram.
- A estimativa informal passa de **86% para 87%**. A navegação e a preparação
  agora preservam a estrutura desktop JUCE até a largura mínima; ainda faltam
  auditoria visual dos estados preenchidos, comparação dos controles/inspector
  em outras larguras e uma matriz funcional explícita. Não é uma métrica
  ponderada nem prova de paridade total.
- As alterações locais em `src/core/AudioEngine.cpp` e
  `src/core/PortableArchive.cpp` permanecem preservadas. Sem commit, push,
  publicação, Xephyr ou alteração em `release-0.2.0`.

### Controles pareados de BPM, pitch e Heritage — 9 de dezembro de 2026

- A comparação da faixa superior mostrou que o JUCE expõe BPM, pitch e blend
  Heritage por sliders com campos numéricos correspondentes; a web oferecia
  somente edição numérica em BPM/pitch e somente slider no blend. Acrescentei
  os pares ao sequenciador web: arrastar e editar números mantém os valores
  sincronizados e submete o mesmo parâmetro ao motor compartilhado. O botão de
  pitch zero, o gesto XY, a variação de motivo e a restauração de sessão também
  mantêm o slider de pitch em sincronia.
- Os nomes acessíveis dos sliders e campos numéricos têm traduções PT/EN/FR/ES.
  Atualizei `apps/web/README.md` com a forma de operar os novos controles. A
  captura controlada em `.local-build/web-qa/web-single-monitor-en-1920x1006-20261209.png`
  confirma os pares visíveis sem quebrar a linha principal; a captura de
  regressão a 1480 px mantém os controles sem clipping.
- Estendi a regressão Chrome para testar ida e volta entre sliders/campos de
  BPM e pitch e entre o slider/valor de Heritage. Chrome passou a suíte completa
  com esses testes, localização, áudio, formatos, sessão e projetos, masters,
  takes, 1480 px e viewport móvel. Firefox passou a suíte completa e os mesmos
  testes de sincronização. `node --check`, cópia estática sincronizada e
  `git diff --check` passaram; não houve rebuild WASM.
- A estimativa informal passa de **87% para 88%**. BPM, pitch e Heritage agora
  têm controles pareados como no JUCE; continuam pendentes auditoria visual de
  estados preenchidos/inspector em outras larguras e matriz explícita das
  funções e localizações para fechar a paridade total. A estimativa não é
  ponderada e não prova conclusão.
- Preservadas as alterações locais preexistentes em `src/core/AudioEngine.cpp`
  e `src/core/PortableArchive.cpp`, a branch e o checkout `release-0.2.0`. Sem
  commit, push, publicação ou Xephyr.

### Alinhamento vertical do monitor único — 9 de dezembro de 2026

- A comparação pareada em 1920×1006 mostrou o inspetor web começando 51 px
  abaixo do transporte JUCE por causa do cabeçalho em fluxo. No breakpoint de
  1800 px, o cabeçalho agora ocupa a faixa superior sem empurrar o conteúdo; a
  mensagem de estado vai para o log de atividade. Transporte, rail e inspetor
  começam em y=50 px, igual à referência. Preservei a altura útil do sequenciador
  e aproximei as posições das ondas e de WAVE EDIT.
- A captura atualizada é
  `.local-build/web-qa/web-single-monitor-en-1920x1006-20261209.png`.
  Permanecem diferenças visuais evidentes na densidade/composição de PERFORM /
  CREATE, nos fundos de cor e em grupos de ferramentas; a tela web também ainda
  não reproduz fielmente a composição compacta do JUCE. Este ajuste não fecha
  paridade visual.
- Após sincronizar HTML, JS, localização e CSS para a cópia estática local,
  `node .local-build/web-qa/check.mjs` passou a regressão Chrome completa,
  incluindo idiomas, áudio, formatos, sessão/ZIP, masters, takes, largura de
  1480 px e viewport móvel. `node --experimental-websocket
  .local-build/web-qa/firefox.mjs` passou a regressão Firefox completa,
  incluindo controles pareados, formatos, masters e takes. `node --check` nos
  JS e `git diff --check` passaram; não houve rebuild WASM.
- A estimativa informal permanece em **88%**: a referência visual melhorou no
  enquadramento do topo, mas a comparação lado a lado revelou que a hierarquia
  e a densidade da área de criação ainda precisam de trabalho. O valor não é
  ponderado nem comprova paridade total. Próximo passo: parear a composição e
  a densidade de PERFORM / CREATE e repetir capturas controladas antes de
  recalibrar o percentual.
- Preservadas as alterações locais em `src/core/AudioEngine.cpp` e
  `src/core/PortableArchive.cpp`; sem commit, push, publicação ou Xephyr.

### Hierarquia de PERFORM / CREATE em monitor único — 9 de dezembro de 2026

- A leitura detalhada da captura JUCE mostrou que a página ainda colocava XY
  MOD antes das ações e parâmetros da cena, enquanto no JUCE as ações de cena
  vêm antes do XY e seus parâmetros ficam abaixo dele. Reordenei o formulário
  para expor a sequência transporte, ações da cena, XY MOD e parâmetros. No
  breakpoint desktop, aproximei também o fundo bordô e a borda das áreas de
  fatia, ordem/memória, formulário e XY à seção Perform/Create do JUCE.
- A captura controlada foi renovada em
  `.local-build/web-qa/web-single-monitor-en-1920x1006-20261209.png`. Ela mostra
  essa sequência e os painéis com a paleta aproximada. A interface ainda tem
  diferenças de densidade, widgets e composição do inspetor; isso continua
  impedindo afirmar paridade visual total.
- Reexecutei as regressões completas após mover o grupo de ações no HTML:
  Chrome passou FORM, Assisted/Motif, gravação e PCM24, projetos/ZIP, formatos,
  localização, masters/takes, viewport de 1480 px e móvel; Firefox repetiu os
  fluxos de FORM/Assisted, formatos, sessão, masters/takes, idioma e controles
  pareados. A captura e os testes funcionais passaram sem rebuild WASM.
- A estimativa informal passa de **88% para 89%** pela melhora na sequência e
  composição de PERFORM / CREATE. Continua sendo uma aproximação sem pesos; a
  paridade completa ainda exige confrontar estados preenchidos, controles e
  inspetor nas outras larguras e completar a auditoria funcional/localizada.
- Preservadas as alterações locais em `src/core/AudioEngine.cpp` e
  `src/core/PortableArchive.cpp`; sem commit, push, publicação, Xephyr ou
  alteração em `release-0.2.0`.

### Biblioteca de áudio: busca, pré-escuta e arraste — 9 de dezembro de 2026

- A comparação com `AudioLibraryList` no JUCE encontrou três operações que
  faltavam no inspetor web: busca por nome/caminho, PREVIEW/STOP e arrastar a
  seleção para uma fonte. A web agora ordena os caminhos, lista os primeiros
  512 itens compatíveis, mostra o nome da pasta, formato/tamanho do item
  selecionado e permite filtro, pré-escuta e arraste da seleção para A/B. O
  limite e o aviso de busca seguem a mesma regra dos 512 itens do JUCE. Para
  ficar compatível com o sandbox do navegador, a pasta deve ser escolhida de
  novo após recarregar a página; a pré-escuta web segue o limite de 32 MiB e
  3.000.000 frames da carga de fonte.
- Os controles e estados novos têm traduções EN/PT/FR/ES e foram incluídos no
  inspetor de monitor único. A captura em `.local-build/web-qa/web-single-monitor-en-1920x1006-20261209.png`
  foi renovada após o ajuste da linha de pasta/caminho. Atualizei também
  `apps/web/README.md` com operações e limites da biblioteca no navegador.
- A regressão completa Chrome passou busca/localização, seleção e metadados,
  PREVIEW/STOP, arraste para B, os cinco formatos, sessão e demais fluxos
  existentes. A primeira repetição falhou posteriormente no caso de edição de
  fatia, sem erro JavaScript e com a mensagem anterior de transformação; uma
  segunda execução completa passou esse caso e a suíte inteira. Firefox 162
  passou filtro em francês, pré-escuta/parada, arraste para B e a regressão
  funcional restante. `node --check` nos JS/harnesses e `git diff --check`
  passaram; os arquivos da cópia estática foram sincronizados. Não houve
  rebuild WASM.
- A estimativa informal passa de **89% para 90%** pela aproximação das ações e
  do inspetor da biblioteca. Ela não é uma medida ponderada. Ainda faltam a
  comparação dos estados preenchidos e do inspetor em outras larguras, a
  auditoria funcional/localizada completa e resolver ou documentar os limites
  de persistência de acesso a pastas impostos pelo navegador. A paridade total
  continua aberta.
- Preservadas as alterações locais em `src/core/AudioEngine.cpp` e
  `src/core/PortableArchive.cpp`; sem commit, push, publicação ou Xephyr, e
  sem alteração em `release-0.2.0`.

### Comparação de estados preenchidos em 1480 e 1920 px — 9 de dezembro de 2026

- Ajustei apenas o harness local de captura para conceder gesto de usuário ao
  carregamento do exemplo. Isso permitiu capturar A/B preenchidos junto à
  biblioteca filtrada, sem mexer na aplicação: as capturas ficaram em
  `.local-build/web-qa/web-filled-en-1480x1006-20261209.png` e
  `.local-build/web-qa/web-filled-en-1920x1006-20261209.png`.
- Em 1920×1006, a geometria medida na web coloca o inspetor em x=1557 com
  340 px, e a área principal em x=8/y=50, com 1500 px de largura. A referência
  JUCE single-monitor fica em x≈1558 para o inspetor e começa a área em y≈50;
  a divisão geral e o início das ondas estão próximos. A captura web mostra
  Source A/B carregadas, pasta, filtro, lista dos cinco formatos, metadados e
  ações de pré-escuta/carga.
- Em 1480×1006, as fontes e o inspetor permanecem utilizáveis, mas a página
  completa tem cerca de 2889 px de altura e exige rolagem; essa largura ainda
  não tem referência JUCE pareada. As capturas também não equivalem a uma
  comparação musical de fontes idênticas nem cobrem todos os estados de
  edição. Portanto, a evidência reduz a incerteza de geometria, sem fechar a
  diferença de densidade e composição em PERFORM/CREATE.
- A estimativa informal permanece em **90%**: a captura preenchida confirma a
  organização do inspetor e a aproximação geométrica em 1920 px, mas não cobre
  o restante do inventário funcional/localizado nem a paridade visual integral.
  O percentual segue sem matriz ponderada e não é critério de release.
- Não rodei regressão funcional nesta rodada; o harness de captura confirmou
  apenas que o exemplo carregou em A/B, a pasta foi indexada e o filtro
  selecionou `Signal.WAV`. Sem rebuild WASM, commit, push, publicação, Xephyr
  ou alteração em `release-0.2.0`; as edições locais em `AudioEngine.cpp` e
  `PortableArchive.cpp` permanecem preservadas.

### Auditoria de localização acessível — 9 de dezembro de 2026

- A leitura dos textos e atributos acessíveis no navegador encontrou um rótulo
  de região sem tradução: `Mastering metrics`. Acrescentei o rótulo em PT/EN/FR/ES
  (`Métricas de masterização` / `Mastering metrics` / `Mesures de mastering` /
  `Métricas de masterización`) e sincronizei a tabela para a cópia web local.
- A captura controlada agora verifica também esse `aria-label` nos quatro
  idiomas. A execução confirmou os quatro valores, os estados localizados do
  motor, A/B carregadas, pasta indexada e `Signal.WAV` selecionado. O relatório
  de textos invariantes restantes contém abreviações/produto (por exemplo BPM,
  PAN, PCM24, NAVALHA 2 e MICRO ×8); também lista conteúdo inicial de painéis
  ocultos, que é atualizado ao abrir LEARN ou TUTORIAL. Não trato esses últimos
  como evidência de texto visível sem tradução.
- Após a correção, `node .local-build/web-qa/check.mjs` passou a regressão Chrome
  completa: motor/masters, navegação e controles localizados, tutorial, LEARN,
  áudio e cinco formatos, edição/performance, takes, RIFF, projetos/ZIP,
  ALBUM MASTER, layout desktop/móvel e exceções. `node --experimental-websocket
  .local-build/web-qa/firefox.mjs` passou a regressão Firefox completa, incluindo
  LEARN, tutorial, takes, master, formatos e áudio. `node --check`, igualdade
  da tabela de localização entre fonte e bundle estático e `git diff --check`
  também passaram. A primeira captura encontrou a ordem PT/EN incorreta na
  entrada nova; corrigi a ordem antes da execução aprovada que passou.
- A estimativa informal permanece em **90%**. Corrigir um atributo acessível
  fecha uma lacuna pontual, mas não altera o denominador ausente nem resolve as
  diferenças visuais ainda observadas em PERFORM/CREATE. Segue pendente a
  auditoria de estados dinâmicos restantes e a paridade visual integral.
- Preservadas as alterações locais preexistentes em `src/core/AudioEngine.cpp`
  e `src/core/PortableArchive.cpp`; sem rebuild WASM, commit, push, publicação,
  Xephyr ou alteração em `release-0.2.0`.

### Estados dinâmicos do LEARN e TUTORIAL em quatro idiomas — 9 de dezembro de 2026

- Ampliei os harnesses locais Chrome/Firefox para abrir LEARN e TUTORIAL e
  conferir, em cada idioma, o texto de ajuda sem foco e o título do primeiro
  capítulo. A cobertura inclui PT, EN, FR e ES no estado dinâmico; antes, essas
  verificações explícitas cobriam somente parte dos idiomas/capítulos.
- Refiz a checagem de strings invariantes do Chrome para observar o texto e os
  nomes acessíveis realmente renderizados após trocar o idioma. A checagem
  anterior consultava a tabela usando o conteúdo original e produzia falsos
  positivos para LEARN/TUTORIAL, cujos elementos são preenchidos por código ao
  abrir. O inventário visível agora permanece invariável apenas para números,
  metadados do WAV e termos/abreviações compartilhados, como BPM, PAN, PCM24,
  SOLO e o nome do instrumento.
- Chrome passou a regressão funcional completa, incluindo os novos quatro
  estados de ajuda/tutorial. Firefox 162 passou sua regressão completa com as
  mesmas verificações, além das funções de áudio, arquivos, takes, projeto e
  mastering. `node --check` nos dois harnesses e `git diff --check` passaram.
  As diferenças de layout do painel PERFORM/CREATE ainda são a principal
  pendência visual; não há matriz ponderada para converter esta validação numa
  mudança percentual.
- A estimativa informal permanece em **90%**. Nenhum código do app foi alterado
  nesta etapa; harnesses e capturas ficam na área regenerável `.local-build`.
  Sem rebuild WASM, commit, push, publicação, Xephyr ou alteração em
  `release-0.2.0`; as edições locais em `AudioEngine.cpp` e `PortableArchive.cpp`
  foram preservadas.

### Ordem do FORM conforme o código JUCE atual — 9 de dezembro de 2026

- O preflight antes do build encontrou 14 GiB disponíveis, 529 MiB de 2 GiB
  de swap usados, 950 GiB livres no volume do projeto e nenhum outro build ou
  render ativo. Recompilei com
  `timeout 1200s cmake --build .local-build/plugin-build --target Navalha2Juce --parallel 1`;
  o alvo Release terminou em cerca de 31 s.
- A revisão de datas revelou que a captura JUCE `juce-single-monitor-20261209.png`
  foi feita com um executável de 3/dez, enquanto `src/app/Main.cpp` é de 5/dez.
  Portanto aquela imagem não prova o layout do código JUCE atual. A fonte atual
  coloca FORM básico → XY MOD → parâmetros avançados → ações do FORM → Assisted/
  Motif → vozes no modo single-monitor.
- Ajustei a ordem do grid desktop web para FORM básico → XY MOD → parâmetros →
  ações, e atualizei a asserção de geometria para exigir a mesma sequência da
  implementação `MainComponent::resized()`. Chrome e Firefox passaram as suítes
  completas depois da mudança. A captura web preenchida em 1920×1006 agora mede
  XY em y=735, parâmetros em y=903 e ações em y=1009; a regressão em 1480 px
  confirma ordem, rolagem e ausência de corte horizontal. O CSS fonte e sua
  cópia estática local estão sincronizados.
- A captura direta do executável JUCE recém-compilado ainda não foi gerada; o
  desktop tem 3288 px de largura lógica e o default pode abrir a janela de
  performance separada. Não alterei nem li/escrevi as preferências JUCE do
  usuário para forçar um monitor. A comparação nativa final precisa usar uma
  configuração de captura realmente isolada. A estimativa permanece **90%**;
  o alinhamento pelo código fecha um desvio concreto, mas a evidência direta do
  binário atual e diferenças de densidade continuam pendentes.
- `git diff --check` passou; sem rebuild WASM, commit, push, publicação ou
  Xephyr. O checkout `release-0.2.0` e as alterações locais em
  `src/core/AudioEngine.cpp` e `src/core/PortableArchive.cpp` foram preservados.

### Captura JUCE atual e navegação de workspaces — 9 de dezembro de 2026

- Para comparar o executável atual sem alterar as preferências do autor,
  acrescentei `NAVALHA2_SETTINGS_DIR` como override opcional de diretório para
  `PropertiesFile`. O padrão continua em `Navalha2`; esta captura usou apenas
  `.local-build/juce-parity-20261209/config`, com idioma EN e dual-monitor
  desligado. O alvo `Navalha2Juce` foi recompilado em Release e abriu no X real,
  sem Xephyr. A janela foi capturada a 1920×1006 em
  `.local-build/web-qa/juce-single-monitor-current-20261209.png`; as
  preferências do perfil do usuário não foram acessadas.
- A captura atual confirma o cabeçalho de navegação JUCE e a composição em
  single-monitor: transporte e biblioteca no inspetor à direita, duas ondas
  largas no centro e criação/FORM abaixo. Áudio conectado foi indicado pelo
  app, mas A/B estavam vazias e não houve reprodução; esta evidência serve para
  geometria e organização, não para paridade sonora ou round-trip de sessão.
- A revisão de `NavigationContainer::configureWorkspace()` e
  `MainComponent::applyWorkspaceVisibility()` mostrou que EDIT, PLAY e MIX
  retornam ao topo, COMPOSE vai para a posição de ORDER/FORM e os atalhos não
  escondem o restante dos controles. Ajustei a navegação web para esse mesmo
  comportamento; TAKES/MASTER continua levando ao TAKE TIMELINE, que no
  standalone é uma janela separada. Atualizei a asserção local para exigir o
  alinhamento do atalho COMPOSE e o retorno ao topo pelos outros três atalhos.
- `node .local-build/web-qa/check.mjs` passou a regressão Chrome completa,
  incluindo os atalhos e todas as verificações existentes de áudio, arquivos,
  idiomas, projetos, performance, takes e mastering. `node
  --experimental-websocket .local-build/web-qa/firefox.mjs` passou a regressão
  completa no Firefox 162. `node --check` passou para o JS-fonte e o bundle
  estático; ambos estão sincronizados, e `git diff --check` passou.
- A comparação visual direta revelou diferenças maiores do que a captura JUCE
  antiga permitia concluir: o navegador ainda agrupa biblioteca, waveform,
  ferramentas e painéis em uma hierarquia própria; a densidade, a posição dos
  controles, o trilho de módulos e a apresentação de fontes A/B não coincidem
  com o JUCE atual. A porcentagem informal foi **recalibrada de 90% para 75%**;
  não existe matriz ponderada e esse número não representa uma medição formal.
  O próximo passo é parear, com o mesmo estado de fontes, cada área visível
  (EDIT/PREPARE, PLAY/PERFORM, COMPOSE/FORM, MIX/VOICES e TAKE/MASTER), registrar
  as diferenças por controle e corrigir a composição web por partes.
- O preflight antes das regressões encontrou 14 GiB disponíveis, swap em
  531 MiB/2 GiB e 950 GiB livres; Chrome e Firefox foram executados em
  sequência. O override de captura não altera o diretório padrão. Sem commit,
  push, publicação, Xephyr ou alteração em `release-0.2.0`; as modificações
  locais em `src/core/AudioEngine.cpp` e `src/core/PortableArchive.cpp` seguem
  preservadas.

### Ações LEGACY conforme o popup JUCE — 10 de dezembro de 2026

- Consultei `MainComponent::showLegacyMenu()` e repliquei na web as três ações
  existentes: importar `.nvl/.ptn`, exportar `.nvl` e exportar `.ptn`. Elas
  agora ficam num diálogo compacto aberto pelo botão LEGACY I/O, em vez de
  ocupar continuamente o inspetor.
- As ações existentes continuam ligadas aos mesmos parsers/encoders C++ e
  handlers. O documento local do app registra o novo fluxo. Sincronizei
  HTML/CSS/JS/localização para `.local-build/web`; `node --check` e
  `git diff --check` passaram.
- Não rodei regressão de navegador nesta mudança; Chrome/Firefox completos
  ficam para o fechamento do bloco visual. A estimativa continua **75%** até
  validar o menu e concluir os próximos pareamentos de tela. Sem commit, push,
  publicação, Xephyr ou alteração em `release-0.2.0`.

### Mixer e comparação com o mesmo projeto A/B — 10 de dezembro de 2026

- O ZIP de QA do navegador abriu no JUCE com as duas formas de onda, BPM 137,
  pitch +7 e mute na fonte B. A captura nativa em
  `.local-build/web-qa/juce-matched-project-current-20261210.png` usou o
  standalone Release atual em 1920×1006, com as preferências isoladas.
  O Chrome reabriu o mesmo ZIP e gerou
  `.local-build/web-qa/web-matched-project-1920x1006.png`. A comparação
  usou o mesmo estado musical e bibliotecas diferentes, pois a web solicita
  acesso à pasta do usuário.
- Reuni níveis, mute/solo de A/B, balanço e master criativo na mesma área.
  ADVANCED abre PAN, largura, trim e mute de saída. Os sliders têm campos
  numéricos e os ajustes técnicos atuais são preservados ao abrir um ZIP.
  Alinhei a numeração exibida nas células e no seletor de fatias com a do JUCE
  e localizei as mensagens de leitura das fontes e abertura do projeto.
- O Chrome passou a checagem direcionada `check.mjs --mixer-legacy`.
  Verifiquei o estado A/B, a numeração a partir de zero, PAN de −1 a +1 pela
  telemetria WASM, a preservação de trim e mute após reabrir o ZIP, a preferência
  ADVANCED após recarregar e a ausência de corte a 390 px. Também conferi
  os rótulos do LEGACY nos quatro idiomas e executei uma importação e as
  duas exportações pelo diálogo. A medição do PAN desta rodada foi pela
  telemetria do motor. A checagem não fez nova gravação PCM ou escuta.
- A captura comparável mostrou que o próximo desvio está nas ondas, nos
  marcadores de corte e na faixa superior. O JUCE desenha mínimo e máximo
  separados por canal, enquanto a web ainda usa um pico absoluto comum.

### Ondas estéreo, cortes e cursor A/B — 10 de dezembro de 2026

- `apps/web/waveform.js` segue o agrupamento de amostras de
  `src/core/WaveformPeaks.cpp` e a escala vertical do `WaveformComponent`.
  Cada fonte guarda até 2048 grupos com mínimo e máximo de cada canal.
  O cálculo usa o áudio já decodificado na importação. O desenho guarda os
  traçados para o tamanho atual e atualiza o cursor a partir da telemetria
  existente. O render respeita a resolução da tela e o redimensionamento A/B.
- As ondas exibem A em amarelo e B em vermelho, com cortes numerados,
  duração e posição de reprodução. O arraste mantém a seleção provisória
  à vista enquanto o cursor de reprodução se move. O rótulo de duração
  e a indicação de arraste para fontes vazias acompanham o idioma.
- A checagem Chrome `check.mjs --mixer-legacy` passou com o mesmo ZIP
  aberto no JUCE. Conferi os quatro extremos de um sinal estéreo sintético,
  a cor e a posição dos cortes nas duas ondas, a duração de 2 s nas duas
  fontes, a troca EN/FR, o cursor em PLAY e sua remoção em STOP. O arraste
  com o ponteiro produziu a região de 20% a 63% nos campos da interface.
  Também passaram `node --check`, `bash -n` e `git diff --check`.
- A captura `.local-build/web-qa/web-waveform-project-1920x1006.png`
  fica ao lado de `.local-build/web-qa/juce-matched-project-current-20261210.png`
  para conferir as duas pistas carregadas. As próximas diferenças visuais
  aparecem nos trilhos das áreas, no transporte lateral, no cabeçalho e na
  densidade dos controles de criação. A validação desta rodada foi no Chrome;
  Firefox fica para a revisão combinada do layout.

### Transporte, gestos, gravação e projetos .navalha — 10 de dezembro de 2026

- A faixa superior agora usa a ordem do JUCE em 1920 px, com ações de projeto
  entre a marca e HERITAGE/AUDITION. As ações continuam acessíveis nas
  larguras menores. O transporte lateral exibe STOP, PLAY, REC e RESET.
  Jitter aceita décimos no slider ou no campo. A indicação localizada de
  transporte acompanha o próximo passo do motor. Os trilhos à esquerda
  seguem as quatro áreas até VOZES.
- GESTOS exibe STUTTER, BURST, MICRO e REVERSE junto aos controles do padrão
  no desktop largo. STUTTER usa a célula do passo de memória selecionado.
  MICRO acrescenta subdivisões no fim do banco. As fatias anteriores e os
  códigos já usados pelos padrões são preservados. A checagem Chrome
  confirmou B0 tocando no STUTTER enquanto A estava no editor, e conferiu
  o banco de cortes reexportado depois de MICRO.
- REC oferece PCM16, PCM24 e FLOAT32. O codificador processa cada bloco
  recebido, congela o formato durante o take e oferece o download quando
  termina. A comparação com `WavStreamWriter` passou byte a byte nos três
  formatos em uma amostra de oito frames, incluindo fragmentação de blocos,
  dither TPDF e valores não finitos. O Chrome baixou gravações reais do motor
  com os três cabeçalhos e comprimentos esperados.
- O codec de projeto foi recompilado em um job para validar e normalizar
  também projetos `.navalha`. No fluxo com referências, a web resolve caminhos
  seguros e nomes únicos entre os arquivos da pasta escolhida. O projeto
  restaura o estado A/B e relata fontes ausentes ou ilegíveis. O Chrome
  validou exportação e reabertura sem pasta, com a pasta e com B ilegível.
- A captura comparável está em
  `.local-build/web-qa/web-transport-project-1920x1006.png`. A checagem
  direcionada passou no Chrome com larguras de 1920, 1480, 1092 e 390 px.
  Restam os pareamentos finais da edição de fatias, do FORM, das vozes e
  dos painéis de produção, além da revisão dos fluxos do navegador.
- A suíte completa Chrome passou depois da correção da grade em 1092 px.
  Na gravação PCM24 com PAN à esquerda, os picos dos canais ficaram em
  3.003.960 e 1 nas unidades inteiras do WAV. Também passaram a restauração
  ZIP, o render apenas com voz virtual, o álbum e os takes.
- O Firefox passou áudio, transportes e localização até uma falha na troca
  de fonte ativa. Ajustei o recebimento de telemetria para preservar a
  seleção A/B até o motor confirmar a troca. O MICRO passou a usar a fila
  de gestos para que cliques consecutivos acrescentem cortes sem perder
  a atualização anterior. A sintaxe passou após os dois ajustes. A
  repetição no navegador ficou pendente com a swap em 1.035 MiB de 2.048 MiB,
  acima do limite de preflight. O tutorial e o README registram os projetos,
  os três formatos de gravação e o comportamento de MICRO.

### Editor de fatias em monitor único — 10 de dezembro de 2026

- Separei a faixa de fatias dos ajustes avançados de região. A faixa reúne
  o seletor A/B, o índice a partir de zero, sliders e campos com três casas,
  SET e PLAY SLICE. A escala vai de 0 a 1, igual à do JUCE. Os rótulos e a
  mensagem de limites inválidos estão em EN/PT/FR/ES.
- A troca explícita de fonte mantém o índice atual quando disponível e
  usa a última fatia do banco destino quando o índice é maior que o banco.
  SET rejeita limites vazios, invertidos ou fora da faixa. Aplica somente
  a fatia escolhida, sem reconstruir o banco nem alterar os códigos do
  padrão. A edição também pode ser feita com a fonte de áudio ausente.
- Validação curta em Node executou as funções da interface para verificar
  o pareamento slider/campo, o arredondamento a 0,001, seis entradas inválidas,
  o ajuste do índice ao trocar de banco e a chegada fora de hora de um
  estado A/B durante duas trocas consecutivas. A sintaxe e o diff passaram.
- A edição, o script de checagem Chrome e o de Firefox usam a nova escala.
  A checagem Chrome aguarda a troca A/B em PLAY e verifica foco e rejeição
  de limites invertidos. A execução no navegador e a captura atualizada
  aguardam a swap baixar do limite de preflight. Depois, parear as linhas
  do FORM, começando por barras, energia e variação na faixa principal.

### Organização e edição de valores no FORM — 10 de dezembro de 2026

- O HTML agora acompanha a sequência de monitor único de `Main.cpp`:
  cena, transporte, barras, energia, variação, XY, perfis A/B e edição da
  cena. As duas linhas depois do XY distribuem transição, bancos, densidade,
  tensão, estabilidade, trava, adição e cópia na primeira. Nome, continuidade,
  contraste, movimento estéreo, exclusão, ordem, histórico e captura
  ficam na segunda. Em telas estreitas, cada faixa pode quebrar em linhas.
- Os nove parâmetros numéricos aceitam slider e entrada direta. Ambos
  mostram o mesmo valor e recebem o mesmo bloqueio. Ao terminar a abertura
  de um projeto, a interface reaplica o bloqueio da cena restaurada. A
  ajuda do XY mantém sua entrada própria e a captura A/B tem rótulos nos
  quatro idiomas.
- A checagem curta em Node confirmou a ordem dos controles no HTML, a
  associação dos campos a seus rótulos, a propagação em ambas as direções,
  arredondamento, limite superior, entrada vazia, trava de cena e os nomes
  de captura. Sintaxe e diff passaram. Preparei a checagem Chrome da grade
  e da abertura de uma cena travada. O teste com o motor no navegador
  permanece pendente com a swap em 1.085 MiB de 2.048 MiB.
- A revisão identificou que a reconstrução de FORM por comandos na web
  zerava o compasso e perdia a indicação de conclusão na abertura de
  projetos. O leitor de projetos do JUCE preserva esses campos e desarma
  ARM/HOLD ao abrir o arquivo.

### Estado de FORM no motor web e organização das vozes virtuais

- `ProjectJson` fornece o mesmo leitor de FORM para o arquivo de projeto e
  para a restauração interna em `NavalhaWeb.cpp`. O AudioWorklet aplica
  o estado em uma operação, com nomes, travas, cena, compasso e conclusão.
  Na abertura de arquivo, ARM/HOLD ficam desligados e o transporte fica
  parado. A restauração mantém os cortes A/B que estavam no arquivo.
  Em desfazer/refazer, a edição mantém a posição corrente quando válida,
  preserva ARM/HOLD e aplica o material da cena. Os nomes respeitam o limite
  de 36 bytes sem dividir caracteres UTF-8 no app ou na web.
- A interface em `apps/web/index.html`, `style.css`, `instrument.js` e
  `localization.js` usa a ordem do monitor único JUCE: duas linhas de voz,
  uma faixa de detalhe com seletor de voz e uma linha de padrão. Pitch,
  nível, PAN, comprimento, foco, ataque e release têm slider e campo
  numérico. As 16 células permanecem acessíveis para leitura e ficam
  editáveis conforme o comprimento do padrão. A interface tem rótulos
  EN/PT/FR/ES e quebra as linhas nos tamanhos estreitos.
- Em Node, os testes curtos verificaram estado UTF-8, recuperação do
  compasso e da conclusão, ordenação das mensagens do worklet, histórico
  de cenas, alternância das vozes, células habilitadas e traduções.
  Também passaram o arredondamento do comprimento e dos códigos de fatia,
  os limites do foco, o envio de PAN à voz escolhida e o limite UTF-8.
  O codec WASM que já estava compilado confirmou que abrir o arquivo
  preserva compasso, conclusão, trava e nome acentuado, com ARM/HOLD
  desligados. O roteiro Chrome agora abre o projeto após a gravação
  e verifica exportação do estado FORM e dos cortes A/B.
- Retomada: recompilar os módulos WASM da cópia isolada e rodar Chrome e
  Firefox. A swap está em 1.139 MiB de 2.048 MiB, acima de 50% no
  preflight do estúdio. O bundle servido continua na compilação anterior.
  O teste com WASM atualizado e as capturas comparativas de FORM e
  vozes continuam pendentes.

### XY MOD ao vivo e rascunho de álbum no projeto web

- `instrument.js` agora usa BPM no eixo horizontal e pitch no eixo
  vertical para tocar e desenhar o traço, como o pad do JUCE. O gesto atua
  em tempo real com ou sem RECORD TRACE armado. A trilha gravada continua
  com até 512 pontos e espaçamento mínimo de 38 ms entre pontos
  intermediários. O canvas mostra a posição atual, o zero de pitch e
  os limites. As setas oferecem controle quando o pad está em foco.
- O AudioWorklet recebe pitch e estado do loop da telemetria de
  `AudioEngine`, via `NavalhaWeb.cpp`. Ao tocar um loop, os controles de BPM
  e pitch acompanham o motor. STOP desliga a indicação de loop. Salvar ou
  atualizar o estado do motor durante a sessão conserva os controles do
  traço. A abertura de um projeto restaura os pontos gravados com o loop
  desligado. Os rótulos de gravação e parada estão em PT/EN/FR/ES.
- O fluxo de projeto agora inclui o rascunho de álbum com zero faixas,
  como a captura do JUCE. A leitura periódica do motor preserva o editor
  de álbum e evita gravar seu estado novamente. Projetos antigos sem
  álbum conservam o rascunho atual. A leitura do motor também conserva a
  sequência de variação de motivos durante a sessão.
- Em Node, os testes executaram os manipuladores do XY com controles
  simulados e verificaram a atuação ao vivo, a amostragem do traço, a
  ordem das mensagens, a telemetria recebida antes da confirmação, o
  teclado e a restauração. O codec C++ WASM já compilado confirmou a
  exportação e leitura do álbum sem faixas com título, artista e notas.
  O roteiro Chrome inclui salvar durante o loop, STOP, e o rascunho de
  álbum sem faixas.
- Retomada: ainda falta recompilar o WASM e rodar as regressões e capturas
  no navegador. A swap permanece em 1.139 MiB de 2.048 MiB, acima da
  condição de preflight. O bundle servido continua na compilação anterior.
  A revisão seguinte deve conferir a ida e volta de `activeSliceBank` em
  projetos cujo banco de trabalho difere do perfil da cena.

### Bancos A/B ativos e fatias fora de ordem

- O estado web guarda `activeSliceBank` de A e B independentemente do
  perfil da cena. O comando de restauração entrega o perfil ao motor e
  preserva as fatias de trabalho e os bancos nomeados. CAPTURE usa
  `NamedSliceBankStore::capture`, inclusive a captura de WORKING como
  MANUAL.
- `ProjectJson` calcula a região pela menor posição inicial e pela maior
  posição final de todas as fatias, mantendo os índices originais. A
  geração de perfis e o motor Assisted mantêm os limites históricos
  quando o início da primeira fatia antecede o fim da última e usam
  os extremos do banco quando esse intervalo é inválido. O codec
  anterior rejeitou uma entrada válida com a primeira fatia em
  0,72–0,90 e a última em 0,35–0,50. A entrada de controle ordenada abriu.
- O navegador lê o material aplicado pelo núcleo nas mudanças de cena,
  captura e histórico de FORM. A leitura do worklet copia apenas os
  bancos necessários, sem serializar o projeto inteiro. A checagem de
  ordem descarta uma leitura do motor que obteve resposta após um comando
  mais recente. Uma edição de cena com o transporte em movimento usa o
  índice do comando, mesmo se FORM tiver avançado.
- A checagem Node confirmou a restauração e a leitura dos perfis
  independentes, a ordem das fatias, o intervalo exibido, a captura pelo
  motor, e a rejeição de uma resposta obsoleta. `SessionModelTests.cpp`
  cobre o codec com fatias fora de ordem, a geração de um perfil para
  essa região e a edição de outra cena durante a execução. O roteiro
  Chrome verifica abrir e reexportar o projeto com banco MANUAL ativo e
  perfil de cena MEDIUM. Sintaxe JS e `git diff --check` passaram.
- Retomada: executar os testes C++, recompilar o WASM e rodar as
  regressões e capturas em Chrome e Firefox. A swap permanece em cerca
  de 56%, acima do limite de preflight. O bundle servido continua na
  compilação anterior.

### Primeira abertura e recuperação do motor web

- `instrument.js` captura os controles antes de inicializar o
  AudioWorklet. Após a confirmação do motor, envia os controles e as
  fontes disponíveis. A inicialização inclui sessão sem arquivos A/B.
  A telemetria inicial fica suspensa até o motor confirmar a aplicação
  desse estado. BPM, pitch, seleção A/B e trim ajustados antes de
  carregar arquivos passam ao motor.
- As ações relativas de FORM abrem o motor antes de modificar a cena.
  Assim, o primeiro NEXT e as ações de adicionar, copiar, mover e
  travar atuam uma vez sobre o estado anterior. A memória de padrão
  usa um comando com o valor desejado na edição e na reidratação. Uma
  repetição do mesmo comando mantém o valor. Salvar aguarda as edições
  do padrão já enfileiradas.
- O teste em Node executou a inicialização real de `instrument.js`
  com AudioContext e AudioWorklet simulados. Confirmou valores
  configurados sem arquivos, descarte da telemetria que chega antes da
  confirmação, NEXT único, memória absoluta e recuperação com fonte B.
  A suíte C++ ganhou o caso de repetição do comando de memória. O
  roteiro Chrome inclui salvar um projeto sem arquivos após editar
  transporte, selecionar B, avançar a cena e proteger um passo.
- Retomada: executar os testes C++ e os roteiros Chrome e Firefox com
  os módulos WASM recompilados. A swap permanece em cerca de 56% e a
  busca por processos locais dos roteiros de QA desta cópia não
  encontrou nenhum em execução. A compilação servida é a anterior.

### BLADE e UNDO após recuperar o motor

- BLADE e UNDO usam o `SliceBank` do núcleo compartilhado com o JUCE.
  O worklet confirma a operação e retorna o banco aplicado. Contagem,
  forma de onda e seletor de fatias acompanham o motor; a interface
  deixou de reconstruir as divisões por conta própria.
- O estado de cada fonte guarda separadamente as fatias em uso e a
  região, os limites e a sequência de cortes de BLADE. Ao recuperar o
  motor ou a sessão local do navegador, o worklet repõe as fatias e
  esse histórico. Projetos portáteis continuam usando o formato do
  JUCE, que salva as fatias.
- O teste em Node executou a leitura e a restauração do estado A/B no
  código do worklet com WASM simulado. Verificou a ordem após a
  restauração das fatias e a confirmação de UNDO pelo motor. A suíte
  C++ cobre restaurar e desfazer um corte e rejeitar histórico
  duplicado. O roteiro Chrome salva a sessão com um corte e testa
  UNDO após restaurá-la.
- Retomada: executar os testes C++, recompilar WASM e rodar Chrome e
  Firefox. A swap está em aproximadamente 92%, acima do limite de
  preflight de 50%. A cópia estática continua com a compilação anterior.

### Recuperação após falha ao trocar as fontes

- `replaceSources` decodifica o material novo antes de instalá-lo.
  Também lê o estado anterior do motor e captura os arquivos,
  controles, mixagem, bancos e ajustes de saída. Quando o worklet
  rejeita a troca após começar a instalação, restaura os arquivos
  anteriores das fontes afetadas e os controles. A reprodução fica
  parada após essa recuperação.
- Se a restauração falha, o navegador encerra o motor parcial.
  A interface conserva a sessão anterior para a próxima abertura
  do motor. A gravação do rascunho de álbum no IndexedDB ocorre
  somente depois da confirmação da troca.
- A checagem em Node exercitou falha de decodificação, falha antes
  do envio ao motor, rejeição após começar a instalação, falha na
  recuperação e instalação com sucesso. O roteiro Chrome injeta
  uma rejeição após o envio de A/B e verifica as fontes e o BPM
  da sessão anterior. Sintaxe JS e `git diff --check` passaram.
- A swap permanece em cerca de 92%. O roteiro com injeção de falha
  aguarda a recompilação WASM e a validação no navegador.

### Localização de erros, estados e nomes de autoria

- Os diagnósticos da interface e dos workers ganharam traduções
  PT/EN/FR/ES para leitura de projetos, ZIP inválido, restauração
  de BLADE e FORM, TRACK MASTER, catálogo e limites de áudio.
  Os erros com comando ou posição no JSON mantêm o identificador
  do comando ou o número do byte ao mudar de idioma. O histórico
  de atividade reapresenta esses erros no idioma ativo.
- Nomes escritos pelo usuário ficam literais nas cenas, nos takes
  e na biblioteca. Um nome de cena `COPY` permanece `COPY` no
  francês enquanto o botão de copiar exibe `COPIER`. Os estados
  das faixas de álbum e o manifesto acompanham o idioma selecionado.
- A auditoria em Node passou pelas mensagens literais emitidas
  no JS principal, no AudioWorklet e nos workers de projeto e
  mastering. O codec C++ WASM existente produziu um erro de
  projeto inválido, e o teste confirmou a mensagem nos quatro
  idiomas. Também passaram as checagens de mensagens compostas,
  deslocamento de JSON e preservação do nome de cena. O roteiro
  Chrome inclui o erro no status e no histórico e a troca de
  idioma com uma cena de nome personalizado.
- A compilação servida continua na versão anterior. A sequência
  de testes C++, Firefox e Chrome aguarda a recompilação quando
  a swap estiver dentro do limite do estúdio.

### Organização de ASSISTED e MOTIF MEMORY

- As capturas existentes do mesmo projeto A/B em 1920×1006
  serviram de referência para o monitor único. A área de ASSISTED
  e motivos está abaixo da parte visível na captura de abertura.
  A ordem das suas faixas foi conferida em `MainComponent::resized`
  do JUCE e aplicada no HTML e no CSS web.
- Em janelas largas, os controles de ASSISTED seguem a ordem
  nativa. Uma segunda faixa reúne semente, aplicar, rewind, BPM
  mínimo, BPM máximo e variação. Os três valores aceitam ajuste
  pelo slider ou pelo campo numérico. A faixa de MOTIF MEMORY
  reúne os oito slots, nome e ações, com oito travas na linha
  seguinte. As faixas quebram em larguras estreitas.
- A checagem em Node confirmou a ordem dos elementos, os
  rótulos associados, a sincronização dos campos e sliders, e
  o ajuste dos limites BPM. O Chrome foi preparado para comparar
  as linhas, largura e ausência de corte a 1920, 1480, 1092 e
  390 px. Sintaxe JS e `git diff --check` passaram.
- A geometria da versão atual e as capturas lado a lado ainda
  dependem da recompilação e da execução no navegador. A swap
  está em cerca de 91%, acima do limite de 50% do estúdio.

### Validação integrada da cópia isolada — 11 de dezembro de 2026

- Com a swap liberada, compilei os três módulos WASM e o núcleo nativo
  em Release, com uma tarefa de compilação por vez. Mantive os logs em
  `.local-build/web-qa`. Os testes nativos de sessão e gravação passaram.
  Golden render e estresse também foram executados numa cópia limpa de
  `a057300` com GCC 13.3 em Release. Ambos divergem dos valores gravados
  nas respectivas fixtures nessa cópia. As assinaturas da versão atual
  coincidiram com as da base limpa (`7580803864361029375` e
  `9307927794455396324`) depois de preservar a leitura histórica dos
  limites dos bancos válidos no motor. As fixtures ficaram intactas.
- O AudioWorklet agora rejeita comandos desconhecidos antes da chamada
  ao WASM. A rejeição exercitou o caminho de recuperação depois que
  a troca já havia enviado as fontes novas. Também corrigi a largura
  dos controles de FORM, das fatias e das vozes virtuais e o título
  em inglês de TRACK MASTER.
- A suíte direcionada do Chrome confirmou a primeira abertura sem
  fontes, restauração de A/B e dos perfis independentes, recuperação
  após rejeição, corte e UNDO, PAN pela telemetria, LEGACY, gravações
  PCM16/PCM24/FLOAT32, e ausência de corte nos controles testados a
  1920, 1480, 1092 e 390 px.
- As capturas locais `web-matched-project-1920x1006-20261211.png` e
  `web-assisted-voices-1920x1006-20261211.png` estão em
  `.local-build/web-qa`. A comparação com a referência JUCE do mesmo
  projeto ainda mostra diferenças nas proporções das faixas e na
  densidade dos controles.
- Os roteiros completos passaram no Chrome e no Firefox 162 em Linux.
  Ambos abriram WAV, AIFF PCM, FLAC, Ogg Vorbis e MP3 e exercitaram
  biblioteca, projeto portátil, TRACK MASTER, ALBUM MASTER e a
  interface em PT/EN/FR/ES. O Chrome também verificou restauração do
  histórico de BLADE no IndexedDB, XY ao vivo e em loop, edição de
  FORM, ASSISTED/MOTIF, vozes virtuais e exportação PCM24. A gravação
  com PAN totalmente à esquerda mediu picos de 3.007.285 à esquerda
  e 5 à direita, em unidades PCM24. Os picos incluem a quantização
  e o ruído residual da codificação.
- No roteiro Firefox, a comparação dos limites de fatia usa
  `valueAsNumber` para aceitar a representação decimal própria do
  navegador. A execução final confirmou os limites e concluiu os
  demais testes. Logs em `chrome-current-targeted-verified.log`,
  `chrome-current-full-verified.log` e `firefox-current-full-final.log`.

### Abertura de ASSISTED comparada com o JUCE

- Comparei o estado e doze segundos de saída estéreo a 48 kHz do
  mesmo ZIP A/B. O núcleo nativo leu o ZIP e usou o perfil ao vivo
  do standalone. O worklet recebeu a mensagem capturada no Chrome
  após abrir o mesmo ZIP. A primeira diferença relevante surgiu
  entre 3,9 e 4,0 s. A leitura dos estados isolou o campo
  `gesture.assistedPerformer.enabled`. O JUCE carrega os ajustes com
  ASSISTED desarmado, e a web voltava a armar a automação gravada.
- A abertura explícita de ZIP e `.navalha` na web agora segue a
  mesma regra do JUCE. A telemetria trata a semente e o estado de
  ASSISTED do WASM como inteiros de 32 bits sem sinal. O codec C++
  recupera os valores em que versões web anteriores gravaram a
  representação com sinal. O teste C++ de sessão confirma o
  valor recuperado e a reexportação. A documentação local da
  versão web descreve como voltar a armar ASSISTED.
- A repetição com os três WASM e o standalone Release recompilados
  confirmou 576.000 quadros estéreo idênticos a 48 kHz, primeiro
  com ASSISTED desarmado na abertura e depois com ASSISTED armado
  nas duas versões. A diferença RMS e a diferença máxima foram
  zero nos dois casos. Passaram o teste de sessão, o de gravação
  e os roteiros completos do Chrome e do Firefox após a correção.
  Logs em `dsp-matched-final.log`, `dsp-matched-armed-final.log`,
  `chrome-dsp-full.log` e `firefox-dsp-full.log`.
- Com ASSISTED armado, estendi a comparação offline para 90 s.
  Os 4.320.000 quadros estéreo coincidiram amostra por amostra.
  Com B silenciada no estado do ZIP e novamente com A e B audíveis,
  ambas as comparações deram diferença RMS e máxima iguais a zero.
  Com A e B audíveis, os picos nativos/WASM foram 0,534274 à
  esquerda e 0,164468 à direita. A comparação mede o sinal do motor
  antes da saída pelo dispositivo de áudio. Resultados em
  `dsp-matched-90s-retry.log` e
  `dsp-matched-both-audible-90s.log`. O teste nativo adicional de 31 s
  também produziu a mesma
  assinatura e o mesmo pico na base limpa e na cópia atual.

### Cabeçalho e biblioteca em monitor único

- Em larguras a partir de 1800 px, a linha da marca ocupa 60 px,
  o transporte lateral acompanha a altura da referência e os botões
  da biblioteca ganham área de clique. A biblioteca tem o título
  localizado de AUDIO LIBRARY. A lista ocupa toda a coluna mesmo
  quando vazia e mantém o nome acessível.
- O roteiro de geometria do Chrome verificou a largura da lista
  vazia em relação à busca e reconferiu as quatro larguras. A
  comparação visual atualizada está em
  `.local-build/web-qa/web-matched-project-1920x1006-20261211.png`.
- As suítes completas passaram novamente no Chrome e no Firefox.
  Evidências em `chrome-layout-targeted.log`, `chrome-layout-full.log`
  e `firefox-layout-full.log`.
- Na captura Chrome em 1480×1006 com fontes A/B e a pasta de áudio
  aberta, a coluna principal mede 1043 px e o inspetor 340 px. A
  marca e as ações de projeto permanecem numa única faixa de 73 px.
  Essa largura mínima conserva as linhas de transporte e os controles
  acessíveis sem corte. A captura já existente de 1480 px mantém o
  inspetor, as duas formas de onda, o editor de fatias, ORDER, GESTURES,
  FORM e XY na ordem de trabalho.
- A próxima comparação visual deve usar a mesma pasta nas duas
  versões, medir as proporções de FORM e GESTURES e comparar
  tipografia e controles. A próxima rodada de áudio deve incluir
  variações de PAN e escuta prolongada pelo dispositivo real.
  Safari permanece adiado.

### Comparação de 90 segundos com ambas as fontes — 12 de dezembro de 2026

- Parti do mesmo ZIP A/B e alterei apenas o mute de B no manifesto
  de comparação para ouvir as duas fontes. Chrome capturou as fontes
  decodificadas e os comandos reais enviados ao worklet. O motor nativo
  abriu o mesmo ZIP, no mesmo sample rate, com ASSISTED armado nos dois
  lados.
- O render offline de 90 s deu diferença RMS igual a zero e diferença
  máxima igual a zero nos 4.320.000 quadros estéreo. Os picos de ambas
  as versões foram 0,534274 à esquerda e 0,164468 à direita. Evidências
  em `dsp-matched-both-audible-90s.log` e
  `chrome-dsp-both-audible-capture.log`.

### Verificação da janela JUCE na tela real — 12 de dezembro de 2026

- Abri o standalone Release com `NAVALHA2_SETTINGS_DIR` apontando para
  `.local-build/web-qa/juce-parity-20261212/config`, mantive as
  preferências do usuário fora da captura e alternei o app para monitor
  único. Não usei Xephyr. A captura
  `.local-build/web-qa/juce-parity-20261212/single-monitor.png`
  confirma a composição atual e o inspetor de biblioteca à direita.
- Tentei abrir o ZIP A/B da comparação pelo seletor nativo. O campo
  `file:` interceptou Ctrl+V como uma operação de colagem de imagem,
  por isso o projeto pareado não foi carregado nessa janela. Não tomo
  essa captura vazia como evidência de comparação de conteúdo. A
  comparação preenchida naquela tentativa ainda dependia do screenshot
  JUCE de 10 de dezembro e do screenshot web de 11 de dezembro, ambos
  em 1920×1006. A restauração bem-sucedida do mesmo ZIP está registrada
  na seção seguinte; a comparação visual lado a lado continua pendente.

### Restauração do ZIP A/B no standalone JUCE — 12 de dezembro de 2026

- Reabri o standalone Release com as preferências isoladas de QA e usei
  a opção de linha de comando já implementada, `--abrir <arquivo.zip>`,
  para abrir `.local-build/web-qa/matched-dsp-both-audible.zip`. Isso
  contornou o seletor nativo, sem modificar o arquivo de comparação.
- O log do app confirmou `PROJECT OPENED | matched-dsp-both-audible.zip`;
  a interface exibiu as formas de onda nas áreas SOURCE A e SOURCE B.
  O engine reportou áudio conectado em 44,1 kHz e zero drops na
  observação. O projeto iniciou com o transporte em reprodução; parei-o
  após confirmar a restauração. Essa observação visual confirma abertura
  e carregamento das fontes, mas não confirma escuta humana pelo dispositivo.
- Evidência única da abertura: `.local-build/web-qa/juce-parity-20261212/project-loaded.png`.
  A comparação de áudio offline de 90 s, documentada acima, continua sendo
  a verificação de paridade do sinal; ouvir pelo dispositivo real e a
  comparação visual preenchida e lado a lado permanecem pendentes.

### Restauração do relógio do transporte — 12 de dezembro de 2026

- No mesmo ZIP, a automação iniciou PLAY, esperou mais de um segundo e
  reabriu o projeto. O transporte parava corretamente na web, mas o relógio
  conservava `00:00:01`; o comportamento era visível sem depender de captura.
- Após substituir as fontes com sucesso, a web agora zera o tempo exibido,
  o cursor das ondas e o indicador de passo. O carregamento de projeto JUCE
  também zera o relógio junto da restauração da sequência parada.
- O caso direcionado no Chrome confirmou, com o ZIP A/B, status PARAR,
  relógio `00:00:00`, PLAY desarmado e STOP ativo após reabrir durante a
  reprodução (`node .local-build/web-qa/check.mjs
  --open-project-stops-transport .local-build/web-qa/matched-dsp-both-audible.zip`).
  O standalone Release compilou com
  `cmake --build .local-build/plugin-build --target Navalha2Juce --parallel 1`;
  a primeira janela de 300 s expirou em 85% durante a recompilação dos módulos
  JUCE, e a retomada incremental concluiu com sucesso. Nenhum áudio foi
  monitorado fisicamente nesta rodada.
- Próximos passos: revisar o layout JUCE/web com o mesmo estado e verificar
  escuta pelo dispositivo real; Safari continua adiado.

### Cabeçalho de monitor único e exemplo com fontes A/B — 12 de dezembro de 2026

- Ajustei a composição desktop da web para seguir o cabeçalho do JUCE:
  logo à esquerda, comandos de projeto no centro e HERITAGE/AUDITION à direita.
  OPEN, salvar `.navalha`, exportar ZIP e LEGACY I/O permanecem diretamente
  acessíveis. A faixa superior conserva os cinco workspaces, idioma, tutorial,
  LEARN e SOBRE; removi apenas o seletor de modo single-monitor da web. O
  salvamento no navegador, a restauração e o exemplo web ficam em MAIS. Não
  implementei o seletor dual-monitor.
- A validação Chrome em viewport 1920×1006 confirmou a faixa de cinco
  workspaces, o posicionamento do logo, do módulo de projeto (430 px) e do
  módulo Heritage, e a abertura de MAIS com as funções web ainda acessíveis.
  A opção single-monitor da web fica oculta; o controle dual-monitor do JUCE
  não foi implementado. O fluxo vertical medido foi sequenciador, fontes,
  ORDER/GESTURES, FORM, XY e editor de cena (Y=50, 251, 618, 713, 768 e
  936 px). O teste percorreu PT/EN/FR/ES e verificou o rótulo localizado.
  Comando:
  `node .local-build/web-qa/check.mjs --desktop-ui-parity`. A saída foi
  conferida no terminal; não foi criada captura de tela.
- Completei a altura do inspetor para coincidir com a tela útil em 1920×1006:
  largura 340 px em x=1557, transporte 78 px, biblioteca 318 px, atividade
  170 px e mixer 364 px. Esses módulos passam a ocupar a lateral até o fim da
  janela, como o trilho JUCE. O log se expande sem ultrapassar seu painel e a
  biblioteca rola internamente quando a janela fica mais baixa. O conteúdo dos
  três painéis cabe sem overflow no viewport validado. A fonte do navegador no
  Linux usa explicitamente DejaVu Sans Mono, a família configurada pelo JUCE.
- Substituí o ZIP sintético de QA por
  `.local-build/web-qa/Navalha2-Exemplo-Sampler.zip`. O projeto tem duas fontes
  diferentes derivadas dos WAVs `~/Music/navalha3_a.wav` (27,12 s) e
  `~/Music/navalha_3.wav` (49,19 s), estéreo float32, 44,1 kHz. O ZIP portátil
  usa armazenamento sem compressão, conforme exigido pelo importador, e mede
  cerca de 26,9 MB. As fontes originais não foram alteradas nem copiadas para
  os arquivos versionados/publicados; esse exemplo é apenas para a prévia
  local e validação do usuário.
- O Chrome abriu o ZIP, confirmou os nomes A/B e as duas formas de onda
  desenhadas, iniciou PLAY e, ao reabrir o projeto, confirmou que o transporte
  parou e o relógio voltou a zero. Isso verifica importação e a sequência de
  estado; não substitui a escuta humana das novas fontes pelo dispositivo.
- Para testar na prévia local, abra
  `http://127.0.0.1:8766/Navalha2-Exemplo-Sampler.zip` pelo botão “Abrir
  projeto” (não “Escolher pasta”). O servidor serve apenas o bundle local; não
  houve publicação. Próximo passo: escutar este exemplo pelo dispositivo real
  e refinar as proporções/tipografia menores com o app aberto ao lado. Safari
  continua adiado.

### Paridade vertical de fatias e FORM — 13 de dezembro de 2026

- Reorganizei o editor A/B de fatias para aparecer uma única vez entre as
  ondas e ORDER, como no fluxo do JUCE. Em telas largas, o seletor troca a
  fonte ativa e os controles avançados ficam em MAIS. Em telas menores, os
  controles voltam ao bloco da fonte correspondente.
- Ajustei a faixa FORM para 44 px, a mesma altura usada pelo `Main.cpp` do
  JUCE. PREPARE/ondas agora ocupa os mesmos 270 px definidos pelo JUCE. Também
  alinhei as três linhas do sequenciador ao código JUCE: controles principais
  44 px, timing 40 px e passos 48 px. Na geometria Chrome de 1920×1006, o
  módulo PREPARE começa em y=272; fatias começam em y=560 e medem 46 px; ORDER
  começa em y=607 e mede 44 px; GESTURES mede 48 px; FORM começa em y=713 e
  termina em y=757. O painel XY mede 176 px, com cabeçalho de 44 px e área
  interativa de 130 px, conforme
  `Main.cpp`; FORM termina na posição em que começa o XY. As duas colunas de
  FORM cabem dentro da faixa sem overflow.
- Validei a troca de fonte A→B→A no editor de fatias e o menu MAIS em PT/EN/FR/ES.
  O Chrome confirmou novamente que abrir o ZIP de exemplo com PLAY ativo para
  o transporte e zera o relógio. Comandos: `node .local-build/web-qa/check.mjs
  --desktop-ui-parity` e `node .local-build/web-qa/check.mjs
  --open-project-stops-transport .local-build/web-qa/Navalha2-Exemplo-Sampler.zip`.
  Essas verificações são automatizadas; não representam escuta humana pelo
  dispositivo. A comparação visual preenchida com o app e a revisão restante
  de densidade/tipografia seguem pendentes.
- Para fechar os 15 px excedentes que a medição anterior havia encontrado,
  reduzi a margem abaixo da faixa de estado de 14 para 4 px e o preenchimento
  inferior do PREPARE para 1 px. O Chrome confirmou altura total de 270 px e
  validou que a segunda onda e os botões WAVE EDIT permanecem dentro do módulo.
  Isso reposicionou o editor de fatias, ORDER, FORM e XY 14 px acima da medição
  anterior. Na rodada seguinte, alinhei as alturas das três linhas do
  sequenciador com o JUCE; isso deslocou os módulos abaixo 20–21 px para baixo.
  As coordenadas atuais y=560/607/713/757 substituem as medições anteriores.
- Apontei a ausência do rodapé principal: o crédito existia em SOBRE, mas não
  na janela base como no JUCE. Acrescentei o rodapé fixo com a autoria de
  NAVALHA (Glerm Soares, 2009), a atualização por Lúcio Araújo (2026), a
  referência PD v0.28.1, a versão WebAssembly 0.2.2 e GPL-3.0-or-later. Em
  1920×1006 ele ocupa os 14 px inferiores; o inspetor termina em y=992 para
  não ficar por baixo do crédito. Ele permanece fixo ao rolar a página; em
  telas estreitas o texto pode ser rolado horizontalmente. Com essa reserva,
  o inspetor mede 948 px: transporte 78, biblioteca 312, atividade 170 e
  mixer 364 px. Essas alturas substituem a medição anterior de 954 px, que não
  reservava a faixa de créditos.

### Auditoria de diferenças JUCE × navegador — 13 de dezembro de 2026

- Revi `Main.cpp`, `apps/web/index.html`, `instrument.js`, `style.css`, a tabela
  de localização e os roteiros locais de QA. O fluxo funcional disponível nos
  dois alvos cobre as fontes A/B, sequenciador/macros, fatias, mixer, FORM,
  Assisted/Motif, XY, vozes, takes e mastering. O histórico de validação registra
  render A/B amostra por amostra em 90 s, persistência/projetos, PAN, formatos de
  áudio testados no Chrome/Firefox e interface em PT/EN/FR/ES.
- Corrigi duas diferenças exteriores enquanto fazia a auditoria: o seletor de
  workspaces da web agora permanece no topo durante a rolagem, como a navegação
  fora do viewport JUCE; e acrescentei o rodapé com créditos/licença. A checagem
  Chrome `--desktop-ui-parity` confirmou a barra no topo e o rodapé no limite da
  viewport depois de rolar 500 px. Também mediu, a 1920×1006, 44/40/48 px para
  as linhas do sequenciador, 270 px para PREPARE, 46 px para fatias, 44/48 px
  para ORDER/GESTURES, 44 px para FORM, 176 px para XY e 948 px para o inspetor.
- Diferenças visuais que ainda permanecem:
  - O código-fonte web agora tem barras L/R com picos do motor, mas o artefato
    executável ainda não foi reconstruído nem validado. O estado de conexão do
    JUCE também continua sem controles equivalentes na faixa web.
  - O JUCE desenha as duas fontes numa área de onda combinada. A web usa duas
    telas `canvas` e um divisor de 12 px entre elas. As formas, rótulos e a área
    de arraste ainda não são pixel a pixel equivalentes.
  - A rolagem da web ainda pertence ao documento inteiro; no JUCE, o conteúdo
    central rola dentro de `juce::Viewport`. O topo de workspaces, o rodapé e o
    inspetor permanecem visíveis na web, mas a barra de rolagem e a área útil
    não têm o mesmo comportamento.
  - Os controles HTML mantêm diferenças de tipografia, foco, bordas, tamanho
    de clique e comportamento do seletor em relação aos widgets JUCE.
- Diferenças de plataforma, mantidas como tais: a web depende de permissão de
  arquivo/pasta e das APIs/codecs do navegador, usa AudioWorklet/Web Audio e
  armazenamento local do navegador; o standalone acessa arquivos e dispositivos
  de áudio pelo JUCE. Save/Restore de navegador, exemplo embutido e operações
  portáteis ZIP são extras específicos da web. A janela dual-monitor continua
  deliberadamente fora do alvo.
- O modo direcionado de geometria Chrome foi executado nesta auditoria e passou.
  Não executei a suíte integrada completa nem Firefox novamente: o preflight
  registrou swap em 1,8 de 2,0 GiB (90%), acima do limite de 50% do procedimento
  de recursos. Os testes completos anteriores permanecem no histórico, mas não
  substituem uma repetição após a swap voltar ao limite seguro.
- Próximos itens concretos de paridade: reconstruir e validar os medidores L/R;
  aproximar a composição e interação do divisor de ondas; depois decidir se
  vale encapsular o centro num scroller próprio para igualar o viewport JUCE.
  Fazer uma comparação visual direta só com uma captura de cada versão do mesmo
  projeto, sem galeria repetida. Nenhum commit, push ou publicação foi feito.

### Medidores L/R e divisor web — build e validação — 13 de dezembro de 2026

- A faixa de estado web agora recebe os picos L/R reais por
  `AudioEngine::consumeOutputPeak()`, além da telemetria RMS/true peak já
  existente. O protocolo de telemetria cresceu de 23 para 25 valores; as 23
  posições anteriores mantêm sua ordem para não deslocar os controles atuais.
- `apps/web/index.html` e `style.css` incluem duas barras lineares com rótulos
  dBFS, e `instrument.js` reproduz o envelope de decaimento JUCE (`×0,86`) e a
  indicação vermelha por 60 quadros de telemetria quando o limitador atua ou
  há amostras não finitas.
- O Emscripten 4.0.10 compilou os módulos de áudio, projeto e mastering em
  `.local-build/web`. Os arquivos estáticos finais foram sincronizados com as
  fontes em `apps/web/`; os módulos WASM não foram alterados depois do build.
- O primeiro Chrome geometry check encontrou o módulo PREPARE 8 px mais alto
  porque a placa de texto do divisor participava da altura da linha. Posicionei
  a placa absoluta sobre o divisor, como no JUCE. A medição voltou a confirmar
  PREPARE 270 px, faixa de estado 44 px e divisor 12 px em 1920×1006. O marcador
  mede 198×20 px, alinha à direita e tem texto curto em PT/EN/FR/ES.
- A suíte integrada Chrome passou com o demo A/B: as barras L/R receberam
  picos acima de zero nos dois canais durante reprodução; também passaram o
  redimensionamento do divisor por teclado/ponteiro, reset, localização FR, seletor de idioma,
  formatos Ogg/AIFF/FLAC/MP3/WAV, importação .nvl/.ptn, persistência de estado,
  FORM/Assisted, takes, mastering, project ZIP e layouts desktop/móvel. A
  checagem `--desktop-ui-parity` confirmou o módulo de 270 px e as medidas
  existentes do cabeçalho, inspetor, rodapé, ORDER, GESTURES, FORM e XY.
- Atualizei os seletores do roteiro local `.local-build/web-qa/check.mjs` para
  apontar aos controles ativos depois que o código move o editor de fatias e os
  cortes avançados para o painel global/menu. Os resultados de áudio e
  redimensionamento passaram após essa correção do roteiro.
- `node --check` passou em `instrument.js`, `navalha-worklet.js` e
  `localization.js`; `git diff --check` passou; `cmp` confirmou que a prévia
  local corresponde a `index.html`, `instrument.js`, `localization.js`,
  `navalha-worklet.js` e `style.css`.
- O preflight após a limpeza registrou 8,5–9 GiB disponíveis, swap em 256 KiB
  de 2 GiB e 910 GiB livres no volume. O build usou `EMCC_CORES=1` pelo script;
  o navegador automatizado foi executado isoladamente, sem builds concorrentes.
- Permanecem diferenças de paridade: as ondas ainda são dois `canvas` em vez
  do componente único JUCE, a rolagem central segue a do documento e widgets
  HTML não reproduzem completamente foco, bordas e comportamento dos controles
  nativos. O próximo alvo visual é compor as duas ondas e o seletor de arraste
  como uma área compartilhada sem alterar a edição A/B. Dual-monitor continua
  fora do escopo.
- Também aproximei o marcador do divisor: alinhado à direita, placa escura de
  198×20 px e texto curto localizado nos quatro idiomas, como o marcador JUCE.
  A medição do layout e a inspeção visual via Chrome passaram.

### Realce visual das fontes A/B — 14 de dezembro de 2026

- Alinhei as bordas das ondas com a seleção JUCE: a faixa ativa tem contorno
  de 2 px e fundo na cor da fonte; a inativa mantém uma borda de 1 px misturada
  com o acento A/B. O contorno B usa o vermelho `#e01820` do motor, enquanto
  os rótulos conservam o tom claro usado para leitura.
- O destino de drag-and-drop agora recebe preenchimento e contorno de 2 px na
  cor da fonte A/B, em correspondência ao realce temporário do componente JUCE.
  A edição de faixa, blade, fatias e reprodução permanecem nos mesmos alvos.
- `waveform.js` agora desenha o conteúdo dentro do recuo JUCE de 4 px na
  horizontal e 3 px na vertical. O cálculo de ponteiro de `instrument.js` usa
  a mesma área interna para que região, fatias e BLADE continuem alinhados com
  o que é desenhado. Fontes atualizadas foram sincronizadas para `.local-build/web`.
- Em 14 de dezembro, `node .local-build/web-qa/check.mjs --desktop-ui-parity`
  passou em Chrome a 1920×1006. Além da geometria anterior, verificou as
  larguras/cores do contorno ativo e inativo e a cor/fundo do destino de
  arraste. A suíte integrada Chrome também passou após o ajuste de recuo,
  cobrindo os fluxos de reprodução, edição e importação já listados acima.
  `node --check` e `git diff --check` passaram.
- A leitura de duração/posição agora é desenhada dentro do canto superior
  direito de cada onda, sobre uma placa escura com a cor A/B, seguindo a
  posição usada pelo `WaveformComponent`. O texto continua disponível no DOM
  para acessibilidade, mas não ocupa uma linha visual separada. A checagem
  `--desktop-ui-parity` passou novamente após a alteração; confirmou PREPARE
  em 270 px, faixa de status em 44 px e a geometria geral do layout.
- Nesse checkpoint ainda havia duas telas `canvas`; a seção seguinte registra
  a substituição pelo canvas compartilhado. O próximo alvo visual passou a ser
  alinhar o scroller central à `juce::Viewport`.

### Canvas compartilhado para as fontes A/B — 14 de dezembro de 2026

- Substituí os dois elementos `canvas` independentes por um canvas com duas
  lanes, no mesmo desenho do `WaveformComponent` JUCE. A pintura usa um divisor
  interno de 12 px e mantém o recuo de 4×3 px, contornos ativos/inativos,
  realce de drop, extremos estéreo, região, cortes, playhead e leitura de tempo.
- A posição vertical da interação seleciona A ou B; o cálculo horizontal usa
  o mesmo recuo que a pintura. O seletor continua acessível por teclado e
  ponteiro, aceita reset por duplo clique e preserva as operações de região,
  fatia, BLADE/UNDO e drag-and-drop para a lane correspondente. Os cabeçalhos
  e leituras acessíveis continuam no DOM.
- A checagem `node .local-build/web-qa/check.mjs --desktop-ui-parity` passou em
  Chrome a 1920×1006: PREPARE tem 270 px, status 44 px, e a suíte verificou
  pixels de A/B e mudança visível do alvo de drop no mesmo canvas. A suíte
  integrada completa também passou, cobrindo idiomas, edição, divisor,
  biblioteca, WAV/AIFF/FLAC/Ogg/MP3, projetos, reprodução, gravação, FORM,
  Assisted, takes e mastering. O roteiro local foi atualizado para as novas
  coordenadas e a nova estrutura visual.
- `node --check` passou em `instrument.js`, `waveform.js` e no roteiro local;
  `cmp` confirmou os três arquivos estáticos em `.local-build/web` iguais às
  fontes; `git diff --check` passou. Não houve build de WASM: a mudança altera
  apenas JavaScript, CSS, testes locais e documentação.
- No preflight da suíte: 8,1 GiB disponíveis, swap usada em 259 MiB de 2 GiB e
  910 GiB livres no volume. A suíte terminou sem exceções JavaScript.
- A diferença visual seguinte é a rolagem central da página frente ao
  `juce::Viewport`; tipografia, foco e comportamento de alguns controles HTML
  também ainda diferem dos widgets nativos. Dual-monitor segue fora do escopo.

### Viewport central web — 14 de dezembro de 2026

- No desktop largo (1480 px ou mais e pelo menos 700 px de altura), limitei o
  workspace à altura útil entre a navegação e os créditos. O deck central agora
  rola dentro dessa área, enquanto a navegação e o inspetor permanecem no lugar;
  o fluxo de documento foi mantido abaixo desse breakpoint.
- As ações EDITAR, COMPOR, TOCAR, MIX e TAKES passaram a usar o deck como alvo
  de rolagem. COMPOR e TAKES posicionam o módulo de destino; os outros retornam
  ao topo. Clicar outra vez na ação ativa limpa o atalho e retorna ao topo.
- Em Chrome 1920×1006, `--desktop-ui-parity` confirmou deck e workspace com
  942 px, inspetor com 948 px e créditos fixos a partir de y=992. Testou as
  cinco rotas, a rolagem interna do deck, o retorno ao topo e que a navegação
  não altera `window.scrollY`. O teste também repetiu as medidas de PREPARE,
  ondas, ORDER, GESTURES, FORM, XY e a faixa lateral.
- A primeira execução mostrou que a altura mínima da régua lateral expandia o
  workspace; ajustei a régua para quatro linhas dentro do viewport e alinhei a
  altura do deck ao workspace. O `node --check` e `git diff --check` passaram.
  Não houve recompilação WASM: a mudança é CSS/JavaScript e QA local.
- Diferenças restantes: a rolagem do documento ainda pode existir para conteúdo
  externo ao deck; o scroll independente cobre o deck central apenas no desktop
  largo. Tipografia, foco, bordas e comportamento de widgets HTML ainda diferem
  dos controles JUCE. Nenhum commit, push ou publicação foi feito.

### Estados Arcade de botões e foco — 14 de dezembro de 2026

- Aproximei a superfície padrão dos botões do `ArcadeLookAndFeel`: gradiente
  vertical escuro, canto de 3 px e contorno amarelo no hover. Estados ativos e
  controles semânticos já definidos (PLAY, REC, seleção) conservam seus estilos.
- O foco de teclado agora usa o amarelo-claro `#fff08a` com recuo de 1 px,
  também aplicado a campos, seletores e rótulos que contêm um seletor de arquivo.
  A seleção de texto nos campos usa o amarelo translúcido do JUCE.
- O Chrome `--desktop-ui-parity` confirmou o raio, gradiente, cor e recuo do
  foco computados, além da geometria do viewport e das rotas de workspace.
  `node --check`, sincronização de CSS com `.local-build/web` e
  `git diff --check` passaram. Sem recompilação WASM.
- Estes ajustes aproximam os estados comuns; ainda falta comparar e refinar
  cada família de controle nativo (sliders, menus, campos e estados ativos) em
  captura direta do mesmo projeto. Não houve commit, push ou publicação.

### Selects e sliders Arcade — 15 de dezembro de 2026

- Os selects agora usam a superfície `Arcade::surface` (`#101313`) e uma seta
  SVG amarela desenhada no CSS, mantendo a lista de opções e a navegação de
  teclado do elemento nativo. A opção marcada usa o amarelo com texto escuro.
- Os sliders horizontais usam trilho steel de 4 px e thumb amarelo circular de
  12 px, com regras para Chromium e Firefox. Mantêm os limites, valores e eventos
  dos `input[type=range]` existentes.
- Em Chrome 1920×1006, `--desktop-ui-parity` confirmou aparência do select,
  seta, fundo, trilho, thumb e cor do tema, além dos estados Arcade e geometria
  anteriores. `node --check`, sincronização de `.local-build/web` e
  `git diff --check` passaram. O teste lê estilos calculados/declarados; não foi
  uma comparação de pixels em captura. Nenhum build WASM, commit ou publicação.
- A checagem `getComputedStyle` do Chrome não expõe os pseudos internos
  `::-webkit-slider-*` como propriedades finais e devolveu as dimensões do
  elemento. O roteiro então verifica as declarações CSS dos pseudos e confirma
  separadamente `appearance:none` e a variável de acento aplicada.
- Próximo foco: inspecionar capturas comparáveis para afinar tipografia e
  densidade dos formulários, menus abertos e sliders com valores diferentes.

### Campos numéricos e de texto — 16 de dezembro de 2026

- Alinhei os campos numéricos com as caixas de valor dos sliders JUCE: fundo
  `#080a0a` e borda Arcade. Campos textuais e busca usam o tom dourado suave,
  borda dourada dessaturada e cursor `#fff08a`, seguindo
  `styleEditableTextField()`; a semente de timing conserva seu tema específico.
- O roteiro local ganhou verificações para as cores computadas de número,
  texto, borda e caret. A prévia estática foi sincronizada; `node --check`,
  `cmp` e `git diff --check` passaram.
- O Chrome ficou pendente: o preflight mostrou swap em 1,8 de 2,0 GiB (90%),
  acima do limite de 50% do procedimento de recursos. Não afirmo validação
  visual ou funcional desses campos até repetir a checagem quando a swap estiver
  em condição segura. Nenhum build WASM, commit ou publicação.

### Rota de publicação da aplicação web — 20 de dezembro de 2026

- Confirmei que `apps/web/build.sh` produz os três módulos WASM e ativos em
  `.local-build/web`, mas `.github/workflows/deploy-site.yml` publica somente
  `docs/site/`. Portanto, o app de navegador atual não está no artefato das
  páginas e nenhuma página pode apontar para ele ainda.
- Criei `packaging/web/stage-site.sh` para exigir os 19 ativos da aplicação,
  recusar módulos `.part.wasm` e uma rota de destino preexistente, copiar para
  `site-dist/web/` e conferir os arquivos copiados. `bash -n`, `--help`,
  `--check-only .local-build/web` (19 ativos presentes) passaram. A cópia para
  `.local-build/site-dist-web/web` também foi executada: 21 arquivos no total,
  incluindo os 19 obrigatórios, e 29 MB no staging; os três módulos WASM
  estão completos e não há `.part.wasm`.
- Registrei a porta de publicação em `docs/site/README.md`: validar Chrome e
  Firefox; compilar WASM num job controlado com Emscripten 4.0.10; incluir os
  ativos num caminho estático dedicado; acrescentar entrada EN/PT/FR/ES; então
  conferir os assets, MIME WASM, AudioWorklet, permissões e ZIP no HTTPS.
- Após a limpeza de swap, o preflight registrou 7 GiB disponíveis, 154 MiB de
  swap usada em 2 GiB e 910 GiB livres no volume. A checagem Chrome
  `--desktop-ui-parity` passou em 1920×1006, verificando geometria, cinco rotas
  de workspace, scroll interno, canvas A/B, botões Arcade, selects, sliders e
  campos. A suíte ampla havia passado antes deste checkpoint; Firefox ainda
  precisa ser repetido após as últimas diferenças visuais.
- Não acrescentei workflow nem alterei páginas públicas. Antes de automatizar o
  build remoto, estimar minutos de Actions e frequência esperada conforme a
  regra transversal de recursos; o app continua sem rota publicada e sem link
  no site.

### Estado do motor de áudio no navegador — 25 de dezembro de 2026

- A faixa de áudio web agora acompanha `AudioContext.state`: mostra pronto antes
  de iniciar, conectado em execução, suspenso quando o navegador pausa o
  contexto, desconectado depois de fechar/falhar, e indisponível sem
  `AudioWorklet`. O tooltip de conexão informa a taxa de amostragem. O estado
  aparece em quatro idiomas e os estados suspenso/desconectado usam o vermelho
  da identidade Arcade. Isso aproxima o indicador de conexão do `Main.cpp`, sem
  prometer ao navegador a seleção de dispositivo que é exclusiva do JUCE.
- O indicador agora é acionável: clique cria/inicializa o motor ou chama
  `AudioContext.resume()`; fica desativado se não houver suporte a
  `AudioWorklet`. O nome acessível e o tooltip têm tradução EN/PT/FR/ES.
- `node --check` passou nas duas fontes JS e nos JS sincronizados em
  `.local-build/web`; `cmp` confirmou JS e CSS iguais às fontes; `git diff
  --check` passou. Não houve recompilação WASM.
- Em Chrome headless, o QA direcionado confirmou PREPARE/WAVEFORM em 270 px e
  a faixa em 44 px. Clicou no novo controle, esperou o motor chegar a
  `connected` e confirmou nome visível/acessível em PT/EN/FR/ES sem perder o
  estado. A primeira execução mostrou uma regressão de 2 px; remover a altura
  mínima padrão do botão restaurou a geometria e a repetição passou.
- A suíte Firefox começou e passou por mastering, takes, log e localização, mas
  encontrou uma expectativa antiga no roteiro para a ordem do rótulo MASTER
  SAFE. Corrigi a expectativa local para corresponder ao rótulo já usado pelo
  Chrome e pela tabela de localização; não contei a suíte Firefox como aprovada.
  O anfitrião mantém outra sessão Firefox e uma VM ativa, então não iniciei uma
  segunda sessão pesada em paralelo conforme o procedimento de recursos.
- O preflight depois de limpar swap mostrou 10 GiB disponíveis, swap em 0/2
  GiB e 910 GiB livres no volume. O staging atualizado está em
  `.local-build/site-dist-web-20261225-final/web`: 19 ativos obrigatórios
  validados, 29 MB, com comparação byte a byte aprovada.
- Próximo passo: repetir a suíte Firefox quando a sessão Firefox existente for
  fechada; validar também a transição real `running → suspended → running`.
  Nenhum build WASM, commit, push ou publicação foi feito.

### Continuidade da validação web — 26 de dezembro de 2026

- O preflight atual registra 10 GiB disponíveis, swap em 191 MiB de 2 GiB e
  910 GiB livres. A consulta ao anfitrião confirmou Firefox ativo (processo
  principal com cerca de 1,3 GiB RSS), diversos processos de conteúdo e uma VM
  QEMU ativa. Não iniciei outra sessão Firefox.
- Corrigi no roteiro local a expectativa antiga do rótulo MASTER SAFE, alinhada
  à saída localizada que o Chrome já verifica. Acrescentei ao roteiro Firefox
  o teste de iniciar o motor pelo indicador e confirmar estado e nome acessível
  em PT/EN/FR/ES. `node --check` passou; a suíte completa continua pendente de
  execução quando o Firefox ativo for fechado.
- O Chrome já validou o clique, o estado `connected` e a troca dos quatro
  idiomas, além da geometria de 270/44 px. Continua faltando exercitar
  `running → suspended → running` num navegador e repetir a suíte Firefox.

### Fallback do indicador de áudio — 26 de dezembro de 2026

- Corrigi o caminho sem `AudioContext`/`AudioWorklet`: o indicador inicia já
  desativado, informa a indisponibilidade no tooltip localizado e não apresenta
  uma instrução de clique impossível. O listener agora captura também erros
  síncronos de inicialização.
- `node --check` passou nas duas fontes JS e cópias; `cmp` confirmou sincronismo
  com `.local-build/web`; `git diff --check` passou. O staging atualizado está
  em `.local-build/site-dist-web-20261226-audio-status/web`, com os 19 ativos
  requeridos verificados.
- Não repeti Chrome ou Firefox: o anfitrião mantém Firefox, vários processos de
  conteúdo e a VM QEMU ativos. O fallback sem suporte ainda precisa de uma
  simulação dinâmica, além do ciclo `running → suspended → running`.

### Medidor de saída localizado e avanço no Firefox — 26 de dezembro de 2026

- A execução Firefox confirmou o controle de áudio, estado conectado em
  PT/EN/FR/ES e encontrou dois problemas reais na atualização do medidor: o
  prefixo RMS ficava em inglês nas mensagens dinâmicas e `MASTER SAFE` aparecia
  duas vezes. Agora o prefixo RMS é traduzido e o estado aparece uma vez.
  O Firefox validou a mensagem completa em quatro idiomas antes de seguir.
- A suíte avançou em áudio, formatos WAV/AIFF/FLAC/Ogg/MP3, biblioteca, ZIP,
  memória e transformação. Encontrou ainda seletores antigos no próprio
  roteiro: canvases A/B separados, arquivos sob `.source` e o nome da Fonte B
  dentro desse painel. Atualizei os seletores para o canvas compartilhado e os
  cabeçalhos atuais. `node --check` passou; a repetição completa foi suspensa
  quando o usuário abriu o Firefox para uso interativo.
- As fontes JS foram sincronizadas com `.local-build/web` e os 19 ativos foram
  reestagiados em `.local-build/site-dist-web-20261226-meter-localized/web`.
  A repetição completa Firefox terminou sem falhas: incluiu o handoff do take,
  restauração IndexedDB, TRACK MASTER e render ALBUM MASTER PCM24. A suíte
  também testou a inicialização pelo indicador e o medidor localizado em quatro
  idiomas.
- Ampliei o roteiro local Firefox com a sequência `running → suspended →
  running` e um segundo carregamento que simula ausência de AudioWorklet. O
  roteiro usa um preload para capturar o AudioContext de teste. Preparei as
  mesmas verificações no roteiro Chrome, incluindo o fallback por query de QA.
  `node --check` passou nos dois roteiros, mas esses casos novos ainda não
  foram executados porque o Firefox está aberto para uso interativo. Nenhum
  build WASM, commit, push ou publicação.

### Preparação do fechamento de paridade — 26 de dezembro de 2026

- Revalidei sintaxe dos módulos `instrument.js`, `localization.js`,
  `waveform.js` e dos roteiros Chrome/Firefox; todos passaram. O staging
  continua íntegro com os 19 ativos web requeridos e `git diff --check` passou.
- A captura web para comparação agora grava a data atual no nome do arquivo,
  evitando que uma nova imagem seja confundida com os registros antigos de 9
  de dezembro. O alvo continua sendo uma captura web preenchida, pareada com
  uma captura do standalone no mesmo ZIP, tamanho e idioma; não gerar galeria.
- O preflight registrou 12 GiB disponíveis, swap em 262 MiB de 2 GiB e 909 GiB
  livres. Firefox permanece aberto, com múltiplos processos de conteúdo, e a
  VM QEMU também está ativa. Por isso não iniciei outro navegador automatizado
  nem abri o standalone sobre a sessão atual.
- Portões restantes para declarar paridade: (1) executar em Chrome a regressão
  integrada com `running → suspended → running` e sem AudioWorklet; (2) executar
  esses dois casos no Firefox sem substituir a sessão interativa; (3) comparar
  uma captura JUCE e uma web preenchidas, do mesmo ZIP A/B e viewport, revisar
  diferenças de densidade/rolagem/controles, corrigir o que for demonstrável e
  repetir a captura; (4) conferir textos e nomes acessíveis dinâmicos em
  PT/EN/FR/ES nos estados testados. Safari segue adiado e dual-monitor segue
  fora do escopo. Publicação permanece um portão separado de paridade.
- Nenhuma alteração foi feita em `release-0.2.0`; não houve build WASM,
  commit, push ou publicação. Próximo passo operacional: após a sessão Firefox
  interativa e a VM deixarem de disputar recursos, executar primeiro os casos
  novos direcionados e então a comparação visual única lado a lado.

### Regressão dos dois navegadores e correção da auditoria de idiomas — 26 de dezembro de 2026

- Com a swap em 0/2 GiB e 17 GiB disponíveis, a regressão integrada do Chrome
  passou: `timeout 600s node .local-build/web-qa/check.mjs`. Foram cobertos
  workspaces e atalhos, EN/PT/FR/ES, formatos WAV/AIFF/FLAC/Ogg/MP3, edição,
  biblioteca, FORM/Assisted, takes, projetos portáteis, TRACK/ALBUM MASTER,
  IndexedDB, estados de áudio `connected → suspended → connected` e fallback
  sem AudioWorklet. A checagem direcionada de layout/áudio também passou em
  1920×1006.
- A suíte encontrou expectativas antigas no próprio harness, não regressões do
  app: COMPOSE alinha o alvo ao topo do scroller `.deck` (50 px abaixo da
  viewport por causa da navegação fixa), e a navegação de página precisa esperar
  o controle ser criado antes de ler o fallback sem áudio. Atualizei essas
  asserções/esperas; o produto não mudou nesses dois ajustes. A suíte Chrome
  integral repetida passou.
- A suíte integrada Firefox 162.0.2 passou com
  `timeout 600s node --experimental-websocket .local-build/web-qa/firefox.mjs`.
  Além dos fluxos já cobertos, passou `running → suspended → running`, estados
  localizados e a indisponibilidade de AudioWorklet. O sinalizador é necessário
  neste Node 20 porque o WebSocket global ainda é experimental.
- A auditoria de textos invariáveis revelou dois `aria-label` só em português.
  Acrescentei traduções dos nomes acessíveis das ondas e dos medidores nos
  quatro idiomas e localizei também o rótulo `NOTES` do álbum. Os roteiros
  Chrome/Firefox agora exigem esses valores em PT/EN/FR/ES. A fonte e a prévia
  local estão sincronizadas; `node --check` e `git diff --check` passaram.
- Após corrigir a ordem da chave inglesa/portuguesa de `NOTES`, as asserções
  novas passaram nas duas suítes completas: Chrome e Firefox 162.0.2. A saída
  final do Chrome também confirmou o fallback localizado sem AudioWorklet; a
  saída final do Firefox repetiu esse fallback. Ambos os processos de QA
  encerraram ao terminar.
- Nesse checkpoint preliminar, as capturas existentes tinham tamanhos
  diferentes; a seção seguinte registra a comparação pareada feita depois.
  Safari segue adiado e dual-monitor permanece fora do escopo.

### Comparação do projeto A/B em viewport pareado — 26 de dezembro de 2026

- A web abriu `.local-build/web-qa/matched-dsp-both-audible.zip` em Chrome
  headless, EN, 1920×1006, e capturou o estado tocando em `00:00:27`. A imagem
  única ficou em `.local-build/web-qa/web-project-en-1920x1006-20261226.png`.
- Extraí a janela JUCE de 1920×1006 da captura integral de 12 de dezembro para
  `.local-build/web-qa/juce-matched-project-en-1920x1006-20261226.png`. A
  captura integral confirma que o JUCE também tem a barra horizontal de
  workspaces; o recorte anterior a havia removido. O `Main.cpp` não recebeu
  mudanças de geometria desde essa captura: as diferenças locais posteriores
  foram no estado de FORM, slices, transporte e caminho isolado de preferências.
- O par mostra alinhamento próximo de navegação, cabeçalho, trilhos, faixa de
  áudio, ondas A/B, edição de fatias, ORDER/GESTURES/FORM/XY e inspetor. O botão
  DUAL MONITOR permanece exclusivo do JUCE e fora do alvo web, conforme pedido;
  MORE e as ações de projeto portáteis são recursos de navegador.
- As duas imagens usam o mesmo projeto, tamanho e idioma e mostram reprodução
  em 27 segundos, mas foram capturadas em sessões diferentes; o passo/playhead
  não coincide no mesmo frame. Portanto esta comparação valida composição e
  densidade, não identidade temporal pixel a pixel. O standalone foi aberto
  com perfil novo, mas escolheu dual monitor e mostrou estado diferente; essa
  tentativa não foi usada como evidência e terminou sem alterar o checkout.
- O roteiro de captura agora aceita `--project <zip>` e `--play-seconds N`, com
  áudio silenciado no Chrome headless. A execução de 27 segundos confirmou
  `Playing the pattern.`, fontes `Signal.WAV`/`Signal.mp3` e telemetria ativa.
  Não foram geradas outras capturas.
- Revisei as imagens lado a lado: ambas mostram BPM 137 e padrão 03. As marcas
  temporais do transporte avançam, mas o passo visível difere por serem sessões
  separadas. A captura JUCE também mostra a linha inferior de cenas FORM dentro
  do viewport; na web, essa linha fica mais abaixo no scroller central. Isso
  deixa uma diferença concreta de densidade/rolagem para revisar antes de
  declarar paridade visual. O perfil JUCE novo que abriu dual monitor e outro
  estado foi uma tentativa separada e continua excluído da evidência pareada.
- Os horários dos fontes `ProjectJson.cpp`, `ProjectState.cpp` e `Main.cpp`
  antecedem o binário JUCE de 12 de dezembro; a captura JUCE pareada é daquele
  mesmo dia. Não há evidência de fonte mais recente ignorada por esse binário
  que explique a diferença de viewport. O teste funcional completo segue
  aprovado nos dois navegadores; falta comparar a área FORM inferior em
  enquadramento equivalente e decidir se a rolagem web reproduz o acesso e a
  densidade do standalone.

### Densidade da área FORM no viewport desktop — 27 de dezembro de 2026

- Reposicionei a captura web pelo scroller central e confirmei que os controles
  inferiores FORM são alcançáveis sem sair do app. A diferença real estava no
  enquadramento: o navegador aplicava 18 px extras antes do editor de fatias,
  além de espaçamentos maiores no painel de padrão. A primeira hipótese de que
  a linha FORM estava simplesmente fora do viewport foi corrigida por esta
  comparação alinhada.
- No breakpoint de 1800 px, retirei essa margem e ajustei o painel de padrão
  para 40/36/42 px nas linhas de controles, preservando a altura mínima dos
  controles. Compactei também o detalhe FORM para que `CAPTURE A/B` apareça
  junto do cabeçalho na viewport 1920×1006. A fonte e a prévia local estão
  sincronizadas.
- A regressão direcionada passou: `timeout 180s node
  .local-build/web-qa/check.mjs --desktop-ui-parity`. Ela verificou a geometria
  desktop, o estado de áudio e os controles de FORM. Atualizei no roteiro
  local as medidas esperadas e a asserção que antes exigia a margem de 18 px.
  A captura final pareada mantém BPM 137/padrão 03 e mostra `CAPTURE A/B` no
  quadro sem cortar o cabeçalho.
- Depois deste ajuste de CSS, as suítes integrais passaram nos dois motores:
  `timeout 600s node .local-build/web-qa/check.mjs` no Chrome e
  `timeout 600s node --experimental-websocket .local-build/web-qa/firefox.mjs`
  no Firefox 162.0.2. A regressão desktop direcionada também passou. O Chrome
  confirmou a geometria compactada e os controles FORM; ambos repetiram os
  fluxos funcionais e localizados.
- A comparação visual existente ainda usa a captura JUCE de 12 de dezembro;
  não capturei um novo quadro nativo nesta etapa. Ela confirma a composição e
  a linha completa FORM dentro do viewport pareado, sem provar identidade de
  pixels ou do estado dinâmico. Safari segue adiado. Não houve build WASM,
  commit, push ou publicação.

### Candidato de publicação Pages — 28 de dezembro de 2026

- Integrei ao workflow Pages a instalação oficial do Emscripten 4.0.10, o
  build sequencial dos três módulos WASM, a validação das páginas localizadas
  e SEO e o staging do app em `/web/`. Alterações em `apps/web/`, `src/core/`,
  `src/app/UiHelp.h`, `packaging/web/`, licenças/créditos e `docs/site/` passam
  a disparar esse workflow quando chegarem à `main`.
- O disparo manual tem `publish=false` por padrão: primeiro pode construir e
  empacotar sem substituir o site público. Push em `main` publica depois de o
  build passar; o artefato usa somente o runner Linux padrão. O repositório é
  público, e a documentação atual do GitHub informa que runners padrão em
  repositórios públicos não cobram minutos.
- Acrescentei a entrada “Open the browser app” na home e traduções PT/FR/ES,
  gerei as três páginas estáticas e verifiquei `gerar_idiomas.py --check` e
  `seo.py --verificar`. O candidato local montou `/web/` com os 19 ativos;
  HTTP devolveu 200 para `/web/` e `/pt/`, e 200 com MIME
  `application/wasm` para `/web/navalha.wasm`.
- O build local completo não foi repetido porque Emscripten 4.0.10 não está
  instalado nesta máquina. Os módulos WASM existentes datam de 13 de dezembro,
  depois dos fontes C++ usados neles; o CI novo precisa confirmar uma
  recompilação limpa antes da publicação. O parser YAML, os geradores de idioma
  e SEO, o staging local e as respostas HTTP 200 para `/web/`, `/pt/` e
  `/web/navalha.wasm` (MIME `application/wasm`) passaram. O workflow ainda não
  foi executado no GitHub. Próximo portão: enviar o candidato ao CI em modo
  build-only, conferir o artefato e então executar o deploy Pages autorizado
  pelo usuário; depois verificar o HTTPS ao vivo.

### Build remoto aprovado e rota de publicação — 29 de dezembro de 2026

- O commit `1dd1f9a` da branch `navalha2-web` passou no workflow manual
  `Deploy public site`, execução `52214365267`: validação de idiomas/SEO,
  recompilação sequencial dos três módulos WebAssembly com Emscripten 4.0.10,
  staging e upload do artefato Pages.
- A tentativa de publicação separada, execução `52214570387`, foi bloqueada
  antes de iniciar o job `deploy`. O ambiente `github-pages` tem política de
  branch personalizada que permite somente `main`; a compilação não falhou.
- O commit já está em `origin/navalha2-web`; um push adicional confirmou
  `Everything up-to-date`. Não há PR aberto. Para concluir a publicação, abrir
  PR de `navalha2-web` para `main`, integrar o candidato e deixar o workflow
  automático publicar; então conferir a URL HTTPS e o MIME dos módulos WASM.

### Publicação e verificação HTTPS — 29 de dezembro de 2026

- PR #5 (`navalha2-web` → `main`) foi integrado por squash no commit
  `21afeab`. O workflow automático `Deploy public site`, execução
  `52512129069`, concluiu com sucesso nos jobs `build` e `deploy`.
- `https://navalha2.arquiviagem.net/web/` respondeu HTTP 200 como HTML;
  `https://navalha2.arquiviagem.net/web/navalha.wasm` respondeu HTTP 200 com
  `Content-Type: application/wasm`.
- Em Chrome headless, a rota publicada carregou **Carregar exemplo**, iniciou
  PLAY e aceitou STOP, com os estados “Fontes carregadas” e “Reproduzindo o
  padrão”. O áudio estava silenciado no teste; a escuta física no navegador
  publicado segue sem confirmação.
- O app WASM está publicado. Próximo passo: confirmar escuta física no
  navegador publicado e continuar a validação da paridade restante; a versão
  JUCE standalone/plugin e a cópia `release-0.2.0` não foram alteradas nesta
  publicação.
