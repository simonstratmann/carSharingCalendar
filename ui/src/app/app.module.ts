import {HTTP_INTERCEPTORS, HttpClientModule} from "@angular/common/http";
import {NgModule, LOCALE_ID} from "@angular/core";
import {BrowserModule} from "@angular/platform-browser";
import {RouterModule} from "@angular/router";
import {RoutingModule} from "@app/routing/routing.module";
import {FontAwesomeModule} from "@fortawesome/angular-fontawesome";
import {CscCalendarModule} from "@calendar/csc-calendar.module";
import {LoggerModule, NgxLoggerLevel} from "ngx-logger";

import {AppComponent} from "./app.component";
import {CookieService} from "ngx-cookie-service";
import {BrowserAnimationsModule} from "@angular/platform-browser/animations";
import {AngularDateHttpInterceptor} from "@shared/DateHttpInterceptor";

import {registerLocaleData} from "@angular/common";
import localeDe from "@angular/common/locales/de";

registerLocaleData(localeDe);

@NgModule({
  declarations: [
      AppComponent
  ],
  imports: [
    CscCalendarModule,
    BrowserModule,
    HttpClientModule,
    RouterModule,
    RoutingModule,
    FontAwesomeModule,
    BrowserAnimationsModule,
    LoggerModule.forRoot({
      level: NgxLoggerLevel.DEBUG,
      serverLogLevel: NgxLoggerLevel.DEBUG
    }),
  ],
  providers: [CookieService,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AngularDateHttpInterceptor,
      multi: true
    },
    {
      provide: LOCALE_ID,
      useValue: 'de'
    }],
  bootstrap: [AppComponent]
})
export class AppModule {


  constructor() {

  }
}
