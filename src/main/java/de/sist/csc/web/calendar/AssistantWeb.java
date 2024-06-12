package de.sist.csc.web.calendar;

import de.sist.csc.calendar.Assistant;
import de.sist.csc.calendar.Registration;
import lombok.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;


@RestController
@Slf4j
public class AssistantWeb {

    @Autowired
    private Assistant assistant;

    @PostMapping("/api/assistant")
    public AssistantRegistration handleVoiceCommand(@RequestParam("audio") MultipartFile file) throws Exception {

        Registration registration = assistant.processAudioCommand(file.getBytes());

        AssistantRegistration assistantRegistration = new AssistantRegistration();
        assistantRegistration.setStart(registration.getStart());
        assistantRegistration.setEnd(registration.getEnd());
        assistantRegistration.setTitle(registration.getTitle());
        assistantRegistration.setText(registration.getText());
        return assistantRegistration;
    }

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class AssistantRegistration {
        private Instant start;
        private Instant end;
        private String title;
        private String text;
    }


}
