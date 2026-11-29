package de.sist.csc.web.calendar;

import de.sist.csc.calendar.Calendar;
import de.sist.csc.calendar.Registration;
import de.sist.csc.calendar.RegistrationRepository;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.Month;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import static org.mockito.Mockito.when;

@MockitoSettings(strictness = Strictness.LENIENT)
@ExtendWith({MockitoExtension.class})
class ConflictCheckTest {

    private static final String GROUP = "group";
    private static final String OTHER_GROUP = "otherGroup";

    @Mock
    private RegistrationRepository repository;
    @Mock
    private Calendar calendar;

    @InjectMocks
    private ConflictCheck testee;

    @BeforeEach
    public void setUp() {
        mockResponse(Collections.emptyList());
    }

    private void mockResponse(List<Registration> registrations) {
        when(repository.findAllByUserGroup(GROUP)).thenReturn(registrations);
        when(repository.findAllByUserGroup(OTHER_GROUP)).thenReturn(Collections.emptyList());
    }

    private ConflictCheckResponse check(Registration registration, int repetitions) throws Exception {
        return testee.checkForConflictingInGroup(registration, repetitions, GROUP);
    }

    @Test
    public void shouldOnlyConsiderRegistrationsOfOwnGroup() throws Exception {
        mockResponse(Collections.singletonList(existing(10, 8, 10, 20)));

        final Registration newRegistration = getRegistration(10, 10, 10, 12);
        newRegistration.setUserGroup(null);
        final ConflictCheckResponse response = testee.checkForConflictingInGroup(newRegistration, 1, OTHER_GROUP);
        Assertions.assertThat(response.getBlockingRegistrations()).isEmpty();
        Assertions.assertThat(response.getUnchangedRegistrations()).hasSize(1);
    }

    @Test
    public void shouldUseGroupOfCurrentUserEvenIfRegistrationHasNone() throws Exception {
        final Registration blocking = existing(10, 8, 10, 20);
        mockResponse(Collections.singletonList(blocking));

        final Registration newRegistration = getRegistration(10, 10, 10, 12);
        newRegistration.setUserGroup(null);
        final ConflictCheckResponse response = check(newRegistration, 1);
        Assertions.assertThat(response.getBlockingRegistrations()).containsExactly(blocking);
    }

    @Test
    public void shouldHandleRepeatingRegistrationsWithoutConflicts() throws Exception {
        final ConflictCheckResponse response = check(getRegistration(10, 10, 10, 12), 3);
        Assertions.assertThat(response.getBlockedRegistrations()).isEmpty();
        Assertions.assertThat(response.getShiftedRegistrations()).isEmpty();
        Assertions.assertThat(response.getShiftCausingRegistrations()).isEmpty();
        Assertions.assertThat(response.getUnchangedRegistrations())
                .hasSize(3)
                .containsExactlyInAnyOrder(
                        getRegistration(10, 10, 10, 12),
                        getRegistration(17, 10, 17, 12),
                        getRegistration(24, 10, 24, 12));
    }

    @Test
    public void shouldHandleNonRepeatingRegistrationsWithShifted() throws Exception {
        final Registration shiftCausing = existing(10, 10, 10, 11);
        mockResponse(Collections.singletonList(shiftCausing));

        final Registration newRegistration = getRegistration(10, 10, 10, 12);
        final ConflictCheckResponse response = check(newRegistration, 1);
        Assertions.assertThat(response.getBlockedRegistrations()).isEmpty();
        Assertions.assertThat(response.getShiftCausingRegistrations()).containsExactly(shiftCausing);
        Assertions.assertThat(response.getUnchangedRegistrations()).isEmpty();
        Assertions.assertThat(response.getShiftedRegistrations())
                .hasSize(1)
                //Start beginnt um 11 statt 10
                .containsExactly(getRegistration(10, 11, 10, 12));
    }

    @Test
    public void shouldHandleRepeatingRegistrationsWithOneShifted() throws Exception {
        final Registration shiftCausing = existing(10, 10, 10, 11);
        mockResponse(Collections.singletonList(shiftCausing));

        final ConflictCheckResponse response = check(getRegistration(10, 10, 10, 12), 3);
        Assertions.assertThat(response.getBlockedRegistrations()).isEmpty();
        Assertions.assertThat(response.getShiftCausingRegistrations()).containsExactly(shiftCausing);
        Assertions.assertThat(response.getUnchangedRegistrations())
                .containsExactly(
                        getRegistration(17, 10, 17, 12),
                        getRegistration(24, 10, 24, 12)
                );
        Assertions.assertThat(response.getShiftedRegistrations())
                .hasSize(1)
                .containsExactlyInAnyOrder(getRegistration(10, 11, 10, 12));
    }

    @Test
    public void shouldHandleRepeatingRegistrationsWithOneShiftedOneBlocked() throws Exception {
        final Registration shiftCausing = existing(10, 10, 10, 11);
        final Registration blocking = existing(17, 8, 17, 20);
        mockResponse(Arrays.asList(shiftCausing, blocking));

        final ConflictCheckResponse response = check(getRegistration(10, 10, 10, 12), 3);
        Assertions.assertThat(response.getBlockedRegistrations()).containsExactly(getRegistration(17, 10, 17, 12));
        Assertions.assertThat(response.getBlockingRegistrations()).containsExactly(blocking);
        Assertions.assertThat(response.getShiftCausingRegistrations()).containsExactly(shiftCausing);
        Assertions.assertThat(response.getUnchangedRegistrations())
                .containsExactly(
                        getRegistration(24, 10, 24, 12)
                );
        Assertions.assertThat(response.getShiftedRegistrations())
                .hasSize(1)
                .containsExactlyInAnyOrder(getRegistration(10, 11, 10, 12));
    }

    private static Registration getRegistration(int fromDay, int fromHour, int toDay, int toHour) {
        return new Registration(1L, getLocalDateTime(fromDay, fromHour), getLocalDateTime(toDay, toHour), "user", "title", "text", GROUP);
    }

    private static Registration existing(int fromDay, int fromHour, int toDay, int toHour) {
        final Registration registration = getRegistration(fromDay, fromHour, toDay, toHour);
        registration.setId(2L);
        return registration;
    }

    private static Instant getLocalDateTime(int dayOfMonth, int hour) {
        return LocalDateTime.of(2022, Month.JUNE, dayOfMonth, hour, 0).toInstant(ZoneOffset.UTC);
    }

}
