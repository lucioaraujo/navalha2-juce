#include "core/MasteringAnalysis.h"
#include "core/MasteringProcessor.h"
#include "core/WavMetadataRewriter.h"

#include <emscripten/emscripten.h>

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <exception>
#include <sstream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace
{
constexpr unsigned maximumFrames = 3'000'000;
constexpr std::size_t metricCount = 18;
double sampleRate = 0.0;
std::vector<float> inputLeft;
std::vector<float> inputRight;
std::vector<float> outputLeft;
std::vector<float> outputRight;
std::array<double, metricCount> metrics {};
std::string errorMessage;
std::vector<std::uint8_t> rewriteInput;
std::vector<std::uint8_t> rewriteOutput;
std::array<std::vector<char>, 5> rewriteMetadata;
std::size_t rewriteOutputAudioBytes = 0;
std::size_t rewriteListsRemoved = 0;
bool rewriteListWritten = false;

void copyMetrics(const navalha::MasteringMetrics& source,
                 std::size_t offset) noexcept
{
    metrics[offset] = static_cast<double>(source.inspectedFrames);
    metrics[offset + 1] = source.peak;
    metrics[offset + 2] = source.peakDb;
    metrics[offset + 3] = source.rms;
    metrics[offset + 4] = source.rmsDb;
    metrics[offset + 5] = source.estimatedLufs;
    metrics[offset + 6] = source.crestDb;
    metrics[offset + 7] = source.correlation;
    metrics[offset + 8] = source.headroomDb;
}
}

extern "C"
{
EMSCRIPTEN_KEEPALIVE int nm_begin(double rate, unsigned frames)
{
    try
    {
        if (!std::isfinite(rate) || rate < 8000.0 || rate > 192000.0
            || frames == 0 || frames > maximumFrames)
            throw std::invalid_argument("TRACK MASTER source exceeds web limits");
        sampleRate = rate;
        inputLeft.assign(frames, 0.0F);
        inputRight.assign(frames, 0.0F);
        outputLeft.clear();
        outputRight.clear();
        metrics.fill(0.0);
        errorMessage.clear();
        return 1;
    }
    catch (const std::exception& error)
    {
        errorMessage = error.what();
        return 0;
    }
}

EMSCRIPTEN_KEEPALIVE float* nm_input_left() { return inputLeft.data(); }
EMSCRIPTEN_KEEPALIVE float* nm_input_right() { return inputRight.data(); }
EMSCRIPTEN_KEEPALIVE float* nm_output_left() { return outputLeft.data(); }
EMSCRIPTEN_KEEPALIVE float* nm_output_right() { return outputRight.data(); }
EMSCRIPTEN_KEEPALIVE unsigned nm_max_frames() { return maximumFrames; }
EMSCRIPTEN_KEEPALIVE unsigned nm_frames()
{
    return static_cast<unsigned>(outputLeft.size());
}
EMSCRIPTEN_KEEPALIVE double nm_metric(unsigned index)
{
    return index < metrics.size() ? metrics[index] : 0.0;
}
EMSCRIPTEN_KEEPALIVE const char* nm_error() { return errorMessage.c_str(); }
EMSCRIPTEN_KEEPALIVE unsigned nm_error_size()
{
    return static_cast<unsigned>(errorMessage.size());
}

EMSCRIPTEN_KEEPALIVE int nm_rewrite_begin(
    unsigned inputBytes, unsigned titleBytes, unsigned artistBytes,
    unsigned projectBytes, unsigned yearBytes, unsigned commentBytes)
{
    try
    {
        constexpr unsigned maximumRewriteBytes = 36U * 1024U * 1024U;
        constexpr unsigned maximumMetadataBytes = 16U * 1024U;
        if (inputBytes < 44U || inputBytes > maximumRewriteBytes)
            throw std::length_error("TAKE WAV exceeds the RIFF rewrite limit");
        const std::array<unsigned, 5> metadataBytes {
            titleBytes, artistBytes, projectBytes, yearBytes, commentBytes};
        if (std::any_of(metadataBytes.begin(), metadataBytes.end(),
                        [] (unsigned size) { return size > maximumMetadataBytes; }))
            throw std::length_error("TAKE metadata exceeds the browser limit");
        rewriteInput.assign(inputBytes, 0U);
        for (std::size_t index = 0; index < rewriteMetadata.size(); ++index)
            rewriteMetadata[index].assign(metadataBytes[index], '\0');
        rewriteOutput.clear();
        rewriteOutputAudioBytes = 0;
        rewriteListsRemoved = 0;
        rewriteListWritten = false;
        errorMessage.clear();
        return 1;
    }
    catch (const std::exception& error)
    {
        errorMessage = error.what();
        return 0;
    }
}

EMSCRIPTEN_KEEPALIVE std::uint8_t* nm_rewrite_input()
{
    return rewriteInput.data();
}
EMSCRIPTEN_KEEPALIVE char* nm_rewrite_metadata_input(unsigned index)
{
    return index < rewriteMetadata.size()
        ? rewriteMetadata[index].data() : nullptr;
}
EMSCRIPTEN_KEEPALIVE std::uint8_t* nm_rewrite_output()
{
    return rewriteOutput.data();
}
EMSCRIPTEN_KEEPALIVE unsigned nm_rewrite_output_size()
{
    return static_cast<unsigned>(rewriteOutput.size());
}
EMSCRIPTEN_KEEPALIVE unsigned nm_rewrite_audio_bytes()
{
    return static_cast<unsigned>(rewriteOutputAudioBytes);
}
EMSCRIPTEN_KEEPALIVE unsigned nm_rewrite_lists_removed()
{
    return static_cast<unsigned>(rewriteListsRemoved);
}
EMSCRIPTEN_KEEPALIVE int nm_rewrite_list_written()
{
    return rewriteListWritten ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE int nm_rewrite_metadata()
{
    try
    {
        if (rewriteInput.empty() || rewriteMetadata.size() != 5)
            throw std::invalid_argument("No WAV is ready for metadata rewrite");
        std::string bytes(
            reinterpret_cast<const char*>(rewriteInput.data()),
            rewriteInput.size());
        std::istringstream input(
            std::move(bytes), std::ios::binary | std::ios::in);
        std::ostringstream output(std::ios::binary | std::ios::out);
        const auto text = [] (const std::vector<char>& value)
        {
            return value.empty()
                ? std::string {}
                : std::string(value.data(), value.size());
        };
        const navalha::WavMetadata metadata {
            text(rewriteMetadata[0]), text(rewriteMetadata[1]),
            text(rewriteMetadata[2]), text(rewriteMetadata[3]),
            text(rewriteMetadata[4])};
        const auto report = navalha::rewriteWavInfoMetadata(
            input, output, metadata);
        auto rewritten = std::move(output).str();
        if (rewritten.size() > 37U * 1024U * 1024U)
            throw std::length_error("Rewritten TAKE exceeds the web limit");
        rewriteOutput.assign(rewritten.begin(), rewritten.end());
        rewriteOutputAudioBytes = static_cast<std::size_t>(report.audioDataBytes);
        rewriteListsRemoved = report.infoListsRemoved;
        rewriteListWritten = report.infoListWritten;
        errorMessage.clear();
        return 1;
    }
    catch (const std::exception& error)
    {
        rewriteOutput.clear();
        errorMessage = error.what();
        return 0;
    }
}

EMSCRIPTEN_KEEPALIVE int nm_analyze()
{
    try
    {
        if (inputLeft.empty() || inputLeft.size() != inputRight.size())
            throw std::invalid_argument("TRACK MASTER has no stereo source");
        navalha::StereoAudioBuffer source(sampleRate, inputLeft, inputRight);
        copyMetrics(navalha::analyzeForMastering(source), 0);
        errorMessage.clear();
        return 1;
    }
    catch (const std::exception& error)
    {
        errorMessage = error.what();
        return 0;
    }
}

EMSCRIPTEN_KEEPALIVE int nm_render(
    double trimDb, double highPassHz, double lowShelfDb, double presenceDb,
    double highShelfDb, double thresholdDb, double ratio, double width,
    double saturation, double ceilingDb)
{
    try
    {
        if (inputLeft.empty() || inputLeft.size() != inputRight.size())
            throw std::invalid_argument("TRACK MASTER has no stereo source");
        navalha::StereoAudioBuffer source(
            sampleRate, std::move(inputLeft), std::move(inputRight));
        copyMetrics(navalha::analyzeForMastering(source), 0);

        const navalha::MasteringParameters parameters {
            trimDb, highPassHz, lowShelfDb, presenceDb, highShelfDb,
            thresholdDb, ratio, width, saturation, ceilingDb
        };
        auto rendered = navalha::renderMastering(
            source, parameters, maximumFrames);
        outputLeft = std::move(rendered.left);
        outputRight = std::move(rendered.right);
        navalha::StereoAudioBuffer mastered(
            sampleRate, outputLeft, outputRight);
        copyMetrics(navalha::analyzeForMastering(mastered), 9);
        errorMessage.clear();
        return 1;
    }
    catch (const std::exception& error)
    {
        outputLeft.clear();
        outputRight.clear();
        errorMessage = error.what();
        return 0;
    }
}
}
