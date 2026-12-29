// Keep all motion inside five lines. Never hide the cursor or clear scrollback.
export function logo(frame, color) {
  const paint=(text,rgb)=>color?'\x1b[38;2;'+rgb+'m'+text+'\x1b[0m':text;
  const greens=['18;116;94','13;171;124','54;221;160','148;255;206'];
  const layer=i=>greens[Math.round(1.5+1.5*Math.cos(frame*Math.PI/5-i*1.3))];
  return [
    paint('        ▄▄',layer(0)),
    paint('    ▄████████▄',layer(0))+'    '+paint('DevMemory',greens[3]),
    paint('    ▀██▄▄▄▄██▀',layer(0))+'    Project memory',
    paint('    ▀██▄▄▄▄██▀',layer(1))+'    '+paint('Agent Skills',greens[2]),
    paint('      ▀████▀',layer(2))
  ].join('\n');
}

export function canAnimate(out=process.stdout) {
  return out.isTTY && out.columns>=42 && process.env.TERM!=='dumb' &&
    !process.env.CI && !process.env.NO_ANIMATION && !process.argv.includes('--no-animation');
}

export async function progress(label, work, out=process.stdout) {
  if (!canAnimate(out)) {
    out.write('DevMemory | '+label+'\n');
    return work();
  }
  const color=!Object.hasOwn(process.env,'NO_COLOR');
  let frame=0;
  function draw(){
    if (out.columns<42) return;
    const mark='⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'[frame%10];
    const lines=logo(frame,color)+'\n    '+mark+' '+label;
    out.write((frame?'\x1b[6A':'')+lines.split('\n').map(l=>'\r\x1b[2K'+l).join('\n')+'\n');
    frame++;
  }
  draw();
  const timer=setInterval(draw,95);
  try { return await work(); }
  finally {
    clearInterval(timer);
    if (frame && out.columns>=42) out.write('\x1b[1A\r\x1b[2K');
  }
}
