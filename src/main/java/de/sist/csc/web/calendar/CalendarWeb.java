package de.sist.csc.web.calendar;

import de.sist.csc.calendar.Calendar;
import de.sist.csc.calendar.Registration;
import de.sist.csc.web.base.Response;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;


@RestController
@Slf4j
public class CalendarWeb {

    @Autowired
    private Calendar calendar;

    @Autowired
    private ConflictCheck conflictCheck;


    @GetMapping(value = "/api/registrations", produces = MediaType.APPLICATION_JSON_VALUE)
    public List<Registration> getRegistrationsDays(@RequestParam(required = false) Integer daysOffsetStartAfter, @RequestParam(required = false) Integer daysOffsetEndBefore) throws Exception {
        return calendar.getRegistrationsStartEndBetween(daysOffsetStartAfter, daysOffsetEndBefore);
    }


    @PostMapping(value = "/api/registrations", produces = MediaType.APPLICATION_JSON_VALUE)
    public Response addOrUpdateRegistration(@RequestBody Registration registration) throws Exception {
        if (registration.getId() == null) {
            calendar.addRegistration(registration);
        } else {
            final ConflictCheckResponse conflictCheckResponse = conflictCheck.checkForConflicting(registration, 10);
            if (conflictCheckResponse.getBlockingRegistrations().isEmpty()) {
                calendar.changeRegistration(registration);
                return new Response(true, null);
            } else {
                return new Response(false, "Die Registrierung kollidiert mit existierenden Registrierungen.");
            }
        }
        return new Response(true, null);
    }

    @DeleteMapping(value = "/api/registrations/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    public Response deleteRegistration(@PathVariable long id) throws Exception {
        calendar.deleteRegistration(id);
        return new Response(true, null);
    }

    @PostMapping(value = "/api/registrations/conflictCheck", produces = MediaType.APPLICATION_JSON_VALUE)
    public ConflictCheckResponse checkForConflicting(@RequestBody Registration registration, @RequestParam Integer repetitions) throws Exception {
        return conflictCheck.checkForConflicting(registration, repetitions);
    }


}
