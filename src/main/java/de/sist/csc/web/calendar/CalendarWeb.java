package de.sist.csc.web.calendar;

import de.sist.csc.calendar.Calendar;
import de.sist.csc.calendar.Registration;
import de.sist.csc.config.UserGroupConfiguration;
import de.sist.csc.web.base.Response;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;


@RestController
@Slf4j
public class CalendarWeb {

    @Autowired
    private Calendar calendar;

    @Autowired
    private ConflictCheck conflictCheck;

    @Autowired
    private UserGroupConfiguration userGroupConfiguration;


    @GetMapping(value = "/api/registrations", produces = MediaType.APPLICATION_JSON_VALUE)
    public List<Registration> getRegistrationsDays(@RequestParam(required = false) Integer daysOffsetStartAfter, @RequestParam(required = false) Integer daysOffsetEndBefore) throws Exception {
        String userGroup = getCurrentUserGroup();
        return calendar.getRegistrationsStartEndBetweenForGroup(userGroup, daysOffsetStartAfter, daysOffsetEndBefore);
    }


    @PostMapping(value = "/api/registrations", produces = MediaType.APPLICATION_JSON_VALUE)
    public Response addOrUpdateRegistration(@RequestBody Registration registration) throws Exception {
        String userGroup = getCurrentUserGroup();
        String username = getCurrentUsername();
        registration.setUserGroup(userGroup);
        registration.setUsername(username);

        if (registration.getId() == null) {
            calendar.addRegistration(registration);
        } else {
            final ConflictCheckResponse conflictCheckResponse = conflictCheck.checkForConflictingInGroup(registration, 10, userGroup);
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
        String userGroup = getCurrentUserGroup();
        return conflictCheck.checkForConflictingInGroup(registration, repetitions, userGroup);
    }

    @GetMapping(value = "/api/currentUser", produces = MediaType.APPLICATION_JSON_VALUE)
    public CurrentUserResponse getCurrentUser() {
        String username = getCurrentUsername();
        String group = getCurrentUserGroup();
        return new CurrentUserResponse(username, group);
    }

    @GetMapping(value = "/api/groupUsers", produces = MediaType.APPLICATION_JSON_VALUE)
    public List<String> getGroupUsers() {
        String currentGroup = getCurrentUserGroup();
        List<String> groupUsers = new ArrayList<>();

        for (UserGroupConfiguration.UserGroup group : userGroupConfiguration.getGroups()) {
            if (group.getName().equals(currentGroup)) {
                for (UserGroupConfiguration.User user : group.getUsers()) {
                    groupUsers.add(user.getUsername());
                }
                break;
            }
        }

        return groupUsers;
    }

    @PostMapping(value = "/api/registrations/bulk", produces = MediaType.APPLICATION_JSON_VALUE)
    public Response bulkAddRegistrations(@RequestBody List<Registration> registrations) throws Exception {
        for (Registration registration : registrations) {
            // Convert username to lowercase
            if (registration.getUsername() != null) {
                registration.setUsername(registration.getUsername().toLowerCase());
            }

            // Determine user group if not set
            if (registration.getUserGroup() == null || registration.getUserGroup().isEmpty()) {
                String userGroup = userGroupConfiguration.getGroupForUser(registration.getUsername());
                registration.setUserGroup(userGroup);
            }

            // Clear ID to ensure new records are created
            registration.setId(null);

            // Add to database
            calendar.addRegistration(registration);
        }

        log.info("Bulk inserted {} registrations", registrations.size());
        return new Response(true, "Successfully inserted " + registrations.size() + " registrations");
    }

    @Data
    @AllArgsConstructor
    public static class CurrentUserResponse {
        private String username;
        private String group;
    }

    private String getCurrentUserGroup() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String username = auth.getName();
        return userGroupConfiguration.getGroupForUser(username);
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth.getName();
    }

}
