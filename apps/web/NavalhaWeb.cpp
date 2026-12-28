#include "core/AudioEngine.h"
#include "core/ProjectJson.h"
#include "core/ProjectState.h"

#include <emscripten/emscripten.h>

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <optional>
#include <span>
#include <string>
#include <utility>
#include <vector>

namespace
{
using navalha::EngineCommand;
using navalha::EngineCommandType;

constexpr unsigned maxFrames = 3'000'000;
constexpr unsigned blockCapacity = 1024;
static_assert(navalha::sliceBankProfileCount == 7);
constexpr std::array commands {
    EngineCommandType::start, EngineCommandType::stop, EngineCommandType::reset,
    EngineCommandType::setTempo, EngineCommandType::selectPattern,
    EngineCommandType::setPatternCell, EngineCommandType::divideSliceRegion,
    EngineCommandType::setMixerChannel, EngineCommandType::setMixerBalance,
    EngineCommandType::setMasterLevel, EngineCommandType::triggerSlice,
    EngineCommandType::startStutter, EngineCommandType::startBurst,
    EngineCommandType::setTiming, EngineCommandType::setHeritagePitch,
    EngineCommandType::setSlice,
    EngineCommandType::setVirtualVoiceProperty,
    EngineCommandType::setVirtualVoicePatternCell,
    EngineCommandType::setPatternMemory,
    EngineCommandType::applyPatternTransform,
    EngineCommandType::commitPatternTransform,
    EngineCommandType::restorePatternTransform,
    EngineCommandType::addBladeCut,
    EngineCommandType::undoBladeCut,
    EngineCommandType::appendMicroSlices,
    EngineCommandType::startTraceLoop,
    EngineCommandType::stopTraceLoop,
    EngineCommandType::clearControlTrace,
    EngineCommandType::appendControlTracePoint,
    EngineCommandType::setFormEnabled,
    EngineCommandType::selectFormScene,
    EngineCommandType::toggleFormHold,
    EngineCommandType::advanceFormScene,
    EngineCommandType::resetFormDirector,
    EngineCommandType::setFormSceneBasic,
    EngineCommandType::setFormSceneProfiles,
    EngineCommandType::setFormSceneCharacter,
    EngineCommandType::checkpointFormEdit,
    EngineCommandType::toggleFormSceneLock,
    EngineCommandType::addFormScene,
    EngineCommandType::duplicateFormScene,
    EngineCommandType::deleteFormScene,
    EngineCommandType::moveFormScene,
    EngineCommandType::undoFormEdit,
    EngineCommandType::redoFormEdit,
    EngineCommandType::captureFormSliceBank,
    EngineCommandType::setAssistedSettings,
    EngineCommandType::setAssistedSeed,
    EngineCommandType::forceAssistedDecision,
    EngineCommandType::keepAssistedCuts,
    EngineCommandType::restoreAssistedCuts,
    EngineCommandType::setMotifLocks,
    EngineCommandType::selectSource
};

struct Instrument
{
    explicit Instrument(double sampleRate)
        : rate(sampleRate)
    {
        engine.setOutputProfile(navalha::OutputProfile::liveSafe);
        engine.prepare(rate);
    }

    double rate;
    std::array<std::optional<navalha::StereoAudioBuffer>, 2> sources;
    navalha::SessionModel session;
    navalha::AudioEngine engine {session};
    std::array<float, blockCapacity> left {};
    std::array<float, blockCapacity> right {};
    std::vector<float> pendingLeft;
    std::vector<float> pendingRight;
    std::array<double, 25> telemetry {};
    std::string runtimeState;
    std::array<char, 16 * 1024> formJson {};
    std::array<double, 2 * navalha::maxSlices + 2> blade {};
};

std::optional<Instrument> instrument;

std::span<const navalha::Slice> formBankSlices(unsigned source, unsigned profile)
{
    const auto& session = instrument->session;
    if (source >= session.sources.size() || profile >= navalha::sliceBankProfileCount)
        return {};
    if (profile == 0)
        return session.sources[source].sliceBank.slices();
    const auto key = static_cast<navalha::SliceBankProfile>(profile);
    const auto& banks = session.formSliceBanks[source];
    return banks.has(key) ? banks.bank(key).slices() : std::span<const navalha::Slice> {};
}
}

extern "C"
{
EMSCRIPTEN_KEEPALIVE int nv_init(double rate)
{
    if (!std::isfinite(rate) || rate < 8000 || rate > 192000)
        return 0;
    instrument.emplace(rate);
    return 1;
}

EMSCRIPTEN_KEEPALIVE unsigned nv_max_frames() { return maxFrames; }
EMSCRIPTEN_KEEPALIVE unsigned nv_block_capacity() { return blockCapacity; }
EMSCRIPTEN_KEEPALIVE float* nv_left() { return instrument->left.data(); }
EMSCRIPTEN_KEEPALIVE float* nv_right() { return instrument->right.data(); }

EMSCRIPTEN_KEEPALIVE int nv_command(unsigned command, unsigned indexA, unsigned indexB,
                                    double valueA, double valueB, double valueC)
{
    if (command >= commands.size() || !std::isfinite(valueA)
        || !std::isfinite(valueB) || !std::isfinite(valueC))
        return 0;
    return instrument->engine.submitCommand(
        EngineCommand {commands[command], indexA, indexB, valueA, valueB, valueC});
}

EMSCRIPTEN_KEEPALIVE void nv_flush_commands()
{
    instrument->engine.synchronizePendingCommands();
}

EMSCRIPTEN_KEEPALIVE int nv_set_output(double trimDb, int muted)
{
    if (!std::isfinite(trimDb) || trimDb < -24.0 || trimDb > 0.0)
        return 0;
    if (!instrument->engine.setOutputTrimDb(static_cast<float>(trimDb)))
        return 0;
    instrument->engine.setOutputMuted(muted != 0);
    return 1;
}

EMSCRIPTEN_KEEPALIVE void nv_update_telemetry()
{
    const auto transport = instrument->engine.transportTelemetry();
    const auto output = instrument->engine.consumeOutputSafetyTelemetry();
    const auto peak = instrument->engine.consumeOutputPeak();
    instrument->telemetry = {
        static_cast<double>(transport.running), static_cast<double>(transport.step),
        transport.bpm, static_cast<double>(transport.currentPattern),
        static_cast<double>(transport.activeSource), transport.mixerBalance,
        transport.mixerPan[0], transport.mixerPan[1],
        transport.sourcePlayhead[0], transport.sourcePlayhead[1],
        output.rms.left, output.rms.right, output.inputTruePeak,
        output.outputTruePeak, output.gainReductionDb,
        static_cast<double>(output.nonFiniteSamples),
        static_cast<double>(output.ceilingEngaged), static_cast<double>(output.liveSafe),
        output.outputTrimDb, static_cast<double>(output.muted),
        static_cast<double>(output.suspended),
        static_cast<double>(transport.tracePlaying),
        static_cast<double>(transport.pitch),
        static_cast<double>(peak.left), static_cast<double>(peak.right)
    };
}

EMSCRIPTEN_KEEPALIVE double nv_telemetry(unsigned index)
{
    return index < instrument->telemetry.size() ? instrument->telemetry[index] : 0.0;
}

EMSCRIPTEN_KEEPALIVE unsigned nv_runtime_state()
{
    instrument->runtimeState = navalha::encodeProjectJson(
        navalha::captureProjectState(instrument->session));
    return static_cast<unsigned>(reinterpret_cast<std::uintptr_t>(
        instrument->runtimeState.data()));
}

EMSCRIPTEN_KEEPALIVE unsigned nv_runtime_state_size()
{
    return static_cast<unsigned>(instrument->runtimeState.size());
}

EMSCRIPTEN_KEEPALIVE float* nv_stage(unsigned frames)
{
    if (frames == 0 || frames > maxFrames)
        return nullptr;
    instrument->pendingLeft.resize(frames);
    instrument->pendingRight.resize(frames);
    return instrument->pendingLeft.data();
}

EMSCRIPTEN_KEEPALIVE float* nv_stage_right() { return instrument->pendingRight.data(); }

EMSCRIPTEN_KEEPALIVE void nv_source(unsigned source, unsigned frames)
{
    if (source >= instrument->sources.size()
        || (frames != 0 && (frames != instrument->pendingLeft.size()
                            || frames != instrument->pendingRight.size())))
        return;
    auto& engine = instrument->engine;
    engine.synchronizePendingCommands();
    engine.stop();
    engine.reset();
    engine.setSourceBuffer(source, nullptr);
    auto& buffer = instrument->sources[source];
    if (frames == 0)
    {
        buffer.reset();
        return;
    }
    buffer.emplace(instrument->rate, std::move(instrument->pendingLeft),
                   std::move(instrument->pendingRight));
    engine.setSourceBuffer(source, &*buffer);
}

EMSCRIPTEN_KEEPALIVE void nv_process(unsigned frames)
{
    if (frames <= blockCapacity)
        instrument->engine.processBlock(instrument->left.data(), instrument->right.data(), frames);
}

EMSCRIPTEN_KEEPALIVE int nv_step()
{
    if (!instrument->session.sequencer.isRunning())
        return -1;
    const auto next = instrument->session.sequencer.currentStep();
    return static_cast<int>((next + navalha::stepsPerPattern - 1) % navalha::stepsPerPattern);
}

EMSCRIPTEN_KEEPALIVE unsigned nv_pattern_cell(unsigned pattern, unsigned step)
{
    if (pattern >= navalha::patternCount || step >= navalha::stepsPerPattern)
        return navalha::gapCellCode;
    return instrument->session.patterns.cell(pattern, step);
}

EMSCRIPTEN_KEEPALIVE int nv_pattern_memory(unsigned pattern, unsigned step)
{
    if (pattern >= navalha::patternCount || step >= navalha::stepsPerPattern)
        return 0;
    return instrument->session.patternMemory[pattern][step] ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE unsigned nv_form_scene()
{
    return static_cast<unsigned>(instrument->session.formDirector.state().currentScene);
}

EMSCRIPTEN_KEEPALIVE unsigned nv_form_bar()
{
    return static_cast<unsigned>(instrument->session.formDirector.state().bar);
}

EMSCRIPTEN_KEEPALIVE unsigned nv_form_enabled()
{
    return instrument->session.formDirector.state().enabled ? 1U : 0U;
}

EMSCRIPTEN_KEEPALIVE unsigned nv_form_hold()
{
    return instrument->session.formDirector.state().hold ? 1U : 0U;
}

EMSCRIPTEN_KEEPALIVE unsigned nv_form_completed()
{
    return instrument->session.formDirector.state().completed ? 1U : 0U;
}

EMSCRIPTEN_KEEPALIVE unsigned nv_form_active_bank(unsigned source)
{
    const auto& banks = instrument->session.formSliceBanks;
    return source < banks.size() ? static_cast<unsigned>(banks[source].active()) : 0U;
}

EMSCRIPTEN_KEEPALIVE const navalha::Slice* nv_form_slices(unsigned source, unsigned profile)
{
    static_assert(sizeof(navalha::Slice) == 2 * sizeof(double)
        && offsetof(navalha::Slice, end) == sizeof(double));
    return formBankSlices(source, profile).data();
}

EMSCRIPTEN_KEEPALIVE unsigned nv_form_slice_count(unsigned source, unsigned profile)
{
    return static_cast<unsigned>(formBankSlices(source, profile).size());
}

EMSCRIPTEN_KEEPALIVE double* nv_blade_buffer()
{
    return instrument->blade.data();
}

EMSCRIPTEN_KEEPALIVE unsigned nv_blade_snapshot(unsigned source)
{
    if (source >= instrument->session.sources.size())
        return 0;
    const auto& bank = instrument->session.sources[source].sliceBank;
    const auto region = bank.bladeRegion();
    const auto boundaries = bank.bladeBoundaries();
    const auto history = bank.bladeHistory();
    auto& buffer = instrument->blade;
    buffer[0] = region.start;
    buffer[1] = region.end;
    buffer[2] = static_cast<double>(boundaries.size());
    buffer[3] = static_cast<double>(history.size());
    const auto afterBoundaries = std::copy(boundaries.begin(), boundaries.end(), buffer.begin() + 4);
    const auto end = std::copy(history.begin(), history.end(), afterBoundaries);
    return static_cast<unsigned>(end - buffer.begin());
}

EMSCRIPTEN_KEEPALIVE int nv_blade_restore(unsigned source, unsigned size)
{
    const auto& buffer = instrument->blade;
    if (source >= instrument->session.sources.size() || size < 4 || size > buffer.size()
        || !(buffer[2] >= 0 && buffer[2] <= navalha::maxSlices - 1)
        || !(buffer[3] >= 0 && buffer[3] <= buffer[2]))
        return 0;
    const auto boundaryCount = static_cast<unsigned>(buffer[2]);
    const auto historyCount = static_cast<unsigned>(buffer[3]);
    if (boundaryCount != buffer[2] || historyCount != buffer[3]
        || size != 4 + boundaryCount + historyCount)
        return 0;
    const auto coordinates = std::span {buffer}.first(size).subspan(4);
    return instrument->session.sources[source].sliceBank.restoreBladeState(
        {buffer[0], buffer[1]}, coordinates.first(boundaryCount),
        coordinates.subspan(boundaryCount));
}

EMSCRIPTEN_KEEPALIVE int nv_blade_edit(unsigned source, int undo, double position)
{
    if (source >= instrument->session.sources.size())
        return 0;
    auto& bank = instrument->session.sources[source].sliceBank;
    return undo != 0 ? bank.undoBladeCut() : bank.addBladeCut(position);
}

EMSCRIPTEN_KEEPALIVE char* nv_form_json_buffer(unsigned bytes)
{
    if (bytes == 0 || bytes > instrument->formJson.size())
        return nullptr;
    return instrument->formJson.data();
}

EMSCRIPTEN_KEEPALIVE int nv_form_restore(unsigned bytes, int applyMaterial)
{
    const auto* json = nv_form_json_buffer(bytes);
    if (json == nullptr)
        return 0;
    auto& session = instrument->session;
    try
    {
        session.formDirector.restore(navalha::decodeFormDirectorJson({json, bytes}));
        if (applyMaterial != 0)
            session.applyCurrentFormSceneMaterial();
        return 1;
    }
    catch (...)
    {
        return 0;
    }
}

EMSCRIPTEN_KEEPALIVE unsigned nv_assisted_seed()
{
    return instrument->session.assistedRng.seed();
}

EMSCRIPTEN_KEEPALIVE unsigned nv_assisted_state()
{
    return instrument->session.assistedRng.state();
}

EMSCRIPTEN_KEEPALIVE double nv_assisted_cursor()
{
    return static_cast<double>(instrument->session.assistedRng.cursor());
}

EMSCRIPTEN_KEEPALIVE int nv_form_banks_reset(unsigned source, unsigned activeProfile)
{
    if (source >= instrument->session.formSliceBanks.size()
        || activeProfile >= navalha::sliceBankProfileCount)
        return 0;
    auto& banks = instrument->session.formSliceBanks[source];
    banks = navalha::NamedSliceBankStore {};
    banks.setActive(static_cast<navalha::SliceBankProfile>(activeProfile));
    return 1;
}

EMSCRIPTEN_KEEPALIVE int nv_form_bank_init(unsigned source, unsigned profile,
                                           unsigned count, double start, double end)
{
    if (source >= instrument->session.formSliceBanks.size()
        || profile == 0 || profile >= navalha::sliceBankProfileCount
        || count == 0 || count > navalha::maxSlices
        || !std::isfinite(start) || !std::isfinite(end) || start < 0.0
        || end > 1.0 || end <= start)
        return 0;
    navalha::SliceBank bank;
    bank.divideRegion(start, end, count);
    instrument->session.formSliceBanks[source].set(
        static_cast<navalha::SliceBankProfile>(profile), bank);
    return 1;
}

EMSCRIPTEN_KEEPALIVE int nv_form_bank_slice(unsigned source, unsigned profile,
                                            unsigned index, double start, double end)
{
    if (source >= instrument->session.formSliceBanks.size()
        || profile == 0 || profile >= navalha::sliceBankProfileCount
        || index >= navalha::maxSlices || !std::isfinite(start)
        || !std::isfinite(end))
        return 0;
    auto bank = instrument->session.formSliceBanks[source].bank(
        static_cast<navalha::SliceBankProfile>(profile));
    if (index >= bank.size())
        return 0;
    try
    {
        bank.setSlice(index, {start, end});
    }
    catch (...)
    {
        return 0;
    }
    instrument->session.formSliceBanks[source].set(
        static_cast<navalha::SliceBankProfile>(profile), bank);
    return 1;
}
}
