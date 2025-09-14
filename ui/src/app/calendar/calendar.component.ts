import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    NgZone,
    OnInit,
    Pipe,
    PipeTransform,
    TemplateRef,
    ViewChild
} from "@angular/core";
import {endOfDay, isSameDay, isSameMonth, startOfDay} from "date-fns";
import {HttpClient, HttpParams} from "@angular/common/http";
import {Subject} from "rxjs";
import {NgbDate, NgbDateStruct, NgbModal, NgbModalRef} from "@ng-bootstrap/ng-bootstrap";
import {CalendarEvent, CalendarEventAction, CalendarMonthViewDay, CalendarView} from "angular-calendar";
import {AssistantRegistration, AssistantState, ConflictCheckResponse, Registration} from "@shared/carSharingCalendar";
import {NGXLogger} from "ngx-logger";
import {DatePipe, registerLocaleData} from "@angular/common";
import localeDe from "@angular/common/locales/de";
import localeDeExtra from "@angular/common/locales/extra/de";
import {ToastService} from "@app/toast/toast-service";
import {CookieService} from "ngx-cookie-service";

const colors: any = {
    red: {
        primary: "#ad2121",
        secondary: "#FAE3E3",
    },
    blue: {
        primary: "#1e90ff",
        secondary: "#D1E8FF",
    },
    yellow: {
        primary: "#e3bc08",
        secondary: "#FDF1BA",
    },
    black: {
        primary: "#cccccc",
        secondary: "#ffffff",
    },
};

interface Style {

    backgroundColor: string;
    description: string;
}


function userToColor(user: string): { primary: string, secondary: string } {
    if (user === "Hilde") {
        return colors.blue;
    } else if (user === "Kuni") {
        return colors.yellow
    } else if (user === "Marianne") {
        return colors.red;
    } else {
        return colors.black;
    }
}


@Component({
    selector: "mwl-demo-component",
    changeDetection: ChangeDetectionStrategy.OnPush,
    styles: [
        `
            h3 {
                margin: 0 0 10px;
            }

            pre {
                background-color: #f5f5f5;
                padding: 15px;
            }

            .custom-day {
                text-align: center;
                padding: 0.185rem 0.25rem;
                display: inline-block;
                height: 2rem;
                width: 2rem;
            }

            .custom-day.focused {
                background-color: #e6e6e6;
            }

            .custom-day.range, .custom-day:hover {
                background-color: rgb(2, 117, 216);
                color: white;
            }

            .custom-day.faded {
                background-color: rgba(2, 117, 216, 0.5);
            }
        `,
    ],
    templateUrl: "template.html",
})

export class CscComponent implements OnInit {

    constructor(private modalService: NgbModal, private http: HttpClient, private logger: NGXLogger, private changeDetection: ChangeDetectorRef, private toastService: ToastService, private cookieService: CookieService, private ngZone: NgZone) {
        registerLocaleData(localeDe, "de-DE", localeDeExtra);
    }

    @ViewChild("eventModalContent", {static: false}) eventModalContent: TemplateRef<any>;
    @ViewChild("newRegistrationModalContent", {static: false}) modalContent: TemplateRef<any>;

    view: CalendarView = CalendarView.Month;

    CalendarView = CalendarView;

    events: CalendarEvent<{ event: Registration, style: Style }>[];
    loaded = false;

    viewDate: Date = new Date();

    eventInfoModalData: {
        action: string;
        event: CalendarEvent;
    };

    private newReservationModal: NgbModalRef;
    private reservationDetailModal: NgbModalRef;
    public conflicCheckResponse: ConflictCheckResponse = {
        shiftedRegistrations: [],
        blockedRegistrations: [],
        unchangedRegistrations: [],
        blockingRegistrations: [],
        shiftCausingRegistrations: []
    };
    conflictCheckResponseShown = false;
    registration: Registration = {};
    submittedRegistration: Registration = {};
    repetitions = 1;
    submittedRepetitions = 1;
    isEditMode = false;

    actions: CalendarEventAction[] = [
        {
            label: "<i class=\"fas fa-fw fa-pencil-alt\"></i>",
            a11yLabel: "Edit",
            onClick: ({event}: { event: CalendarEvent }): void => {
                this.logger.info("Clicked " + event);
                console.log("Clicked " + event)
                this.handleEvent("Edited ", event);
            },

        },
    ];

    refresh = new Subject<void>();


    activeDayIsOpen = false;

// Date range / time selection

    hoveredDate: NgbDate | null = null;
    timeFrom = {hour: 12, minute: 0};
    timeTo = {hour: 12, minute: 0};

    fromDate: NgbDate;
    toDate: NgbDate | null = null;
    date: NgbDateStruct;
    assistantState: AssistantState;

    ngOnInit(): void {
        this.fetchEvents();
        this.assistantState = "INACTIVE";
    }

    handleEvent(action: string, event: CalendarEvent): void {
        this.eventInfoModalData = {event, action};
        this.reservationDetailModal = this.modalService.open(this.eventModalContent, {size: "lg"});
    }

    dayClicked({date, events}: { date: Date; events: CalendarEvent[] }): void {
        if (isSameMonth(date, this.viewDate)) {
            this.activeDayIsOpen = !((isSameDay(this.viewDate, date) && this.activeDayIsOpen === true) ||
                events.length === 0);
            this.viewDate = date;
        }
    }

    fetchEvents(): void {
        this.logger.info("Loading registrations")
        this.http
            // Lade alle Registrierungen, die nicht älter als 30 Tage sind
            .get("/api/registrations/?daysOffsetStartAfter=" + 30)
            .subscribe((events: Registration[]) => {
                this.logger.info("Received ", events.length, " registration entries")
                this.events = [];
                events.forEach(event => {
                    this.events.push({
                        title: event.username + (event.title ? ": " + event.title : ""),
                        start: event.start,
                        actions: this.actions,
                        end: event.end,
                        color: userToColor(event.username),
                        meta: {
                            style: {
                                backgroundColor: "",
                                description: ""
                            },
                            event,

                        }
                    });
                });
                this.events.sort((a, b) => {
                    console.log(a, b);
                    if (a.end < b.start) {
                        return -1;
                    }
                    if (a.start > b.end) {
                        return 1;
                    }

                    if (a.start < b.start) {
                        return -1;
                    }
                    if (b.start > a.end) {
                        return 1;
                    }

                    return 0;
                });
                this.loaded = true;
                this.logger.info(this.events.length);
                this.changeDetection.detectChanges();
            });

    }


    setView(view: CalendarView): void {
        this.view = view;
    }

    closeOpenMonthViewDay(): void {
        this.activeDayIsOpen = false;
    }


    openRegistrationDialog(): void {
        this.registration = {};
        this.submittedRegistration = {};
        this.conflicCheckResponse = {
            shiftedRegistrations: [],
            blockedRegistrations: [],
            unchangedRegistrations: [],
            blockingRegistrations: [],
            shiftCausingRegistrations: []
        };
        this.repetitions = 1;
        this.submittedRepetitions = 1;
        this.conflictCheckResponseShown = false;
        this.isEditMode = false;
        this.fromDate = NgbDate.from({year: new Date().getFullYear(), month: new Date().getMonth() + 1, day: new Date().getDate()});
        this.toDate = NgbDate.from({year: new Date().getFullYear(), month: new Date().getMonth() + 1, day: new Date().getDate()});
        this.registration.username = this.cookieService.get("username");
        this.registration.start = new Date();
        this.registration.start.setMinutes(0);
        this.registration.start.setSeconds(0);
        this.registration.start.setHours(this.registration.start.getHours() + 1);
        this.registration.end = new Date();
        this.registration.end.setMinutes(0);
        this.registration.end.setSeconds(0);
        this.registration.end.setHours(this.registration.end.getHours() + 2);
        this.timeFrom.hour = this.registration.start.getHours();
        this.timeFrom.minute = this.registration.start.getMinutes();
        this.timeTo.hour = this.registration.end.getHours();
        this.timeTo.minute = this.registration.end.getMinutes();
        this.newReservationModal = this.modalService.open(this.modalContent, {size: "lg"});
    }

    openEditRegistrationDialog(registration: Registration): void {
        this.registration = {...registration};
        this.submittedRegistration = {};
        this.conflicCheckResponse = {
            shiftedRegistrations: [],
            blockedRegistrations: [],
            unchangedRegistrations: [],
            blockingRegistrations: [],
            shiftCausingRegistrations: []
        };
        this.repetitions = 1;
        this.submittedRepetitions = 1;
        this.conflictCheckResponseShown = false;
        this.isEditMode = true;

        const startDate = new Date(this.registration.start);
        const endDate = new Date(this.registration.end);

        this.fromDate = NgbDate.from({
            year: startDate.getFullYear(),
            month: startDate.getMonth() + 1,
            day: startDate.getDate()
        });
        this.toDate = NgbDate.from({
            year: endDate.getFullYear(),
            month: endDate.getMonth() + 1,
            day: endDate.getDate()
        });
        this.timeFrom.hour = startDate.getHours();
        this.timeFrom.minute = startDate.getMinutes();
        this.timeTo.hour = endDate.getHours();
        this.timeTo.minute = endDate.getMinutes();
        this.newReservationModal = this.modalService.open(this.modalContent, {size: "lg"});
    }

    deleteRegistration(id: number): void {
        if (!confirm("Wirklich die Reservierung löschen?")) {
            return;
        }
        this.http.delete("/api/registrations/" + id).subscribe(response => {
            this.logger.info("Reservation deleted: ", response);
            this.fetchEvents();
            this.reservationDetailModal.close();
            this.toastService.show("Reservierung gelöscht", {classname: "bg-success text-light"});
        }, response => {
            this.toastService.show(response, {classname: "bg-danger text-light"});
        });
    }

    addRegistration(registration: Registration, doFinish: boolean): void {
        this.logger.info("Adding new registration: ", registration);
        this.cookieService.set("username", registration.username, 300);
        this.http.post("/api/registrations", registration).subscribe(response => {
            this.logger.info(response);
            this.toastService.show("Reservierung hinzugefügt", {classname: "bg-success text-light"});
            if (doFinish) {
                this.newReservationModal.close();
                this.fetchEvents();
            }

        }, response => {
            this.toastService.show(response, {classname: "bg-danger text-light"});
        })
    }

    updateRegistration(registration: Registration): void {
        this.logger.info("Updating registration: ", registration);
        this.cookieService.set("username", registration.username, 300);
        this.http.post("/api/registrations", registration).subscribe(response => {
            this.logger.info(response);
            this.toastService.show("Reservierung aktualisiert", {classname: "bg-success text-light"});
            this.newReservationModal.close();
            this.fetchEvents();
        }, response => {
            this.toastService.show(response, {classname: "bg-danger text-light"});
        })
    }

    private updateRegistrationsAndCloseDialog(registrationsToUpdate: Registration[]): void {
        registrationsToUpdate.forEach((registration: Registration) => {
            this.updateRegistration(registration);
        });
    }

    private updateFormFieldsFromRegistration(): void {
        const startDate = new Date(this.registration.start);
        const endDate = new Date(this.registration.end);

        this.fromDate = NgbDate.from({
            year: startDate.getFullYear(),
            month: startDate.getMonth() + 1,
            day: startDate.getDate()
        });
        this.toDate = NgbDate.from({
            year: endDate.getFullYear(),
            month: endDate.getMonth() + 1,
            day: endDate.getDate()
        });
        this.timeFrom.hour = startDate.getHours();
        this.timeFrom.minute = startDate.getMinutes();
        this.timeTo.hour = endDate.getHours();
        this.timeTo.minute = endDate.getMinutes();
        this.date = this.fromDate;
    }


    submit(): void {
        console.log("submit " + this.repetitions);

        // Handle both edit and create modes with conflict checking
        if (this.isEditMode) {
            // For edit mode, check if conflict check was already executed
            if (this.submittedRegistration === this.registration && (this.conflicCheckResponse.shiftedRegistrations.length > 0 || this.conflicCheckResponse.unchangedRegistrations.length > 0)) {
                let registrationsToUpdate = this.conflicCheckResponse.shiftedRegistrations.concat(this.conflicCheckResponse.unchangedRegistrations);
                this.logger.info("Conflict check was already executed for edit. Updating ", registrationsToUpdate.length, " registrations");
                this.updateRegistrationsAndCloseDialog(registrationsToUpdate);
                return;
            }
        } else {
            // For create mode, check if conflict check was already executed
            if (this.submittedRegistration === this.registration && this.submittedRepetitions === this.repetitions && (this.conflicCheckResponse.shiftedRegistrations.length > 0 || this.conflicCheckResponse.unchangedRegistrations.length > 0)) {
                let registrationsToAdd = this.conflicCheckResponse.shiftedRegistrations.concat(this.conflicCheckResponse.unchangedRegistrations);
                this.logger.info("Conflict check was already executed with shifted or unchanged registrations. Adding ", registrationsToAdd.length);
                this.addRegistrationsAndCloseDialog(registrationsToAdd);
                return;
            }
        }

        // Perform conflict check for both edit and create modes
        this.submittedRepetitions = this.isEditMode ? 1 : this.repetitions;
        this.submittedRegistration = this.registration;
        this.onTimeChange();
        this.logger.info("Checking for conflicts with entry ", this.registration);
        this.http.post("/api/registrations/conflictCheck", this.registration, {params: new HttpParams().set("repetitions", this.isEditMode ? 1 : this.repetitions)})
            .subscribe((response: ConflictCheckResponse) => {
                this.logger.info("Conflict check response: ", response);
                this.conflicCheckResponse = response;
                if (response.shiftedRegistrations.length === 0 && response.blockedRegistrations.length === 0) {
                    this.logger.info("No shifted or blocked registrations")
                    if (this.isEditMode) {
                        this.logger.info("Updating registration after conflict check");
                        this.updateRegistrationsAndCloseDialog(response.unchangedRegistrations);
                    } else {
                        this.logger.info("Adding ", response.unchangedRegistrations.length, " registrations after conflict check");
                        this.addRegistrationsAndCloseDialog(response.unchangedRegistrations);
                    }
                } else {
                    this.logger.info("Registrations shifted or blocked - not closing modal as this is the first time the user submitted the request");
                    this.conflictCheckResponseShown = true;
                    if (response.shiftedRegistrations.length === 1 && (this.isEditMode || this.repetitions === 1)) {
                        this.logger.info("Simple registration without repetitions shifted - updating the shown data")
                        this.registration = response.shiftedRegistrations[0];
                        // Update form fields to reflect the shifted times
                        this.updateFormFieldsFromRegistration();
                    }
                }
            }, response => {
                this.toastService.show(response, {classname: "bg-danger text-light"});
            });

    }

    private addRegistrationsAndCloseDialog(registrationsToAdd: Registration[]): void {
        registrationsToAdd.forEach((registration: Registration) => {
            this.addRegistration(registration, registration === registrationsToAdd[registrationsToAdd.length - 1])
        });
    }


    private ngDateToReservation(date: NgbDate, otherDate: Date = null): Date {
        return new Date(date.year, date.month - 1, date.day, otherDate == null ? 0 : otherDate.getHours(), 0);
    }

    onTimeChange(): void {
        console.log(this.timeFrom.hour);
        this.registration.start = new Date(this.registration.start);
        this.registration.start.setHours(this.timeFrom.hour);
        this.registration.start.setMinutes(this.timeFrom.minute);
        this.registration.end = new Date(this.registration.end);
        this.registration.end.setHours(this.timeTo.hour);
        this.registration.end.setMinutes(this.timeTo.minute);
    }

    onDateSelection(date: NgbDate): void {
        console.log(date);
        if (!this.fromDate && !this.toDate) {
            this.fromDate = date;
            this.registration.start = this.ngDateToReservation(this.fromDate, this.registration.start);
        } else if (this.fromDate && !this.toDate && date.after(this.fromDate)) {
            this.toDate = date;
            this.registration.end = this.ngDateToReservation(this.toDate, this.registration.end);
        } else {
            this.toDate = null;
            this.fromDate = date;
            this.registration.start = this.ngDateToReservation(this.fromDate, this.registration.start);
            this.registration.end = this.ngDateToReservation(this.fromDate, this.registration.end);
        }
    }

    isHovered(date: NgbDate): boolean {
        return this.fromDate && !this.toDate && this.hoveredDate && date.after(this.fromDate) && date.before(this.hoveredDate);
    }

    isInside(date: NgbDate): boolean {
        let isInside = this.toDate && date.after(this.fromDate) && date.before(this.toDate);
        // console.log("Call to isInside for " + JSON.stringify(date) + ": " + isInside + " for fromDate " + JSON.stringify(this.fromDate) + " and toDate " + JSON.stringify(this.toDate));
        return isInside;
    }

    isRange(date: NgbDate): boolean {
        let isRange = date.equals(this.fromDate) || (this.toDate && date.equals(this.toDate)) || this.isInside(date) || this.isHovered(date);
        // console.log("Call to isRange for " + JSON.stringify(date) + ": " + isRange + " for fromDate " + JSON.stringify(this.fromDate) + " and toDate " + JSON.stringify(this.toDate));
        return isRange;
    }


    onVoiceCommand(audioBlob: Blob): any {
        console.log("Recording finished");
        const formData = new FormData();
        formData.append("audio", audioBlob, "recording.wav");
        this.ngZone.run(() => {
            this.assistantState = "PROCESSING";
        });
        console.log("Starting processing");
        this.http.post("/api/assistant", formData, {})
            .subscribe((response: AssistantRegistration) => {

                this.ngZone.run(() => {
                    this.assistantState = "INACTIVE";
                    console.log("Stopped processing");
                    console.log("Received response: " + JSON.stringify(response));
                    this.registration.start = response.start;

                    this.fromDate = NgbDate.from({year: response.start.getFullYear(), month: response.start.getMonth() + 1, day: response.start.getDate()})
                    this.timeFrom = {hour: this.registration.start.getHours(), minute: this.registration.start.getMinutes()}

                    this.registration.end = response.end;
                    this.toDate = NgbDate.from({year: response.end.getFullYear(), month: response.end.getMonth() + 1, day: response.end.getDate()})
                    this.timeTo = {hour: this.registration.end.getHours(), minute: this.registration.end.getMinutes()}

                    this.date = this.fromDate;
                    this.registration.title = response.title;
                    this.registration.text = response.text;
                    this.changeDetection.detectChanges()
                });
            }, response => {
                this.toastService.show(response, {classname: "bg-danger text-light"});
            });
    }
}

@Pipe({name: "formatDayRegistration"})
export class FormatDayRegistrationPipe implements PipeTransform {

    constructor(private datepipe: DatePipe) {
    }

    transform(event: CalendarEvent, day: CalendarMonthViewDay): string {
        let fullDesc = event.meta.event.username;
        let timeDesc = "";
        if (event.start < day.date && event.end > endOfDay(day.date)) {
            timeDesc = "";
        } else if (event.start < day.date && event.end < endOfDay(day.date)) {
            timeDesc = "Bis " + this.datepipe.transform(event.end, "H:mm");
        } else if (event.end > startOfDay(day.date) && event.end > endOfDay(day.date)) {
            timeDesc = "Ab " + this.datepipe.transform(event.start, "H:mm");
        } else {
            timeDesc = this.datepipe.transform(event.start, "H:mm") + "-" + this.datepipe.transform(event.end, "H:mm");
        }
        if (timeDesc) {
            fullDesc += ": " + timeDesc
        }
        if (event.meta.event.title) {
            fullDesc += " (" + event.meta.event.title + ")";
        }
        return fullDesc;
    }
}

@Pipe({name: "dayColor"})
export class DayColorPipe implements PipeTransform {

    constructor() {
    }

    transform(day: CalendarMonthViewDay): string {
        let bgColor;
        if (day.events.length !== 1) {
            bgColor = "#ffffff";
        } else if (day.events[0].start < day.date && day.events[0].end > endOfDay(day.date)) {
            bgColor = userToColor(day.events[0].meta.event.user).primary;
        } else {
            bgColor = "#ffffff";
        }
        return bgColor;
    }
}
