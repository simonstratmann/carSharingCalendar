package de.sist.csc.calendar;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import javax.transaction.Transactional;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Slf4j
@Component
public class Calendar {

    public static final int AGE_OFFSET = 500;
    @Autowired
    private RegistrationRepository repo;


    public synchronized List<Registration> getRegistrations() {
        return repo.findAll();
    }

    public synchronized List<Registration> getRegistrationsStartEndBetween(Integer daysOffsetStartAfter, Integer daysOffsetEndBefore) {
        final Instant startAfter = Instant.now().minus(daysOffsetStartAfter == null ? AGE_OFFSET : daysOffsetStartAfter, ChronoUnit.DAYS);
        final Instant endBefore = Instant.now().plus(daysOffsetEndBefore == null ? AGE_OFFSET : daysOffsetEndBefore, ChronoUnit.DAYS);
        return repo.findAllByStartAfterAndEndBefore(startAfter, endBefore);
    }

    public synchronized List<Registration> getRegistrationsStartEndBetweenForGroup(String userGroup, Integer daysOffsetStartAfter, Integer daysOffsetEndBefore) {
        final Instant startAfter = Instant.now().minus(daysOffsetStartAfter == null ? AGE_OFFSET : daysOffsetStartAfter, ChronoUnit.DAYS);
        final Instant endBefore = Instant.now().plus(daysOffsetEndBefore == null ? AGE_OFFSET : daysOffsetEndBefore, ChronoUnit.DAYS);
        return repo.findAllByUserGroupAndStartAfterAndEndBefore(userGroup, startAfter, endBefore);
    }

    public synchronized void addRegistration(Registration registration) {
        final Registration addedRegistration = repo.save(registration);
        log.info("Added registration {} ", addedRegistration);
    }

    @Transactional
    public synchronized void changeRegistration(Registration toUpdate) {
        final Registration before = repo.getReferenceById(toUpdate.getId());
        repo.save(toUpdate);
        log.info("Updated registration from {} to {} ", before, toUpdate);
    }

    public synchronized boolean deleteRegistration(long id) {
        final Optional<Registration> registration = repo.findById(id);
        if (registration.isPresent()) {
            log.info("Deleting registration {}", registration);
            repo.delete(registration.get());
            return true;
        } else {
            log.error("Unable to find registration with ID {}", id);
            return false;
        }

    }


}
