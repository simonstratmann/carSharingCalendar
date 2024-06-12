package de.sist.csc.calendar;

import org.apache.commons.io.IOUtils;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.boot.web.client.RestTemplateBuilder;

@MockitoSettings(strictness = Strictness.LENIENT)
@ExtendWith({MockitoExtension.class})
class AssistantTest {

    @Test
    @Disabled
    public void should() throws Exception {
        Assistant assistant = new Assistant(new RestTemplateBuilder());
        Registration registration = assistant.processAudioCommand(IOUtils.toByteArray(getClass().getResourceAsStream("/command1.wav")));
    }

}