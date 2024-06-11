package de.sist.csc.web.calendar;

import de.sist.csc.calendar.Assistant;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;


@RestController
@Slf4j
public class AssistantWeb {

    @Autowired
    private Assistant assistant;

    @PostMapping("/upload")
    public String handleFileUpload(@RequestParam("audio") MultipartFile file) {
        if (file.isEmpty()) {
            return "File is empty";
        }

        try {
            Path tempFile = Files.createTempFile("csc", ".wav");
            file.transferTo(tempFile);
        } catch (IOException e) {
            return "Failed to upload file: " + e.getMessage();
        }

        return "File uploaded successfully";
    }


}
