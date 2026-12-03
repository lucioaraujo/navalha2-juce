#pragma once

#include <cstdint>
#include <memory>
#include <string>
#include <vector>

#include <juce_audio_formats/juce_audio_formats.h>

#include "core/SlicePlayer.h"

namespace navalha
{
struct DecodedSourceFile
{
    std::unique_ptr<StereoAudioBuffer> audio;
    std::vector<std::uint8_t> portableWav;
    std::string mediaType;
};

[[nodiscard]] bool hasSourceAudioExtension(const juce::File& file);
[[nodiscard]] juce::String sourceAudioWildcard();
[[nodiscard]] std::unique_ptr<juce::AudioFormatReader> openSourceAudioReader(
    juce::AudioFormatManager& formats, const juce::File& file);
[[nodiscard]] DecodedSourceFile decodeSourceFile(const juce::File& file);
}
