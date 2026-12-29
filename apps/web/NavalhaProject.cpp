#include "core/PortableArchive.h"
#include "core/Json.h"
#include "core/LegacyFormat.h"
#include "core/ProjectJson.h"

#include <emscripten/emscripten.h>

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <stdexcept>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

namespace
{
using Bytes = std::vector<std::uint8_t>;
constexpr unsigned projectLimit = 1024 * 1024;
constexpr unsigned audioLimit = 32 * 1024 * 1024;
constexpr unsigned archiveLimit = projectLimit + 2 * audioLimit + 4096;
constexpr unsigned legacyRequestLimit = 4 * 1024 * 1024;
constexpr std::array<std::string_view, 3> paths {
    "project.navalha", "audio/source-a.wav", "audio/source-b.wav"
};
// Raw project, audio A/B, archive, normalized project.
std::array<Bytes, 6> payloads;
constexpr std::array limits {
    projectLimit, audioLimit, audioLimit, archiveLimit, projectLimit, legacyRequestLimit
};
std::string message;
std::string legacyOutput;

const navalha::Json& required(const navalha::Json& object, std::string_view key)
{
    const auto* value = object.find(key);
    if (value == nullptr)
        throw std::invalid_argument("Missing legacy field: " + std::string(key));
    return *value;
}

std::string requiredString(const navalha::Json& object, std::string_view key)
{
    const auto value = required(object, key).string();
    if (value.empty())
        throw std::invalid_argument("Missing legacy text: " + std::string(key));
    return std::string(value);
}

std::string requiredText(const navalha::Json& object, std::string_view key)
{
    const auto& value = required(object, key);
    if (!std::holds_alternative<std::string>(value.value()))
        throw std::invalid_argument("Invalid legacy text: " + std::string(key));
    return std::string(value.string());
}

double requiredNumber(const navalha::Json& value)
{
    if (!std::holds_alternative<double>(value.value()))
        throw std::invalid_argument("Invalid numeric value in legacy request");
    return value.number();
}

navalha::Json indexArray(const std::vector<std::size_t>& values)
{
    navalha::Json::Array output;
    output.reserve(values.size());
    for (const auto value : values)
        output.emplace_back(static_cast<double>(value));
    return output;
}

std::string legacyOperation(std::string_view operation,
                            const navalha::Json& request)
{
    using navalha::Json;
    Json::Object result;
    if (operation == "parseNvl")
    {
        const auto text = requiredText(request, "text");
        const auto name = requiredString(request, "name");
        const auto parsed = navalha::parseLegacyNvl(text, name);
        if (parsed.operationalCount == 0)
            throw std::invalid_argument("The .nvl file has no operational slices");
        if (parsed.operationalCount > navalha::maxSlices)
            throw std::invalid_argument("The .nvl file exceeds Navalha 2's 128-slice limit");
        Json::Array slices;
        slices.reserve(parsed.operationalCount);
        for (std::size_t index = 0; index < parsed.operationalCount; ++index)
        {
            const auto slice = parsed.storedSlices[index];
            if (!slice.isValid())
                throw std::invalid_argument("Invalid slice " + std::to_string(index)
                                            + " in " + parsed.name);
            slices.emplace_back(Json::Array {
                Json(slice.start), Json(slice.end)
            });
        }
        result.emplace("operation", Json("parseNvl"));
        result.emplace("name", Json(parsed.name));
        result.emplace("sampleReference", Json(parsed.sampleReference));
        result.emplace("patternReference", Json(parsed.patternReference));
        result.emplace("operationalCount", Json(static_cast<double>(parsed.operationalCount)));
        result.emplace("slices", Json(std::move(slices)));
        result.emplace("incomplete", Json(indexArray(parsed.incompleteIndices)));
        result.emplace("inverted", Json(indexArray(parsed.invertedIndices)));
        result.emplace("unknownCount", Json(static_cast<double>(parsed.unknownLines.size())));
    }
    else if (operation == "parsePtn")
    {
        const auto text = requiredText(request, "text");
        const auto name = requiredString(request, "name");
        const auto parsed = navalha::parseLegacyPatterns(text, name);
        Json::Array rows;
        rows.reserve(navalha::patternCount);
        for (const auto& pattern : parsed.rows)
        {
            Json::Array row;
            row.reserve(navalha::stepsPerPattern);
            for (const auto cell : pattern)
                row.emplace_back(static_cast<double>(cell));
            rows.emplace_back(std::move(row));
        }
        result.emplace("operation", Json("parsePtn"));
        result.emplace("name", Json(parsed.name));
        result.emplace("rows", Json(std::move(rows)));
        result.emplace("sourceRows", Json(static_cast<double>(parsed.sourceRows)));
        result.emplace("warningCount", Json(static_cast<double>(parsed.warnings.size())));
    }
    else if (operation == "encodeNvl")
    {
        const auto& input = required(request, "slices").array();
        if (input.empty() || input.size() > navalha::maxSlices)
            throw std::invalid_argument("Legacy .nvl requires between 1 and 128 slices");
        navalha::SliceBank slices;
        slices.divideRegion(0.0, 1.0, input.size());
        for (std::size_t index = 0; index < input.size(); ++index)
        {
            const auto& pair = input[index].array();
            if (pair.size() != 2)
                throw std::invalid_argument("Invalid slice in legacy export");
            slices.setSlice(index, {requiredNumber(pair[0]), requiredNumber(pair[1])});
        }
        result.emplace("text", Json(navalha::encodeLegacyNvl(
            required(request, "sampleReference").string(),
            required(request, "patternReference").string(), slices)));
    }
    else if (operation == "encodePtn")
    {
        const auto& input = required(request, "rows").array();
        if (input.size() != navalha::patternCount)
            throw std::invalid_argument("Legacy .ptn requires exactly 10 patterns");
        navalha::PatternBank patterns;
        for (std::size_t index = 0; index < input.size(); ++index)
        {
            const auto& values = input[index].array();
            if (values.size() != navalha::stepsPerPattern)
                throw std::invalid_argument("Legacy .ptn patterns require exactly 8 steps");
            navalha::Pattern row {};
            for (std::size_t step = 0; step < values.size(); ++step)
            {
                const auto value = requiredNumber(values[step]);
                if (std::floor(value) != value || value < 0.0 || value > 256.0)
                    throw std::invalid_argument("Invalid step in legacy .ptn export");
                row[step] = static_cast<std::uint16_t>(value);
            }
            patterns.setPattern(index, row);
        }
        result.emplace("text", Json(navalha::encodeLegacyPatterns(patterns)));
    }
    else
        throw std::invalid_argument("Unknown legacy operation");
    return navalha::serializeJson(Json(std::move(result)));
}

std::string normalizedProject()
{
    const auto& json = payloads[0];
    if (json.empty())
        throw std::invalid_argument("Projeto sem metadados");
    const std::string_view text(reinterpret_cast<const char*>(json.data()), json.size());
    const auto project = navalha::decodeProjectJson(text);
    return navalha::encodeProjectJson(project);
}
}

extern "C"
{
EMSCRIPTEN_KEEPALIVE std::uint8_t* np_allocate(unsigned slot, unsigned size)
{
    if (slot >= payloads.size() || size > limits[slot])
        return nullptr;
    payloads[slot].resize(size);
    return payloads[slot].data();
}

EMSCRIPTEN_KEEPALIVE const std::uint8_t* np_data(unsigned slot)
{
    return payloads[slot].data();
}

EMSCRIPTEN_KEEPALIVE unsigned np_size(unsigned slot)
{
    return static_cast<unsigned>(payloads[slot].size());
}

EMSCRIPTEN_KEEPALIVE const char* np_error() { return message.c_str(); }
EMSCRIPTEN_KEEPALIVE unsigned np_error_size() { return static_cast<unsigned>(message.size()); }

EMSCRIPTEN_KEEPALIVE int np_normalize()
{
    try
    {
        const auto normalized = normalizedProject();
        payloads[4].assign(normalized.begin(), normalized.end());
        return 1;
    }
    catch (const std::exception& error)
    {
        message = error.what();
        return 0;
    }
}

EMSCRIPTEN_KEEPALIVE int np_open()
{
    try
    {
        for (auto& entry : navalha::decodePortableArchive(payloads[3], archiveLimit))
        {
            const auto match = std::find(paths.begin(), paths.end(), entry.path);
            if (match == paths.end())
                throw std::invalid_argument("Arquivo inesperado no projeto portatil");
            const auto slot = static_cast<std::size_t>(match - paths.begin());
            if (entry.data.size() > limits[slot])
                throw std::length_error("Entrada acima do limite da versao web");
            payloads[slot] = std::move(entry.data);
        }
        return np_normalize();
    }
    catch (const std::exception& error)
    {
        message = error.what();
        return 0;
    }
}

EMSCRIPTEN_KEEPALIVE int np_save()
{
    try
    {
        static_cast<void>(normalizedProject());
        std::vector<navalha::PortableEntry> entries;
        for (std::size_t i = 0; i < paths.size(); ++i)
        {
            if (!payloads[i].empty())
                entries.push_back({std::string(paths[i]), std::move(payloads[i])});
        }
        payloads[3] = navalha::encodePortableArchive(entries);
        return 1;
    }
    catch (const std::exception& error)
    {
        message = error.what();
        return 0;
    }
}

EMSCRIPTEN_KEEPALIVE int np_legacy()
{
    try
    {
        if (payloads[5].empty())
            throw std::invalid_argument("Empty legacy request");
        const std::string_view text(reinterpret_cast<const char*>(payloads[5].data()),
                                   payloads[5].size());
        const auto request = navalha::parseJson(text, legacyRequestLimit);
        const auto operation = requiredString(request, "operation");
        legacyOutput = legacyOperation(operation, request);
        message.clear();
        return 1;
    }
    catch (const std::exception& error)
    {
        message = error.what();
        return 0;
    }
}

EMSCRIPTEN_KEEPALIVE const char* np_legacy_data() { return legacyOutput.c_str(); }
EMSCRIPTEN_KEEPALIVE unsigned np_legacy_size() { return static_cast<unsigned>(legacyOutput.size()); }
}
