import {waitingClips} from "./src/analysis-wait-sequences.js";
import {spawn} from "node:child_process";
const ff=process.env.FFMPEG_PATH||"ffmpeg";
await Promise.all(Object.entries(waitingClips).map(([kind,clips])=>new Promise((ok,fail)=>{
 const args=["-hide_banner","-loglevel","error","-y"];
 clips.forEach((clip,i)=>{if(kind==="tarot"&&i>=2&&i<=4)args.push("-t","6");args.push("-threads","1","-i","public"+clip);});
 const filter=clips.map((_,i)=>"["+i+":v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1,fps=24,format=yuv420p,setpts=PTS-STARTPTS[v"+i+"]").join(";")+";"+clips.map((_,i)=>"[v"+i+"]").join("")+"concat=n=6:v=1:a=0[v]";
 const p=spawn(ff,[...args,"-filter_complex_threads","1","-filter_complex",filter,"-map","[v]","-an","-c:v","libx264","-preset","fast","-crf","23","-maxrate","1050k","-bufsize","2100k","-threads","2","-movflags","+faststart","public/wait-films/"+kind+"-prologue.mp4"],{stdio:"inherit",windowsHide:true});
 p.on("error",fail);p.on("exit",c=>c===0?ok():fail(Error(kind+" "+c)));
})));
