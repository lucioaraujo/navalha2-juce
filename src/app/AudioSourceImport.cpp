#include "AudioSourceImport.h"

#include <cmath>
#include <sstream>
#include <stdexcept>
#include <utility>

#include "core/WavMemoryReader.h"
#include "core/WavStreamWriter.h"

namespace navalha
{
namespace
{
struct SourceFormat
{
    const char* extension;
    const char* mediaType;
};

constexpr SourceFormat sourceFormats[] {
    {"wav", "audio/wav"}, {"wave", "audio/wav"},
    {"aif", "audio/aiff"}, {"aiff", "audio/aiff"},
    {"flac", "audio/flac"}, {"ogg", "audio/ogg"},
    {"mp3", "audio/mpeg"}
};

const SourceFormat* findSourceFormat(const juce::File& file)
{
    for (const auto& format : sourceFormats)
        if (file.hasFileExtension(format.extension))
            return &format;
    return nullptr;
}
}

bool hasSourceAudioExtension(const juce::File& file)
{
    return findSourceFormat(file) != nullptr;
}

juce::String sourceAudioWildcard()
{
    juce::StringArray patterns;
    for (const auto& format : sourceFormats)
        patterns.add(juce::String("*.") + format.extension);
    return patterns.joinIntoString(";");
}

std::unique_ptr<juce::AudioFormatReader> openSourceAudioReader(
    juce::AudioFormatManager& formats, const juce::File& file)
{
    if (file.hasFileExtension("wave"))
    {
        // JUCE's WAV reader registers .wav and .bwf, but not .wave.
        auto stream = file.createInputStream();
        if (stream == nullptr)
            return {};
        juce::WavAudioFormat wav;
        return std::unique_ptr<juce::AudioFormatReader>(
            wav.createReaderFor(stream.release(), true));
    }
    return std::unique_ptr<juce::AudioFormatReader>(formats.createReaderFor(file));
}

DecodedSourceFile decodeSourceFile(const juce::File& file)
{
    constexpr juce::int64 maximumInputBytes = 512LL * 1024LL * 1024LL;
    const auto* format = findSourceFormat(file);
    if (format == nullptr)
        throw std::invalid_argument("Supported sources: WAV, AIFF, FLAC, Ogg Vorbis and MP3");
    const auto size = file.getSize();
    if (!file.existsAsFile() || size <= 0)
        throw std::runtime_error("Audio file is missing, empty or unreadable");
    if (size > maximumInputBytes)
        throw std::length_error("Audio file exceeds the 512 MiB input limit");

    DecodedSourceFile result;
    result.mediaType = format->mediaType;
    if (result.mediaType == "audio/wav")
    {
        juce::MemoryBlock bytes;
        if (!file.loadFileAsData(bytes))
            throw std::runtime_error("Unable to read WAV file");
        const auto* pcm = static_cast<const std::uint8_t*>(bytes.getData());
        result.audio = decodeWav({pcm, bytes.getSize()});
        result.portableWav.assign(pcm, pcm + bytes.getSize());
        return result;
    }

    juce::AudioFormatManager formats;
    formats.registerBasicFormats();
    auto reader = openSourceAudioReader(formats, file);
    if (reader == nullptr || reader->lengthInSamples <= 0
        || reader->numChannels == 0 || !std::isfinite(reader->sampleRate)
        || reader->sampleRate < 1.0 || reader->sampleRate > 768000.0)
        throw std::invalid_argument("Unsupported or damaged audio file");
    if (reader->lengthInSamples > static_cast<juce::int64>(maxDecodedAudioFrames))
        throw std::length_error("Audio exceeds the decoded frame limit");

    const auto frames = static_cast<std::size_t>(reader->lengthInSamples);
    std::vector<float> left(frames);
    std::vector<float> right(frames);
    constexpr int blockSize = 4096;
    juce::AudioBuffer<float> block(2, blockSize);
    std::ostringstream portable(std::ios::binary);
    const auto sampleRate = static_cast<std::uint32_t>(std::lround(reader->sampleRate));
    // Float WAV preserves the decoded signal, including peaks above unity.
    WavStreamWriter writer(
        portable, sampleRate, WavSampleFormat::float32,
        {file.getFileNameWithoutExtension().toStdString(), "", "Navalha 2",
         "", "Audio source converted for portable project"});
    for (std::size_t start = 0; start < frames; start += blockSize)
    {
        const auto count = juce::jmin(blockSize, static_cast<int>(frames - start));
        if (!reader->read(&block, 0, count, static_cast<juce::int64>(start),
                          true, true))
            throw std::runtime_error("Unable to decode audio file");
        const auto* l = block.getReadPointer(0);
        const auto* r = block.getReadPointer(reader->numChannels > 1 ? 1 : 0);
        for (int i = 0; i < count; ++i)
        {
            const auto frame = start + static_cast<std::size_t>(i);
            left[frame] = std::isfinite(l[i]) ? l[i] : 0.0F;
            right[frame] = std::isfinite(r[i]) ? r[i] : 0.0F;
            writer.writeFrame({left[frame], right[frame]});
        }
    }
    writer.finalize();
    const auto encoded = std::move(portable).str();
    result.portableWav.assign(encoded.begin(), encoded.end());
    result.audio = std::make_unique<StereoAudioBuffer>(
        sampleRate, std::move(left), std::move(right));
    return result;
}
}
