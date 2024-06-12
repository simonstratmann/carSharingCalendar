import {Component, EventEmitter, Input, Output} from "@angular/core";
import {AssistantState} from "@shared/carSharingCalendar";

@Component({
    selector: "app-mp3-recorder",
    templateUrl: "./mp3-recorder.component.html",
    styleUrls: ["./mp3-recorder.component.scss"]
})
export class Mp3RecorderComponent {
    @Output() recordingFinished = new EventEmitter<Blob>();
    @Input() assistantState: AssistantState;
    recording = false;
    mediaRecorder!: MediaRecorder;
    audioChunks: Blob[] = [];

    async toggleRecording() {
        if (!this.recording) {
            const stream = await navigator.mediaDevices.getUserMedia({audio: true});
            this.mediaRecorder = new MediaRecorder(stream);

            this.audioChunks = [];
            this.mediaRecorder.ondataavailable = event => this.audioChunks.push(event.data);
            this.mediaRecorder.onstop = () => {

                const audioBlob = new Blob(this.audioChunks, {type: "audio/wav"})

                console.log(audioBlob)
                this.recordingFinished.emit(audioBlob);
            };

            this.recording = true;
            this.mediaRecorder.start();
            this.assistantState = "RECORDING";
        } else {
            this.mediaRecorder.stop();
            this.recording = false;
        }
    }


}
