import {CommonModule} from "@angular/common";
import {NgModule} from "@angular/core";
import {Mp3RecorderComponent} from "./mp3-recorder.component";


@NgModule({
    declarations: [Mp3RecorderComponent],
    exports: [Mp3RecorderComponent],

    imports: [
        CommonModule
    ]
})
export class Mp3RecorderModule {
}
