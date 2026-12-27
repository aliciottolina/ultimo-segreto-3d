/* Keep microphone capture on the browser's audio rendering thread. */
class DivaVoiceCapture extends AudioWorkletProcessor {
 constructor(){super();this.rate=8000;this.length=2800;this.phase=0;this.sum=0;this.count=0;this.offset=0;this.frame=new Float32Array(this.length)}
 process(inputs){const data=inputs[0]?.[0];if(!data)return true;const ratio=this.rate/sampleRate;
  for(let i=0;i<data.length;i++){this.sum+=data[i];this.count++;this.phase+=ratio;if(this.phase<1)continue;this.phase-=1;this.frame[this.offset++]=this.sum/this.count;this.sum=0;this.count=0;if(this.offset===this.length){this.port.postMessage(this.frame,[this.frame.buffer]);this.frame=new Float32Array(this.length);this.offset=0}}
  return true;
 }
}
registerProcessor('diva-voice-capture',DivaVoiceCapture);
