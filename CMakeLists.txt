cmake_minimum_required(VERSION 3.22)

# Windows: static Visual C++ runtime (/MT), built into the executable.
# Without it `Navalha 2.exe` (v0.1.0) required MSVCP140.dll /
# VCRUNTIME140.dll / VCRUNTIME140_1.dll - the "Visual C++ Redistributable" -
# which the NSIS installer does not ship: on a Windows without that package
# the app does not open at all. CI never noticed because the GitHub runner
# has it installed. Found 6 Oct. 2026 by listing the PE imports of the
# published .exe (same defect as Rasgo Modular v0.1.3 and Antitotem
# v0.1.0). Global variable, set before any target (JUCE included); CI now
# fails if those DLLs come back (package.yml). RASGO standard:
# RASGO_DOCUMENTATION/PADRAO_DISTRIBUICAO_MULTIPLATAFORMA.md.
set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")

# Must be set before project() to take effect (CMake/Apple requirement for
# cross-arch and deployment-target selection). Found live, 26 ago. 2026: the
# macOS .dmg refused to open at all on the author's own Mac ("Impossible
# d'utiliser cette version de l'application... avec cette version de
# macOS") - neither variable was ever set, so Clang defaulted to whatever
# the GitHub macos-latest runner's own SDK happened to be (confirmed via
# the shipped binary's LC_BUILD_VERSION load command: minos 26.0, the
# runner's own OS version) and to a single native architecture (arm64
# only, since macos-latest runners are Apple Silicon) - neither is
# suitable for end-user distribution. 10.13 was tried first (broadly-
# supported JUCE baseline) but std::filesystem::path (used throughout
# RecordingWriterService) is only available in Apple's libc++ starting
# 10.15 - a real API-availability gap, not a config choice, so 10.15
# (Catalina, 2019) is the actual floor this codebase supports without a
# filesystem-API rewrite; the arm64 slice further clamps up to 11.0 on
# its own regardless (Apple Silicon Macs never shipped older than Big
# Sur), confirmed live on Antitotem's build. x86_64;arm64 produces one
# Universal 2 binary instead of choosing between two downloads.
if (APPLE)
    set(CMAKE_OSX_DEPLOYMENT_TARGET "10.15" CACHE STRING "Minimum macOS version" FORCE)
    set(CMAKE_OSX_ARCHITECTURES "x86_64;arm64" CACHE STRING "Build a Universal 2 binary" FORCE)
endif()

project(Navalha2Juce VERSION 0.2.2 LANGUAGES C CXX)
find_package(Threads REQUIRED)

option(NAVALHA_BUILD_JUCE_APP "Build the JUCE standalone migration shell" ON)
option(NAVALHA_BUILD_TESTS "Build migration contract tests" ON)
option(NAVALHA_BUILD_TOOLS "Build migration validation tools" ON)
option(NAVALHA_ENABLE_WEBVIEW "Enable JUCE WebBrowserComponent integration" OFF)
set(NAVALHA_JUCE_PATH "" CACHE PATH "Path to a JUCE source checkout")
# Brand assets (app icon, arcade header) live in assets/brand/, copied from
# the Navalha 2 PD repository with provenance in assets/brand/PROVENANCE.md.
# RASGO rule (GOVERNANCA §7.0): instruments are autonomous; this build no
# longer reads the sibling ../NAVALHA2_PD folder.

add_library(navalha_core STATIC
    src/core/AlbumProject.cpp
    src/core/AssistedRng.cpp
    src/core/AssistedPerformer.cpp
    src/core/AudioComparison.cpp
    src/core/AudioEngine.cpp
    src/core/ControlTrace.cpp
    src/core/FragmentGesture.cpp
    src/core/FormDirector.cpp
    src/core/HeritagePitch.cpp
    src/core/Json.cpp
    src/core/LegacyFormat.cpp
    src/core/LookaheadLimiter.cpp
    src/core/MasteringAnalysis.cpp
    src/core/MasteringAlbum.cpp
    src/core/MasteringAlbumManifest.cpp
    src/core/MasteringProcessor.cpp
    src/core/MasteringRecipe.cpp
    src/core/OfflineRenderer.cpp
    src/core/OutputStage.cpp
    src/core/PatternTransform.cpp
    src/core/PortablePath.cpp
    src/core/PortableArchive.cpp
    src/core/PortableProject.cpp
    src/core/ProjectState.cpp
    src/core/ProjectJson.cpp
    src/core/RecordingWriterService.cpp
    src/core/Sequencer.cpp
    src/core/SessionModel.cpp
    src/core/SlicePlayer.cpp
    src/core/StereoMixer.cpp
    src/core/TakeCatalog.cpp
    src/core/TruePeakDetector.cpp
    # saida-ref 1.1 (16/11/2026): o master de entrega da gravação
    src/core/saida/DeliveryMaster.cpp
    src/core/saida/OutputStage.cpp
    src/core/saida/LoudnessMeter.cpp
    src/core/saida/TruePeakDetector.cpp
    src/core/saida/TakeAnalysis.cpp
    src/core/WavStreamWriter.cpp
    src/core/WavMemoryReader.cpp
    src/core/WavMetadataRewriter.cpp
    src/core/WaveformPeaks.cpp
)

target_include_directories(navalha_core PUBLIC src)
target_compile_features(navalha_core PUBLIC cxx_std_20)
set_target_properties(navalha_core PROPERTIES POSITION_INDEPENDENT_CODE ON)
target_link_libraries(navalha_core PUBLIC Threads::Threads)
target_compile_definitions(
    navalha_core PRIVATE NAVALHA_JUCE_VERSION="${PROJECT_VERSION}")

if (NAVALHA_BUILD_TESTS OR NAVALHA_BUILD_TOOLS)
    add_library(navalha_validation STATIC
        src/validation/TruePeakFixtures.cpp)
    target_include_directories(navalha_validation PUBLIC src)
    target_compile_features(navalha_validation PUBLIC cxx_std_20)
    if (MSVC)
        target_compile_options(navalha_validation PRIVATE /W4 /permissive-)
    else()
        target_compile_options(
            navalha_validation PRIVATE -Wall -Wextra -Wpedantic -Werror)
    endif()
endif()

if (MSVC)
    target_compile_options(navalha_core PRIVATE /W4 /permissive-)
else()
    target_compile_options(navalha_core PRIVATE -Wall -Wextra -Wpedantic -Werror)
endif()

if (NAVALHA_BUILD_TESTS)
    enable_testing()
    add_executable(navalha_core_tests tests/SessionModelTests.cpp)
    target_link_libraries(
        navalha_core_tests PRIVATE navalha_core navalha_validation)
    add_test(NAME navalha_core_tests COMMAND navalha_core_tests)
    add_executable(navalha_golden_render_tests tests/GoldenRenderTests.cpp)
    target_link_libraries(navalha_golden_render_tests PRIVATE navalha_core)
    add_test(NAME navalha_golden_render_tests COMMAND navalha_golden_render_tests)
    add_executable(navalha_engine_stress_tests tests/EngineStressTests.cpp)
    target_link_libraries(navalha_engine_stress_tests PRIVATE navalha_core)
    add_test(NAME navalha_engine_stress_tests COMMAND navalha_engine_stress_tests)
    add_executable(navalha_recording_soak_tests tests/RecordingSoakTests.cpp)
    target_link_libraries(navalha_recording_soak_tests PRIVATE navalha_core)
    add_test(NAME navalha_recording_soak_tests COMMAND navalha_recording_soak_tests)
endif()

if (NAVALHA_BUILD_TOOLS)
    add_executable(navalha_compare_wav src/tools/CompareWav.cpp)
    target_link_libraries(navalha_compare_wav PRIVATE navalha_core)
    add_executable(navalha_render_portable src/tools/RenderPortable.cpp)
    target_link_libraries(navalha_render_portable PRIVATE navalha_core)
    add_executable(navalha_render_pitch_fixture src/tools/RenderPitchFixture.cpp)
    target_link_libraries(navalha_render_pitch_fixture PRIVATE navalha_core)
    add_executable(navalha_analyze_master src/tools/AnalyzeMaster.cpp)
    target_link_libraries(navalha_analyze_master PRIVATE navalha_core)
    add_executable(navalha_render_master src/tools/RenderMaster.cpp)
    target_link_libraries(navalha_render_master PRIVATE navalha_core)
    add_executable(navalha_inspect_album src/tools/InspectAlbum.cpp)
    target_link_libraries(navalha_inspect_album PRIVATE navalha_core)
    add_executable(navalha_render_album src/tools/RenderAlbum.cpp)
    target_link_libraries(navalha_render_album PRIVATE navalha_core)
    add_executable(navalha_inspect_project src/tools/InspectProject.cpp)
    target_link_libraries(navalha_inspect_project PRIVATE navalha_core)
    add_executable(
        navalha_render_true_peak_fixtures
        src/tools/RenderTruePeakFixtures.cpp)
    target_link_libraries(
        navalha_render_true_peak_fixtures
        PRIVATE navalha_core navalha_validation)
    if (NAVALHA_BUILD_TESTS)
        find_program(NAVALHA_FFMPEG_EXECUTABLE ffmpeg)
        if (NAVALHA_FFMPEG_EXECUTABLE)
            add_test(
                NAME navalha_true_peak_ffmpeg
                COMMAND ${CMAKE_COMMAND}
                    -DNAVALHA_TRUE_PEAK_TOOL=$<TARGET_FILE:navalha_render_true_peak_fixtures>
                    -DNAVALHA_FFMPEG=${NAVALHA_FFMPEG_EXECUTABLE}
                    -DNAVALHA_TRUE_PEAK_OUTPUT_DIR=${CMAKE_CURRENT_BINARY_DIR}/true-peak-validation
                    -P ${CMAKE_CURRENT_SOURCE_DIR}/validation/ValidateTruePeakFfmpeg.cmake)
        endif()
        add_test(
            NAME navalha_inspect_project_v1
            COMMAND navalha_inspect_project
                    ${CMAKE_CURRENT_SOURCE_DIR}/validation/project_v1_reference.navalha)
        add_test(
            NAME navalha_inspect_project_v2
            COMMAND navalha_inspect_project
                    ${CMAKE_CURRENT_SOURCE_DIR}/validation/project_v2_reference.navalha)
        add_test(
            NAME navalha_reject_project_corrupt
            COMMAND navalha_inspect_project
                    ${CMAKE_CURRENT_SOURCE_DIR}/validation/project_corrupt.navalha)
        set_tests_properties(navalha_reject_project_corrupt
                             PROPERTIES WILL_FAIL TRUE)
        add_test(
            NAME navalha_reject_project_future
            COMMAND navalha_inspect_project
                    ${CMAKE_CURRENT_SOURCE_DIR}/validation/project_future.navalha)
        set_tests_properties(navalha_reject_project_future
                             PROPERTIES WILL_FAIL TRUE)
    endif()
endif()

if (NAVALHA_BUILD_JUCE_APP)
    if (NAVALHA_JUCE_PATH)
        if (EXISTS "${NAVALHA_JUCE_PATH}/CMakeLists.txt")
            add_subdirectory("${NAVALHA_JUCE_PATH}"
                             "${CMAKE_CURRENT_BINARY_DIR}/JUCE"
                             EXCLUDE_FROM_ALL)
            set(JUCE_FOUND TRUE)
        else()
            message(FATAL_ERROR
                "NAVALHA_JUCE_PATH does not contain a JUCE CMakeLists.txt: "
                "${NAVALHA_JUCE_PATH}")
        endif()
    else()
        find_package(JUCE CONFIG QUIET)
    endif()
    if (JUCE_FOUND)
        add_subdirectory(src/app)
    else()
        message(WARNING
            "JUCE was not found. The dependency is intentionally not vendored. "
            "Set JUCE_DIR or CMAKE_PREFIX_PATH after choosing the JUCE licence.")
    endif()
endif()

if (NAVALHA_BUILD_JUCE_APP AND JUCE_FOUND)
    set(CPACK_PACKAGE_NAME "navalha2")
    set(CPACK_PACKAGE_VERSION "${PROJECT_VERSION}")
    set(CPACK_PACKAGE_VENDOR "Navalha 2")
    set(CPACK_PACKAGE_CONTACT "Navalha 2 <rasgo.instruments@gmail.com>")
    set(CPACK_PACKAGE_DESCRIPTION_SUMMARY
        "Navalha 2 — live sample slicing and performance instrument")

    if (CMAKE_SYSTEM_NAME STREQUAL "Linux")
        set(CPACK_GENERATOR "DEB")
        set(CPACK_DEBIAN_PACKAGE_MAINTAINER "Navalha 2 <rasgo.instruments@gmail.com>")
        set(CPACK_DEBIAN_PACKAGE_SECTION "sound")
        set(CPACK_DEBIAN_PACKAGE_SHLIBDEPS ON)
        set(CPACK_PACKAGE_FILE_NAME
            "navalha2_${PROJECT_VERSION}_${CMAKE_SYSTEM_PROCESSOR}")
    elseif (CMAKE_SYSTEM_NAME STREQUAL "Windows")
        # NSIS: ships preinstalled on GitHub's windows-latest runner (via
        # Chocolatey in CI), no extra toolchain needed beyond that.
        set(CPACK_GENERATOR "NSIS")
        set(CPACK_NSIS_PACKAGE_NAME "Navalha 2")
        set(CPACK_NSIS_DISPLAY_NAME "Navalha 2")
        set(CPACK_NSIS_CONTACT "rasgo.instruments@gmail.com")
        set(CPACK_NSIS_MODIFY_PATH OFF)
        # Pasta e chave de registro SEM a versão. O padrão do CPack é
        # "<nome> <versão>" nas duas: cada versão procurava a anterior pela
        # própria chave, nunca a achava, e as duas ficavam instaladas lado a
        # lado (visto num Windows 10 real em 7 out. 2026: "rasgo-modular
        # 0.1.4" e "rasgo-modular 0.1.5" em C:\Program Files). Com nome fixo,
        # o UNINSTALL_BEFORE_INSTALL abaixo encontra e remove a anterior.
        set(CPACK_PACKAGE_INSTALL_DIRECTORY "Navalha 2")
        set(CPACK_PACKAGE_INSTALL_REGISTRY_KEY "Navalha 2")
        set(CPACK_NSIS_ENABLE_UNINSTALL_BEFORE_INSTALL ON)
        # Real root cause of the missing Start Menu entry (found live,
        # 26 ago. 2026): NSIS's CPack template only registers the uninstall
        # entry in "Programs and Features" by default - it has no notion of
        # which installed files are launchable applications unless told, so
        # it silently created zero shortcuts. CPACK_PACKAGE_EXECUTABLES is
        # that missing link: (exe name without extension, shortcut label)
        # pairs, used to generate the actual Start Menu (and, with
        # CPACK_CREATE_DESKTOP_LINKS, Desktop) .lnk files during install and
        # remove them during uninstall. The exe's own embedded icon (see
        # ICON_BIG/ICON_SMALL on juce_add_gui_app) carries over to the
        # shortcut automatically.
        set(CPACK_PACKAGE_EXECUTABLES "Navalha 2" "Navalha 2")
        # O .exe fica na RAIZ da pasta instalada (DESTINATION .), mas o CPack
        # cria os atalhos do Menu Iniciar e da área de trabalho (e o
        # "Executar" da última tela) apontando para $INSTDIR\bin\ — o
        # padrão dele quando esta variável falta. Resultado, visto num
        # Windows 10 real em 7 out. 2026: o programa abria pela pasta e
        # NÃO abria pelo menu. A CI agora confere o alvo de cada atalho.
        set(CPACK_NSIS_EXECUTABLES_DIRECTORY ".")
        set(CPACK_CREATE_DESKTOP_LINKS "Navalha 2")
        set(CPACK_NSIS_MUI_ICON "${CMAKE_CURRENT_SOURCE_DIR}/packaging/windows/navalha2.ico")
        set(CPACK_NSIS_MUI_UNIICON "${CMAKE_CURRENT_SOURCE_DIR}/packaging/windows/navalha2.ico")
        set(CPACK_NSIS_INSTALLED_ICON_NAME "Navalha 2.exe")
        # last installer page: "Run Navalha 2", already ticked
        set(CPACK_NSIS_MUI_FINISHPAGE_RUN "Navalha 2.exe")
    elseif (CMAKE_SYSTEM_NAME STREQUAL "Darwin")
        # DragNDrop (.dmg): no extra tooling beyond macOS's own hdiutil.
        set(CPACK_GENERATOR "DragNDrop")
        set(CPACK_DMG_VOLUME_NAME "Navalha 2")
    endif()

    include(CPack)
endif()
