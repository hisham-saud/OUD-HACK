// Generate a local count-in on demand. No score text or user input reaches the voice.
const {execFile}=require('node:child_process')
const path=require('node:path')
const script=String.raw`
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $s.Rate=3
  foreach($i in 1..16){
    $stream=New-Object System.IO.MemoryStream
    $s.SetOutputToWaveStream($stream)
    $s.Speak([string]$i)
    $s.SetOutputToNull()
    [Convert]::ToBase64String($stream.ToArray())
    $stream.Dispose()
  }
} finally { $s.Dispose() }
`
exports.counts=()=>new Promise(resolve=>{
  const ps=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  execFile(ps,['-NoProfile','-NonInteractive','-Command',script],
    {windowsHide:true,maxBuffer:5000000,timeout:12000},(err,out)=>{
      if(err)return resolve([])
      resolve(out.trim().split(/\s+/).map(s=>Buffer.from(s,'base64')))
    })
})

