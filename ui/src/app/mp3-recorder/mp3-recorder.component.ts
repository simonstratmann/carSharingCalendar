import {Component, ElementRef, ViewChild} from "@angular/core";

@Component({
    selector: "app-mp3-recorder",
    templateUrl: "./mp3-recorder.component.html",
    styleUrls: ["./mp3-recorder.component.scss"]
})
export class Mp3RecorderComponent {
    @ViewChild("audioPreview") audioPreview!: ElementRef<HTMLAudioElement>;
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
                this.audioPreview.nativeElement.src = URL.createObjectURL(audioBlob);

                const formData = new FormData();
                console.log(audioBlob)
                formData.append("audio", audioBlob, "recording.wav");
                fetch("/upload", {method: "POST", body: formData});
            };

            this.recording = true;
            this.mediaRecorder.start();
        } else {
            this.mediaRecorder.stop();
            this.recording = false;
        }
    }


}
