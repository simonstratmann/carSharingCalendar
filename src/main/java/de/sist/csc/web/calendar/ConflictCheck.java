package de.sist.csc.web.calendar;

import de.sist.csc.calendar.Calendar;
import de.sist.csc.calendar.CalendarCalculations;
import de.sist.csc.calendar.Registration;
import de.sist.csc.calendar.RegistrationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Component
@Slf4j
public class ConflictCheck {

    @Autowired
    private Calendar calendar;

    @Autowired
    private RegistrationRepository registrationRepository;

    public ConflictCheckResponse checkForConflicting(@RequestBody Registration registration, @RequestParam Integer repetitions) throws Exception {
        return checkForConflictingInGroup(registration, repetitions, null);
    }

    public ConflictCheckResponse checkForConflictingInGroup(@RequestBody Registration registration, @RequestParam Integer repetitions, String userGroup) throws Exception {
        if (userGroup != null) {
            // Only registrations of the current user's group can conflict
            registration.setUserGroup(userGroup);
        }
        if (repetitions == null || repetitions == 1) {
            List<Registration> conflicts = findConflicts(registration);
            log.debug("Found {} conflicts for {}: {}", conflicts.size(), registration, conflicts);
            if (conflicts.isEmpty()) {
                return ConflictCheckResponse.noConflicts(registration);
            }
            log.debug("Trying to shift registration to avoid conflicts");
            Registration shifted = tryShift(registration);
            if (!shifted.equals(registration)) {
                log.info("Shifted registration from {} to {}", registration, shifted);
                return ConflictCheckResponse.shifted(shifted, conflicts);
            }
            return ConflictCheckResponse.conflict(registration, conflicts);
        }

        final List<Registration> allBlockingConflicts = new ArrayList<>();
        final List<Registration> allShiftCausingConflicts = new ArrayList<>();
        final List<Registration> unchangedRegistrations = new ArrayList<>();
        final List<Registration> shiftedRegistrations = new ArrayList<>();
        final List<Registration> blockedRegistrations = new ArrayList<>();
        for (int i = 0; i < repetitions; i++) {
            Registration copy = registration.copy();
            copy.shiftWeeks(i);
            final List<Registration> conflicts = findConflicts(copy);
            if (conflicts.isEmpty()) {
                unchangedRegistrations.add(copy);
                continue;
            }
            final Registration shifted = tryShift(copy);
            if (!shifted.equals(copy)) {
                shiftedRegistrations.add(shifted);
                allShiftCausingConflicts.addAll(conflicts);
            } else {
                blockedRegistrations.add(copy);
                allBlockingConflicts.addAll(conflicts);
            }
        }
        return new ConflictCheckResponse(allBlockingConflicts, allShiftCausingConflicts, unchangedRegistrations, shiftedRegistrations, blockedRegistrations);
    }

    //Wir führen das mehrfach aus, um alle Konflikte zu finden und zu behandeln
    private Registration tryShift(Registration registration) {
        Registration shifted = registration.copy();
        List<Registration> conflicts = findConflicts(shifted);
        if (conflicts.isEmpty()) {
            return shifted;
        }

        shifted = CalendarCalculations.tryShiftRegistration(shifted, conflicts);
        conflicts = findConflicts(shifted);
        if (conflicts.isEmpty()) {
            return shifted;
        }

        shifted = CalendarCalculations.tryShiftRegistration(shifted, conflicts);
        conflicts = findConflicts(shifted);
        if (conflicts.isEmpty()) {
            return shifted;
        }
        return registration;
    }

    private List<Registration> findConflicts(Registration registration) {
        List<Registration> registrations;
        if (registration.getUserGroup() != null) {
            registrations = registrationRepository.findAllByUserGroup(registration.getUserGroup());
        } else {
            registrations = calendar.getRegistrations();
        }
        return registrations.stream()
                .filter(x -> CalendarCalculations.isOverlapping(x, registration))
                .filter(x -> !x.getId().equals(registration.getId()))
                .collect(Collectors.toList());
    }
}
