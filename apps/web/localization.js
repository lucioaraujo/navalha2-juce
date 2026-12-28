const locales = ['pt', 'en', 'fr', 'es'];
const originalAttributes = new WeakMap();
const originalDocumentTitle = document.title;
const originalDocumentDescription = document.querySelector('meta[name="description"]')?.content ?? '';
const projectErrorAliases = new Map([
  ['Arquivo inesperado no projeto portatil', 'Unexpected file in the portable project'],
  ['Entrada acima do limite da versao web', 'Entry exceeds the web limit']
]);
const entries = [
  ['Mais opções do instrumento', 'More instrument options', 'Plus d’options de l’instrument', 'Más opciones del instrumento'],
  ['MAIS', 'MORE', 'PLUS', 'MÁS'],
  ['Área de transferência indisponível', 'Clipboard unavailable', 'Presse-papiers indisponible', 'Portapapeles no disponible'],
  ['A região de divisão é inválida.', 'The region to divide is invalid.', 'La région à diviser est invalide.', 'La región que se va a dividir no es válida.'],
  ['Selecione um arquivo de áudio primeiro.', 'Select an audio file first.', 'Sélectionnez d’abord un fichier audio.', 'Seleccione primero un archivo de audio.'],
  ['Encerre a gravação antes da pré-escuta.', 'Stop recording before previewing.', 'Arrêtez l’enregistrement avant la préécoute.', 'Detenga la grabación antes de la preescucha.'],
  ['Não foi possível salvar o catálogo de takes.', 'TAKE catalog could not be saved.', 'Le catalogue des prises n’a pas pu être enregistré.', 'No se pudo guardar el catálogo de tomas.'],
  ['Falha no armazenamento do catálogo de takes.', 'TAKE catalog storage failed.', 'Échec du stockage du catalogue des prises.', 'Falló el almacenamiento del catálogo de tomas.'],
  ['Taxa de amostragem incompatível', 'Sample rate unsupported', 'Fréquence d’échantillonnage non prise en charge', 'Frecuencia de muestreo no compatible'],
  ['A fonte excede o limite de frames', 'Source exceeds the frame limit', 'La source dépasse la limite de trames', 'La fuente supera el límite de cuadros'],
  ['O estado de BLADE excede os limites', 'BLADE state exceeds limits', 'L’état de la lame dépasse les limites', 'El estado de la cuchilla supera los límites'],
  ['Não foi possível restaurar o estado de BLADE', 'BLADE state restore rejected', 'Impossible de restaurer l’état de la lame', 'No se pudo restaurar el estado de la cuchilla'],
  ['Não foi possível reiniciar o banco de FORM', 'Form bank reset rejected', 'Impossible de réinitialiser la banque de FORM', 'No se pudo reiniciar el banco de FORM'],
  ['Não foi possível inicializar o banco de FORM', 'Form bank initialization rejected', 'Impossible d’initialiser la banque de FORM', 'No se pudo inicializar el banco de FORM'],
  ['Fatia inválida no banco de FORM', 'Form bank slice rejected', 'Tranche invalide dans la banque de FORM', 'Corte no válido en el banco de FORM'],
  ['O trim de saída deve ficar entre −24 e 0 dB.', 'Output trim must be between −24 and 0 dB.', 'Le gain de sortie doit rester entre −24 et 0 dB.', 'El ajuste de salida debe estar entre −24 y 0 dB.'],
  ['O motor TRACK MASTER não pôde ser carregado.', 'The TRACK MASTER engine could not be loaded.', 'Le moteur TRACK MASTER n’a pas pu être chargé.', 'No se pudo cargar el motor TRACK MASTER.'],
  ['TRACK MASTER exige áudio estéreo dentro do limite web.', 'TRACK MASTER requires stereo audio within the web limit.', 'TRACK MASTER exige un fichier stéréo dans les limites de la version web.', 'TRACK MASTER requiere audio estéreo dentro del límite web.'],
  ['Fonte TRACK MASTER inválida.', 'Invalid TRACK MASTER source.', 'Source TRACK MASTER invalide.', 'Fuente de TRACK MASTER no válida.'],
  ['O take reescrito excede o limite web', 'Rewritten TAKE exceeds the web limit', 'La prise réécrite dépasse la limite web', 'La toma reescrita supera el límite web'],
  ['Projeto sem metadados', 'Project metadata missing', 'Métadonnées du projet manquantes', 'Faltan los metadatos del proyecto'],
  ['Arquivo inesperado no projeto portátil', 'Unexpected file in the portable project', 'Fichier inattendu dans le projet portable', 'Archivo inesperado en el proyecto portátil'],
  ['Entrada acima do limite da versão web', 'Entry exceeds the web limit', 'L’entrée dépasse la limite web', 'La entrada supera el límite web'],
  ['O arquivo não é um projeto Navalha', 'File is not a Navalha project', 'Ce fichier n’est pas un projet Navalha', 'El archivo no es un proyecto Navalha'],
  ['Versão do projeto Navalha incompatível', 'Unsupported Navalha project version', 'Version de projet Navalha non prise en charge', 'Versión del proyecto Navalha no compatible'],
  ['ZIP incompleto', 'Truncated ZIP', 'ZIP tronqué', 'ZIP truncado'],
  ['O número de entradas está fora do limite do ZIP portátil', 'Portable archive entry count is outside safety limits', 'Le nombre d’entrées dépasse les limites du ZIP portable', 'El número de entradas supera los límites del ZIP portátil'],
  ['Caminho duplicado no ZIP portátil', 'Duplicate portable archive path', 'Chemin en double dans le ZIP portable', 'Ruta duplicada en el ZIP portátil'],
  ['O ZIP portátil excede os limites permitidos', 'Portable archive exceeds safety limits', 'Le ZIP portable dépasse les limites autorisées', 'El ZIP portátil supera los límites permitidos'],
  ['O ZIP portátil excede o tamanho permitido', 'Portable archive exceeds input size limit', 'Le ZIP portable dépasse la taille autorisée', 'El ZIP portátil supera el tamaño permitido'],
  ['O ZIP portátil excede o limite de entradas', 'Portable archive entry limit exceeded', 'Le ZIP portable dépasse le nombre d’entrées autorisé', 'El ZIP portátil supera el límite de entradas'],
  ['Use um ZIP sem compressão e sem criptografia', 'Only unencrypted stored ZIP entries are supported', 'Utilisez un ZIP sans compression ni chiffrement', 'Use un ZIP sin compresión ni cifrado'],
  ['Uma entrada excede o tamanho do ZIP', 'ZIP entry exceeds archive size', 'Une entrée dépasse la taille du ZIP', 'Una entrada supera el tamaño del ZIP'],
  ['O conteúdo do ZIP portátil excede o tamanho permitido', 'Portable archive expanded size limit exceeded', 'Le contenu du ZIP portable dépasse la taille autorisée', 'El contenido del ZIP portátil supera el tamaño permitido'],
  ['Falha na verificação CRC do ZIP portátil', 'Portable archive CRC mismatch', 'Échec du contrôle CRC du ZIP portable', 'Falló la verificación CRC del ZIP portátil'],
  ['O ZIP portátil não contém entradas legíveis', 'Portable archive contains no readable entries', 'Le ZIP portable ne contient aucune entrée lisible', 'El ZIP portátil no contiene entradas legibles'],
  ['O JSON excede o tamanho permitido', 'JSON exceeds size limit', 'Le JSON dépasse la taille autorisée', 'El JSON supera el tamaño permitido'],
  ['Falha ao sincronizar o Assistido', 'Assisted state sync', 'Échec de synchronisation de l’assistance', 'Falló la sincronización del Asistido'],
  ['Carregar exemplo', 'Load example', 'Charger un exemple', 'Cargar ejemplo'],
  ['Navalha 2 · Instrumento', 'Navalha 2 · Instrument', 'Navalha 2 · Instrument', 'Navalha 2 · Instrumento'],
  ['Navalha 2 no navegador. Recorte e recombine duas fontes sonoras.', 'Navalha 2 in the browser. Cut and recombine two sound sources.', 'Navalha 2 dans le navigateur. Découpez et recombinez deux sources sonores.', 'Navalha 2 en el navegador. Recorta y recombina dos fuentes sonoras.'],
  ['TUTORIAL', 'TUTORIAL', 'TUTORIEL', 'TUTORIAL'], ['SOBRE', 'ABOUT', 'À PROPOS', 'ACERCA DE'],
  ['REGISTRO DE ATIVIDADE', 'ACTIVITY LOG', 'JOURNAL D’ACTIVITÉ', 'REGISTRO DE ACTIVIDAD'],
  ['MOTOR DE ÁUDIO PRONTO', 'AUDIO ENGINE READY', 'MOTEUR AUDIO PRÊT', 'MOTOR DE AUDIO LISTO'],
  ['ÁUDIO CONECTADO', 'AUDIO CONNECTED', 'AUDIO CONNECTÉ', 'AUDIO CONECTADO'],
  ['ÁUDIO SUSPENSO', 'AUDIO SUSPENDED', 'AUDIO SUSPENDU', 'AUDIO SUSPENDIDO'],
  ['ÁUDIO DESCONECTADO', 'AUDIO DISCONNECTED', 'AUDIO DÉCONNECTÉ', 'AUDIO DESCONECTADO'],
  ['ÁUDIO INDISPONÍVEL', 'AUDIO UNAVAILABLE', 'AUDIO INDISPONIBLE', 'AUDIO NO DISPONIBLE'],
  ['Estado do motor de áudio', 'Audio engine status', 'État du moteur audio', 'Estado del motor de audio'],
  ['Formas de onda das Fontes A e B', 'Waveforms for Sources A and B', 'Formes d’onde des sources A et B', 'Formas de onda de las fuentes A y B'],
  ['Medidores de saída', 'Output meters', 'Indicateurs de sortie', 'Medidores de salida'],
  ['Clique para iniciar ou retomar o áudio', 'Click to start or resume audio', 'Cliquez pour démarrer ou reprendre le son', 'Haz clic para iniciar o reanudar el audio'],
  ['AudioWorklet indisponível neste navegador', 'AudioWorklet unavailable in this browser', 'AudioWorklet indisponible dans ce navigateur', 'AudioWorklet no está disponible en este navegador'],
  ['FORMATO DE GRAVAÇÃO', 'REC FORMAT', 'FORMAT D’ENREGISTREMENT', 'FORMATO DE GRABACIÓN'],
  ['REGISTRO DE ATIVIDADE COPIADO', 'ACTIVITY LOG COPIED', 'JOURNAL D’ACTIVITÉ COPIÉ', 'REGISTRO DE ACTIVIDAD COPIADO'],
  ['MODO DE APRENDIZAGEM', 'LEARNING MODE', 'MODE D’APPRENTISSAGE', 'MODO DE APRENDIZAJE'],
  ['Sumário', 'Contents', 'Sommaire', 'Sumario'], ['SUMÁRIO', 'CONTENTS', 'SOMMAIRE', 'SUMARIO'],
  ['← ANTERIOR', '← PREVIOUS', '← PRÉCÉDENT', '← ANTERIOR'],
  ['PRÓXIMO →', 'NEXT →', 'SUIVANT →', 'SIGUIENTE →'],
  ['Fechar tutorial', 'Close tutorial', 'Fermer le tutoriel', 'Cerrar tutorial'],
  ['Fechar informações', 'Close information', 'Fermer les informations', 'Cerrar información'],
  ['Fechar E/S legada', 'Close legacy I/O', 'Fermer les E/S historiques', 'Cerrar E/S heredada'],
  ['SOBRE / INFORMAÇÕES DO APP', 'ABOUT / APP INFORMATION', 'À PROPOS / INFORMATIONS APP', 'ACERCA DE / INFORMACIÓN DE LA APP'],
  ['VERSÃO', 'VERSION', 'VERSION', 'VERSIÓN'], ['REFERÊNCIA', 'REFERENCE', 'RÉFÉRENCE', 'REFERENCIA'],
  ['AUTORIA', 'AUTHORSHIP', 'AUTEURS', 'AUTORÍA'], ['LICENÇAS', 'LICENSES', 'LICENCES', 'LICENCIAS'],
  ['BUILD WEBASSEMBLY · COMPARTILHA O MOTOR DE ÁUDIO DO NAVALHA 2', 'WEBASSEMBLY BUILD · SHARES THE NAVALHA 2 AUDIO ENGINE', 'BUILD WEBASSEMBLY · PARTAGE LE MOTEUR AUDIO DE NAVALHA 2', 'BUILD WEBASSEMBLY · COMPARTE EL MOTOR DE AUDIO DE NAVALHA 2'],
  ['INTRODUÇÃO', 'INTRO', 'INTRODUCTION', 'INTRODUCCIÓN'],
  ['DESENVOLVIMENTO', 'DEVELOPMENT', 'DÉVELOPPEMENT', 'DESARROLLO'],
  ['RUPTURA', 'RUPTURE', 'RUPTURE', 'RUPTURA'],
  ['CLÍMAX', 'CLIMAX', 'CLIMAX', 'CLÍMAX'],
  ['SAÍDA', 'EXIT', 'SORTIE', 'SALIDA'],
  ['EDITAR / PREPARAR', 'EDIT / PREPARE', 'ÉDITER / PRÉPARER', 'EDITAR / PREPARAR'],
  ['COMPOR / FORMA', 'COMPOSE / FORM', 'COMPOSER / FORME', 'COMPONER / FORMA'],
  ['TOCAR / PERFORMAR', 'PLAY / PERFORM', 'JOUER / PERFORMER', 'TOCAR / INTERPRETAR'],
  ['MIX / VOZES', 'MIX / VOICES', 'MIX / VOIX', 'MEZCLA / VOCES'],
  ['TAKES / MASTER', 'TAKES / MASTER', 'PRISES / MASTER', 'TOMAS / MASTER'],
  ['REDIMENSIONAR AS ONDAS · DUPLO CLIQUE PARA CENTRALIZAR', 'RESIZE WAVEFORM LANES · DOUBLE-CLICK TO RESET', 'REDIMENSIONNER LES ONDES · DOUBLE-CLIC POUR CENTRER', 'REDIMENSIONAR LAS ONDAS · DOBLE CLIC PARA CENTRAR'],
  ['DRAG TO RESIZE | 2x RESET', 'ARRASTE | 2x RESET', 'GLISSER | RESET 2x', 'ARRASTRAR | 2x RESET'],
  ['Salvar neste navegador', 'Save in this browser', 'Enregistrer dans ce navigateur', 'Guardar en este navegador'],
  ['Restaurar sessão', 'Restore session', 'Restaurer la session', 'Restaurar sesión'],
  ['Abrir projeto ZIP', 'Open project ZIP', 'Ouvrir un projet ZIP', 'Abrir proyecto ZIP'],
  ['Abrir projeto', 'Open project', 'Ouvrir un projet', 'Abrir proyecto'],
  ['Salvar projeto .navalha', 'Save .navalha project', 'Enregistrer le projet .navalha', 'Guardar proyecto .navalha'],
  ['Lendo projeto Navalha…', 'Reading Navalha project…', 'Lecture du projet Navalha…', 'Leyendo el proyecto Navalha…'],
  ['Download do projeto Navalha iniciado.', 'Navalha project download started.', 'Téléchargement du projet Navalha démarré.', 'Descarga del proyecto Navalha iniciada.'],
  ['Carregue o áudio das fontes', 'Load the audio for sources', 'Chargez l’audio des sources', 'Cargue el audio de las fuentes'],
  ['Exportar projeto ZIP', 'Export project ZIP', 'Exporter le projet ZIP', 'Exportar proyecto ZIP'],
  ['Abra um áudio em A ou B, ou carregue o exemplo.', 'Open audio in A or B, or load the example.', 'Ouvrez un fichier audio dans A ou B, ou chargez l’exemple.', 'Abra un audio en A o B, o cargue el ejemplo.'],
  ['Padrão', 'Pattern', 'Motif', 'Patrón'], ['Número', 'Number', 'Numéro', 'Número'],
  ['NOTAS', 'NOTES', 'NOTES', 'NOTAS'],
  ['FORMA', 'FORM', 'FORME', 'FORMA'],
  ['MASTER CRIATIVO', 'MASTER CREATIVE', 'MASTER CRÉATIF', 'MASTER CREATIVO'],
  ['WAVE EDIT', 'EDIÇÃO DA ONDA', 'ÉDITION DE L’ONDE', 'EDICIÓN DE ONDA'],
  ['SELECT REGION', 'SELECIONAR REGIÃO', 'SÉLECTIONNER LA RÉGION', 'SELECCIONAR REGIÓN'],
  ['EDIT SLICE', 'EDITAR FATIA', 'ÉDITER LA TRANCHE', 'EDITAR CORTE'],
  ['BLADE', 'LÂMINA', 'LAME', 'CUCHILLA'], ['WHOLE', 'INTEIRA', 'ENTIÈRE', 'COMPLETA'],
  ['DIVIDE REGION', 'DIVIDIR REGIÃO', 'DIVISER LA RÉGION', 'DIVIDIR REGIÓN'],
  ['ADVANCED CUT CONTROLS', 'CONTROLES AVANÇADOS DE CORTE', 'RÉGLAGES AVANCÉS DE COUPE', 'CONTROLES AVANZADOS DE CORTE'],
  ['REGION SELECTED', 'REGIÃO SELECIONADA', 'RÉGION SÉLECTIONNÉE', 'REGIÓN SELECCIONADA'],
  ['SLICE RANGE SELECTED', 'FAIXA DA FATIA SELECIONADA', 'PLAGE DE TRANCHE SÉLECTIONNÉE', 'RANGO DE CORTE SELECCIONADO'],
  ['WHOLE REGION SELECTED', 'REGIÃO INTEIRA SELECIONADA', 'RÉGION ENTIÈRE SÉLECTIONNÉE', 'REGIÓN COMPLETA SELECCIONADA'],
  ['REGION DIVIDED', 'REGIÃO DIVIDIDA', 'RÉGION DIVISÉE', 'REGIÓN DIVIDIDA'],
  ['Idioma', 'Language', 'Langue', 'Idioma'],
  ['MASTER SEGURO · RMS E/D −∞ / −∞ dBFS · TP −∞ dBTP', 'MASTER SAFE · RMS L/R −∞ / −∞ dBFS · TP −∞ dBTP', 'MASTER SÉCURISÉ · RMS G/D −∞ / −∞ dBFS · TP −∞ dBTP', 'MASTER SEGURO · RMS I/D −∞ / −∞ dBFS · TP −∞ dBTP'],
  ['EDIÇÃO · FONTE A', 'SOURCE EDITOR · A', 'ÉDITION · SOURCE A', 'EDICIÓN · FUENTE A'],
  ['EDIÇÃO · FONTE B', 'SOURCE EDITOR · B', 'ÉDITION · SOURCE B', 'EDICIÓN · FUENTE B'],
  ['Navegação do instrumento', 'Instrument navigation', 'Navigation de l’instrument', 'Navegación del instrumento'],
  ['Transporte', 'Transport', 'Transport', 'Transporte'],
  ['Padrão da voz', 'Voice pattern', 'Motif de la voix', 'Patrón de voz'],
  ['Operações de ordem do padrão', 'Pattern order operations', 'Opérations d’ordre du motif', 'Operaciones de orden del patrón'],
  ['Memória e transformação do padrão', 'Pattern memory and transformation', 'Mémoire et transformation du motif', 'Memoria y transformación del patrón'],
  ['Slots de motivos', 'Motif slots', 'Emplacements de motifs', 'Ranuras de motivos'],
  ['Modos de trabalho', 'Workspace modes', 'Modes de travail', 'Modos de trabajo'],
  ['SINGLE MONITOR', 'SINGLE MONITOR', 'ÉCRAN UNIQUE', 'MONITOR ÚNICO'],
  ['Single monitor mode', 'Single monitor mode', 'Mode écran unique', 'Modo de monitor único'],
  ['BPM slider', 'BPM slider', 'Curseur BPM', 'Control deslizante de BPM'],
  ['BPM value', 'BPM value', 'Valeur BPM', 'Valor de BPM'],
  ['Jitter slider', 'Controle deslizante de oscilação', 'Curseur de gigue', 'Control deslizante de fluctuación'],
  ['Jitter value', 'Valor da oscilação', 'Valeur de gigue', 'Valor de fluctuación'],
  ['TRANSPORT: STOP', 'TRANSPORTE: PARAR', 'TRANSPORT : ARRÊT', 'TRANSPORTE: DETENER'],
  ['TRANSPORT: PLAY', 'TRANSPORTE: TOCAR', 'TRANSPORT : LECTURE', 'TRANSPORTE: REPRODUCIR'],
  ['NEXT STEP', 'PRÓXIMO PASSO', 'PAS SUIVANT', 'PASO SIGUIENTE'],
  ['Pitch slider', 'Pitch slider', 'Curseur de hauteur', 'Control deslizante de tono'],
  ['Pitch value', 'Pitch value', 'Valeur de hauteur', 'Valor de tono'],
  ['Heritage mix value', 'Heritage mix value', 'Valeur de mix Heritage', 'Valor de mezcla Heritage'],
  ['Seções do instrumento', 'Instrument sections', 'Sections de l’instrument', 'Secciones del instrumento'],
  ['Slot de memória de motivos', 'Motif memory slot', 'Emplacement mémoire de motif', 'Ranura de memoria de motivos'],
  ['Travas de variação dos motivos', 'Motif variation locks', 'Verrous de variation des motifs', 'Bloqueos de variación de motivos'],
  ['Controle XY de BPM e pitch', 'BPM and pitch XY control', 'Contrôle XY du BPM et de la hauteur', 'Control XY de BPM y tono'],
  ['Biblioteca e saída', 'Library and output', 'Bibliothèque et sortie', 'Biblioteca y salida'],
  ['ORDER', 'ORDEM', 'ORDRE', 'ORDEN'],
  ['ADD', 'ADICIONAR', 'AJOUTER', 'AÑADIR'], ['COPY', 'COPIAR', 'COPIER', 'COPIAR'],
  ['DELETE', 'EXCLUIR', 'SUPPRIMER', 'ELIMINAR'], ['LOCK', 'TRAVAR', 'VERROUILLER', 'BLOQUEAR'],
  ['UNLOCK', 'DESTRAVAR', 'DÉVERROUILLER', 'DESBLOQUEAR'], ['HOLD', 'SEGURAR', 'MAINTENIR', 'MANTENER'],
  ['RELEASE', 'LIBERAR', 'RELÂCHER', 'SOLTAR'], ['NEXT', 'PRÓXIMA', 'SUIVANT', 'SIGUIENTE'],
  ['UNDO', 'DESFAZER', 'ANNULER', 'DESHACER'], ['REDO', 'REFAZER', 'RÉTABLIR', 'REHACER'],
  ['RESET', 'REINICIAR', 'RÉINITIALISER', 'RESTABLECER'], ['PLAY', 'TOCAR', 'LIRE', 'REPRODUCIR'],
  ['STOP', 'PARAR', 'ARRÊTER', 'DETENER'], ['REC', 'GRAVAR', 'ENR.', 'GRABAR'],
  ['LOCKS', 'TRAVAS', 'VERROUS', 'BLOQUEOS'], ['Jitter', 'Oscilação', 'Gigue', 'Fluctuación'],
  ['Pitch', 'Altura', 'Hauteur', 'Tono'], ['Pitch (st)', 'Altura (st)', 'Hauteur (st)', 'Tono (st)'],
  ['MEMORY OFF', 'MEMÓRIA DESLIGADA', 'MÉMOIRE DÉSACTIVÉE', 'MEMORIA DESACTIVADA'],
  ['MEMORY ON', 'MEMÓRIA ATIVA', 'MÉMOIRE ACTIVE', 'MEMORIA ACTIVA'],
  ['BLADE ON', 'LÂMINA ATIVA', 'LAME ACTIVE', 'CUCHILLA ACTIVA'],
  ['BLADE CUT REJECTED', 'CORTE DE LÂMINA RECUSADO', 'COUPE À LA LAME REFUSÉE', 'CORTE DE CUCHILLA RECHAZADO'],
  ['OUTPUT MUTE ON', 'MUTE DE SAÍDA ATIVO', 'SORTIE MUETTE', 'SALIDA SILENCIADA'],
  ['FORM ON', 'FORMA ATIVA', 'FORME ACTIVE', 'FORMA ACTIVA'],
  ['AUTO ON', 'AUTO ATIVO', 'AUTO ACTIVÉ', 'AUTO ACTIVO'],
  ['MASTER LEGACY', 'MASTER LEGADO', 'MASTER HISTORIQUE', 'MASTER LEGADO'],
  ['TAKE TIMELINE', 'LINHA DO TEMPO DE TAKES', 'CHRONOLOGIE DES PRISES', 'LÍNEA DE TIEMPO DE TOMAS'],
  ['TAKE', 'TAKE', 'PRISE', 'TOMA'], ['TAKES', 'TAKES', 'PRISES', 'TOMAS'],
  ['IMPORT WAV FOLDER', 'IMPORTAR PASTA WAV', 'IMPORTER UN DOSSIER WAV', 'IMPORTAR CARPETA WAV'],
  ['No takes in this browser yet.', 'Ainda não há takes neste navegador.', 'Aucune prise dans ce navigateur pour le moment.', 'Aún no hay tomas en este navegador.'],
  ['Take catalog', 'Catálogo de takes', 'Catalogue des prises', 'Catálogo de tomas'],
  ['Review data and WAV audio are stored separately in this browser.', 'Os dados de revisão e o áudio WAV são armazenados separadamente neste navegador.', 'Les données de révision et l’audio WAV sont stockés séparément dans ce navigateur.', 'Los datos de revisión y el audio WAV se almacenan por separado en este navegador.'],
  ['SELECTED TAKE', 'TAKE SELECIONADO', 'PRISE SÉLECTIONNÉE', 'TOMA SELECCIONADA'],
  ['TITLE', 'TÍTULO', 'TITRE', 'TÍTULO'], ['ARTIST', 'ARTISTA', 'ARTISTE', 'ARTISTA'],
  ['PROJECT / ALBUM', 'PROJETO / ÁLBUM', 'PROJET / ALBUM', 'PROYECTO / ÁLBUM'],
  ['YEAR', 'ANO', 'ANNÉE', 'AÑO'], ['COMMENT', 'COMENTÁRIO', 'COMMENTAIRE', 'COMENTARIO'],
  ['STATUS', 'ESTADO', 'STATUT', 'ESTADO'], ['RATING', 'AVALIAÇÃO', 'NOTE', 'VALORACIÓN'],
  ['TAGS', 'ETIQUETAS', 'ÉTIQUETTES', 'ETIQUETAS'], ['REVIEW NOTES', 'NOTAS DE REVISÃO', 'NOTES DE RÉVISION', 'NOTAS DE REVISIÓN'],
  ['EXPERIMENT', 'EXPERIMENTO', 'EXPÉRIMENTATION', 'EXPERIMENTO'],
  ['CANDIDATE', 'CANDIDATO', 'CANDIDATE', 'CANDIDATA'],
  ['SELECTED', 'SELECIONADO', 'SÉLECTIONNÉ', 'SELECCIONADO'],
  ['APPROVED', 'APROVADO', 'APPROUVÉ', 'APROBADO'],
  ['REJECTED', 'REJEITADO', 'REJETÉ', 'RECHAZADO'], ['FRAMES', 'QUADROS', 'ÉCHANTILLONS', 'MUESTRAS'],
  ['USE AS SOURCE A', 'USAR COMO FONTE A', 'UTILISER COMME SOURCE A', 'USAR COMO FUENTE A'],
  ['USE AS SOURCE B', 'USAR COMO FONTE B', 'UTILISER COMME SOURCE B', 'USAR COMO FUENTE B'],
  ['SAVE METADATA / REVIEW', 'SALVAR METADADOS / REVISÃO', 'ENREGISTRER MÉTADONNÉES / AVIS', 'GUARDAR METADATOS / REVISIÓN'],
  ['DOWNLOAD WAV', 'BAIXAR WAV', 'TÉLÉCHARGER WAV', 'DESCARGAR WAV'],
  ['SEND TO TRACK MASTER', 'ENVIAR AO MASTER DE FAIXA', 'ENVOYER AU MASTER DE PISTE', 'ENVIAR AL MASTER DE PISTA'],
  ['EXPORT RECIPE JSON', 'EXPORTAR RECEITA JSON', 'EXPORTER LA RECETTE JSON', 'EXPORTAR RECETA JSON'],
  ['SET AS REC PRESET', 'DEFINIR COMO PRESET DE REC', 'DÉFINIR COMME PRÉRÉGLAGE REC', 'DEFINIR COMO PREAJUSTE DE REC'],
  ['CLEAR REC PRESET', 'LIMPAR PRESET DE REC', 'EFFACER LE PRÉRÉGLAGE REC', 'BORRAR PREAJUSTE DE REC'],
  ['REC PRESET', 'PRESET DE REC', 'PRÉRÉGLAGE REC', 'PREAJUSTE DE REC'],
  ['REC PRESET | EMPTY', 'PRESET DE REC | VAZIO', 'PRÉRÉGLAGE REC | VIDE', 'PREAJUSTE DE REC | VACÍO'],
  ['REC PRESET SAVED', 'PRESET DE REC SALVO', 'PRÉRÉGLAGE REC ENREGISTRÉ', 'PREAJUSTE DE REC GUARDADO'],
  ['REC PRESET CLEARED', 'PRESET DE REC LIMPO', 'PRÉRÉGLAGE REC EFFACÉ', 'PREAJUSTE DE REC BORRADO'],
  ['TAKE REVIEW SAVED', 'REVISÃO DO TAKE SALVA', 'AVIS SUR LA PRISE ENREGISTRÉ', 'REVISIÓN DE LA TOMA GUARDADA'],
  ['TAKE ADDED TO CATALOG', 'TAKE ADICIONADO AO CATÁLOGO', 'PRISE AJOUTÉE AU CATALOGUE', 'TOMA AÑADIDA AL CATÁLOGO'],
  ['TAKE SENT TO TRACK MASTER', 'TAKE ENVIADO AO MASTER DE FAIXA', 'PRISE ENVOYÉE AU MASTER DE PISTE', 'TOMA ENVIADA AL MASTER DE PISTA'],
  ['WRITE RIFF TAGS + BACKUP', 'GRAVAR TAGS RIFF + BACKUP', 'ÉCRIRE LES TAGS RIFF + SAUVEGARDE', 'ESCRIBIR ETIQUETAS RIFF + RESPALDO'],
  ['DOWNLOAD ORIGINAL BACKUP', 'BAIXAR BACKUP ORIGINAL', 'TÉLÉCHARGER LA SAUVEGARDE ORIGINALE', 'DESCARGAR RESPALDO ORIGINAL'],
  ['RIFF tag writes save an original backup in this browser before downloading the tagged WAV.', 'A gravação de tags RIFF salva um backup original neste navegador antes de baixar o WAV etiquetado.', 'L’écriture des tags RIFF conserve une sauvegarde originale dans ce navigateur avant le téléchargement du WAV tagué.', 'La escritura de etiquetas RIFF guarda una copia original en este navegador antes de descargar el WAV etiquetado.'],
  ['RIFF METADATA WRITTEN BACKUP SAVED', 'METADADOS RIFF GRAVADOS · BACKUP SALVO', 'MÉTADONNÉES RIFF ÉCRITES · SAUVEGARDE ENREGISTRÉE', 'METADATOS RIFF ESCRITOS · RESPALDO GUARDADO'],
  ['RIFF BACKUP DOWNLOAD STARTED', 'DOWNLOAD DO BACKUP RIFF INICIADO', 'TÉLÉCHARGEMENT DE LA SAUVEGARDE RIFF LANCÉ', 'DESCARGA DEL RESPALDO RIFF INICIADA'],
  ['ALBUM PROJECT', 'PROJETO DE ÁLBUM', 'PROJET D’ALBUM', 'PROYECTO DE ÁLBUM'],
  ['LOAD MANIFEST', 'CARREGAR MANIFESTO', 'CHARGER LE MANIFESTE', 'CARGAR MANIFIESTO'],
  ['RENDER MANIFEST', 'RENDERIZAR MANIFESTO', 'RENDRE LE MANIFESTE', 'RENDERIZAR MANIFIESTO'],
  ['No ALBUM MASTER manifest loaded', 'Nenhum manifesto ALBUM MASTER carregado', 'Aucun manifeste ALBUM MASTER chargé', 'No hay manifiesto ALBUM MASTER cargado'],
  ['Import manifest source WAVs into TAKE TIMELINE before rendering. Rendering writes separate PCM24 files and leaves gap/fade settings as manifest metadata.', 'Importe os WAVs do manifesto na LINHA DO TEMPO DE TAKES antes de renderizar. O render gera arquivos PCM24 separados e mantém intervalos/fades como metadados do manifesto.', 'Importez les WAV sources du manifeste dans la CHRONOLOGIE DES PRISES avant le rendu. Le rendu crée des fichiers PCM24 séparés et conserve les silences/fondus comme métadonnées du manifeste.', 'Importe los WAV del manifiesto en la LÍNEA DE TIEMPO DE TOMAS antes de renderizar. El render crea archivos PCM24 separados y conserva pausas/desvanecimientos como metadatos del manifiesto.'],
  ['ALBUM MASTER manifest tracks', 'Faixas do manifesto ALBUM MASTER', 'Pistes du manifeste ALBUM MASTER', 'Pistas del manifiesto ALBUM MASTER'],
  ['ALBUM MASTER MANIFEST LOADED', 'MANIFESTO ALBUM MASTER CARREGADO', 'MANIFESTE ALBUM MASTER CHARGÉ', 'MANIFIESTO ALBUM MASTER CARGADO'],
  ['ALBUM MASTER MANIFEST INVALID', 'MANIFESTO ALBUM MASTER INVÁLIDO', 'MANIFESTE ALBUM MASTER INVALIDE', 'MANIFIESTO ALBUM MASTER NO VÁLIDO'],
  ['ALBUM MASTER MANIFEST SOURCE MISSING', 'FALTA FONTE DO MANIFESTO ALBUM MASTER', 'SOURCE DU MANIFESTE ALBUM MASTER MANQUANTE', 'FALTA LA FUENTE DEL MANIFIESTO ALBUM MASTER'],
  ['ALBUM MASTER RENDERING', 'RENDERIZANDO ALBUM MASTER', 'RENDU ALBUM MASTER', 'RENDERIZANDO ALBUM MASTER'],
  ['ALBUM MASTER RENDER READY', 'ALBUM MASTER RENDERIZADO', 'ALBUM MASTER RENDU', 'ALBUM MASTER RENDERIZADO'],
  ['ALBUM MASTER RENDER FAILED', 'FALHA NO RENDER ALBUM MASTER', 'ÉCHEC DU RENDU ALBUM MASTER', 'FALLO DEL RENDER ALBUM MASTER'],
  ['ALBUM TITLE', 'TÍTULO DO ÁLBUM', 'TITRE DE L’ALBUM', 'TÍTULO DEL ÁLBUM'],
  ['ADD SELECTED TAKE', 'ADICIONAR TAKE SELECIONADO', 'AJOUTER LA PRISE SÉLECTIONNÉE', 'AÑADIR TOMA SELECCIONADA'],
  ['OPEN PROJECT', 'ABRIR PROJETO', 'OUVRIR LE PROJET', 'ABRIR PROYECTO'],
  ['EXPORT PROJECT', 'EXPORTAR PROJETO', 'EXPORTER LE PROJET', 'EXPORTAR PROYECTO'],
  ['MATCH RELATIVE LEVELS', 'AJUSTAR NÍVEIS RELATIVOS', 'AJUSTER LES NIVEAUX RELATIFS', 'AJUSTAR NIVELES RELATIVOS'],
  ['RENDER ALBUM', 'RENDERIZAR ÁLBUM', 'RENDRE L’ALBUM', 'RENDERIZAR ÁLBUM'],
  ['TARGET LUFS EST.', 'LUFS EST. DE DESTINO', 'LUFS EST. CIBLE', 'LUFS EST. OBJETIVO'],
  ['TRACK', 'FAIXA', 'PISTE', 'PISTA'], ['TRACKS', 'FAIXAS', 'PISTES', 'PISTAS'],
  ['TRIM dB', 'NÍVEL dB', 'GAIN dB', 'NIVEL dB'], ['GAP s', 'INTERVALO s', 'SILENCE s', 'PAUSA s'],
  ['FADE IN s', 'FADE IN s', 'FONDU ENTRANT s', 'FUNDIDO ENTRADA s'],
  ['FADE OUT s', 'FADE OUT s', 'FONDU SORTANT s', 'FUNDIDO SALIDA s'],
  ['MOVE UP', 'MOVER PARA CIMA', 'MONTER', 'MOVER ARRIBA'],
  ['MOVE DOWN', 'MOVER PARA BAIXO', 'DESCENDRE', 'MOVER ABAJO'],
  ['REMOVE ALBUM TRACK', 'REMOVER FAIXA DO ÁLBUM', 'RETIRER LA PISTE DE L’ALBUM', 'QUITAR PISTA DEL ÁLBUM'],
  ['AUDIO MISSING', 'ÁUDIO AUSENTE', 'AUDIO MANQUANT', 'AUDIO AUSENTE'],
  ['TAKE ADDED TO ALBUM PROJECT', 'TAKE ADICIONADO AO PROJETO DE ÁLBUM', 'PRISE AJOUTÉE AU PROJET D’ALBUM', 'TOMA AÑADIDA AL PROYECTO DE ÁLBUM'],
  ['ALBUM PROJECT SAVED', 'PROJETO DE ÁLBUM SALVO', 'PROJET D’ALBUM ENREGISTRÉ', 'PROYECTO DE ÁLBUM GUARDADO'],
  ['ADD A TAKE BEFORE EXPORTING ALBUM PROJECT', 'ADICIONE UM TAKE ANTES DE EXPORTAR O PROJETO DE ÁLBUM', 'AJOUTEZ UNE PRISE AVANT D’EXPORTER LE PROJET D’ALBUM', 'AÑADA UNA TOMA ANTES DE EXPORTAR EL PROYECTO DE ÁLBUM'],
  ['ALBUM PROJECT EXPORTED', 'PROJETO DE ÁLBUM EXPORTADO', 'PROJET D’ALBUM EXPORTÉ', 'PROYECTO DE ÁLBUM EXPORTADO'],
  ['ALBUM PROJECT IMPORTED', 'PROJETO DE ÁLBUM IMPORTADO', 'PROJET D’ALBUM IMPORTÉ', 'PROYECTO DE ÁLBUM IMPORTADO'],
  ['ADD TAKES BEFORE RELATIVE MATCHING', 'ADICIONE TAKES ANTES DE AJUSTAR NÍVEIS', 'AJOUTEZ DES PRISES AVANT L’AJUSTEMENT', 'AÑADA TOMAS ANTES DE AJUSTAR NIVELES'],
  ['ALBUM MATCH ANALYZING', 'ANALISANDO NÍVEIS DO ÁLBUM', 'ANALYSE DES NIVEAUX DE L’ALBUM', 'ANALIZANDO NIVELES DEL ÁLBUM'],
  ['ALBUM MATCH READY', 'NÍVEIS DO ÁLBUM AJUSTADOS', 'NIVEAUX DE L’ALBUM AJUSTÉS', 'NIVELES DEL ÁLBUM AJUSTADOS'],
  ['ALBUM RENDERING', 'RENDERIZANDO ÁLBUM', 'RENDU DE L’ALBUM', 'RENDERIZANDO ÁLBUM'],
  ['ALBUM RENDER READY', 'RENDER DO ÁLBUM PRONTO', 'RENDU DE L’ALBUM PRÊT', 'RENDER DEL ÁLBUM LISTO'],
  ['ALBUM RENDER FAILED', 'FALHA NO RENDER DO ÁLBUM', 'ÉCHEC DU RENDU DE L’ALBUM', 'ERROR AL RENDERIZAR EL ÁLBUM'],
  ['ALBUM source/output limit exceeded.', 'O álbum excedeu o limite de áudio/saída.', 'L’album dépasse la limite audio/de sortie.', 'El álbum supera el límite de audio/salida.'],
  ['Album track is missing from this browser take catalog.', 'A faixa do álbum não está no catálogo de takes deste navegador.', 'La piste de l’album est absente du catalogue de prises de ce navigateur.', 'La pista del álbum no está en el catálogo de tomas de este navegador.'],
  ['ALBUM PROJECT exceeds the 8 MiB limit.', 'O PROJETO DE ÁLBUM excede 8 MiB.', 'Le PROJET D’ALBUM dépasse 8 Mio.', 'El PROYECTO DE ÁLBUM supera 8 MiB.'],
  ['ALBUM MASTER ZIP', 'ZIP DO ALBUM MASTER', 'ZIP ALBUM MASTER', 'ZIP DE ALBUM MASTER'],
  ['Album tracks', 'Faixas do álbum', 'Pistes de l’album', 'Pistas del álbum'],
  ['Album analysis uses internal LUFS estimates. Render writes PCM24 tracks to one ZIP; source WAVs remain unchanged.', 'A análise do álbum usa estimativas LUFS internas. O render reúne faixas PCM24 em um ZIP; os WAVs de origem não são alterados.', 'L’analyse de l’album utilise des estimations LUFS internes. Le rendu réunit les pistes PCM24 dans un ZIP ; les WAV sources restent inchangés.', 'El análisis del álbum usa estimaciones LUFS internas. El render reúne pistas PCM24 en un ZIP; los WAV de origen permanecen intactos.'],
  ['Unsupported ALBUM PROJECT format or version.', 'Formato ou versão do PROJETO DE ÁLBUM não compatível.', 'Format ou version du PROJET D’ALBUM non pris en charge.', 'Formato o versión del PROYECTO DE ÁLBUM no compatible.'],
  ['Unsupported ALBUM MASTER manifest format or version', 'Formato ou versão do manifesto ALBUM MASTER não compatível', 'Format ou version de manifeste ALBUM MASTER non pris en charge', 'Formato o versión del manifiesto ALBUM MASTER no compatibles'],
  ['Incomplete ALBUM MASTER manifest', 'Manifesto ALBUM MASTER incompleto', 'Manifeste ALBUM MASTER incomplet', 'Manifiesto ALBUM MASTER incompleto'],
  ['Invalid ALBUM MASTER track settings', 'Ajustes inválidos na faixa do ALBUM MASTER', 'Réglages invalides pour une piste ALBUM MASTER', 'Ajustes no válidos en la pista de ALBUM MASTER'],
  ['Unsafe ALBUM MASTER track filename', 'Nome de arquivo inseguro na faixa ALBUM MASTER', 'Nom de fichier non sûr pour une piste ALBUM MASTER', 'Nombre de archivo no seguro en la pista de ALBUM MASTER'],
  ['Album manifest exceeds the 4 MiB web limit.', 'O manifesto do álbum excede o limite web de 4 MiB.', 'Le manifeste de l’album dépasse la limite web de 4 Mio.', 'El manifiesto del álbum supera el límite web de 4 MiB.'],
  ['Album manifest source missing from take catalog.', 'Fonte do manifesto não encontrada no catálogo de takes.', 'Source du manifeste absente du catalogue des prises.', 'La fuente del manifiesto no está en el catálogo de tomas.'],
  ['ALBUM manifest source/output limit exceeded.', 'Limite de fonte ou saída do manifesto ALBUM excedido.', 'Limite de source ou de sortie du manifeste ALBUM dépassée.', 'Se superó el límite de fuente o salida del manifiesto ALBUM.'],
  ['ALBUM PROJECT track has invalid identity or settings.', 'A faixa do PROJETO DE ÁLBUM tem identidade ou ajustes inválidos.', 'La piste du PROJET D’ALBUM a une identité ou des réglages invalides.', 'La pista del PROYECTO DE ÁLBUM tiene identidad o ajustes no válidos.'],
  ['ALBUM track setting is outside its permitted range.', 'O ajuste da faixa está fora do intervalo permitido.', 'Le réglage de la piste est hors de la plage autorisée.', 'El ajuste de la pista está fuera del rango permitido.'],
  ['TARGET LUFS EST. must be between -24 and -6.', 'LUFS EST. de destino deve ficar entre -24 e -6.', 'Les LUFS EST. cibles doivent être entre -24 et -6.', 'Los LUFS EST. objetivo deben estar entre -24 y -6.'],
  ['ADD TAKES BEFORE ALBUM RENDER', 'ADICIONE TAKES ANTES DE RENDERIZAR O ÁLBUM', 'AJOUTEZ DES PRISES AVANT LE RENDU DE L’ALBUM', 'AÑADA TOMAS ANTES DE RENDERIZAR EL ÁLBUM'],
  ['Album exceeds the 99-track limit.', 'O álbum excede o limite de 99 faixas.', 'L’album dépasse la limite de 99 pistes.', 'El álbum supera el límite de 99 pistas.'],
  ['Combined TRACK/ALBUM trim must remain between -24 and +24 dB.', 'O nível combinado TRACK/ÁLBUM deve ficar entre -24 e +24 dB.', 'Le gain TRACK/ALBUM combiné doit rester entre -24 et +24 dB.', 'El nivel combinado TRACK/ÁLBUM debe permanecer entre -24 y +24 dB.'],
  ['Rewritten WAV does not match the original audio layout.', 'O WAV reescrito não corresponde à estrutura de áudio original.', 'Le WAV réécrit ne correspond pas à la structure audio originale.', 'El WAV reescrito no coincide con la estructura de audio original.'],
  ['TAKE WAV exceeds the RIFF rewrite limit', 'O WAV do take excede o limite de reescrita RIFF', 'Le WAV de la prise dépasse la limite de réécriture RIFF', 'El WAV de la toma supera el límite de reescritura RIFF'],
  ['TAKE metadata exceeds the browser limit', 'Os metadados do take excedem o limite do navegador', 'Les métadonnées de la prise dépassent la limite du navigateur', 'Los metadatos de la toma superan el límite del navegador'],
  ['No WAV is ready for metadata rewrite', 'Nenhum WAV está pronto para reescrever metadados', 'Aucun WAV n’est prêt pour la réécriture des métadonnées', 'No hay ningún WAV listo para reescribir metadatos'],
  ['Truncated RIFF/WAVE input', 'Arquivo RIFF/WAVE truncado', 'Fichier RIFF/WAVE tronqué', 'Archivo RIFF/WAVE truncado'],
  ['Input is not a RIFF file', 'A entrada não é um arquivo RIFF', 'L’entrée n’est pas un fichier RIFF', 'La entrada no es un archivo RIFF'],
  ['Input is not a RIFF/WAVE file', 'A entrada não é um arquivo RIFF/WAVE', 'L’entrée n’est pas un fichier RIFF/WAVE', 'La entrada no es un archivo RIFF/WAVE'],
  ['Malformed RIFF chunk table', 'Tabela de blocos RIFF malformada', 'Table des blocs RIFF mal formée', 'Tabla de bloques RIFF malformada'],
  ['RIFF chunk exceeds declared size', 'Um bloco RIFF excede o tamanho declarado', 'Un bloc RIFF dépasse la taille déclarée', 'Un bloque RIFF supera el tamaño declarado'],
  ['RIFF/WAVE requires fmt and data chunks', 'RIFF/WAVE exige blocos fmt e data', 'RIFF/WAVE exige des blocs fmt et data', 'RIFF/WAVE requiere bloques fmt y data'],
  ['Rewritten WAV exceeds the RIFF 4 GiB limit', 'O WAV reescrito excede o limite RIFF de 4 GiB', 'Le WAV réécrit dépasse la limite RIFF de 4 Gio', 'El WAV reescrito supera el límite RIFF de 4 GiB'],
  ['Unable to finalize rewritten WAV', 'Não foi possível finalizar o WAV reescrito', 'Impossible de finaliser le WAV réécrit', 'No se pudo finalizar el WAV reescrito'],
  ['WAV TAKE(S) IMPORTED', 'TAKE(S) WAV IMPORTADO(S)', 'PRISE(S) WAV IMPORTÉE(S)', 'TOMA(S) WAV IMPORTADA(S)'],
  ['The take is not a valid RIFF/WAVE file.', 'O take não é um arquivo RIFF/WAVE válido.', 'La prise n’est pas un fichier RIFF/WAVE valide.', 'La toma no es un archivo RIFF/WAVE válido.'],
  ['The WAV contains an incomplete chunk.', 'O WAV contém um bloco incompleto.', 'Le WAV contient un bloc incomplet.', 'El WAV contiene un bloque incompleto.'],
  ['The WAV encoding is not supported by the take catalog.', 'A codificação do WAV não é compatível com o catálogo de takes.', 'Le codage WAV n’est pas pris en charge par le catalogue des prises.', 'La codificación WAV no es compatible con el catálogo de tomas.'],
  ['The WAV exceeds the browser take limit.', 'O WAV excede o limite de takes do navegador.', 'Le WAV dépasse la limite des prises du navigateur.', 'El WAV supera el límite de tomas del navegador.'],
  ['Select a folder containing WAV takes.', 'Selecione uma pasta que contenha takes WAV.', 'Sélectionnez un dossier contenant des prises WAV.', 'Seleccione una carpeta que contenga tomas WAV.'],
  ['TAKE CATALOG STORAGE FAILED', 'FALHA AO SALVAR O CATÁLOGO DE TAKES', 'ÉCHEC DE STOCKAGE DU CATALOGUE DES PRISES', 'ERROR AL GUARDAR EL CATÁLOGO DE TOMAS'],
  ['AUDIO ENGINE RESET', 'MOTOR DE ÁUDIO REINICIADO', 'MOTEUR AUDIO RÉINITIALISÉ', 'MOTOR DE AUDIO REINICIADO'],
  ['TAKE catalog entry limit exceeded.', 'O catálogo de takes atingiu o limite de entradas.', 'Le catalogue des prises a atteint sa limite d’entrées.', 'El catálogo de tomas alcanzó el límite de entradas.'],
  ['MASTER DE FAIXA', 'TRACK MASTER', 'MASTER DE PISTE', 'MASTER DE PISTA'],
  ['SOURCE', 'FONTE', 'SOURCE', 'FUENTE'], ['MASTER', 'MASTER', 'MASTER', 'MASTER'],
  ['Load track', 'Carregar faixa', 'Charger une piste', 'Cargar pista'],
  ['ANALYZE', 'ANALISAR', 'ANALYSER', 'ANALIZAR'],
  ['RENDER PCM24', 'RENDERIZAR PCM24', 'RENDRE PCM24', 'RENDERIZAR PCM24'],
  ['No TRACK MASTER source loaded', 'Nenhuma fonte TRACK MASTER carregada', 'Aucune source TRACK MASTER chargée', 'No hay fuente TRACK MASTER cargada'],
  ['TRACK MASTER SOURCE LOADED', 'FONTE DO MASTER DE FAIXA CARREGADA', 'SOURCE DU MASTER DE PISTE CHARGÉE', 'FUENTE DEL MASTER DE PISTA CARGADA'],
  ['TRACK MASTER LOADING', 'CARREGANDO FONTE PARA MASTER', 'CHARGEMENT DE LA SOURCE MASTER', 'CARGANDO FUENTE PARA MASTER'],
  ['TRACK MASTER ANALYZING', 'ANALISANDO MASTER DE FAIXA', 'ANALYSE DU MASTER DE PISTE', 'ANALIZANDO MASTER DE PISTA'],
  ['TRACK MASTER ANALYSIS COMPLETE', 'ANÁLISE DO MASTER CONCLUÍDA', 'ANALYSE DU MASTER TERMINÉE', 'ANÁLISIS DEL MASTER COMPLETADO'],
  ['TRACK MASTER RENDERING', 'RENDERIZANDO MASTER DE FAIXA', 'RENDU DU MASTER DE PISTE', 'RENDERIZANDO MASTER DE PISTA'],
  ['TRACK MASTER RENDERED PCM24', 'MASTER DE FAIXA RENDERIZADO PCM24', 'MASTER DE PISTE RENDU PCM24', 'MASTER DE PISTA RENDERIZADO PCM24'],
  ['TRACK MASTER A/B preview', 'Prévia A/B do TRACK MASTER', 'Préécoute A/B du TRACK MASTER', 'Preescucha A/B de TRACK MASTER'],
  ['PREPARE A/B', 'PREPARAR A/B', 'PRÉPARER A/B', 'PREPARAR A/B'],
  ['PLAY ORIGINAL', 'TOCAR ORIGINAL', 'ÉCOUTER L’ORIGINAL', 'ESCUCHAR ORIGINAL'],
  ['PLAY MASTER', 'TOCAR MASTERIZADO', 'ÉCOUTER LE MASTER', 'ESCUCHAR MASTERIZADO'],
  ['MATCH LOUDNESS', 'IGUALAR VOLUME', 'ÉGALISER LE NIVEAU', 'IGUALAR VOLUMEN'],
  ['STOP A/B', 'PARAR A/B', 'ARRÊTER A/B', 'DETENER A/B'],
  ['A/B preview not prepared', 'Prévia A/B não preparada', 'Préécoute A/B non préparée', 'Preescucha A/B no preparada'],
  ['A/B PREPARED · MATCH ONLY ATTENUATES', 'A/B PREPARADO · O MATCH SÓ ATENUA', 'A/B PRÊT · LE MATCH ATTÉNUE UNIQUEMENT', 'A/B PREPARADO · EL MATCH SOLO ATENÚA'],
  ['A/B PREPARATION INVALIDATED · PREPARE AGAIN', 'PREPARAÇÃO A/B INVALIDADA · PREPARE DE NOVO', 'PRÉPARATION A/B INVALIDÉE · REFAITES-LA', 'PREPARACIÓN A/B INVALIDADA · PREPARE DE NUEVO'],
  ['STOP A/B BEFORE RECORDING', 'PARE A/B ANTES DE GRAVAR', 'ARRÊTEZ A/B AVANT D’ENREGISTRER', 'DETENGA A/B ANTES DE GRABAR'],
  ['AUDIO PREVIEW NOT AVAILABLE', 'PRÉ-ESCUTA DE ÁUDIO INDISPONÍVEL', 'PRÉÉCOUTE AUDIO INDISPONIBLE', 'PREESCUCHA DE AUDIO NO DISPONIBLE'],
  ['ORIGINAL', 'ORIGINAL', 'ORIGINAL', 'ORIGINAL'],
  ['MATCH', 'MATCH', 'MATCH', 'MATCH'],
  ['UNMATCHED', 'SEM MATCH', 'SANS MATCH', 'SIN MATCH'],
  ['LOAD RECIPE', 'CARREGAR RECEITA', 'CHARGER UNE RECETTE', 'CARGAR RECETA'],
  ['SAVE RECIPE', 'SALVAR RECEITA', 'ENREGISTRER LA RECETTE', 'GUARDAR RECETA'],
  ['MASTER recipe file', 'Arquivo da receita MASTER', 'Fichier de recette MASTER', 'Archivo de receta MASTER'],
  ['MASTER RECIPE SAVED', 'RECEITA MASTER SALVA', 'RECETTE MASTER ENREGISTRÉE', 'RECETA MASTER GUARDADA'],
  ['MASTER RECIPE LOADED', 'RECEITA MASTER CARREGADA', 'RECETTE MASTER CHARGÉE', 'RECETA MASTER CARGADA'],
  ['Unsupported MASTER recipe format or version', 'Formato ou versão da receita MASTER não compatível', 'Format ou version de recette MASTER non pris en charge', 'Formato o versión de receta MASTER no compatibles'],
  ['Invalid MASTER recipe parameter', 'Parâmetro inválido na receita MASTER', 'Paramètre invalide dans la recette MASTER', 'Parámetro no válido en la receta MASTER'],
  ['Invalid MASTER recipe source', 'Fonte inválida na receita MASTER', 'Source invalide dans la recette MASTER', 'Fuente no válida en la receta MASTER'],
  ['Invalid MASTER recipe date', 'Data inválida na receita MASTER', 'Date invalide dans la recette MASTER', 'Fecha no válida en la receta MASTER'],
  ['MASTER recipe exceeds the 1 MiB web limit.', 'A receita MASTER excede o limite web de 1 MiB.', 'La recette MASTER dépasse la limite web de 1 Mio.', 'La receta MASTER supera el límite web de 1 MiB.'],
  ['TRIM dB', 'NÍVEL dB', 'GAIN dB', 'NIVEL dB'], ['HPF Hz', 'FPA Hz', 'FCH Hz', 'FPA Hz'],
  ['LOW dB', 'GRAVES dB', 'GRAVES dB', 'GRAVES dB'],
  ['PRESENCE dB', 'PRESENÇA dB', 'PRÉSENCE dB', 'PRESENCIA dB'],
  ['HIGH dB', 'AGUDOS dB', 'AIGUS dB', 'AGUDOS dB'],
  ['THRESHOLD dB', 'LIMIAR dB', 'SEUIL dB', 'UMBRAL dB'],
  ['RATIO', 'RAZÃO', 'RATIO', 'RELACIÓN'], ['WIDTH', 'LARGURA', 'LARGEUR', 'ANCHURA'],
  ['SATURATION', 'SATURAÇÃO', 'SATURATION', 'SATURACIÓN'], ['CEILING dB', 'TETO dB', 'PLAFOND dB', 'TECHO dB'],
  ['PEAK', 'PICO', 'CRÊTE', 'PICO'], ['RMS', 'RMS', 'RMS', 'RMS'],
  ['Métricas de masterização', 'Mastering metrics', 'Mesures de mastering', 'Métricas de masterización'],
  ['LUFS EST.', 'LUFS EST.', 'LUFS EST.', 'LUFS EST.'], ['CREST', 'CRISTA', 'CRÊTE', 'CRESTA'],
  ['CORRELATION', 'CORRELAÇÃO', 'CORRÉLATION', 'CORRELACIÓN'], ['HEADROOM', 'MARGEM', 'MARGE', 'MARGEN'],
  ['Internal estimates only; the rendered WAV is PCM24 at the decoded source rate.',
    'Estimativas internas; o WAV renderizado é PCM24 na taxa de amostragem decodificada.',
    'Estimations internes ; le WAV rendu est en PCM24 à la fréquence décodée.',
    'Estimaciones internas; el WAV renderizado es PCM24 a la frecuencia decodificada.'],
  ['TRACK MASTER requires a browser with AudioContext.', 'TRACK MASTER requer um navegador com AudioContext.', 'TRACK MASTER nécessite un navigateur avec AudioContext.', 'TRACK MASTER requiere un navegador con AudioContext.'],
  ['TRACK MASTER requires mono or stereo audio, up to 3,000,000 frames and 8–192 kHz.', 'TRACK MASTER exige áudio mono ou estéreo, até 3.000.000 frames e 8–192 kHz.', 'TRACK MASTER exige un audio mono ou stéréo, jusqu’à 3 000 000 d’images et de 8 à 192 kHz.', 'TRACK MASTER requiere audio mono o estéreo, hasta 3.000.000 frames y 8–192 kHz.'],
  ['Load a track before TRACK MASTER.', 'Carregue uma faixa antes do MASTER.', 'Chargez une piste avant le MASTER.', 'Cargue una pista antes del MASTER.'],
  ['TRACK MASTER is already processing.', 'O MASTER DE FAIXA já está processando.', 'Le MASTER DE PISTE est déjà en cours.', 'El MASTER DE PISTA ya está procesando.'],
  ['TRACK MASTER exceeded its 120-second limit.', 'O MASTER DE FAIXA excedeu o limite de 120 segundos.', 'Le MASTER DE PISTE a dépassé la limite de 120 secondes.', 'El MASTER DE PISTA superó el límite de 120 segundos.'],
  ['TRACK MASTER output exceeds web limits.', 'A saída do MASTER DE FAIXA excede os limites web.', 'La sortie du MASTER DE PISTE dépasse les limites web.', 'La salida del MASTER DE PISTA supera los límites web.'],
  ['TRACK MASTER output contains a non-finite sample.', 'A saída do MASTER DE FAIXA contém uma amostra não finita.', 'La sortie du MASTER DE PISTE contient un échantillon non fini.', 'La salida del MASTER DE PISTA contiene una muestra no finita.'],
  ['Invalid TRACK MASTER parameters', 'Parâmetros inválidos de MASTER DE FAIXA', 'Paramètres MASTER DE PISTE invalides', 'Parámetros MASTER DE PISTA no válidos'],
  ['TRACK MASTER has no stereo source', 'O MASTER DE FAIXA não tem fonte estéreo', 'Le MASTER DE PISTE n’a pas de source stéréo', 'El MASTER DE PISTA no tiene fuente estéreo'],
  ['TRACK MASTER source exceeds web limits', 'A fonte do MASTER DE FAIXA excede os limites web', 'La source du MASTER DE PISTE dépasse les limites web', 'La fuente del MASTER DE PISTA supera los límites web'],
  ['TRACK MASTER render exceeds its frame limit', 'O render do MASTER DE FAIXA excede o limite de frames', 'Le rendu du MASTER DE PISTE dépasse la limite d’images', 'El render del MASTER DE PISTA supera el límite de frames'],
  ['MASTER SAFE · LIMITING', 'MASTER SEGURO · LIMITANDO', 'MASTER SÉCURISÉ · LIMITEUR ACTIF', 'MASTER SEGURO · LIMITANDO'],
  ['SUSPENDED', 'SUSPENSO', 'SUSPENDU', 'SUSPENDIDO'],
  ['RMS E/D', 'RMS L/R', 'RMS G/D', 'RMS I/D'],
  ['IN TP', 'TP ENTRADA', 'TP ENTRÉE', 'TP ENTRADA'],
  ['OUT TP', 'TP SAÍDA', 'TP SORTIE', 'TP SALIDA'],
  ['GR', 'RG', 'RR', 'RG'],
  ['L:SRC', 'T:FNT', 'V:SRC', 'B:FTE'], ['L:CUT', 'T:COR', 'V:COU', 'B:COR'],
  ['L:PTN', 'T:PAD', 'V:MOT', 'B:PAT'], ['L:XFM', 'T:TRF', 'V:TRF', 'B:TRF'],
  ['L:PIT', 'T:ALT', 'V:HTR', 'B:TON'], ['L:GAP', 'T:PAU', 'V:SIL', 'B:PAU'],
  ['L:MIX', 'T:MIX', 'V:MIX', 'B:MIX'], ['L:VOX', 'T:VOZ', 'V:VOI', 'B:VOC'],
  ['AUTO OFF', 'AUTO DESLIGADO', 'AUTO DÉSACTIVÉ', 'AUTO DESACTIVADO'],
  ['TRACE ARMED', 'TRAÇO ARMADO', 'TRACÉ ARMÉ', 'TRAZA ARMADA'],
  ['STORED · PATTERN', 'GUARDADO · PADRÃO', 'MÉMORISÉ · MOTIF', 'GUARDADO · PATRÓN'],
  ['MOTIF 01', 'MOTIVO 01', 'MOTIF 01', 'MOTIVO 01'],
  ['SCENE 1 · BAR 1', 'CENA 1 · COMPASSO 1', 'SCÈNE 1 · MESURE 1', 'ESCENA 1 · COMPÁS 1'],
  ['SCENE', 'CENA', 'SCÈNE', 'ESCENA'], ['BAR', 'COMPASSO', 'MESURE', 'COMPÁS'],
  ['COMPLETE', 'CONCLUÍDA', 'TERMINÉE', 'COMPLETADA'],
  ['CURSOR', 'CURSOR', 'CURSEUR', 'CURSOR'], ['pts', 'pts', 'pts', 'pts'],
  ['PATTERN', 'PADRÃO', 'MOTIF', 'PATRÓN'], ['STEP', 'PASSO', 'PAS', 'PASO'],
  ['PLAYHEAD', 'LEITOR', 'TÊTE DE LECTURE', 'CURSOR DE REPRODUCCIÓN'],
  ['TRIM', 'AJUSTE', 'TRIM', 'AJUSTE'], ['BAD', 'INVÁLIDAS', 'INVALIDES', 'NO VÁLIDAS'],
  ['MUTED', 'SILENCIADO', 'MUET', 'SILENCIADO'], ['MASTER SAFE', 'MASTER SEGURO', 'MASTER SÉCURISÉ', 'MASTER SEGURO'],
  ['RANDOM A', 'ALEATÓRIO A', 'ALÉATOIRE A', 'ALEATORIO A'],
  ['RANDOM B', 'ALEATÓRIO B', 'ALÉATOIRE B', 'ALEATORIO B'],
  ['RANDOM A+B', 'ALEATÓRIO A+B', 'ALÉATOIRE A+B', 'ALEATORIO A+B'],
  ['INTERLEAVE', 'INTERCALAR', 'ENTRELACER', 'INTERCALAR'],
  ['ZERO', 'ZERAR', 'ZÉRO', 'CERO'], ['GAP', 'PAUSA', 'SILENCE', 'PAUSA'],
  ['Pausa', 'Gap', 'Silence', 'Pausa'],
  ['CORTE', 'CUT', 'COUPE', 'CORTE'],
  ['CROSSFADE', 'TRANSIÇÃO CRUZADA', 'FONDU ENCHAÎNÉ', 'FUNDIDO CRUZADO'],
  ['DISSOLVE', 'DISSOLUÇÃO', 'FONDU', 'DISOLUCIÓN'],
  ['ACCUMULATE', 'ACUMULAR', 'ACCUMULER', 'ACUMULAR'],
  ['ERODE', 'EROSÃO', 'ÉRODER', 'EROSIONAR'],
  ['RUPTURE', 'RUPTURA', 'RUPTURE', 'RUPTURA'],
  ['SILENCE', 'SILÊNCIO', 'SILENCE', 'SILENCIO'],
  ['WORKING', 'TRABALHO', 'TRAVAIL', 'TRABAJO'],
  ['LONG', 'LONGO', 'LONG', 'LARGO'],
  ['MEDIUM', 'MÉDIO', 'MOYEN', 'MEDIO'],
  ['SHORT', 'CURTO', 'COURT', 'CORTO'],
  ['MICRO', 'MICRO', 'MICRO', 'MICRO'],
  ['MANUAL', 'MANUAL', 'MANUEL', 'MANUAL'],
  ['Mutation', 'Mutação', 'Mutation', 'Mutación'], ['Erosion', 'Erosão', 'Érosion', 'Erosión'],
  ['Deconstruct', 'Desconstrução', 'Déconstruction', 'Deconstrucción'],
  ['Commit', 'Aplicar', 'Valider', 'Aplicar'], ['Restore base', 'Restaurar base', 'Restaurer la base', 'Restaurar base'],
  ['FORM / CREATE', 'FORMA / CRIAR', 'FORME / CRÉER', 'FORMA / CREAR'],
  ['ASSISTED / MOTIF', 'ASSISTIDO / MOTIVO', 'ASSISTANCE / MOTIF', 'ASISTIDO / MOTIVO'],
  ['AUDIO LIBRARY', 'BIBLIOTECA DE ÁUDIO', 'BIBLIOTHÈQUE AUDIO', 'BIBLIOTECA DE AUDIO'],
  ['LEGACY I/O', 'E/S LEGADA', 'E/S HISTORIQUE', 'E/S LEGADA'],
  ['IMPORT .NVL / .PTN', 'IMPORTAR .NVL / .PTN', 'IMPORTER .NVL / .PTN', 'IMPORTAR .NVL / .PTN'],
  ['EXPORT .NVL', 'EXPORTAR .NVL', 'EXPORTER .NVL', 'EXPORTAR .NVL'],
  ['EXPORT .PTN', 'EXPORTAR .PTN', 'EXPORTER .PTN', 'EXPORTAR .PTN'],
  ['Importar .nvl / .ptn', 'Import .nvl / .ptn', 'Importer .nvl / .ptn', 'Importar .nvl / .ptn'],
  ['Exportar .nvl', 'Export .nvl', 'Exporter .nvl', 'Exportar .nvl'],
  ['Exportar .ptn', 'Export .ptn', 'Exporter .ptn', 'Exportar .ptn'],
  ['Import .nvl and .ptn together when a .nvl references a .ptn.',
    'Importe .nvl e .ptn juntos quando o .nvl referenciar um .ptn.',
    'Importez .nvl et .ptn ensemble si le .nvl référence un .ptn.',
    'Importe .nvl y .ptn juntos cuando el .nvl haga referencia a un .ptn.'],
  ['LEGACY IMPORTED', 'LEGADO IMPORTADO', 'HISTORIQUE IMPORTÉ', 'LEGADO IMPORTADO'],
  ['SLICES', 'FATIAS', 'TRANCHES', 'CORTES'], ['PATTERNS', 'PADRÕES', 'MOTIFS', 'PATRONES'],
  ['LOAD SOURCE A MANUALLY', 'CARREGUE A FONTE A MANUALMENTE', 'CHARGEZ LA SOURCE A MANUELLEMENT', 'CARGUE LA FUENTE A MANUALMENTE'],
  ['WARNINGS', 'AVISOS', 'AVERTISSEMENTS', 'ADVERTENCIAS'],
  ['LEGACY .NVL EXPORTED', '.NVL LEGADO EXPORTADO', '.NVL HISTORIQUE EXPORTÉ', '.NVL LEGADO EXPORTADO'],
  ['LEGACY .PTN EXPORTED', '.PTN LEGADO EXPORTADO', '.PTN HISTORIQUE EXPORTÉ', '.PTN LEGADO EXPORTADO'],
  ['Select a .nvl or .ptn file.', 'Selecione um arquivo .nvl ou .ptn.', 'Sélectionnez un fichier .nvl ou .ptn.', 'Seleccione un archivo .nvl o .ptn.'],
  ['Stop recording before importing legacy files.', 'Pare a gravação antes de importar arquivos legados.', 'Arrêtez l’enregistrement avant d’importer des fichiers historiques.', 'Detenga la grabación antes de importar archivos legados.'],
  ['Stop recording before exporting legacy files.', 'Pare a gravação antes de exportar arquivos legados.', 'Arrêtez l’enregistrement avant d’exporter des fichiers historiques.', 'Detenga la grabación antes de exportar archivos legados.'],
  ['The .nvl file has no operational slices', 'O arquivo .nvl não tem fatias operacionais', 'Le fichier .nvl ne contient aucune tranche opérationnelle', 'El archivo .nvl no tiene cortes operativos'],
  ["The .nvl file exceeds Navalha 2's 128-slice limit", 'O .nvl excede o limite de 128 fatias do Navalha 2', 'Le .nvl dépasse la limite de 128 tranches de Navalha 2', 'El .nvl supera el límite de 128 cortes de Navalha 2'],
  ['Legacy .nvl requires between 1 and 128 slices', 'O .nvl exige de 1 a 128 fatias', 'Le .nvl exige entre 1 et 128 tranches', 'El .nvl requiere de 1 a 128 cortes'],
  ['Invalid slice in legacy export', 'Fatia inválida na exportação legada', 'Tranche invalide dans l’export historique', 'Corte no válido en la exportación legada'],
  ['Legacy .ptn requires exactly 10 patterns', 'O .ptn exige exatamente 10 padrões', 'Le .ptn exige exactement 10 motifs', 'El .ptn requiere exactamente 10 patrones'],
  ['Legacy .ptn patterns require exactly 8 steps', 'Cada padrão .ptn exige exatamente 8 passos', 'Chaque motif .ptn exige exactement 8 pas', 'Cada patrón .ptn requiere exactamente 8 pasos'],
  ['Invalid step in legacy .ptn export', 'Passo inválido na exportação legada .ptn', 'Pas invalide dans l’export historique .ptn', 'Paso no válido en la exportación legada .ptn'],
  ['Unknown legacy operation', 'Operação legada desconhecida', 'Opération historique inconnue', 'Operación legada desconocida'],
  ['Legacy file exceeds the 1 MiB web limit.', 'O arquivo legado excede o limite web de 1 MiB.', 'Le fichier historique dépasse la limite web de 1 Mio.', 'El archivo legado supera el límite web de 1 MiB.'],
  ['Move scene earlier', 'Mover cena para antes', 'Déplacer la scène vers le début', 'Mover la escena antes'],
  ['Move scene later', 'Mover cena para depois', 'Déplacer la scène vers la fin', 'Mover la escena después'],
  ['SOURCE MIXER', 'MIXER DAS FONTES', 'MIXEUR DES SOURCES', 'MEZCLADOR DE FUENTES'],
  ['ADVANCED', 'AVANÇADO', 'AVANCÉ', 'AVANZADO'],
  ['LEVEL', 'NÍVEL', 'NIVEAU', 'NIVEL'], ['WIDTH', 'LARGURA', 'LARGEUR', 'ANCHURA'],
  ['STEPS', 'PASSOS', 'PAS', 'PASOS'],
  ['DUR', 'DUR', 'DURÉE', 'DUR'],
  ['DROP AUDIO FOR SOURCE A', 'SOLTE ÁUDIO NA FONTE A', 'DÉPOSEZ UN AUDIO SUR LA SOURCE A', 'SUELTE AUDIO EN LA FUENTE A'],
  ['DROP AUDIO FOR SOURCE B', 'SOLTE ÁUDIO NA FONTE B', 'DÉPOSEZ UN AUDIO SUR LA SOURCE B', 'SUELTE AUDIO EN LA FUENTE B'],
  ['TOP / TRANSPORT', 'TOPO / TRANSPORTE', 'HAUT / TRANSPORT', 'ARRIBA / TRANSPORTE'],
  ['PREPARE / WAVEFORM', 'PREPARAR / ONDA', 'PRÉPARER / ONDE', 'PREPARAR / ONDA'],
  ['PERFORM / CREATE', 'PERFORMAR / CRIAR', 'JOUER / CRÉER', 'INTERPRETAR / CREAR'],
  ['VIRTUAL VOICES', 'VOZES VIRTUAIS', 'VOIX VIRTUELLES', 'VOCES VIRTUALES'],
  ['VOICE DETAIL', 'DETALHE DA VOZ', 'DÉTAIL DE VOIX', 'DETALLE DE VOZ'],
  ['VOICE PATTERN', 'PADRÃO DA VOZ', 'PATTERN DE VOIX', 'PATRÓN DE VOZ'],
  ['VOICE 1', 'VOZ 1', 'VOIX 1', 'VOZ 1'],
  ['VOICE 2', 'VOZ 2', 'VOIX 2', 'VOZ 2'],
  ['ON', 'LIGAR', 'ACTIVER', 'ACTIVAR'],
  ['Form director exceeds the state limit', 'O estado do FORM excede o limite', 'L’état du FORM dépasse la limite', 'El estado de FORM supera el límite'],
  ['Form director restore rejected', 'Não foi possível restaurar o estado do FORM', 'Impossible de restaurer l’état du FORM', 'No se pudo restaurar el estado de FORM'],
  ['ARM FORM', 'ARMAR FORMA', 'ARMER LA FORME', 'ARMAR FORMA'],
  ['CAPTURE A BANK', 'CAPTURAR BANCO A', 'CAPTURER BANQUE A', 'CAPTURAR BANCO A'],
  ['CAPTURE B BANK', 'CAPTURAR BANCO B', 'CAPTURER BANQUE B', 'CAPTURAR BANCO B'],
  ['ASSISTED PERFORMER', 'PERFORMER ASSISTIDO', 'INTERPRÈTE ASSISTÉ', 'INTÉRPRETE ASISTIDO'],
  ['ASSISTIDO', 'ASSISTED', 'ASSISTÉ', 'ASISTIDO'],
  ['AUTO OFF', 'AUTO DESLIGADO', 'AUTO DÉSACTIVÉ', 'AUTO DESACTIVADO'],
  ['AUTO', 'AUTO', 'AUTO', 'AUTO'], ['REPEAT', 'REPETIR', 'RÉPÉTER', 'REPETIR'],
  ['SOURCE', 'FONTE', 'SOURCE', 'FUENTE'], ['PATTERN', 'PADRÃO', 'MOTIF', 'PATRÓN'],
  ['REGION', 'REGIÃO', 'RÉGION', 'REGIÓN'], ['CUTS', 'CORTES', 'COUPES', 'CORTES'],
  ['MIX', 'MIX', 'MIX', 'MEZCLA'], ['TRANSFORM', 'TRANSFORMAR', 'TRANSFORMER', 'TRANSFORMAR'],
  ['GAPS', 'PAUSAS', 'SILENCES', 'PAUSAS'], ['PITCH', 'ALTURA', 'HAUTEUR', 'TONO'],
  ['FRAGMENTS', 'FRAGMENTOS', 'FRAGMENTS', 'FRAGMENTOS'],
  ['KEEP CUTS', 'MANTER CORTES', 'GARDER LES COUPES', 'MANTENER CORTES'],
  ['RESTORE CUTS', 'RESTAURAR CORTES', 'RESTAURER LES COUPES', 'RESTAURAR CORTES'],
  ['Minimum BPM', 'BPM mínimo', 'BPM minimum', 'BPM mínimo'],
  ['Maximum BPM', 'BPM máximo', 'BPM maximum', 'BPM máximo'],
  ['TIMING SEED', 'SEMENTE DE TEMPO', 'GRAINE TEMPORELLE', 'SEMILLA DE TIEMPO'],
  ['APPLY', 'APLICAR', 'APPLIQUER', 'APLICAR'],
  ['AUDITION', 'OUVIR', 'ÉCOUTER', 'ESCUCHAR'],
  ['Set pitch to zero', 'Zerar a altura', 'Remettre la hauteur à zéro', 'Poner el tono a cero'],
  ['HERITAGE', 'HERANÇA', 'HÉRITAGE', 'HERENCIA'],
  ['HERITAGE OFF', 'HERANÇA DESLIGADA', 'HÉRITAGE DÉSACTIVÉ', 'HERENCIA DESACTIVADA'],
  ['HERITAGE ON', 'HERANÇA LIGADA', 'HÉRITAGE ACTIF', 'HERENCIA ACTIVA'],
  ['HERITAGE PITCH AUDITION', 'AUDIÇÃO DO PITCH HERITAGE', 'ÉCOUTE DU PITCH HÉRITAGE', 'ESCUCHA DEL PITCH HERITAGE'],
  ['TIMING SEED APPLIED', 'SEMENTE DE TEMPO APLICADA', 'GRAINE TEMPORELLE APPLIQUÉE', 'SEMILLA DE TIEMPO APLICADA'],
  ['INVALID TIMING SEED', 'SEMENTE DE TEMPO INVÁLIDA', 'GRAINE TEMPORELLE INVALIDE', 'SEMILLA DE TIEMPO NO VÁLIDA'],
  ['Decision seed', 'Seed da decisão', 'Seed de décision', 'Seed de decisión'],
  ['APPLY SEED', 'APLICAR SEED', 'APPLIQUER LA SEED', 'APLICAR SEED'],
  ['REWIND', 'REINICIAR SEQUÊNCIA', 'REVENIR AU DÉBUT', 'REINICIAR SECUENCIA'],
  ['CAPTURE', 'CAPTURAR', 'CAPTURER', 'CAPTURAR'], ['RECALL', 'RECUPERAR', 'RAPPELER', 'RECUPERAR'],
  ['VARY', 'VARIAR', 'VARIER', 'VARIAR'], ['LOCKS', 'TRAVAS', 'VERROUS', 'BLOQUEOS'],
  ['RECORD TRACE', 'GRAVAR TRAÇO', 'ENREGISTRER LE TRACÉ', 'GRABAR TRAZA'],
  ['TRACE LOOP', 'REPETIR TRAÇO', 'BOUCLE DU TRACÉ', 'BUCLE DE TRAZA'],
  ['STOP TRACE', 'PARAR TRAÇO', 'ARRÊTER TRACE', 'DETENER TRAZA'],
  ['STOP LOOP', 'PARAR LOOP', 'ARRÊTER BOUCLE', 'DETENER BUCLE'],
  ['CLEAR', 'LIMPAR', 'EFFACER', 'BORRAR'], ['OUTPUT MUTE OFF', 'SAÍDA SEM MUTE', 'SORTIE NON MUETTE', 'SALIDA SIN SILENCIO'],
  ['SILENCIAR', 'MUTE', 'COUPER', 'SILENCIAR'], ['SOLO', 'SOLO', 'SOLO', 'SOLO'],
  ['PAN', 'PAN', 'PAN', 'PAN'],
  ['Reverse', 'Inverter', 'Inverser', 'Invertir'], ['Stutter', 'Gaguejo', 'Bégaiement', 'Tartamudeo'],
  ['GESTURES', 'GESTOS', 'GESTES', 'GESTOS'],
  ['STUTTER ×4', 'GAGUEJO ×4', 'BÉGAIEMENT ×4', 'TARTAMUDEO ×4'],
  ['BURST ×8', 'RAJADA ×8', 'RAFALE ×8', 'RÁFAGA ×8'],
  ['Burst', 'Rajada', 'Rafale', 'Ráfaga'], ['BLADE OFF', 'LÂMINA DESLIGADA', 'LAME DÉSACTIVÉE', 'CUCHILLA DESACTIVADA'],
  ['UNDO CUT', 'DESFAZER CORTE', 'ANNULER LA COUPE', 'DESHACER CORTE'], ['MICRO ×8', 'MICRO ×8', 'MICRO ×8', 'MICRO ×8'],
  ['Passo da memória', 'Memory step', 'Pas mémoire', 'Paso de memoria'],
  ['Vozes virtuais', 'Virtual voices', 'Voix virtuelles', 'Voces virtuales'],
  ['Detalhe e padrão da voz', 'Voice detail & pattern', 'Détails de voix et motif', 'Detalles de voz y patrón'],
  ['CAP A', 'CAP A', 'CAP A', 'CAP A'], ['CAP B', 'CAP B', 'CAP B', 'CAP B'],
  ['CAPTURAR A', 'CAPTURE A', 'CAPTURER A', 'CAPTURAR A'],
  ['CAPTURAR B', 'CAPTURE B', 'CAPTURER B', 'CAPTURAR B'],
  ['Camadas rítmicas independentes, tocadas junto ao padrão principal.', 'Independent rhythmic layers played with the main pattern.', 'Couches rythmiques indépendantes jouées avec le motif principal.', 'Capas rítmicas independientes que suenan con el patrón principal.'],
  ['Cena', 'Scene', 'Scène', 'Escena'], ['Nome', 'Name', 'Nom', 'Nombre'],
  ['Compassos', 'Bars', 'Mesures', 'Compases'], ['Energia', 'Energy', 'Énergie', 'Energía'],
  ['Variação', 'Variation', 'Variation', 'Variación'], ['Transição', 'Transition', 'Transition', 'Transición'],
  ['Banco A', 'Bank A', 'Banque A', 'Banco A'], ['Banco B', 'Bank B', 'Banque B', 'Banco B'],
  ['Densidade', 'Density', 'Densité', 'Densidad'], ['Tensão', 'Tension', 'Tension', 'Tensión'],
  ['Estabilidade', 'Stability', 'Stabilité', 'Estabilidad'], ['Continuidade', 'Continuity', 'Continuité', 'Continuidad'],
  ['Contraste', 'Contrast', 'Contraste', 'Contraste'], ['Movimento estéreo', 'Stereo motion', 'Mouvement stéréo', 'Movimiento estéreo'],
  ['MEMÓRIA DE MOTIVOS', 'MOTIF MEMORY', 'MÉMOIRE DE MOTIFS', 'MEMORIA DE MOTIVOS'],
  ['ESPAÇO VAZIO', 'EMPTY SLOT', 'EMPLACEMENT VIDE', 'CASILLA VACÍA'],
  ['LOCKS', 'LOCKS', 'VERROUS', 'BLOQUEOS'], ['Grave e repita um gesto de BPM e pitch.', 'Record and repeat a BPM and pitch gesture.', 'Enregistrez et répétez un geste de BPM et de hauteur.', 'Grabe y repita un gesto de BPM y tono.'],
  ['Salvar WAV', 'Save WAV', 'Enregistrer WAV', 'Guardar WAV'], ['Divisão', 'Division', 'Division', 'División'],
  ['Temporização', 'Timing', 'Temporisation', 'Temporización'], ['Biblioteca', 'Library', 'Bibliothèque', 'Biblioteca'],
  ['Escolher pasta', 'Choose folder', 'Choisir un dossier', 'Elegir carpeta'],
  ['Faixa', 'Track', 'Piste', 'Pista'], ['Nenhuma pasta selecionada', 'No folder selected', 'Aucun dossier sélectionné', 'Ninguna carpeta seleccionada'],
  ['SEARCH FILES', 'BUSCAR ARQUIVOS', 'RECHERCHER DES FICHIERS', 'BUSCAR ARCHIVOS'],
  ['Filter audio files', 'Filtrar arquivos de áudio', 'Filtrer les fichiers audio', 'Filtrar archivos de audio'],
  ['Audio library files', 'Arquivos da biblioteca de áudio', 'Fichiers de la bibliothèque audio', 'Archivos de la biblioteca de audio'],
  ['SELECTED FILE', 'ARQUIVO SELECIONADO', 'FICHIER SÉLECTIONNÉ', 'ARCHIVO SELECCIONADO'],
  ['No file selected', 'Nenhum arquivo selecionado', 'Aucun fichier sélectionné', 'Ningún archivo seleccionado'],
  ['No matching audio files', 'Nenhum áudio correspondente', 'Aucun fichier audio correspondant', 'Ningún audio coincide'],
  ['FILES', 'ARQUIVOS', 'FICHIERS', 'ARCHIVOS'],
  ['FIRST 512 SHOWN; SEARCH IS LIMITED', 'PRIMEIROS 512 EXIBIDOS; BUSCA LIMITADA', '512 PREMIERS AFFICHÉS ; RECHERCHE LIMITÉE', 'SE MUESTRAN LOS PRIMEROS 512; BÚSQUEDA LIMITADA'],
  ['READY TO LOAD', 'PRONTO PARA CARREGAR', 'PRÊT À CHARGER', 'LISTO PARA CARGAR'],
  ['DRAG AUDIO TO SOURCE A/B', 'ARRASTE O ÁUDIO PARA A FONTE A/B', 'GLISSEZ L’AUDIO VERS LA SOURCE A/B', 'ARRASTRE EL AUDIO A LA FUENTE A/B'],
  ['Drag selected audio file to Source A or B', 'Arraste o arquivo selecionado para a Fonte A ou B', 'Glissez le fichier audio sélectionné vers la source A ou B', 'Arrastre el archivo de audio seleccionado a la Fuente A o B'],
  ['PREVIEW', 'PRÉ-ESCUTA', 'PRÉÉCOUTE', 'PREESCUCHA'],
  ['PREVIEW STOPPED', 'PRÉ-ESCUTA PARADA', 'PRÉÉCOUTE ARRÊTÉE', 'PREESCUCHA DETENIDA'],
  ['PREVIEW FAILED', 'FALHA NA PRÉ-ESCUTA', 'ÉCHEC DE LA PRÉÉCOUTE', 'ERROR EN LA PREESCUCHA'],
  ['Carregar em A', 'Load into A', 'Charger dans A', 'Cargar en A'],
  ['Carregar em B', 'Load into B', 'Charger dans B', 'Cargar en B'],
  ['WAV, AIFF PCM, FLAC, Ogg Vorbis e MP3. Os arquivos ficam neste navegador.', 'WAV, AIFF PCM, FLAC, Ogg Vorbis and MP3. Files stay in this browser.', 'WAV, AIFF PCM, FLAC, Ogg Vorbis et MP3. Les fichiers restent dans ce navigateur.', 'WAV, AIFF PCM, FLAC, Ogg Vorbis y MP3. Los archivos permanecen en este navegador.'],
  ['Saída', 'Output', 'Sortie', 'Salida'], ['Balanço A/B', 'A/B balance', 'Balance A/B', 'Balance A/B'],
  ['Output trim (dB)', 'Ajuste de saída (dB)', 'Trim de sortie (dB)', 'Trim de salida (dB)'],
  ['GRID', 'GRADE', 'GRILLE', 'CUADRÍCULA'], ['FREE', 'LIVRE', 'LIBRE', 'LIBRE'],
  ['JITTER', 'OSCILAÇÃO', 'GIGUE', 'FLUCTUACIÓN'],
  ['Carregar áudio', 'Load audio', 'Charger un audio', 'Cargar audio'], ['Fonte vazia', 'Empty source', 'Source vide', 'Fuente vacía'],
  ['Início (%)', 'Start (%)', 'Début (%)', 'Inicio (%)'], ['Fim (%)', 'End (%)', 'Fin (%)', 'Fin (%)'],
  ['Fatias', 'Slices', 'Tranches', 'Cortes'], ['Fatia', 'Slice', 'Tranche', 'Corte'],
  ['Editor de fatias', 'SLICE EDITOR', 'ÉDITEUR DE TRANCHES', 'EDITOR DE CORTES'],
  ['Início da fatia', 'Slice start', 'Début de tranche', 'Inicio del corte'],
  ['Fim da fatia', 'Slice end', 'Fin de tranche', 'Fin del corte'],
  ['Controle deslizante do início da fatia', 'Slice start slider', 'Curseur de début de tranche', 'Control deslizante de inicio del corte'],
  ['Controle deslizante do fim da fatia', 'Slice end slider', 'Curseur de fin de tranche', 'Control deslizante de fin del corte'],
  ['APLICAR FATIA', 'SET SLICE', 'APPLIQUER LA TRANCHE', 'APLICAR CORTE'],
  ['OUVIR FATIA', 'PLAY SLICE', 'ÉCOUTER LA TRANCHE', 'ESCUCHAR CORTE'],
  ['Limites da fatia inválidos', 'INVALID SLICE BOUNDS', 'LIMITES DE TRANCHE INVALIDES', 'LÍMITES DE CORTE NO VÁLIDOS'],
  ['Início da fatia (%)', 'Slice start (%)', 'Début de tranche (%)', 'Inicio del corte (%)'],
  ['Fim da fatia (%)', 'Slice end (%)', 'Fin de tranche (%)', 'Fin del corte (%)'],
  ['Aplicar fatia', 'Set slice', 'Appliquer la tranche', 'Aplicar corte'],
  ['Ouvir fatia', 'Audition slice', 'Écouter la tranche', 'Escuchar corte'],
  ['Nível', 'Level', 'Niveau', 'Nivel'], ['Largura', 'Width', 'Largeur', 'Anchura'],
  ['Ativa', 'Enabled', 'Activée', 'Activa'], ['Fonte', 'Source', 'Source', 'Fuente'],
  ['Tamanho do padrão', 'Pattern length', 'Longueur du motif', 'Longitud del patrón'],
  ['Foco início (%)', 'Focus start (%)', 'Début du focus (%)', 'Inicio del enfoque (%)'],
  ['Foco fim (%)', 'Focus end (%)', 'Fin du focus (%)', 'Fin del enfoque (%)'],
  ['Ataque (ms)', 'Attack (ms)', 'Attaque (ms)', 'Ataque (ms)'], ['Liberação (ms)', 'Release (ms)', 'Relâchement (ms)', 'Liberación (ms)'],
  ['WAV, AIFF PCM, FLAC, Ogg Vorbis e MP3. Os arquivos ficam neste navegador.', 'WAV, AIFF PCM, FLAC, Ogg Vorbis and MP3. Files stay in this browser.', 'WAV, AIFF PCM, FLAC, Ogg Vorbis et MP3. Les fichiers restent dans ce navigateur.', 'WAV, AIFF PCM, FLAC, Ogg Vorbis y MP3. Los archivos permanecen en este navegador.'],
  ['Fontes carregadas. Pressione PLAY ou ouça uma fatia.', 'Sources loaded. Press PLAY or audition a slice.', 'Sources chargées. Appuyez sur PLAY ou écoutez une tranche.', 'Fuentes cargadas. Pulse PLAY o escuche un corte.'],
  ['Lendo fontes de áudio…', 'Reading audio sources…', 'Lecture des sources audio…', 'Leyendo fuentes de audio…'],
  ['Projeto aberto', 'Project opened', 'Projet ouvert', 'Proyecto abierto'],
  ['Fontes carregadas', 'Sources loaded', 'Sources chargées', 'Fuentes cargadas'],
  ['Download do projeto ZIP iniciado.', 'Project ZIP download started.', 'Téléchargement du projet ZIP démarré.', 'Descarga del proyecto ZIP iniciada.'],
  ['Sessão e fontes salvas neste navegador.', 'Session and sources saved in this browser.', 'Session et sources enregistrées dans ce navigateur.', 'Sesión y fuentes guardadas en este navegador.']
  ,['Trace apagado.', 'Trace cleared.', 'Tracé effacé.', 'Traza borrada.']
  ,['Gravação do trace cancelada.', 'Trace recording cancelled.', 'Enregistrement du tracé annulé.', 'Grabación de la traza cancelada.']
  ,['Trace armado · desenhe no pad XY.', 'Trace armed · draw on the XY pad.', 'Tracé armé · dessinez sur le pavé XY.', 'Traza armada · dibuje en el panel XY.']
  ,['Trace loop parado.', 'Trace loop stopped.', 'Boucle du tracé arrêtée.', 'Bucle de traza detenido.']
  ,['Reproduzindo trace em loop.', 'Playing trace in a loop.', 'Lecture du tracé en boucle.', 'Reproduciendo la traza en bucle.']
  ,['Limite de gravação atingido. O WAV está pronto.', 'Recording limit reached. The WAV is ready.', 'Limite d’enregistrement atteint. Le WAV est prêt.', 'Límite de grabación alcanzado. El WAV está listo.']
  ,['Falha no motor de áudio. Pressione PLAY para tentar retomar.', 'Audio engine failed. Press PLAY to try again.', 'Échec du moteur audio. Appuyez sur PLAY pour réessayer.', 'Falló el motor de audio. Pulse PLAY para volver a intentar.']
  ,['ASSISTED DECISION SEQUENCE REWOUND', 'ASSISTED DECISION SEQUENCE REWOUND', 'SÉQUENCE DE DÉCISIONS ASSISTÉES REMISE À ZÉRO', 'SECUENCIA DE DECISIONES ASISTIDAS REINICIADA']
  ,['ASSISTED · NEXT DECISION', 'ASSISTED · NEXT DECISION', 'ASSISTANCE · DÉCISION SUIVANTE', 'ASISTIDO · SIGUIENTE DECISIÓN']
  ,['ASSISTED CUTS KEPT', 'ASSISTED CUTS KEPT', 'COUPES ASSISTÉES CONSERVÉES', 'CORTES ASISTIDOS CONSERVADOS']
  ,['ASSISTED CUTS RESTORED', 'ASSISTED CUTS RESTORED', 'COUPES ASSISTÉES RESTAURÉES', 'CORTES ASISTIDOS RESTAURADOS']
  ,['Passo protegido na memória.', 'Step protected in memory.', 'Pas protégé en mémoire.', 'Paso protegido en memoria.']
  ,['Passo liberado da memória.', 'Step released from memory.', 'Pas libéré de la mémoire.', 'Paso liberado de la memoria.']
  ,['Transformação estrutural aplicada pelo motor compartilhado.', 'Structural transformation applied by the shared engine.', 'Transformation structurelle appliquée par le moteur partagé.', 'Transformación estructural aplicada por el motor compartido.']
  ,['Transformação incorporada ao padrão.', 'Transformation committed to the pattern.', 'Transformation intégrée au motif.', 'Transformación incorporada al patrón.']
  ,['Padrão restaurado à base.', 'Pattern restored to its base.', 'Motif restauré à sa base.', 'Patrón restaurado a su base.']
  ,['Reproduzindo o padrão.', 'Playing the pattern.', 'Lecture du motif.', 'Reproduciendo el patrón.']
  ,['Transporte parado.', 'Transport stopped.', 'Transport arrêté.', 'Transporte detenido.']
  ,['Biblioteca limitada às primeiras 512 faixas encontradas.', 'Library limited to the first 512 tracks found.', 'Bibliothèque limitée aux 512 premières pistes trouvées.', 'Biblioteca limitada a las primeras 512 pistas encontradas.']
  ,['Lendo projeto portátil…', 'Reading portable project…', 'Lecture du projet portable…', 'Leyendo proyecto portátil…']
  ,['Preparando projeto portátil…', 'Preparing portable project…', 'Préparation du projet portable…', 'Preparando proyecto portátil…']
  ,['Gravando a saída estéreo. Pressione REC novamente para concluir.', 'Recording stereo output. Press REC again to finish.', 'Enregistrement de la sortie stéréo. Appuyez de nouveau sur REC pour terminer.', 'Grabando la salida estéreo. Pulse REC de nuevo para finalizar.']
  ,['WAV gravado no local escolhido.', 'WAV saved to the chosen location.', 'WAV enregistré à l’emplacement choisi.', 'WAV guardado en la ubicación elegida.']
  ,['Download do WAV iniciado nas preferências do navegador.', 'WAV download started using browser preferences.', 'Téléchargement WAV lancé selon les préférences du navigateur.', 'Descarga WAV iniciada según las preferencias del navegador.']
  ,['Use uma seed hexadecimal de 1 a 8 dígitos.', 'Enter a hexadecimal seed with 1 to 8 digits.', 'Saisissez une seed hexadécimale de 1 à 8 chiffres.', 'Use una seed hexadecimal de 1 a 8 dígitos.']
  ,['Encerre a gravação antes de trocar as fontes.', 'Stop recording before replacing the sources.', 'Arrêtez l’enregistrement avant de remplacer les sources.', 'Detenga la grabación antes de cambiar las fuentes.']
  ,['BLADE requer fatias contíguas; corrija os limites antes do corte.', 'BLADE requires contiguous slices; fix the boundaries before cutting.', 'BLADE exige des tranches contiguës ; corrigez les limites avant la coupe.', 'BLADE requiere cortes contiguos; corrija los límites antes de cortar.']
  ,['BLADE precisa cortar dentro de uma fatia.', 'BLADE must cut inside a slice.', 'BLADE doit couper à l’intérieur d’une tranche.', 'BLADE debe cortar dentro de un corte.']
  ,['Já existe um corte nessa posição.', 'A cut already exists at that position.', 'Une coupe existe déjà à cet endroit.', 'Ya existe un corte en esa posición.']
  ,['Carregue um áudio em A ou B.', 'Load audio into A or B.', 'Chargez un audio dans A ou B.', 'Cargue un audio en A o B.']
  ,['O início da fatia precisa ser anterior ao fim.', 'The slice start must be before its end.', 'Le début de la tranche doit précéder sa fin.', 'El inicio del corte debe ser anterior al final.']
  ,['O corte não está mais disponível para undo.', 'This cut is no longer available to undo.', 'Cette coupe ne peut plus être annulée.', 'Este corte ya no se puede deshacer.']
  ,['O banco já chegou ao limite de fatias.', 'The slice bank has reached its limit.', 'La banque de tranches a atteint sa limite.', 'El banco de cortes alcanzó su límite.']
  ,['Carregue uma fonte antes de gravar.', 'Load a source before recording.', 'Chargez une source avant l’enregistrement.', 'Cargue una fuente antes de grabar.']
  ,['Salve o WAV anterior antes de iniciar outra gravação.', 'Save the previous WAV before starting another recording.', 'Enregistrez le WAV précédent avant de lancer un nouvel enregistrement.', 'Guarde el WAV anterior antes de iniciar otra grabación.']
  ,['O projeto excede o limite desta edição web.', 'The project exceeds this web edition’s limit.', 'Le projet dépasse la limite de cette édition web.', 'El proyecto supera el límite de esta edición web.']
  ,['Encerre a gravação antes de abrir um projeto.', 'Stop recording before opening a project.', 'Arrêtez l’enregistrement avant d’ouvrir un projet.', 'Detenga la grabación antes de abrir un proyecto.']
  ,['Encerre a gravação antes de exportar o projeto.', 'Stop recording before exporting the project.', 'Arrêtez l’enregistrement avant d’exporter le projet.', 'Detenga la grabación antes de exportar el proyecto.']
  ,['O motor WebAssembly não pôde ser carregado.', 'The WebAssembly engine could not be loaded.', 'Le moteur WebAssembly n’a pas pu être chargé.', 'No se pudo cargar el motor WebAssembly.']
  ,['O instrumento precisa de um navegador com AudioWorklet, por HTTPS ou localhost.', 'Open the instrument in a browser with AudioWorklet, over HTTPS or localhost.', 'Ouvrez l’instrument dans un navigateur compatible AudioWorklet, en HTTPS ou localhost.', 'Abra el instrumento en un navegador compatible con AudioWorklet, por HTTPS o localhost.']
  ,['O motor de áudio parou de responder.', 'The audio engine stopped responding.', 'Le moteur audio ne répond plus.', 'El motor de audio dejó de responder.']
  ,['Falha no motor de áudio.', 'Audio engine failure.', 'Échec du moteur audio.', 'Fallo del motor de audio.']
  ,['Nenhuma sessão salva neste navegador.', 'No session is saved in this browser.', 'Aucune session n’est enregistrée dans ce navigateur.', 'No hay ninguna sesión guardada en este navegador.']
  ,['O leitor de projetos não respondeu.', 'The project reader did not respond.', 'Le lecteur de projets n’a pas répondu.', 'El lector de proyectos no respondió.']
  ,['Falha ao iniciar o leitor de projetos.', 'The project reader failed to start.', 'Le lecteur de projets n’a pas pu démarrer.', 'No se pudo iniciar el lector de proyectos.']
  ,['Sessão não salva.', 'Session was not saved.', 'La session n’a pas été enregistrée.', 'No se guardó la sesión.']
  ,['Arquivo AIFF incompleto.', 'Incomplete AIFF file.', 'Fichier AIFF incomplet.', 'Archivo AIFF incompleto.']
  ,['AIFF requer PCM de 8, 16, 24 ou 32 bits.', 'AIFF requires 8, 16, 24 or 32-bit PCM.', 'AIFF exige du PCM 8, 16, 24 ou 32 bits.', 'AIFF requiere PCM de 8, 16, 24 o 32 bits.']
  ,['AIFF requer áudio mono ou estéreo dentro do limite da fonte.', 'AIFF requires mono or stereo audio within the source limit.', 'AIFF exige un audio mono ou stéréo dans la limite de la source.', 'AIFF requiere audio mono o estéreo dentro del límite de la fuente.']
  ,['Abra o instrumento em um navegador com AudioWorklet, por HTTPS ou localhost.', 'Open the instrument in a browser with AudioWorklet, over HTTPS or localhost.', 'Ouvrez l’instrument dans un navigateur compatible AudioWorklet, en HTTPS ou localhost.', 'Abra el instrumento en un navegador compatible con AudioWorklet, por HTTPS o localhost.']
  ,['Rastro limitado a 512 pontos.', 'Trace is limited to 512 points.', 'Le tracé est limité à 512 points.', 'La traza está limitada a 512 puntos.']
  ,['Trace loop requer pelo menos 2 pontos.', 'Trace loop requires at least 2 points.', 'La boucle du tracé exige au moins 2 points.', 'El bucle de traza requiere al menos 2 puntos.']
  ,['O WAV está pronto.', 'The WAV is ready.', 'Le WAV est prêt.', 'El WAV está listo.']
  ,['Gravação concluída. Use Salvar WAV.', 'Recording complete. Use Save WAV.', 'Enregistrement terminé. Utilisez Enregistrer WAV.', 'Grabación terminada. Use Guardar WAV.']
  ,['Nenhum áudio foi gravado.', 'No audio was recorded.', 'Aucun audio n’a été enregistré.', 'No se grabó audio.']
  ,['Snapshot do motor inválido.', 'Invalid engine snapshot.', 'Instantané du moteur invalide.', 'Instantánea del motor no válida.']
  ,['O leitor de projetos não pôde ser carregado.', 'The project reader could not be loaded.', 'Le lecteur de projets n’a pas pu être chargé.', 'No se pudo cargar el lector de proyectos.']
  ,['O WAV deve ser salvo primeiro.', 'Save the WAV first.', 'Enregistrez d’abord le WAV.', 'Guarde primero el WAV.']
];

const englishFirst = new Set([
  'ORDER', 'ADD', 'COPY', 'DELETE', 'LOCK', 'UNLOCK', 'HOLD', 'RELEASE', 'NEXT', 'UNDO', 'REDO',
  'RESET', 'PLAY', 'STOP', 'REC', 'LOCKS', 'Pitch', 'Pitch (st)', 'MEMORY OFF', 'MEMORY ON',
  'SEARCH FILES', 'SELECTED FILE', 'FILES', 'FIRST 512 SHOWN; SEARCH IS LIMITED',
  'READY TO LOAD', 'PREVIEW', 'PREVIEW STOPPED', 'PREVIEW FAILED',
  'Filter audio files', 'Audio library files', 'No file selected', 'No matching audio files',
  'DRAG AUDIO TO SOURCE A/B', 'Drag selected audio file to Source A or B',
  'BLADE ON', 'BLADE CUT REJECTED', 'OUTPUT MUTE ON', 'FORM ON', 'AUTO ON', 'MASTER LEGACY', 'MASTER SAFE · LIMITING',
  'SUSPENDED', 'IN TP', 'OUT TP', 'GR', 'L:SRC', 'L:CUT', 'L:PTN', 'L:XFM', 'L:PIT', 'L:GAP',
  'L:MIX', 'L:VOX', 'AUTO OFF', 'TRACE ARMED', 'STORED · PATTERN', 'MOTIF 01',
  'SCENE 1 · BAR 1', 'SCENE', 'BAR', 'COMPLETE', 'CURSOR', 'pts', 'PATTERN', 'STEP', 'PLAYHEAD',
  'TRIM', 'BAD', 'MUTED', 'MASTER SAFE', 'RANDOM A', 'RANDOM B', 'RANDOM A+B', 'INTERLEAVE',
  'ZERO', 'GAP', 'CUT', 'CROSSFADE', 'DISSOLVE', 'ACCUMULATE', 'ERODE', 'RUPTURE', 'SILENCE',
  'WORKING', 'LONG', 'MEDIUM', 'SHORT', 'MICRO', 'MANUAL',
  'Mutation', 'Erosion', 'Deconstruct', 'Commit', 'Restore base',
  'FORM / CREATE',
  'PERFORM / CREATE', 'VIRTUAL VOICES', 'VOICE DETAIL', 'VOICE PATTERN', 'VOICE 1', 'VOICE 2', 'ON',
  'Form director exceeds the state limit', 'Form director restore rejected',
  'ASSISTED / MOTIF', 'AUDIO LIBRARY', 'SOURCE MIXER', 'ADVANCED', 'LEVEL', 'WIDTH', 'STEPS', 'TOP / TRANSPORT', 'PREPARE / WAVEFORM',
  'DUR', 'DROP AUDIO FOR SOURCE A', 'DROP AUDIO FOR SOURCE B',
  'WAVE EDIT', 'SELECT REGION', 'EDIT SLICE', 'BLADE', 'WHOLE', 'DIVIDE REGION',
  'ADVANCED CUT CONTROLS', 'REGION SELECTED', 'SLICE RANGE SELECTED',
  'WHOLE REGION SELECTED', 'REGION DIVIDED',
  'DRAG TO RESIZE | 2x RESET',
  'LEGACY I/O', 'IMPORT .NVL / .PTN', 'EXPORT .NVL', 'EXPORT .PTN',
  'Import .nvl and .ptn together when a .nvl references a .ptn.',
  'LEGACY IMPORTED', 'SLICES', 'PATTERNS', 'LOAD SOURCE A MANUALLY', 'WARNINGS',
  'LEGACY .NVL EXPORTED', 'LEGACY .PTN EXPORTED', 'Move scene earlier', 'Move scene later',
  'Select a .nvl or .ptn file.', 'Stop recording before importing legacy files.',
  'Stop recording before exporting legacy files.',
  'The .nvl file has no operational slices',
  "The .nvl file exceeds Navalha 2's 128-slice limit",
  'Legacy .nvl requires between 1 and 128 slices', 'Invalid slice in legacy export',
  'Legacy .ptn requires exactly 10 patterns', 'Legacy .ptn patterns require exactly 8 steps',
  'Invalid step in legacy .ptn export', 'Unknown legacy operation',
  'Legacy file exceeds the 1 MiB web limit.',
  'ARM FORM', 'CAPTURE A BANK', 'CAPTURE B BANK', 'ASSISTED PERFORMER', 'AUTO', 'REPEAT', 'SOURCE',
  'TIMING SEED', 'APPLY', 'AUDITION', 'Set pitch to zero', 'HERITAGE', 'HERITAGE OFF', 'HERITAGE ON',
  'TIMING SEED APPLIED', 'INVALID TIMING SEED', 'HERITAGE PITCH AUDITION',
  'REGION', 'CUTS', 'MIX', 'TRANSFORM', 'GAPS', 'PITCH', 'FRAGMENTS', 'KEEP CUTS', 'RESTORE CUTS',
  'Minimum BPM', 'Maximum BPM', 'Decision seed', 'APPLY SEED', 'REWIND', 'CAPTURE', 'RECALL', 'VARY',
  'RECORD TRACE', 'TRACE LOOP', 'STOP TRACE', 'STOP LOOP', 'CLEAR', 'OUTPUT MUTE OFF', 'Mute', 'Reverse', 'Stutter',
  'Burst', 'GESTURES', 'STUTTER ×4', 'BURST ×8', 'BLADE OFF', 'UNDO CUT', 'MICRO ×8', 'STORED · PATTERN', 'GRID', 'FREE', 'JITTER',
  'Jitter', 'Timing', 'Jitter slider', 'Jitter value', 'TRANSPORT: STOP', 'TRANSPORT: PLAY', 'NEXT STEP',
  'Output trim (dB)', 'TAKE TIMELINE', 'TAKE', 'TAKES', 'IMPORT WAV FOLDER', 'No takes in this browser yet.',
  'Take catalog', 'Review data and WAV audio are stored separately in this browser.',
  'TAKE catalog entry limit exceeded.', 'SELECTED TAKE', 'TITLE', 'ARTIST', 'PROJECT / ALBUM', 'YEAR', 'COMMENT',
  'STATUS', 'RATING', 'TAGS', 'REVIEW NOTES', 'EXPERIMENT', 'CANDIDATE', 'SELECTED',
  'APPROVED', 'REJECTED', 'FRAMES', 'USE AS SOURCE A', 'USE AS SOURCE B',
  'SAVE METADATA / REVIEW', 'DOWNLOAD WAV', 'SEND TO TRACK MASTER', 'EXPORT RECIPE JSON',
  'SET AS REC PRESET', 'CLEAR REC PRESET', 'REC PRESET', 'REC PRESET | EMPTY',
  'REC PRESET SAVED', 'REC PRESET CLEARED', 'TAKE REVIEW SAVED', 'TAKE ADDED TO CATALOG',
  'TAKE SENT TO TRACK MASTER', 'WAV TAKE(S) IMPORTED',
  'WRITE RIFF TAGS + BACKUP', 'DOWNLOAD ORIGINAL BACKUP',
  'RIFF tag writes save an original backup in this browser before downloading the tagged WAV.',
  'RIFF METADATA WRITTEN BACKUP SAVED', 'RIFF BACKUP DOWNLOAD STARTED',
  'ALBUM PROJECT', 'ALBUM TITLE', 'LOAD MANIFEST', 'RENDER MANIFEST', 'No ALBUM MASTER manifest loaded',
  'ALBUM MASTER manifest tracks', 'Import manifest source WAVs into TAKE TIMELINE before rendering. Rendering writes separate PCM24 files and leaves gap/fade settings as manifest metadata.',
  'ALBUM MASTER MANIFEST LOADED', 'ALBUM MASTER MANIFEST INVALID',
  'ALBUM MASTER MANIFEST SOURCE MISSING', 'ALBUM MASTER RENDERING', 'ALBUM MASTER RENDER READY',
  'ALBUM MASTER RENDER FAILED', 'ADD SELECTED TAKE', 'OPEN PROJECT', 'EXPORT PROJECT',
  'MATCH RELATIVE LEVELS', 'RENDER ALBUM', 'TARGET LUFS EST.', 'TRACK', 'TRACKS',
  'TRIM dB', 'GAP s', 'FADE IN s', 'FADE OUT s', 'MOVE UP', 'MOVE DOWN',
  'REMOVE ALBUM TRACK', 'AUDIO MISSING', 'TAKE ADDED TO ALBUM PROJECT',
  'ALBUM PROJECT SAVED', 'ADD A TAKE BEFORE EXPORTING ALBUM PROJECT',
  'ALBUM PROJECT EXPORTED', 'ALBUM PROJECT IMPORTED', 'ADD TAKES BEFORE RELATIVE MATCHING',
  'ALBUM MATCH ANALYZING', 'ALBUM MATCH READY', 'ALBUM RENDERING', 'ALBUM RENDER READY',
  'ALBUM RENDER FAILED', 'ALBUM source/output limit exceeded.',
  'Album track is missing from this browser take catalog.',
  'ALBUM PROJECT exceeds the 8 MiB limit.', 'ALBUM MASTER ZIP', 'Album tracks',
  'Album analysis uses internal LUFS estimates. Render writes PCM24 tracks to one ZIP; source WAVs remain unchanged.',
  'Unsupported ALBUM PROJECT format or version.',
  'Unsupported ALBUM MASTER manifest format or version', 'Incomplete ALBUM MASTER manifest',
  'Invalid ALBUM MASTER track settings', 'Unsafe ALBUM MASTER track filename',
  'Album manifest exceeds the 4 MiB web limit.', 'Album manifest source missing from take catalog.',
  'ALBUM manifest source/output limit exceeded.',
  'ALBUM PROJECT track has invalid identity or settings.',
  'ALBUM track setting is outside its permitted range.',
  'TARGET LUFS EST. must be between -24 and -6.', 'ADD TAKES BEFORE ALBUM RENDER',
  'Album exceeds the 99-track limit.',
  'Combined TRACK/ALBUM trim must remain between -24 and +24 dB.',
  'Rewritten WAV does not match the original audio layout.',
  'TAKE WAV exceeds the RIFF rewrite limit', 'TAKE metadata exceeds the browser limit',
  'No WAV is ready for metadata rewrite', 'Truncated RIFF/WAVE input', 'Input is not a RIFF file',
  'Input is not a RIFF/WAVE file', 'Malformed RIFF chunk table', 'RIFF chunk exceeds declared size',
  'RIFF/WAVE requires fmt and data chunks', 'Rewritten WAV exceeds the RIFF 4 GiB limit',
  'Unable to finalize rewritten WAV',
  'The take is not a valid RIFF/WAVE file.', 'The WAV contains an incomplete chunk.',
  'The WAV encoding is not supported by the take catalog.', 'The WAV exceeds the browser take limit.',
  'Select a folder containing WAV takes.', 'TAKE CATALOG STORAGE FAILED', 'AUDIO ENGINE RESET',
  'Load track', 'ANALYZE', 'RENDER PCM24', 'No TRACK MASTER source loaded', 'TRACK MASTER SOURCE LOADED',
  'TRACK MASTER LOADING', 'TRACK MASTER ANALYZING', 'TRACK MASTER ANALYSIS COMPLETE',
  'TRACK MASTER RENDERING', 'TRACK MASTER RENDERED PCM24', 'TRIM dB', 'HPF Hz',
  'TRACK MASTER A/B preview', 'PREPARE A/B', 'PLAY ORIGINAL', 'PLAY MASTER',
  'MATCH LOUDNESS', 'STOP A/B', 'A/B preview not prepared', 'A/B PREPARED · MATCH ONLY ATTENUATES',
  'A/B PREPARATION INVALIDATED · PREPARE AGAIN', 'STOP A/B BEFORE RECORDING',
  'AUDIO PREVIEW NOT AVAILABLE', 'ORIGINAL', 'MATCH', 'UNMATCHED',
  'LOAD RECIPE', 'SAVE RECIPE', 'MASTER recipe file', 'MASTER RECIPE SAVED', 'MASTER RECIPE LOADED',
  'Unsupported MASTER recipe format or version', 'Invalid MASTER recipe parameter',
  'Invalid MASTER recipe source', 'Invalid MASTER recipe date', 'MASTER recipe exceeds the 1 MiB web limit.',
  'LOW dB', 'PRESENCE dB', 'HIGH dB', 'THRESHOLD dB', 'RATIO', 'WIDTH',
  'SATURATION', 'CEILING dB', 'PEAK', 'RMS', 'LUFS EST.', 'CREST', 'CORRELATION',
  'HEADROOM',
  'Internal estimates only; the rendered WAV is PCM24 at the decoded source rate.',
  'TRACK MASTER requires a browser with AudioContext.',
  'TRACK MASTER requires mono or stereo audio, up to 3,000,000 frames and 8–192 kHz.',
  'Load a track before TRACK MASTER.', 'TRACK MASTER is already processing.',
  'TRACK MASTER exceeded its 120-second limit.', 'TRACK MASTER output exceeds web limits.',
  'TRACK MASTER output contains a non-finite sample.', 'Invalid TRACK MASTER parameters',
  'TRACK MASTER has no stereo source', 'TRACK MASTER source exceeds web limits',
  'TRACK MASTER render exceeds its frame limit'
]);
for (const row of entries)
  if (englishFirst.has(row[0])) [row[0], row[1]] = [row[1], row[0]];

export function currentLocale() {
  try {
    const stored = localStorage.getItem('navalha2-locale');
    return locales.includes(stored) ? stored : 'pt';
  } catch { return 'pt'; }
}

export function translate(value, locale = currentLocale()) {
  const raw = String(value).trim();
  const source = projectErrorAliases.get(raw) ?? raw;
  const row = entries.find(candidate => candidate.some(value => value.trim() === source));
  if (row) return row[locales.indexOf(locale)];
  const engineError = source.match(/^(AUDIO ENGINE RESET · |Assisted state sync: )(.*)$/);
  if (engineError) {
    const key = engineError[1].startsWith('AUDIO') ? 'AUDIO ENGINE RESET' : 'Assisted state sync';
    return `${translate(key, locale)} · ${translate(engineError[2], locale)}`;
  }
  const commandError = source.match(/^Command rejected: (.*)$/);
  if (commandError) return [
    `Comando recusado: ${commandError[1]}`, source,
    `Commande refusée : ${commandError[1]}`, `Comando rechazado: ${commandError[1]}`
  ][locales.indexOf(locale)];
  const jsonError = source.match(/^(?:.*JSON.*|Truncated Unicode escape|Invalid Unicode escape) at byte (\d+)$/);
  if (jsonError) return [
    `JSON inválido no byte ${jsonError[1]}`, `Invalid JSON at byte ${jsonError[1]}`,
    `JSON invalide à l’octet ${jsonError[1]}`, `JSON no válido en el byte ${jsonError[1]}`
  ][locales.indexOf(locale)];
  const waveEditStatus = source.match(/^SOURCE ([AB]) · (REGION SELECTED|SLICE RANGE SELECTED|WHOLE REGION SELECTED|REGION DIVIDED ×(\d+))$/);
  if (waveEditStatus) {
    const phrase = waveEditStatus[3]
      ? `${translate('REGION DIVIDED', locale)} ×${waveEditStatus[4]}`
      : translate(waveEditStatus[2], locale);
    return `${translate(`Fonte ${waveEditStatus[1]}`, locale)} · ${phrase}`;
  }
  const count = source.match(/^(?:CURSOR|CURSEUR) (\d+)$/);
  if (count) return `${translate('CURSOR', locale)} ${count[1]}`;
  const steps = source.match(/^(?:Passo|Step|Pas|Paso) (\d+)$/);
  if (steps) return `${['Passo', 'Step', 'Pas', 'Paso'][locales.indexOf(locale)]} ${steps[1]}`;
  const sourceName = source.match(/^(?:Fonte|Source|Fuente) ([AB])$/);
  if (sourceName) return `${['Fonte', 'Source', 'Source', 'Fuente'][locales.indexOf(locale)]} ${sourceName[1]}`;
  const previewFile = source.match(/^PREVIEW · (.+)$/);
  if (previewFile) return `${translate('PREVIEW', locale)} · ${previewFile[1]}`;
  const previewFailure = source.match(/^PREVIEW FAILED · (.+)$/);
  if (previewFailure) return `${translate('PREVIEW FAILED', locale)} · ${previewFailure[1]}`;
  const projectOpened = source.match(/^Projeto aberto · (.+)$/);
  if (projectOpened) return `${translate('Projeto aberto', locale)} · ${projectOpened[1]}`;
  const projectMissing = source.match(/^PROJECT SOURCES MISSING · (A|B|A\/B)$/);
  if (projectMissing) return `${translate('Carregue o áudio das fontes', locale)} ${projectMissing[1]}`;
  const missingSlice = source.match(/^([AB]\d+) \((?:sem fatia|missing slice|tranche manquante|sin corte)\)$/);
  if (missingSlice)
    return `${missingSlice[1]} (${['sem fatia', 'missing slice', 'tranche manquante', 'sin corte'][locales.indexOf(locale)]})`;
  const motifSlot = source.match(/^(?:Slot de memória de motivos|Motif memory slot|Emplacement mémoire de motif|Ranura de memoria de motivos) (\d+)$/);
  if (motifSlot) return `${['Slot de memória de motivos', 'Motif memory slot', 'Emplacement mémoire de motif', 'Ranura de memoria de motivos'][locales.indexOf(locale)]} ${motifSlot[1]}`;
  const waveform = source.match(/^(?:Forma de onda da Fonte|Waveform for Source|Forme d’onde de la source|Forma de onda de la fuente) ([AB])$/);
  if (waveform) return [
    `Forma de onda da Fonte ${waveform[1]}`,
    `Waveform for Source ${waveform[1]}`,
    `Forme d’onde de la source ${waveform[1]}`,
    `Forma de onda de la fuente ${waveform[1]}`
  ][locales.indexOf(locale)];
  const formStatus = source.match(/^(?:SCENE|CENA|SCÈNE|ESCENA) (\d+) · (?:BAR|COMPASSO|MESURE|COMPÁS) (\d+) \/ (\d+)(.*)$/);
  if (formStatus) {
    const tail = formStatus[4].split(' · ').filter(Boolean).map(flag => translate(flag, locale));
    return `${translate('SCENE', locale)} ${formStatus[1]} · ${translate('BAR', locale)} ${formStatus[2]} / ${formStatus[3]}${tail.length ? ` · ${tail.join(' · ')}` : ''}`;
  }
  const stored = source.match(/^(?:STORED|GUARDADO|MÉMORISÉ) · (?:PATTERN|PADRÃO|MOTIF|PATRÓN) (\d+)$/);
  if (stored) return `${translate('STORED · PATTERN', locale)} ${stored[1]}`;
  const traceInfo = source.match(/^(\d+) pts · ([\d.,]+) s$/);
  if (traceInfo) return `${traceInfo[1]} pts · ${traceInfo[2]} s`;
  const traceSaved = source.match(/^Trace salvo · (\d+) pontos · ([\d.,]+) s$/);
  if (traceSaved) return [
    `Traço salvo · ${traceSaved[1]} pontos · ${traceSaved[2]} s`,
    `Trace saved · ${traceSaved[1]} points · ${traceSaved[2]} s`,
    `Tracé enregistré · ${traceSaved[1]} points · ${traceSaved[2]} s`,
    `Traza guardada · ${traceSaved[1]} puntos · ${traceSaved[2]} s`
  ][locales.indexOf(locale)];
  const seed = source.match(/^ASSISTED SEED ([\da-f]{1,8})$/i);
  if (seed) return [
    `SEED DO ASSISTIDO ${seed[1]}`, `ASSISTED SEED ${seed[1]}`,
    `SEED DE L’ASSISTANCE ${seed[1]}`, `SEED DEL ASISTIDO ${seed[1]}`
  ][locales.indexOf(locale)];
  const capturedBank = source.match(/^FORM · SOURCE ([AB]) captured (.+) bank\.$/);
  if (capturedBank) return [
    `FORMA · FONTE ${capturedBank[1]} capturou o banco ${capturedBank[2]}.`,
    `FORM · SOURCE ${capturedBank[1]} captured the ${capturedBank[2]} bank.`,
    `FORME · SOURCE ${capturedBank[1]} a capturé la banque ${capturedBank[2]}.`,
    `FORMA · FUENTE ${capturedBank[1]} capturó el banco ${capturedBank[2]}.`
  ][locales.indexOf(locale)];
  const order = source.match(/^ORDER · (.+)$/);
  if (order) return `${translate('ORDER', locale)} · ${translate(order[1], locale)}`;
  const blade = source.match(/^Fonte ([AB]) · BLADE ([\d.]+)$/);
  if (blade) return [
    `Fonte ${blade[1]} · LÂMINA ${blade[2]}`,
    `Source ${blade[1]} · BLADE ${blade[2]}`,
    `Source ${blade[1]} · LAME ${blade[2]}`,
    `Fuente ${blade[1]} · CUCHILLA ${blade[2]}`
  ][locales.indexOf(locale)];
  const sourceNotice = source.match(/^Fonte ([AB]) · (clique na forma de onda para cortar\.|último corte desfeito\.|MICRO ×(\d+) aplicado\.)$/);
  if (sourceNotice) {
    const text = sourceNotice[2];
    if (text.startsWith('clique')) return [
      `Fonte ${sourceNotice[1]} · clique na forma de onda para cortar.`,
      `Source ${sourceNotice[1]} · click the waveform to cut.`,
      `Source ${sourceNotice[1]} · cliquez sur la forme d’onde pour couper.`,
      `Fuente ${sourceNotice[1]} · haga clic en la onda para cortar.`
    ][locales.indexOf(locale)];
    if (text.startsWith('último')) return [
      `Fonte ${sourceNotice[1]} · último corte desfeito.`,
      `Source ${sourceNotice[1]} · last cut undone.`,
      `Source ${sourceNotice[1]} · dernière coupe annulée.`,
      `Fuente ${sourceNotice[1]} · último corte deshecho.`
    ][locales.indexOf(locale)];
    return [
      `Fonte ${sourceNotice[1]} · MICRO ×${sourceNotice[3]} aplicado.`,
      `Source ${sourceNotice[1]} · MICRO ×${sourceNotice[3]} applied.`,
      `Source ${sourceNotice[1]} · MICRO ×${sourceNotice[3]} appliqué.`,
      `Fuente ${sourceNotice[1]} · MICRO ×${sourceNotice[3]} aplicado.`
    ][locales.indexOf(locale)];
  }
  const sourceUpdated = source.match(/^(?:Fonte|Source|Fuente) ([AB]) · (?:fatia|slice|tranche|corte) (\d+) (?:atualizada|updated|mise à jour|actualizado)\.$/);
  if (sourceUpdated) return [
    `Fonte ${sourceUpdated[1]} · fatia ${sourceUpdated[2]} atualizada.`,
    `Source ${sourceUpdated[1]} · slice ${sourceUpdated[2]} updated.`,
    `Source ${sourceUpdated[1]} · tranche ${sourceUpdated[2]} mise à jour.`,
    `Fuente ${sourceUpdated[1]} · corte ${sourceUpdated[2]} actualizado.`
  ][locales.indexOf(locale)];
  const voice = source.match(/^(?:Voz|Voice|Voix) (\d+)(?:, (?:passo|step|pas) (\d+), (?:fatia|slice|tranche))?$/);
  if (voice) {
    const noun = ['Voz', 'Voice', 'Voix', 'Voz'][locales.indexOf(locale)];
    if (!voice[2]) return `${noun} ${voice[1]}`;
    const step = ['passo', 'step', 'pas', 'paso'][locales.indexOf(locale)];
    const slice = ['fatia', 'slice', 'tranche', 'corte'][locales.indexOf(locale)];
    return `${noun} ${voice[1]}, ${step} ${voice[2]}, ${slice}`;
  }
  const dbState = source.match(/^(MASTER SAFE|MASTER LEGACY|MASTER SAFE · LIMITING|SUSPENDED|MUTED)$/);
  if (dbState) return translate(dbState[1], locale);
  const sizeError = source.match(/^(.+) excede 32 MiB\.$/);
  if (sizeError) return [
    `${sizeError[1]} excede 32 MiB.`, `${sizeError[1]} exceeds 32 MiB.`,
    `${sizeError[1]} dépasse 32 Mio.`, `${sizeError[1]} supera 32 MiB.`
  ][locales.indexOf(locale)];
  const decodeError = source.match(/^O navegador não conseguiu decodificar (.+)\.$/);
  if (decodeError) return [
    `O navegador não conseguiu decodificar ${decodeError[1]}.`,
    `The browser could not decode ${decodeError[1]}.`,
    `Le navigateur n’a pas pu décoder ${decodeError[1]}.`,
    `El navegador no pudo decodificar ${decodeError[1]}.`
  ][locales.indexOf(locale)];
  const readError = source.match(/^O navegador não conseguiu ler (.+)\.$/);
  if (readError) return [
    `O navegador não conseguiu ler ${readError[1]}.`,
    `The browser could not read ${readError[1]}.`,
    `Le navigateur n’a pas pu lire ${readError[1]}.`,
    `El navegador no pudo leer ${readError[1]}.`
  ][locales.indexOf(locale)];
  const durationError = source.match(/^(.+): escolha um áudio (mono ou estéreo )?de até (\d+) segundos\.$/);
  if (durationError) return [
    `${durationError[1]}: escolha um áudio ${durationError[2] ?? ''}de até ${durationError[3]} segundos.`,
    `${durationError[1]}: choose ${durationError[2] ?? ''}audio up to ${durationError[3]} seconds.`,
    `${durationError[1]} : choisissez un audio ${durationError[2] ? 'mono ou stéréo ' : ''}de ${durationError[3]} secondes maximum.`,
    `${durationError[1]}: elija audio ${durationError[2] ? 'mono o estéreo ' : ''}de hasta ${durationError[3]} segundos.`
  ][locales.indexOf(locale)];
  const noSource = source.match(/^Carregue um áudio em (?:Fonte )?([AB])\.$/);
  if (noSource) return [
    `Carregue um áudio em ${noSource[1]}.`, `Load audio into ${noSource[1]}.`,
    `Chargez un audio dans ${noSource[1]}.`, `Cargue un audio en ${noSource[1]}.`
  ][locales.indexOf(locale)];
  const sourceCut = source.match(/^Fonte ([AB]) · fatia (\d+) atualizada\.$/);
  if (sourceCut) return [
    `Fonte ${sourceCut[1]} · fatia ${sourceCut[2]} atualizada.`,
    `Source ${sourceCut[1]} · slice ${sourceCut[2]} updated.`,
    `Source ${sourceCut[1]} · tranche ${sourceCut[2]} mise à jour.`,
    `Fuente ${sourceCut[1]} · corte ${sourceCut[2]} actualizado.`
  ][locales.indexOf(locale)];
  const motif = source.match(/^MOTIF (\d+) (CAPTURED|DELETED|VARIED|RECALLED)(?: · (.+))?$/);
  if (motif) {
    const verbs = {
      CAPTURED: ['capturado', 'captured', 'capturé', 'capturado'],
      DELETED: ['apagado', 'deleted', 'supprimé', 'eliminado'],
      VARIED: ['variado', 'varied', 'varié', 'variado'],
      RECALLED: ['recuperado', 'recalled', 'rappelé', 'recuperado']
    };
    return `MOTIF ${motif[1]} ${verbs[motif[2]][locales.indexOf(locale)].toUpperCase()}${motif[3] ? ` · ${motif[3]}` : ''}`;
  }
  const legacyStatus = source.match(/^LEGACY IMPORTED(?: · (\d+) SLICES)?(?: · PATTERNS)?(?: · LOAD SOURCE A MANUALLY)?(?: · (\d+) WARNINGS)?$/);
  if (legacyStatus) {
    const parts = [translate('LEGACY IMPORTED', locale)];
    if (legacyStatus[1]) parts.push(`${legacyStatus[1]} ${translate('SLICES', locale)}`);
    if (source.includes(' · PATTERNS')) parts.push(translate('PATTERNS', locale));
    if (source.includes(' · LOAD SOURCE A MANUALLY')) parts.push(translate('LOAD SOURCE A MANUALLY', locale));
    if (legacyStatus[2]) parts.push(`${legacyStatus[2]} ${translate('WARNINGS', locale)}`);
    return parts.join(' · ');
  }
  const indexedSlice = source.match(/^Invalid slice (\d+) in (.+)$/);
  if (indexedSlice) return [
    `Fatia ${indexedSlice[1]} inválida em ${indexedSlice[2]}`,
    `Invalid slice ${indexedSlice[1]} in ${indexedSlice[2]}`,
    `Tranche ${indexedSlice[1]} invalide dans ${indexedSlice[2]}`,
    `Corte ${indexedSlice[1]} no válido en ${indexedSlice[2]}`
  ][locales.indexOf(locale)];
  const legacyParseError = source.match(/^(Incomplete slice line|Invalid number in legacy|Legacy slice index out of range|Invalid #matrix header|Invalid #matrix dimensions) in (.+)$/);
  if (legacyParseError) {
    const messages = {
      'Incomplete slice line': ['Linha de fatia incompleta em', 'Incomplete slice line in', 'Ligne de tranche incomplète dans', 'Línea de corte incompleta en'],
      'Invalid number in legacy': ['Número inválido no arquivo legado', 'Invalid number in legacy', 'Nombre invalide dans le fichier historique', 'Número no válido en el archivo legado'],
      'Legacy slice index out of range': ['Índice de fatia fora do limite em', 'Legacy slice index out of range in', 'Indice de tranche hors limites dans', 'Índice de corte fuera de rango en'],
      'Invalid #matrix header': ['Cabeçalho #matrix inválido em', 'Invalid #matrix header in', 'En-tête #matrix invalide dans', 'Cabecera #matrix no válida en'],
      'Invalid #matrix dimensions': ['Dimensões #matrix inválidas em', 'Invalid #matrix dimensions in', 'Dimensions #matrix invalides dans', 'Dimensiones #matrix no válidas en']
    };
    const [prefix, file] = [messages[legacyParseError[1]][locales.indexOf(locale)], legacyParseError[2]];
    return `${prefix} ${file}`;
  }
  return value;
}

function localizeTextNode(node, locale) {
  if (node.parentElement?.closest('[translate="no"]')) return;
  const original = node.__navalhaOriginal ?? node.nodeValue;
  node.__navalhaOriginal = original;
  const trimmed = original.trim();
  if (!trimmed) return;
  const leading = original.match(/^\s*/)?.[0] ?? '';
  const trailing = original.match(/\s*$/)?.[0] ?? '';
  const translated = `${leading}${translate(trimmed, locale)}${trailing}`;
  if (node.nodeValue !== translated) node.nodeValue = translated;
}

function localizeAttributes(root, locale) {
  const candidates = [];
  if (root.nodeType === Node.ELEMENT_NODE
      && root.matches('[aria-label], [placeholder], [title], img[alt], [label]'))
    candidates.push(root);
  if (root.querySelectorAll)
    candidates.push(...root.querySelectorAll('[aria-label], [placeholder], [title], img[alt], [label]'));
  for (const element of candidates) {
    if (element.closest('[translate="no"]')) continue;
    const saved = originalAttributes.get(element) ?? {};
    for (const name of ['aria-label', 'placeholder', 'title', 'alt', 'label']) {
      const current = element.getAttribute(name);
      if (current === null) continue;
      const original = saved[name] ?? current;
      saved[name] = original;
      const translated = translate(original, locale);
      if (translated !== current) element.setAttribute(name, translated);
    }
    originalAttributes.set(element, saved);
  }
}

function localizeNode(root, locale) {
  if (root.nodeType === Node.TEXT_NODE) {
    localizeTextNode(root, locale);
    return;
  }
  localizeAttributes(root, locale);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    localizeTextNode(walker.currentNode, locale);
  }
}

function localizeStatus(locale) {
  const status = document.querySelector('#status');
  if (status?.__navalhaMessage !== undefined) {
    const translated = translate(status.__navalhaMessage, locale);
    if (status.textContent !== translated) status.textContent = translated;
  }
}

export function applyLocale(locale = currentLocale()) {
  if (!locales.includes(locale)) locale = 'pt';
  try { localStorage.setItem('navalha2-locale', locale); } catch { /* Storage is optional. */ }
  document.documentElement.lang = locale;
  document.title = translate(originalDocumentTitle, locale);
  const description = document.querySelector('meta[name="description"]');
  if (description && originalDocumentDescription)
    description.content = translate(originalDocumentDescription, locale);
  localizeNode(document.body, locale);
  localizeStatus(locale);
  const picker = document.querySelector('#language');
  if (picker) picker.value = locale;
  window.dispatchEvent(new CustomEvent('navalha-locale-change', { detail: { locale } }));
}

export function installLocalePicker() {
  const picker = document.querySelector('#language');
  if (!picker) return;
  picker.addEventListener('change', () => applyLocale(picker.value));
  applyLocale();
  const observer = new MutationObserver(records => {
    const locale = currentLocale();
    for (const record of records) {
      if (record.target.parentElement?.closest('#status')) continue;
      for (const node of record.addedNodes) localizeNode(node, locale);
    }
    localizeStatus(locale);
  });
  observer.observe(document.body, { childList: true, subtree: true });
}
