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
    if (!user) {
        console.warn("Unknown user encountered while assigning a color", user);
        return colors.black;
    }
    // Use a simple hash function to consistently assign colors to users
    const colorOptions = [colors.blue, colors.yellow, colors.red];
    let hash = 0;
    for (let i = 0; i < user.length; i++) {
        hash = ((hash << 5) - hash) + user.charCodeAt(i);
        hash = hash & hash; // Convert to 32bit integer
    }
    const index = Math.abs(hash) % colorOptions.length;
    return colorOptions[index] || colors.black;
}


@Component({
    selector: "mwl-demo-component",
    changeDetection: ChangeDetectionStrategy.OnPush,
    styles: [
        `
            /* Modern Modal Design - Mobile First */
            .modern-modal {
                width: 100%;
                max-width: 400px;
                margin: 0 auto;
                background: white;
                border-radius: 16px;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
                overflow: hidden;
            }

            /* Calendar Day Hover Effect */
            :host ::ng-deep .cal-day-cell:not(.cal-in-month) {
                pointer-events: none;
            }

            :host ::ng-deep .cal-day-cell.cal-in-month:not(.cal-has-events) {
                cursor: pointer;
            }

            :host ::ng-deep .cal-day-cell.cal-in-month:not(.cal-has-events):hover {
                background-color: #f8f9fa !important;
            }

            /* Header */
            .modal-header-modern {
                padding: 20px 20px 16px;
                border-bottom: 1px solid #f0f0f0;
                display: flex;
                justify-content: space-between;
                align-items: center;
                background: #fafafa;
            }

            .modal-title-modern {
                font-size: 1.25rem;
                font-weight: 600;
                color: #1a1a1a;
                margin: 0;
            }

            .btn-close-modern {
                background: #f5f5f5;
                border: none;
                width: 32px;
                height: 32px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #666;
                cursor: pointer;
                transition: all 0.2s;
            }

            .btn-close-modern:hover {
                background: #e5e5e5;
                color: #333;
            }

            /* Body */
            .modal-body-modern {
                padding: 24px;
                max-height: 70vh;
                overflow-y: auto;
                -webkit-overflow-scrolling: touch;
            }

            /* Form Sections */
            .form-section {
                margin-bottom: 24px;
            }

            .form-label-modern {
                display: block;
                font-weight: 600;
                color: #333;
                margin-bottom: 12px;
                font-size: 0.95rem;
            }

            /* Person Selection */
            .person-selector {
                display: flex;
                gap: 8px;
                flex-wrap: wrap;
            }

            .person-btn {
                flex: 1;
                min-width: 100px;
                padding: 12px 16px;
                border: 2px solid #e5e5e5;
                background: white;
                border-radius: 12px;
                font-size: 0.9rem;
                font-weight: 500;
                color: #666;
                cursor: pointer;
                transition: all 0.2s;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
            }

            .person-btn:hover {
                border-color: #007bff;
                color: #007bff;
            }

            .person-btn.active {
                border-color: #007bff;
                background: #007bff;
                color: white;
            }

            /* Input Fields */
            .form-input-modern {
                width: 100%;
                padding: 12px 16px;
                border: 2px solid #e5e5e5;
                border-radius: 12px;
                font-size: 1rem;
                color: #333;
                background: white;
                transition: border-color 0.2s;
            }

            .form-input-modern:focus {
                outline: none;
                border-color: #007bff;
            }

            .form-textarea-modern {
                width: 100%;
                padding: 12px 16px;
                border: 2px solid #e5e5e5;
                border-radius: 12px;
                font-size: 1rem;
                color: #333;
                background: white;
                transition: border-color 0.2s;
                resize: vertical;
                min-height: 80px;
                font-family: inherit;
            }

            .form-textarea-modern:focus {
                outline: none;
                border-color: #007bff;
            }

            /* Date Container */
            .date-container {
                display: flex;
                justify-content: center;
                padding: 12px;
                background: #fafafa;
                border-radius: 12px;
                border: 2px solid #f0f0f0;
            }

            /* Time Selection */
            .time-section {
                display: flex;
                align-items: center;
                gap: 16px;
                justify-content: center;
                flex-wrap: wrap;
            }

            .time-input-group {
                text-align: center;
            }

            .time-label {
                display: block;
                font-size: 0.85rem;
                color: #666;
                margin-bottom: 8px;
                font-weight: 500;
            }

            .time-separator {
                color: #007bff;
                font-size: 1.2rem;
                margin: 0 8px;
                display: flex;
                align-items: center;
                justify-content: center;
            }

            /* Time Display */
            .time-display {
                background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
                color: white;
                padding: 16px;
                border-radius: 12px;
                text-align: center;
                font-size: 0.9rem;
                line-height: 1.4;
                margin: 16px 0;
            }

            /* Repetition Selector */
            .repetition-selector {
                display: flex;
                gap: 8px;
                flex-wrap: wrap;
            }

            .repetition-btn {
                flex: 1;
                min-width: 80px;
                padding: 10px 12px;
                border: 2px solid #e5e5e5;
                background: white;
                border-radius: 8px;
                font-size: 0.85rem;
                font-weight: 500;
                color: #666;
                cursor: pointer;
                transition: all 0.2s;
            }

            .repetition-btn:hover {
                border-color: #28a745;
                color: #28a745;
            }

            .repetition-btn.active {
                border-color: #28a745;
                background: #28a745;
                color: white;
            }

            /* Conflict Alerts */
            .conflict-alerts {
                margin-top: 16px;
            }

            .alert-modern {
                display: flex;
                align-items: flex-start;
                gap: 12px;
                padding: 16px;
                border-radius: 12px;
                margin-bottom: 12px;
                font-size: 0.9rem;
            }

            .alert-warning {
                background: #fff8e1;
                color: #f57f17;
                border: 1px solid #ffecb3;
            }

            .alert-danger {
                background: #ffebee;
                color: #d32f2f;
                border: 1px solid #ffcdd2;
            }

            .alert-success {
                background: #e8f5e8;
                color: #2e7d32;
                border: 1px solid #c8e6c9;
            }

            /* Footer */
            .modal-footer-modern {
                padding: 20px 24px;
                border-top: 1px solid #f0f0f0;
                display: flex;
                gap: 12px;
                background: #fafafa;
            }

            .btn-secondary-modern {
                flex: 1;
                padding: 14px 20px;
                border: 2px solid #e5e5e5;
                background: white;
                color: #666;
                border-radius: 12px;
                font-size: 1rem;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s;
            }

            .btn-secondary-modern:hover {
                border-color: #ccc;
                color: #333;
            }

            .btn-primary-modern {
                flex: 2;
                padding: 14px 20px;
                border: none;
                background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
                color: white;
                border-radius: 12px;
                font-size: 1rem;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
            }

            .btn-primary-modern:hover {
                background: linear-gradient(135deg, #0056b3 0%, #004085 100%);
                transform: translateY(-1px);
            }

            /* Custom day styles */
            .custom-day {
                text-align: center;
                padding: 0.185rem 0.25rem;
                display: inline-block;
                height: 2rem;
                width: 2rem;
            }

            .custom-day.focused {
                background-color: #e6e6e5;
            }

            .custom-day.range, .custom-day:hover {
                background-color: #007bff;
                color: white;
            }

            .custom-day.faded {
                background-color: rgba(0, 123, 255, 0.5);
            }

            /* Desktop Responsive */
            @media (min-width: 768px) {
                .modern-modal {
                    max-width: 600px;
                }

                .modal-body-modern {
                    padding: 32px;
                    max-height: 80vh;
                }

                .person-selector {
                    gap: 12px;
                }

                .person-btn {
                    min-width: 140px;
                    padding: 16px 20px;
                }

                .time-section {
                    gap: 24px;
                    flex-wrap: nowrap;
                }

                .form-section {
                    margin-bottom: 28px;
                }

                .modal-title-modern {
                    font-size: 1.4rem;
                }
            }

            /* Large Desktop */
            @media (min-width: 1200px) {
                .modern-modal {
                    max-width: 700px;
                }

                .modal-body-modern {
                    padding: 40px;
                }
            }

            /* Mobile specific adjustments */
            @media (max-width: 480px) {
                .modal-dialog {
                    margin: 8px;
                    width: calc(100vw - 16px);
                    max-width: none;
                }

                .modern-modal {
                    max-width: 100%;
                    border-radius: 12px;
                }

                .modal-body-modern {
                    padding: 20px;
                    max-height: calc(100vh - 140px);
                }

                .time-section {
                    flex-direction: column;
                    gap: 12px;
                }

                .time-separator {
                    transform: rotate(90deg);
                    margin: 4px 0;
                }

                ngb-datepicker {
                    transform: scale(0.9);
                    transform-origin: center;
                }

                ngb-timepicker {
                    transform: scale(0.85);
                    transform-origin: center;
                }
            }

            /* General improvements */
            .btn-group {
                width: 100%;
            }

            .btn-group .btn {
                font-size: 0.875rem;
                padding: 0.375rem 0.5rem;
            }

            .card {
                border-radius: 12px;
                border: none;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
            }

            .btn-sm {
                min-height: 40px;
                min-width: 40px;
                border-radius: 8px;
            }

            .container-fluid {
                padding-left: 12px;
                padding-right: 12px;
            }

            /* Calendar improvements */
            .cal-month-view .cal-day-cell {
                min-height: 60px;
            }

            @media (max-width: 576px) {
                .cal-month-view .cal-day-cell {
                    min-height: 50px;
                    font-size: 0.75rem;
                }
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
    currentUser: { username: string, group: string } = null;
    groupUsers: string[] = [];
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
        this.fetchCurrentUser();
        this.fetchGroupUsers();
        this.fetchEvents();
        this.assistantState = "INACTIVE";
    }

    handleEvent(action: string, event: CalendarEvent): void {
        this.openEditRegistrationDialog(event.meta.event);
    }

    dayClicked({date, events}: { date: Date; events: CalendarEvent[] }): void {
        console.log("Day clicked. Date: " + date + ". Events: " + JSON.stringify(events))
        if (events.length === 0) {
            this.openRegistrationDialog(date)
        } else
        if (isSameMonth(date, this.viewDate)) {
            this.activeDayIsOpen = !((isSameDay(this.viewDate, date) && this.activeDayIsOpen === true) ||
                events.length === 0);
            this.viewDate = date;
        }
    }

    fetchCurrentUser(): void {
        this.http.get("/api/currentUser").subscribe((user: { username: string, group: string }) => {
            this.currentUser = user;
            this.logger.info("Current user:", user);
        });
    }

    fetchGroupUsers(): void {
        this.http.get("/api/groupUsers").subscribe((users: string[]) => {
            this.groupUsers = users;
            this.logger.info("Group users:", users);
        });
    }

    capitalizeUsername(username: string): string {
        if (!username) return '';
        return username.charAt(0).toUpperCase() + username.slice(1).toLowerCase();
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
                    if (!event.username) {
                        console.warn("Skipping registration with unknown user", event);
                        return;
                    }

                    this.events.push({
                        title: this.capitalizeUsername(event.username) + (event.title ? ": " + event.title : ""),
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


    openRegistrationDialog(date?: Date): void {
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

        // Use provided date or default to today
        const targetDate = date || new Date();

        this.fromDate = NgbDate.from({
            year: targetDate.getFullYear(),
            month: targetDate.getMonth() + 1,
            day: targetDate.getDate()
        });
        this.toDate = NgbDate.from({
            year: targetDate.getFullYear(),
            month: targetDate.getMonth() + 1,
            day: targetDate.getDate()
        });

        this.registration.username = this.currentUser ? this.currentUser.username : this.cookieService.get("username");

        this.registration.start = new Date(targetDate);
        this.registration.end = new Date(targetDate);

        if (date) {
            // If a specific date was clicked, use 10:00-12:00
            this.registration.start.setHours(10, 0, 0, 0);
            this.registration.end.setHours(12, 0, 0, 0);
        } else {
            // If using button, use next hour + 1 hour duration (original behavior)
            this.registration.start.setMinutes(0);
            this.registration.start.setSeconds(0);
            this.registration.start.setHours(this.registration.start.getHours() + 1);
            this.registration.end.setMinutes(0);
            this.registration.end.setSeconds(0);
            this.registration.end.setHours(this.registration.end.getHours() + 2);
        }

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
        let fullDesc = this.capitalizeUsername(event.meta.event.username);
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

    capitalizeUsername(username: string): string {
        if (!username) return '';
        return username.charAt(0).toUpperCase() + username.slice(1).toLowerCase();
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
            const username = day.events[0].meta?.event?.username;
            if (!username) {
                console.warn("Skipping day color for event with unknown user", day.events[0].meta?.event);
                bgColor = "#ffffff";
            } else {
                bgColor = userToColor(username).primary;
            }
        } else {
            bgColor = "#ffffff";
        }
        return bgColor;
    }
}
