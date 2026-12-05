# Navalha 2 — installation / instalação

Published desktop installers are on the
[releases page](https://github.com/lucioaraujo/navalha2-juce/releases).
Os instaladores publicados do aplicativo desktop estão na
[página de releases](https://github.com/lucioaraujo/navalha2-juce/releases).

- [English — Installing, step by step](#installing-step-by-step)
- [Português — Instalar, passo a passo](#instalar-passo-a-passo)
- [English — Windows/macOS plug-in preview](#windows-and-macos-plug-in-preview)
- [Português — Prévia dos plugins Windows/macOS](#prévia-dos-plugins-windows-e-macos)
- [English — Linux plugin preview](#linux-plugin-preview)
- [Português — Prévia dos plugins no Linux](#prévia-dos-plugins-no-linux)
- Detailed Debian package guides / guias detalhados do pacote Debian:
  [Português](INSTALACAO_DEB_INTERNA.md) · [English](INSTALLATION_DEB_INTERNAL_EN.md) ·
  [Français](INSTALLATION_DEB_INTERNE_FR.md) · [Español](INSTALACION_DEB_INTERNA_ES.md)
- Minimum Linux requirements / requisitos mínimos no Linux:
  [Português](REQUISITOS_MINIMOS_LINUX.md) · [English](MINIMUM_REQUIREMENTS_LINUX_EN.md) ·
  [Français](CONFIGURATION_MINIMALE_LINUX_FR.md) · [Español](REQUISITOS_MINIMOS_LINUX_ES.md)

---

## Installing, step by step

The security warnings below **are expected**: they do not mean anything is
wrong, and they only appear the first time.

### Windows

1. Download `navalha2-<version>-win64.exe`.
2. Open it. Windows shows a blue **"Windows protected your PC"** box. Click
   **"More info"**, then **"Run anyway"**.
3. If Windows asks for administrator permission, click **"Yes"**.
4. Click **"Next"** to the end. From v0.1.1 on, the last page has **"Run
   Navalha 2"** already ticked. Navalha 2 is then in the **Start menu** and
   on the desktop.

**Without installing** (from v0.1.1): unzip `navalha2-<version>-win64.zip`
and open `Navalha 2.exe`.

**v0.1.0 and nothing happens**, or an error about `VCRUNTIME140.dll` or
`MSVCP140.dll`: that version silently required the "Microsoft Visual C++
Redistributable". Install it from
<https://aka.ms/vs/17/release/vc_redist.x64.exe> and open Navalha 2 again.
From v0.1.1 on, everything is inside the `.exe`.

**v0.1.0 or v0.1.1 and the Start menu shortcut does nothing:** install
the newest version over it. Those versions' shortcuts pointed to a file that does not
exist; the program itself is fine and opens from its folder in
`C:\Program Files`.

**Several Navalha 2 versions installed** (in Settings → Apps, or folders like
`navalha2 0.1.x` inside `C:\Program Files`): uninstall the
old ones from Settings → Apps. From v0.1.3 on, each new version replaces the
previous one by itself.

### macOS

1. Download `navalha2-<version>-Darwin.dmg`. It works on both Intel and
   Apple Silicon Macs.
2. Open it and **drag Navalha 2 into Applications**.
3. Open it. The first time, macOS **blocks** the app with a message saying
   **Apple could not confirm it is free of malicious software**. In French,
   for example: *« Navalha 2 ne peut pas être ouvert. Apple n'a pas pu confirmer
   que Navalha 2 ne contenait pas de logiciel malveillant. »*
   A similar message may appear instead, such as \"cannot verify the
   developer\" or \"is damaged and can't be opened\". In every case, do the
   same:
   - This is **not a defect or a virus**.
   - Click **"OK"** or **"Done"**, **not** "Move to Trash".
4. Allow the app in one of two ways. You only need to do this once.
   - **In System Settings:** go to **System Settings → Privacy & Security**,
     scroll to the security section, click **"Open Anyway"**, confirm with
     your password or Touch ID, and click **"Open"**. On macOS 14 or
     earlier: right-click the app in Finder → **Open → Open**.
   - **In Terminal**, if the button does not appear or the block remains:
     1. Open **Terminal**. It is in Applications → Utilities, or press
        Cmd + Space and type "Terminal".
     2. Paste this line and press **Enter**:

        ```sh
        xattr -dr com.apple.quarantine "/Applications/Navalha 2.app"
        ```

        If nothing is printed after Enter, it worked.
     3. Close Terminal and open the app normally.

     The command only removes the "quarantine mark" macOS puts on every
     downloaded file. It does not change the app.

     If it still does not open, write to **rasgo.instruments@gmail.com** with
     your macOS version, your Mac model and the message you see.
5. The first time you record from the microphone or an audio interface,
   macOS asks for permission. Allow it.

### Linux

- **Ubuntu 22.04+, Debian 12+, Mint 21+:** double-click the `.deb`, or run
  `sudo apt install ./navalha2_<version>_x86_64.deb`. apt installs the
  dependencies.
- **Fedora, Arch, openSUSE and other distributions** (from v0.1.1): use
  one of these:
  - the **AppImage**: make it executable (Properties → allow executing, or
    `chmod +x`), then open it;
  - the **`.tar.gz`**: unpack it and run `./install.sh`, which installs for
    your user only, without root (`./install.sh --remove` undoes it).

### Minimum requirements to run

| | |
|---|---|
| **Windows** | Windows 10 or 11, 64-bit |
| **macOS** | macOS 10.15 or later (Intel); macOS 11 or later (Apple Silicon) — one Universal 2 package |
| **Linux** | x86-64 with glibc 2.35 or newer (2022+ distributions). `.deb` for the Debian family; AppImage or `.tar.gz` for the rest (from v0.1.1: launch-tested on Debian 12, Ubuntu 24.04, Fedora and Arch) |
| **Processor** | 2 cores at 2 GHz in practice; 4 modern cores recommended for musical use |
| **Memory** | 4 GB; 8 GB or more recommended. Long WAV files use memory in proportion to their size |
| **Disk** | 300 MB for the app, plus your recordings |
| **Screen** | 1480 × 900 for the main interface; the PERFORM window alone needs 900 × 560 |
| **Audio** | any stereo output; a USB interface is recommended for recording |

These are **reference values** from the project's requirement guides
(linked above). They were **not measured** on a reference machine, unlike
Rasgo Modular and Antitotem.

### Windows and macOS plug-in preview

This technical preview was built with JUCE 9.0.3. Windows x64 provides
VST3. macOS Universal 2 provides VST3 and Audio Unit for Intel (macOS 10.15+)
and Apple Silicon (macOS 11+). The Windows VST3 and macOS VST3/AU passed
pluginval 2.0.0-beta3; the macOS Audio Unit also passed `auval` as a Generator.
CI checked the Windows static runtime, macOS architectures and ad-hoc
signatures. Native Windows/macOS host scanning, playback and session
save/restore remain to be confirmed in DAWs.

Download the [Windows and macOS plug-in packages](https://github.com/lucioaraujo/navalha2-juce/releases/tag/plugins-desktop-v0.2.2-preview.2).
The release includes source archives for each platform build, build information
and a combined `SHA256SUMS` file. The earlier preview remains available as
`plugins-desktop-v0.2.2-preview.1` for provenance.

1. **Windows VST3:** close the host, unpack the ZIP and copy the complete
   `Navalha 2.vst3` folder to `C:\Program Files\Common Files\VST3\`.
   Administrator permission may be required.
2. **macOS VST3/AU:** close the host and copy the complete
   `Navalha 2.vst3` bundle to `~/Library/Audio/Plug-Ins/VST3/`, or
   `Navalha 2.component` to `~/Library/Audio/Plug-Ins/Components/`. The
   ad-hoc signature is not notarized. If the host blocks the bundle, remove
   its quarantine in Terminal with `xattr -dr com.apple.quarantine
   "$HOME/Library/Audio/Plug-Ins/VST3/Navalha 2.vst3"` (replace the path with
   the `.component` bundle when installing AU).
3. Restart or rescan the host, insert Navalha 2 on a track, and open its
   editor. Load audio into A and B, choose a pattern that uses them, press
   PLAY in Navalha, and save the host session to preserve both sources.

### Linux plugin preview

The Ubuntu 22.04 preview packages VST3 and LV2 separately for Linux x86-64
and requires **glibc 2.35 or newer**. Each archive lists its build's minimum
glibc version in `README.txt`. Download the [VST3 and LV2 preview packages](https://github.com/lucioaraujo/navalha2-juce/releases/tag/plugins-linux-v0.2.2-preview.1).

Ardour 6.9 on Ubuntu 22.04 loads the **VST3**. The **LV2** requires
`boundedBlockLength` from the host, which was verified with Ardour 8.4.

1. Close the host and unpack the preview archive. Copy the complete
   `Navalha 2.vst3` bundle to `~/.vst3/`, or the complete `Navalha 2.lv2`
   bundle to `~/.lv2/`. If you keep a previous copy, store it outside folders
   scanned by the host.
2. Open Ardour, rescan plugins if needed, and insert **Navalha 2** in the
   track's processor list. Double-click the processor block to open the
   editor.
3. Use **CHOOSE FOLDER** in the Audio Library. Select a file and use
   **LOAD A** or **LOAD B**, or drag it to the matching waveform. The preview
   reads WAV, AIFF, FLAC, Ogg Vorbis and MP3. Choose a pattern that uses the
   loaded source, then press **PLAY** in Navalha.
4. If the track and master meters show signal but you hear nothing, open
   Ardour's **Audio Connection Manager**. In the **Busses** sources and
   **Hardware** destinations, connect Master L/R to the intended stereo
   outputs. The **HOST AUDIO** indicator shows that Ardour has prepared the
   plugin for processing. The master routing remains in Ardour.
5. Save the **Ardour session** to store the plugin state and both embedded
   audio sources. Reopen the session to check that the waveforms return.

The [distribution plan](PLANO_DISTRIBUICAO_PLUGIN_WEB.md) records the
compatibility tests and the release files.

---

## Instalar, passo a passo

Os avisos de segurança abaixo **são esperados**: não indicam defeito nem
vírus e só aparecem na primeira vez.

### Windows

1. Baixe `navalha2-<versão>-win64.exe`.
2. Abra o arquivo. O Windows mostra a janela azul **"O Windows protegeu o
   computador"** (ou outra mensagem dizendo que o programa não é
   reconhecido). Clique em **"Mais informações"** e depois em
   **"Executar assim mesmo"**.
3. Se o Windows pedir permissão de administrador, clique em **"Sim"**.
4. Clique em **"Avançar"** até o fim. A partir da v0.1.1, a última tela já
   traz **"Executar o Navalha 2"** marcado. Depois disso, o Navalha 2 fica
   no **Menu Iniciar** e na área de trabalho.

**Sem instalar** (a partir da v0.1.1): descompacte
`navalha2-<versão>-win64.zip` e abra `Navalha 2.exe`.

**Se você tem a v0.1.0 e nada acontece ao abrir**, ou aparece um erro sobre
`VCRUNTIME140.dll` ou `MSVCP140.dll`: essa versão exigia, sem avisar, o
"Microsoft Visual C++ Redistributable". Instale-o pelo link da Microsoft
(<https://aka.ms/vs/17/release/vc_redist.x64.exe>) e abra o Navalha 2 de
novo. A partir da v0.1.1 isso não é mais necessário, porque tudo vai dentro
do `.exe`.

**Se você tem a v0.1.0 ou a v0.1.1 e o atalho do Menu Iniciar não abre
nada:** instale a versão mais nova por cima. O atalho dessas versões apontava para um
arquivo que não existe; o programa em si está bom e abre pela pasta dele em
`C:\Program Files`.

**Se aparecerem várias versões do Navalha 2 instaladas** (em Configurações →
Aplicativos, ou em pastas como `navalha2 0.1.x` dentro de
`C:\Program Files`): desinstale as antigas por Configurações → Aplicativos.
A partir da v0.1.3, cada versão nova substitui a anterior sozinha.

### macOS

1. Baixe `navalha2-<versão>-Darwin.dmg`. O mesmo arquivo serve para Mac
   Intel e Apple Silicon.
2. Abra o `.dmg` e **arraste o Navalha 2 para a pasta Aplicativos**.
3. Abra o app. Na primeira vez, o macOS **bloqueia** o app e mostra uma
   mensagem dizendo que **a Apple não pôde confirmar que ele está livre de
   software malicioso**. Em francês, por exemplo: *« Navalha 2 ne peut pas être
   ouvert. Apple n'a pas pu confirmer que Navalha 2 ne contenait pas de logiciel
   malveillant. »*
   Também pode aparecer uma mensagem parecida, como \"não é possível
   verificar o desenvolvedor\" ou \"está danificado e não pode ser aberto\". Em
   todos esses casos, faça o mesmo:
   - Isso **não indica defeito nem vírus**.
   - Clique em **"OK"** ou **"Concluído"**. **Não** clique em "Mover para o
     Lixo".
4. Libere o app de um destes dois jeitos. Basta fazer uma vez.
   - **Pelos Ajustes:** abra **Ajustes do Sistema → Privacidade e
     Segurança**, desça até a parte de segurança e clique em **"Abrir Mesmo
     Assim"**. Confirme com sua senha ou Touch ID e clique em **"Abrir"**.
     No macOS 14 ou anterior: clique no app com o botão direito no Finder e
     escolha **Abrir → Abrir**.
   - **Pelo Terminal**, se o botão não aparecer ou o bloqueio continuar:
     1. Abra o **Terminal**. Ele fica em Aplicativos → Utilitários, ou use
        Cmd + Espaço e digite "Terminal".
     2. Cole a linha abaixo e aperte **Enter**:

        ```sh
        xattr -dr com.apple.quarantine "/Applications/Navalha 2.app"
        ```

        Se nada aparecer depois do Enter, deu certo.
     3. Feche o Terminal e abra o app normalmente.

     O comando só retira a "marca de quarentena" que o macOS põe em todo
     arquivo baixado. Ele não altera o app.

     Se ainda assim não abrir, escreva para **rasgo.instruments@gmail.com**
     com a versão do macOS, o modelo do Mac e a mensagem que aparece.
5. Na primeira gravação pelo microfone ou por uma interface de áudio, o
   macOS pede permissão. Permita.

### Linux

- **Ubuntu 22.04+, Debian 12+ e Mint 21+:** dê dois cliques no `.deb` ou
  rode `sudo apt install ./navalha2_<versão>_x86_64.deb`. O apt instala as
  dependências.
- **Fedora, Arch, openSUSE e outras distribuições** (a partir da v0.1.1):
  use um destes:
  - o **AppImage**: marque o arquivo como executável (Propriedades →
    permitir executar, ou `chmod +x`) e abra;
  - o **`.tar.gz`**: descompacte e rode `./install.sh`, que instala só no
    seu usuário, sem root (`./install.sh --remove` desfaz).

### Requisitos mínimos para usar

| | |
|---|---|
| **Windows** | Windows 10 ou 11, 64 bits |
| **macOS** | macOS 10.15 ou posterior (Intel); macOS 11 ou posterior (Apple Silicon) — um só pacote Universal 2 |
| **Linux** | x86-64 com glibc 2.35 ou mais nova (distribuições de 2022 em diante). `.deb` para a família Debian; AppImage ou `.tar.gz` para as demais (a partir da v0.1.1, testados na abertura em Debian 12, Ubuntu 24.04, Fedora e Arch) |
| **Processador** | na prática, 2 núcleos a 2 GHz; 4 núcleos modernos recomendados para uso musical |
| **Memória** | 4 GB; 8 GB ou mais recomendados. WAVs longos ocupam memória na proporção do tamanho |
| **Disco** | 300 MB para o app, mais as suas gravações |
| **Tela** | 1480 × 900 para a interface principal; a janela PERFORM sozinha precisa de 900 × 560 |
| **Áudio** | qualquer saída estéreo; uma interface USB é recomendada para gravar |

Estes são **valores de referência**, tirados dos guias de requisitos do
projeto (links acima). Eles **não foram medidos** numa máquina de
referência, ao contrário do que foi feito com o Rasgo Modular e com o
Antitotem.

### Prévia dos plugins Windows e macOS

Esta prévia técnica foi compilada com JUCE 9.0.3. Windows x64 oferece VST3.
macOS Universal 2 oferece VST3 e Audio Unit para Intel (macOS 10.15+) e Apple
Silicon (macOS 11+). VST3 no Windows e VST3/AU no macOS passaram pelo
pluginval 2.0.0-beta3; o Audio Unit também passou pelo `auval` como Generator.
A CI conferiu o runtime estático do Windows, as arquiteturas macOS e as
assinaturas ad hoc. A varredura em hosts nativos Windows/macOS, a reprodução e
o salvamento/restauração de sessão ainda precisam ser confirmados em DAWs.

Baixe os [pacotes de plugins Windows e macOS](https://github.com/lucioaraujo/navalha2-juce/releases/tag/plugins-desktop-v0.2.2-preview.2).
A release contém arquivos-fonte de cada build, informações dos builds e um
`SHA256SUMS` combinado. A prévia anterior continua disponível como
`plugins-desktop-v0.2.2-preview.1` para proveniência.

1. **VST3 no Windows:** feche o host, descompacte o ZIP e copie a pasta inteira
   `Navalha 2.vst3` para `C:\Program Files\Common Files\VST3\`. Pode ser
   necessário autorizar o acesso de administrador.
2. **VST3/AU no macOS:** feche o host e copie o bundle completo
   `Navalha 2.vst3` para `~/Library/Audio/Plug-Ins/VST3/`, ou
   `Navalha 2.component` para `~/Library/Audio/Plug-Ins/Components/`. A
   assinatura ad hoc não é notarizada. Se o host bloquear o bundle, remova a
   quarentena no Terminal com `xattr -dr com.apple.quarantine
   "$HOME/Library/Audio/Plug-Ins/VST3/Navalha 2.vst3"` (troque o caminho para
   o bundle `.component` ao instalar AU).
3. Reinicie o host ou refaça a varredura, insira o Navalha 2 numa faixa e abra
   o editor. Carregue áudio em A e B, escolha um padrão que as use, pressione
   PLAY no Navalha e salve a sessão do host para preservar as duas fontes.

### Prévia dos plugins no Linux

A prévia compilada em Ubuntu 22.04 oferece pacotes separados de VST3 e LV2
para Linux x86-64 e exige **glibc 2.35 ou mais recente**. O `README.txt`
de cada arquivo informa a versão mínima da compilação. Baixe os pacotes
[VST3 e LV2](https://github.com/lucioaraujo/navalha2-juce/releases/tag/plugins-linux-v0.2.2-preview.1).

O Ardour 6.9 do Ubuntu 22.04 abre o **VST3**. O **LV2** exige
`boundedBlockLength` do host, recurso verificado com o Ardour 8.4.

1. Feche o host e extraia a prévia. Copie a pasta inteira
   `Navalha 2.vst3` para `~/.vst3/` ou `Navalha 2.lv2` para `~/.lv2/`.
   Se guardar uma cópia anterior, coloque-a fora das pastas que o host
   examina.
2. Abra o Ardour, faça uma nova varredura se necessário e insira **Navalha 2**
   na lista de processadores da faixa. Dê dois cliques no bloco do plugin
   para abrir o editor.
3. Use **ESCOLHER PASTA** na biblioteca. Selecione um arquivo e use
   **CARREGAR A** ou **CARREGAR B**, ou arraste-o para a forma de onda
   correspondente. A prévia lê WAV, AIFF, FLAC, Ogg Vorbis e MP3. Escolha
   um padrão que use a fonte carregada e aperte **PLAY** no próprio Navalha.
4. Se os medidores da faixa e do master mostram sinal, mas você não ouve,
   abra o **Audio Connection Manager**. Nas fontes **Busses** e nos
   destinos **Hardware**, ligue o Master L/R às saídas estéreo que vai usar.
   **HOST AUDIO** indica que o Ardour preparou o plugin para processar áudio.
   O roteamento do master é feito no Ardour.
5. Salve a **sessão do Ardour** para guardar o estado do plugin e os áudios
   incorporados de A/B. Reabra a sessão e confira as duas formas de onda.

O [plano de distribuição](PLANO_DISTRIBUICAO_PLUGIN_WEB.md) registra os
testes de compatibilidade e os arquivos preparados para o release.
