# ICON_BIG/ICON_SMALL: JUCE's own juceaide tool converts these PNGs into a
# real platform icon resource (.ico on Windows, .icns on macOS) embedded in
# the executable - without this the exe/app carries no icon at all, so
# Explorer/Finder, the taskbar, and any shortcut pointing at it (including
# the Start Menu shortcut CPack creates below) fall back to a generic icon.
juce_add_gui_app(Navalha2Juce
    PRODUCT_NAME "Navalha 2"
    COMPANY_NAME "Navalha 2"
    BUNDLE_ID "org.navalha.arcade"
    NEEDS_WEB_BROWSER ${NAVALHA_ENABLE_WEBVIEW}
    ICON_BIG "${CMAKE_SOURCE_DIR}/assets/brand/navalha2-app-icon-512.png"
    ICON_SMALL "${CMAKE_SOURCE_DIR}/assets/brand/navalha2-app-icon-32.png"
)

juce_add_binary_data(Navalha2ArcadeAssets
    SOURCES
        "${CMAKE_SOURCE_DIR}/assets/brand/navalha2-header-arcade.svg"
        "${CMAKE_SOURCE_DIR}/assets/brand/navalha2-app-icon-128.png"
)
set_target_properties(Navalha2ArcadeAssets PROPERTIES POSITION_INDEPENDENT_CODE ON)

set(navalha_app_sources Main.cpp AudioSourceImport.cpp MaestrucLink.h PonteDeSom.h)
set(navalha_audio_codecs JUCE_USE_FLAC=1 JUCE_USE_OGGVORBIS=1 JUCE_USE_MP3AUDIOFORMAT=1)

target_sources(Navalha2Juce PRIVATE ${navalha_app_sources})
target_compile_features(Navalha2Juce PRIVATE cxx_std_20)

target_link_libraries(Navalha2Juce PRIVATE
    navalha_core
    Navalha2ArcadeAssets
    juce::juce_audio_utils
    juce::juce_osc   # receptor do Maestruc (MaestrucLink.h), 15/11/2026
    juce::juce_recommended_config_flags
    juce::juce_recommended_warning_flags
)

if (UNIX AND NOT APPLE)
    find_package(X11 REQUIRED)
    target_link_libraries(Navalha2Juce PRIVATE X11::X11)
endif()

if (NAVALHA_ENABLE_WEBVIEW)
    target_link_libraries(Navalha2Juce PRIVATE juce::juce_gui_extra)
endif()

target_compile_definitions(Navalha2Juce PRIVATE
    ${navalha_audio_codecs}
    NAVALHA_PLUGIN_BUILD=0
    JUCE_APPLICATION_NAME_STRING="$<TARGET_PROPERTY:Navalha2Juce,JUCE_PRODUCT_NAME>"
    JUCE_APPLICATION_VERSION_STRING="${PROJECT_VERSION}"
    JUCE_WEB_BROWSER=$<BOOL:${NAVALHA_ENABLE_WEBVIEW}>
    JUCE_USE_CURL=0
)

set(NAVALHA_PLUGIN_FORMATS VST3)
if (CMAKE_SYSTEM_NAME STREQUAL "Linux")
    list(APPEND NAVALHA_PLUGIN_FORMATS LV2)
elseif (APPLE)
    list(APPEND NAVALHA_PLUGIN_FORMATS AU)
endif()

juce_add_plugin(Navalha2Plugin
    PRODUCT_NAME "Navalha 2"
    COMPANY_NAME "Navalha 2"
    BUNDLE_ID "org.navalha.arcade.plugin"
    PLUGIN_MANUFACTURER_CODE Nv2a
    PLUGIN_CODE Nvl2
    FORMATS ${NAVALHA_PLUGIN_FORMATS}
    IS_SYNTH TRUE
    NEEDS_MIDI_INPUT FALSE
    NEEDS_MIDI_OUTPUT FALSE
    IS_MIDI_EFFECT FALSE
    # Internal sequencer, no MIDI input: use AU Generator instead of MusicDevice.
    AU_MAIN_TYPE kAudioUnitType_Generator
    EDITOR_WANTS_KEYBOARD_FOCUS TRUE
    COPY_PLUGIN_AFTER_BUILD FALSE
    VST3_CATEGORIES Instrument Synth
    LV2URI "https://navalha.audio/plugins/navalha2"
)

target_sources(Navalha2Plugin PRIVATE ${navalha_app_sources})
target_compile_features(Navalha2Plugin PRIVATE cxx_std_20)
target_link_libraries(Navalha2Plugin PRIVATE
    navalha_core
    Navalha2ArcadeAssets
    juce::juce_audio_utils
    juce::juce_osc
    juce::juce_recommended_config_flags
    juce::juce_recommended_warning_flags
)
target_compile_definitions(Navalha2Plugin PRIVATE
    ${navalha_audio_codecs}
    NAVALHA_PLUGIN_BUILD=1
    # JUCE 9's VST3 manifest helper reads definitions from this shared target.
    # Keeping this setting here makes moduleinfo.json IDs match the VST3 module.
    JUCE_VST3_CAN_REPLACE_VST2=0
    JUCE_APPLICATION_NAME_STRING="$<TARGET_PROPERTY:Navalha2Plugin,JUCE_PRODUCT_NAME>"
    JUCE_APPLICATION_VERSION_STRING="${PROJECT_VERSION}"
    JUCE_WEB_BROWSER=0
    JUCE_USE_CURL=0
)
if (UNIX AND NOT APPLE)
    configure_file(
        "${CMAKE_SOURCE_DIR}/packaging/navalha2.desktop.in"
        "${CMAKE_CURRENT_BINARY_DIR}/navalha2.desktop"
        @ONLY)
    install(TARGETS Navalha2Juce RUNTIME DESTINATION bin)
    install(FILES
        "${CMAKE_SOURCE_DIR}/assets/brand/navalha2-app-icon-128.png"
        DESTINATION share/icons/hicolor/128x128/apps
        RENAME navalha2.png)
    install(FILES "${CMAKE_CURRENT_BINARY_DIR}/navalha2.desktop"
        DESTINATION share/applications)
elseif (CMAKE_SYSTEM_NAME STREQUAL "Windows")
    install(TARGETS Navalha2Juce RUNTIME DESTINATION .)
elseif (CMAKE_SYSTEM_NAME STREQUAL "Darwin")
    install(TARGETS Navalha2Juce BUNDLE DESTINATION .)
endif()

if (NAVALHA_BUILD_TESTS AND UNIX AND NOT APPLE)
    add_test(
        NAME navalha_juce_headless_guard
        COMMAND "${CMAKE_COMMAND}" -E env DISPLAY=:987
                "$<TARGET_FILE:Navalha2Juce>")
    set_tests_properties(navalha_juce_headless_guard PROPERTIES WILL_FAIL TRUE)
endif()
