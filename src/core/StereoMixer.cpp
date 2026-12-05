#include "core/StereoMixer.h"

#include <algorithm>
#include <cmath>
#include <stdexcept>

namespace navalha
{
namespace
{
struct StereoPanGains
{
    float leftDirect;
    float rightToLeft;
    float rightDirect;
    float leftToRight;
};

// Match the legacy Web Audio StereoPannerNode mapping for stereo input. The
// coefficients are calculated on parameter changes, then smoothed by the
// existing 15 ms ramps instead of evaluating trigonometry per sample.
StereoPanGains stereoPanGains(float pan) noexcept
{
    pan = std::clamp(pan, -1.0F, 1.0F);
    if (pan == 0.0F)
        return {1.0F, 0.0F, 1.0F, 0.0F};
    if (pan <= -1.0F)
        return {1.0F, 1.0F, 0.0F, 0.0F};
    if (pan >= 1.0F)
        return {0.0F, 0.0F, 1.0F, 1.0F};

    constexpr auto halfPi = 1.57079632679489661923F;
    if (pan < 0.0F)
    {
        const auto angle = (pan + 1.0F) * halfPi;
        return {1.0F, std::cos(angle), std::sin(angle), 0.0F};
    }

    const auto angle = pan * halfPi;
    return {std::cos(angle), 0.0F, 1.0F, std::sin(angle)};
}
}

void LinearRamp::prepare(double sampleRate, double rampSeconds)
{
    if (!std::isfinite(sampleRate) || sampleRate <= 0.0)
        throw std::invalid_argument("Sample rate must be finite and positive");
    if (!std::isfinite(rampSeconds) || rampSeconds < 0.0)
        throw std::invalid_argument("Ramp duration must be finite and non-negative");

    rampLength = std::max<std::size_t>(
        1, static_cast<std::size_t>(std::llround(sampleRate * rampSeconds)));
}

void LinearRamp::reset(float newValue) noexcept
{
    value = newValue;
    target = newValue;
    increment = 0.0F;
    remaining = 0;
}

void LinearRamp::setTarget(float newTarget) noexcept
{
    if (newTarget == target)
        return;

    target = newTarget;
    remaining = rampLength;
    increment = (target - value) / static_cast<float>(remaining);
}

float LinearRamp::next() noexcept
{
    if (remaining > 0)
    {
        value += increment;
        --remaining;
        if (remaining == 0)
            value = target;
    }
    return value;
}

float LinearRamp::current() const noexcept
{
    return value;
}

void StereoChannelProcessor::prepare(double sampleRate, double rampSeconds)
{
    levelRamp.prepare(sampleRate, rampSeconds);
    widthRamp.prepare(sampleRate, rampSeconds);
    leftDirectPanRamp.prepare(sampleRate, rampSeconds);
    leftCrossPanRamp.prepare(sampleRate, rampSeconds);
    rightDirectPanRamp.prepare(sampleRate, rampSeconds);
    rightCrossPanRamp.prepare(sampleRate, rampSeconds);
}

void StereoChannelProcessor::reset(float level, float pan, float width) noexcept
{
    level = std::clamp(level, 0.0F, 1.25F);
    pan = std::clamp(pan, -1.0F, 1.0F);
    width = std::clamp(width, 0.0F, 2.0F);
    const auto panGains = stereoPanGains(pan);

    levelRamp.reset(level);
    leftDirectPanRamp.reset(panGains.leftDirect);
    leftCrossPanRamp.reset(panGains.rightToLeft);
    rightDirectPanRamp.reset(panGains.rightDirect);
    rightCrossPanRamp.reset(panGains.leftToRight);
    widthRamp.reset(width);
}

void StereoChannelProcessor::setParameters(float level, float pan, float width) noexcept
{
    level = std::clamp(level, 0.0F, 1.25F);
    pan = std::clamp(pan, -1.0F, 1.0F);
    width = std::clamp(width, 0.0F, 2.0F);
    const auto panGains = stereoPanGains(pan);

    levelRamp.setTarget(level);
    leftDirectPanRamp.setTarget(panGains.leftDirect);
    leftCrossPanRamp.setTarget(panGains.rightToLeft);
    rightDirectPanRamp.setTarget(panGains.rightDirect);
    rightCrossPanRamp.setTarget(panGains.leftToRight);
    widthRamp.setTarget(width);
}

StereoSample StereoChannelProcessor::process(StereoSample input) noexcept
{
    const auto middle = (input.left + input.right) * 0.5F;
    const auto side = (input.left - input.right) * 0.5F * widthRamp.next();
    const auto level = levelRamp.next();

    const auto left = middle + side;
    const auto right = middle - side;
    const auto leftDirect = leftDirectPanRamp.next();
    const auto rightToLeft = leftCrossPanRamp.next();
    const auto rightDirect = rightDirectPanRamp.next();
    const auto leftToRight = rightCrossPanRamp.next();

    return {(left * leftDirect + right * rightToLeft) * level,
            (right * rightDirect + left * leftToRight) * level};
}

void StereoSourceMixer::prepare(double sampleRate, double rampSeconds)
{
    sourceAProcessor.prepare(sampleRate, rampSeconds);
    sourceBProcessor.prepare(sampleRate, rampSeconds);
    reset();
}

void StereoSourceMixer::reset() noexcept
{
    sourceAProcessor.reset();
    sourceBProcessor.reset();
}

void StereoSourceMixer::setSourceParameters(std::size_t sourceIndex,
                                            float effectiveLevel,
                                            float pan,
                                            float width)
{
    if (sourceIndex > 1)
        throw std::out_of_range("Source index must be A/0 or B/1");

    auto& processor = sourceIndex == 0 ? sourceAProcessor : sourceBProcessor;
    processor.setParameters(effectiveLevel, pan, width);
}

StereoSample StereoSourceMixer::process(StereoSample sourceA, StereoSample sourceB) noexcept
{
    const auto a = sourceAProcessor.process(sourceA);
    const auto b = sourceBProcessor.process(sourceB);
    return {a.left + b.left, a.right + b.right};
}
}
