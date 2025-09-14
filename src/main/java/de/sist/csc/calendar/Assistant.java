package de.sist.csc.calendar;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import lombok.SneakyThrows;
import lombok.ToString;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@SuppressWarnings("DataFlowIssue")
@Component
@Slf4j
public class Assistant {

    private final RestTemplateBuilder restTemplateBuilder;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${openai.apikey}")
    private String openAiApiKey;

    public Assistant(RestTemplateBuilder restTemplateBuilder) {
        this.restTemplateBuilder = restTemplateBuilder;
        objectMapper.registerModule(new JavaTimeModule());
    }

    @SneakyThrows
    public Registration processAudioCommand(byte[] wav) {
        final String transcribed = transcribe(wav);
        String json = convert(transcribed);
        Registration registration = objectMapper.readValue(json, Registration.class);

        // Convert UTC timestamps from OpenAI to local timezone
        if (registration.getStart() != null) {
            registration.setStart(registration.getStart().atZone(ZoneId.of("UTC")).withZoneSameInstant(ZoneId.systemDefault()).toInstant());
        }
        if (registration.getEnd() != null) {
            registration.setEnd(registration.getEnd().atZone(ZoneId.of("UTC")).withZoneSameInstant(ZoneId.systemDefault()).toInstant());
        }

        return registration;
    }

    private String transcribe(byte[] wav) {
        MultiValueMap<String, Object> map = new LinkedMultiValueMap<>();
        map.add("model", "whisper-1");

        MultiValueMap<String, String> fileMap = new LinkedMultiValueMap<>();
        ContentDisposition contentDisposition = ContentDisposition
                .builder("form-data")
                .name("file")
                .filename("command.wav")
                .build();
        fileMap.add(HttpHeaders.CONTENT_DISPOSITION, contentDisposition.toString());
        HttpEntity<byte[]> fileEntity = new HttpEntity<>(wav, fileMap);

        map.add("file", fileEntity);

        ResponseEntity<OpenAiTranscriptionResponse> responseEntity = restTemplateBuilder
                .defaultHeader("Authorization", "Bearer " + openAiApiKey)
                .defaultHeader("Content-Type", "multipart/form-data")
                .build()
                .postForEntity("https://api.openai.com/v1/audio/transcriptions", map, OpenAiTranscriptionResponse.class);
        log.info("Received transcription result {}", responseEntity.getBody().text);
        return responseEntity.getBody().text;
    }

    private String convert(String command) {
        final OpenAiChatCompletionRequest request = new OpenAiChatCompletionRequest();
        request.model = "gpt-4o";
        String currentDateTime = ZonedDateTime.now().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
        request.messages.add(new OpenAiChatCompletionRequest.Message("system", "You are a helpful assistant designed to output JSON. Your task is to return a JSON in the format: {\"start\": \"...\", \"end\": \"...\", \"title\": \"...\", \"text\": \"...\"}. Your input is a german command for a reservation for a car the user shares with their neighbors, with a beginning and an end, a title and an optional text. Beginning and end are always full timestamps in ISO format but in UTC timezone: 2024-06-11T18:46:30Z. If the title is too long shorten it to three words. The current datetime in the user's local timezone is " + currentDateTime + " but please return all timestamps in UTC format with Z suffix."));
        request.messages.add(new OpenAiChatCompletionRequest.Message("user", command));
        request.responseFormat.type = "json_object";

        ResponseEntity<OpenAiChatCompletionResponse> responseEntity = restTemplateBuilder
                .defaultHeader("Authorization", "Bearer " + openAiApiKey)
                .defaultHeader("Content-Type", "application/json")
                .build()
                .postForEntity("https://api.openai.com/v1/chat/completions", request, OpenAiChatCompletionResponse.class);
        log.info("Received completion result {}", responseEntity.getBody());
        return responseEntity.getBody().choices.get(0).message.content;
    }


    @SuppressWarnings("unused")
    private static class OpenAiTranscriptionResponse {
        public String text;
    }

    @SuppressWarnings({"PublicField", "unused"})
    @ToString
    private static class OpenAiChatCompletionRequest {

        @ToString
        public static class Message {
            public String role;
            public String content;

            public Message(String role, String content) {
                this.role = role;
                this.content = content;
            }
        }

        @ToString
        public static class ResponseFormat {
            public String type = "json_object";
        }

        public String model;
        public List<Message> messages = new ArrayList<>();
        @JsonProperty("response_format")
        public ResponseFormat responseFormat = new ResponseFormat();


    }

    @SuppressWarnings({"PublicField", "unused"})
    @ToString
    private static class OpenAiChatCompletionResponse {
        public static class Message {
            @JsonProperty("role")
            public String role;

            @JsonProperty("content")
            public String content;
        }

        @SuppressWarnings("PublicField")
        @ToString
        public static class Choice {
            @JsonProperty("index")
            public int index;

            @JsonProperty("message")
            public Message message;

            @JsonProperty("logprobs")
            public Object logprobs;

            @JsonProperty("finish_reason")
            public String finishReason;
        }

        @SuppressWarnings("PublicField")
        @ToString
        public static class Usage {
            @JsonProperty("prompt_tokens")
            public int promptTokens;

            @JsonProperty("completion_tokens")
            public int completionTokens;

            @JsonProperty("total_tokens")
            public int totalTokens;
        }

        @JsonProperty("id")
        public String id;

        @JsonProperty("object")
        public String object;

        @JsonProperty("created")
        public long created;

        @JsonProperty("model")
        public String model;

        @JsonProperty("choices")
        public List<Choice> choices = new ArrayList<>();

        @JsonProperty("usage")
        public Usage usage;

        @JsonProperty("system_fingerprint")
        public String systemFingerprint;
    }


}
