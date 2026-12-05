# Navalha 2 JUCE — distribuição em plugins e web

## Escopo

Este plano trata da migração JUCE em `NAVALHA2_JUCE`. A aplicação Pure
Data/Web em `NAVALHA2_PD` continua sendo uma versão paralela e a referência
funcional existente. A branch de trabalho parte de `origin/main` em
`0314003` (Navalha 2 JUCE 0.2.2). Os arquivos locais modificados no checkout
`release-0.2.0` foram preservados e não fazem parte desta branch.

## Ponto de retomada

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
| Web | navegador | a linhagem PD/Web existe como projeto próprio | definir um protótipo JUCE/WebAssembly e avaliar importação, áudio e persistência |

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
