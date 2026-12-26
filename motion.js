"use strict";

// Local drawing coordinates match the 768 × 432 panoramas. Every path,
// particle and scan line is a pure function of elapsed chapter time.
function animatePrint() {
  const cream = "#fff1c7", gold = "#ffc14b", red = "#ef2943", ink = "#310c2a";
  const {sin, cos, PI} = Math;
  const unit = x => Math.max(0, Math.min(1, x));
  const ease = x => unit(x) ** 2 * (3 - 2 * unit(x));
  const repeat = x => x - Math.floor(x);
  let ctx, t, screen;
  const paths = new Map();
  function paint(d, fill, stroke, width = 1.5) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(path); }
  }
  function line(color, width, ...coords) {
    ctx.beginPath();
    for (let i=0; i<coords.length; i+=2) ctx.lineTo(coords[i],coords[i+1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function glow(x,y,r,color,strength) {
    ctx.save();
    ctx.globalAlpha *= unit(strength);
    const light = ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);
    light.addColorStop(1,color+"00");
    ctx.fillStyle = light;
    ctx.fillRect(x-r,y-r,r*2,r*2);
    ctx.restore();
  }
  function glint(x,y,r,color = cream) {
    glow(x,y,r*2,color,.36);
    star(ctx,x,y,r,color);
    point(ctx,x,y,r*.13,cream);
  }
  function ring(x,y,r,color,width,angle=0,span=tau) {
    ctx.beginPath();
    ctx.arc(x,y,r,angle,angle+span);
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.stroke();
  }

  // A repeatable two-ink stipple, generated once at print resolution.
  // The noise follows the metal on the hull and the rolling exhaust below.
  function stipple() {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 384;
    const pen = tile.getContext("2d");
    const dust = pen.createImageData(tile.width,tile.height);
    let seed = 126;
    for (let i=0;i<dust.data.length;i+=4) {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      const light = seed & 0x80000000;
      dust.data[i] = light ? 255 : 42;
      dust.data[i+1] = light ? 224 : 5;
      dust.data[i+2] = light ? 155 : 39;
      dust.data[i+3] = (seed >>> 16 & 255) ** 2 / 540;
    }
    pen.putImageData(dust,0,0);
    const surface = ctx.createPattern(tile,"repeat");
    surface.setTransform(new DOMMatrix().scale(.56));
    return surface;
  }

  function inkRamp(x1,y1,x2,y2,colors) {
    const ramp = ctx.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((color,i)=>ramp.addColorStop(i/(colors.length-1),color));
    return ramp;
  }

  function billow(x,y,r,angle) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(r/50,r/50);
    const edge = "M-47 12Q-53 -11 -37 -23Q-37 -39 -20 -41Q-2 -58 19 -45Q37 -44 39 -25Q58 -16 48 8Q54 30 25 36Q6 59 -16 43Q-43 45 -47 12Z";
    paint(edge,inkRamp(0,-50,0,46,["#ffd18a","#ff7d58","#e32f57","#9e204e","#510d3c"]));
    paint("M-43 4Q-49 -20 -22 -29Q-2 -48 19 -35Q39 -36 44 -6Q26 -31 14 -23Q-20 -40 -43 4Z","#ffe894a3");
    paint("M-30 37Q-46 5 -13 -12Q17 -23 37 5Q23 -4 9 0Q-14 -4 -30 37Z","#9f164779");
    ctx.clip(paths.get(edge));
    ctx.fillStyle=screen;
    ctx.fillRect(-54,-54,108,108);
    ctx.restore();
  }

  function airframe() {
    const burgundy="#4d0c32";
    const redPaint=inkRamp(-38,0,38,0,["#ac1730","#ff4933","#f21a2c","#9f102d","#490e34"]);
    const brass=inkRamp(-29,0,29,0,["#87393d","#ffbd6f",cream,"#d78149",ink,"#bc5b53"]);
    const fin="M27 -28Q101 21 101 153Q80 96 23 77Z";
    for(const side of [-1,1]) {
      ctx.save();
      ctx.scale(side,1);
      paint(fin,inkRamp(31,54,100,23,side<0
        ? ["#860f2d","#eb2030","#ff3424","#ff7640"]
        : ["#360728","#670b32","#cd1632","#fc5431"]),ink,2.2);
      paint("M39 -16Q95 36 101 151Q83 60 39 34Z",side<0?"#ff3028":"#c61831");
      paint("M35 -21Q102 39 101 153Q94 42 35 -12Z",side<0?cream:"#ffaf5c");
      paint("M38 44Q85 78 99 149Q79 95 29 77Z","#5a0b30a0");
      paint(fin,screen);
      for(let j=0;j<11;j++) {
        const u=j/10;
        point(ctx,45+52*u,4+47*u+74*u*u,.9,burgundy);
      }
      ctx.restore();
    }
    // Flared nozzle, machined grooves, reflected amber from the flame.
    paint("M-27 79H27L21 94L28 113Q0 122-28 113L-21 94Z",brass,ink,2);
    for(let j=0;j<6;j++) {
      const r=20+j*1.5;
      ctx.beginPath();ctx.moveTo(-r,89+j*4.6);
      ctx.quadraticCurveTo(0,97+j*4.6,r,89+j*4.6);
      ctx.strokeStyle=j===5?gold:ink;ctx.lineWidth=j===4?4:2;ctx.stroke();
    }
    const hull="M0 -179C65 -93 59 23 31 91Q0 80-31 91C-59 23-65 -93 0-179Z";
    const enamel=inkRamp(-51,0,51,0,["#bb6145","#ffca7c","#fff1c9","#ffebbc","#ffcf89","#e48b58","#90394b","#380d31"]);
    paint(hull,enamel,ink,2.3);
    ctx.save();
    ctx.clip(paths.get(hull));
    paint("M-28 80Q-65 -58 -2 -167Q-47 -65 -28 80Z","#fff9d0");
    paint("M0 -166Q45 -91 16 91L53 100L57 -117Z","#70143250");
    paint("M30 92Q63 -20 25 -143Q76 -71 44 91Z","#ff8767");
    paint("M-45 51Q0 37 45 51L46 54Q0 41 -46 54Z",burgundy);
    paint("M-39 67Q0 52 39 67L35 78Q0 64 -35 78Z",redPaint);
    paint("M-39 78Q0 65 39 78L37 82Q0 71 -37 82Z",ink);
    paint("M-38 -108Q0 -123 38 -108V-104Q0 -118 -38 -104Z",burgundy);
    // Taper the painted nose into a warm, knife-thin rim light.
    paint("M0 -183Q30 -156 39 -111Q0 -126 -39 -111Z",redPaint);
    paint("M-4 -173Q-29 -125 -25 -119L-16 -131Z",cream);
    paint("M-1 -178Q24 -143 29 -114L36 -111L25 -157Z","#ff8d4a");
    for(let i=-5;i<=5;i++) {
      for (const y of [49+.27*i*i,58+.24*i*i,-101+.21*i*i]) {
        point(ctx,i*6.7,y+1.1,.96,cream);
        point(ctx,i*6.7,y,1.12,ink);
      }
    }
    for(let i=0;i<82;i++) {
      const x=25+repeat(i*.618)*22, y=-136+repeat(i*.39)*218;
      line("#51113069",.85,x,y,x-.75,y+3+8*repeat(i*.827));
    }
    paint(hull,screen);
    ctx.restore();
    // Recessed windows catch the sun as the angle of ascent changes.
    for(let y=-78;y<22;y+=47) {
      const x=-7+3*(y/80)**2;
      point(ctx,x,y,17.8,ink);
      ring(x,y,16,"#ed9060",2.1);
      ring(x,y,16.2,cream,2.7,2.96,2.75);
      point(ctx,x,y,13.4,"#2a0a28");
      ring(x,y,12.2,"#672145",1.8,.3,2.2);
      ring(x,y,10.9,"#fff6d1",1.9,3.5+.27*sin(t*3),.96);
      point(ctx,x+5,y+7,1.4,"#e0777f");
      for(let i=0;i<8;i++) point(ctx,x+16*cos(i*PI/4),y+16*sin(i*PI/4),.72,ink);
    }
    const keel="M-5 34Q21 76 0 151Q-27 85 -5 34Z";
    paint(keel,inkRamp(-15,0,11,0,["#fec773","#fa2a20","#c9152d","#540b33"]),ink,2);
    paint("M-5 37Q9 77 0 147Q2 100 -5 37Z",burgundy);
    paint("M-6 42Q-18 77 -5 124Q-12 79 -6 42Z",cream);
    paint(keel,screen);
    glint(29,-109,3+11*Math.max(0,sin(t*4))**8);
  }

  function rocket() {
    // Lift under thrust, pitch towards orbit, then clear the atmosphere.
    for (let i=0;i<5;i++) {
      const phase=repeat(t*.43+i*.31);
      const sx=380+repeat(i*.61)*348-phase*95, sy=110*phase+27*i;
      ctx.globalAlpha=sin(PI*phase);
      line("#ffca7980",1.2,sx,sy,sx+40,sy-46);
      glint(sx,sy,3+i%3);
    }
    ctx.globalAlpha=1;
    // Leave clear air between the fins and the launch site. The exhaust
    // stays on the previous flight path as the rocket pitches away.
    function flight(at) {
      const lift = ease(at/2.8);
      const exit = unit((at-3.2)/2.1)**2;
      return {
        x: 517+55*lift+6*at+285*exit,
        y: 236-68*lift-6*at-226*exit,
        pitch: .19+.57*lift+.19*exit,
        zoom: .51+.20*lift-.28*exit,
      };
    }
    const {x,y,pitch,zoom}=flight(t);
    const ignition = ease(t/.66);
    const flutter = sin(48*t)+sin(32*t);
    for (let i=0;i<42;i++) {
      const age=repeat(i*.618+t*.65);
      const past=flight(Math.max(0,t-age*1.34));
      const length=108*past.zoom+age*125;
      const px=past.x-length*sin(past.pitch)+age*34*sin(i*7);
      const py=past.y+length*cos(past.pitch)+age*22*cos(i);
      const r=(7+age*34)*(1+.21*sin(i*9));
      ctx.globalAlpha=ignition*ease(age*5)*(1-ease((age-.36)/.64))*.85;
      billow(px,py,r,.52*sin(i*3)+.4*age);
    }
    ctx.globalAlpha=1;
    ctx.save();
    ctx.translate(x,y+flutter*(1-ignition));
    ctx.rotate(pitch);
    ctx.scale(zoom,zoom);
    glow(0,147,100,"#ff7a2e",.65*ignition);
    for (const [i,color] of ["#ff4b3c","#ff9c30","#ffed94",cream].entries()) {
      ctx.beginPath();
      for (const side of [-1,1]) {
        for (let j=0;j<=32;j++) {
          const u = side===-1 ? j/32 : 1-j/32;
          const length = (239-i*46+13*flutter)*(.16+.84*ignition);
          const r = (23-4*i)*(1-u**1.7)*(1+.12*sin(32*u-28*t+i));
          ctx.lineTo(side*r+u*5*sin(10*u-18*t),106+u*length);
        }
      }
      ctx.fillStyle=color;
      ctx.fill();
      ctx.fillStyle=screen;
      ctx.fill();
    }
    for(let i=0;i<85;i++) {
      const u=repeat(i*.53+t*(1.1+i%3*.3));
      const px=sin(i*2.4)*(16+u*(8+23*sin(i*5)));
      const py=121+u*184;
      ctx.globalAlpha=(1-u)*.95;
      line(i%3 ? gold : cream,1.5*(1-u)+.45,px,py,px+sin(i*2.4)*2,py+6+u*17);
    }
    ctx.globalAlpha=1;
    airframe();
    ctx.restore();
  }

  function summit() {
    const hoist=ease(t/.96);
    line(ink,4,600,137,600,44);
    line(gold,1.4,599,135,599,45);
    point(ctx,600,43,4.8,ink);
    point(ctx,599,42,3,gold);
    // Draw two traveling waves in the cloth, with a pinned leading edge.
    const y = (u,v) => 51+(1-hoist)*53 + 15*u +
      (10*sin(u*7-t*5)+3*sin(u*15-t*7))*u**.65 + v*(37-25*u+4*sin(7*u-5*t));
    const width=146+6*sin(t*5);
    ctx.beginPath();
    for(const v of [0,1]) for(let j=0;j<=70;j++) {
      const u=v ? 1-j/70 : j/70;
      ctx.lineTo(601+width*u,y(u,v));
    }
    ctx.closePath();
    const fold=ctx.createLinearGradient(601,0,601+width,0);
    for(let i=0;i<=24;i++) fold.addColorStop(i/24,"rgb("+(206+46*cos(i*.31-t*5))+",24,53)");
    ctx.fillStyle=fold; ctx.fill(); ctx.strokeStyle=ink; ctx.lineWidth=1.3; ctx.stroke();
    for(const v of [.08,.84]) {
      ctx.beginPath();
      for(let j=0;j<60;j++) ctx.lineTo(602+width*j/60,y(j/60,v));
      ctx.strokeStyle=v<.5 ? "#ff9568" : "#821434"; ctx.lineWidth=1.8; ctx.stroke();
    }
    star(ctx,619,y(.12,.45),10,cream);
    for(let i=0;i<65;i++) {
      const u=repeat(t*.25+i*.618);
      const x=262+u*550, py=102+repeat(i*.374)*235-32*sin(u*PI)+6*cos(7*u+i);
      ctx.globalAlpha=.72*sin(PI*u)**2;
      line(cream,1+i%2*.6,x,py,x+4+i%7,py-1);
    }
    ctx.globalAlpha=1;
    glint(600,43,5+10*Math.max(0,cos(t*4))**6);
  }

  function desktop() {
    ctx.save();
    ctx.clip(new Path2D("M483 87Q484 77 494 75Q565 51 631 45Q645 43 644 59L635 195Q634 208 623 208L472 215Q458 215 461 198Z"));
    ctx.fillStyle="#130e2d"; ctx.fillRect(452,36,199,190);
    const power=ease((t-.17)/.36), open=ease((t-.5)/.58);
    ctx.fillStyle="#bcffcb";
    ctx.fillRect(557-98*power,135-2*power-99*open,196*power,4*power+198*open);
    if (open>0) {
      ctx.globalAlpha=open;
      ctx.fillStyle="#1a1430";
      ctx.fillRect(452,36,199,190);
      glow(556,134,111,"#449e75",.55);
      ctx.translate(555,134);
      ctx.transform(1,-.09,-.1,1,0,0);
      const phase=(t-1.06);
      for(let i=0;i<3;i++) {
        ctx.save();
        ctx.rotate(i*PI/3+phase*.19);
        const sweep=tau*ease(phase*1.25-i*.18);
        ctx.beginPath(); ctx.ellipse(0,0,65,22,0,0,sweep);
        ctx.lineWidth=3.6; ctx.strokeStyle="#82fc95"; ctx.stroke();
        const a=sweep+phase*2.6+i*2;
        point(ctx,65*cos(a),22*sin(a),5.2,"#acff95");
        ctx.restore();
      }
      point(ctx,0,0,9+sin(t*5),cream);
      ctx.fillStyle="#02091e45";
      for(let i=-96;i<=96;i+=3) ctx.fillRect(-102,i,205,.9);
      ctx.fillStyle="#93ffd72d";
      ctx.fillRect(-104,repeat(t*.65)*205-103,208,9);
    }
    ctx.restore();
    glow(629,228,12,"#ff4226",power);
    for(let i=0;i<4;i++) {
      const k=repeat(t*1.8-i*.25);
      ctx.globalAlpha=power*(1-k)**2;
      glint(433-i*36,325+i*11,9,gold);
    }
    ctx.globalAlpha=1;
  }

  function fireworks() {
    const bursts=[[505,107,120,gold],[677,76,78,"#ff5467"],[406,158,72,"#8decd5"],
      [563,71,96,"#ffc166"],[691,127,63,"#ff84ad"],[474,112,113,"#ffcc63"]];
    bursts.forEach(([x,y,r,color],i)=>{
      const age=repeat((t-firstBurst-i*burstInterval+.84)/(bursts.length*burstInterval))*(bursts.length*burstInterval)-.84;
      if(age>2.55) return;
      if(age<0) {
        const u=1+age/.84;
        const px=x+32*(1-u)**2, py=y+(294-y)*(1-u)**1.7;
        for(let j=0;j<14;j++) point(ctx,px+j*.35,py+j*2,1.7-j*.11,color);
        glint(px,py,6,color);
        return;
      }
      const u=age/2.55;
      glow(x,y,r*.82,color,.8*(1-u)**4);
      glint(x,y,r*.26*(1-u)**7,color);
      for(let j=0;j<84;j++) {
        const a=j*2.4;
        const speed=r*(.52+.6*repeat(j*.75487));
        const end=1-(1-u)**4;
        const fade=unit(1.6-1.9*u+sin(j*8)*.22);
        ctx.globalAlpha=fade;
        ctx.beginPath();
        for(let k=0;k<9;k++) {
          const p=u*(.26+.74*k/8);
          const d=speed*(1-(1-p)**4);
          ctx.lineTo(x+d*cos(a),y+d*sin(a)*.91+p*p*r*.87);
        }
        ctx.lineWidth=(j%3===0 ? 2.3 : 1.1)*(1-u)+.25;
        ctx.strokeStyle=j%5 ? color : cream;
        ctx.stroke();
        const px=x+end*speed*cos(a),py=y+end*speed*sin(a)*.91+u*u*r*.87;
        ctx.globalAlpha=fade*(.64+.36*sin(27*t+j));
        point(ctx,px,py,1.1+(j%4)/2,cream);
        if(j%13===0) star(ctx,px,py,5*(1-u),cream);
      }
      for (let j=0;j<22;j++) {
        ctx.globalAlpha=(1-u)*.7;
        const px=Math.min(552,x-47)+sin(j*9+t*3)*22;
        const py=372+j*2.5;
        line(color,1.3,px,py,px+4+j%17,py);
      }
      ctx.globalAlpha=1;
    });
  }

  function station() {
    for(let i=0;i<5;i++) {
      const u=repeat(t*.57+i/5);
      ctx.globalAlpha=sin(u*PI);
      ring(420,107,51+u*130,i%2?gold:cream,3-2*u,3.24,.99);
    }
    ctx.globalAlpha=1;
    glint(392,63,7+7*sin(t*6),gold);
    for (const [x,y,dx,dy] of [[330,388,105,-124],[608,102,93,-104]]) {
      const u=repeat(t*.53);
      ctx.globalAlpha=sin(PI*u);
      line("#ffedbbac",3,x+dx*u,y+dy*u,x+dx*u+94,y+dy*u-7);
      glint(x+dx*u+42,y+dy*u-3,8);
    }
    ctx.globalAlpha=1;
    glow(576,357,88,"#ffa73d",.53+.29*sin(t*2.6));
  }

  function bolt(x,y,size,angle) {
    ctx.save();
    ctx.translate(x,y); ctx.rotate(angle); ctx.scale(size,size);
    paint("M-20 0L-10 -17H10L20 0L10 17H-10Z",gold,ink,2);
    paint("M-20 0L-10 -17H10L6 -11H-7L-14 0Z",cream);
    point(ctx,0,0,11,ink);
    point(ctx,0,0,8,"#e59659");
    line(ink,3,-6,0,6,0);
    ctx.restore();
  }

  function cleanup() {
    // Increasing speed and shrinking scale give each object a point of capture.
    for(let i=0;i<80;i++) {
      const u=repeat(i*.618+t*(i<9?.4:.72));
      const p=u*u;
      const x=666-(1-p)*(291*cos(p*2.44+i*.034)*Math.exp(-p*3)-sin(p*PI)*141);
      const y=115+247*(1-p)+sin(i*63+p*11)*22*(1-p);
      const s=ease(u*7)*(1-p**3);
      if(i<9) {
        if(i%3) bolt(x,y,.55*s,i+u*8);
        else {
          ctx.save();
          ctx.translate(x,y); ctx.scale(s,s); ctx.rotate(i-u*7);
          paint("M-15 -16H10L16 -10V16H-15Z",red,ink);
          paint("M-10 15V3H10V15ZM-8 -15H8V-6H-8Z",cream);
          paint("M2 -15H6V-7H2Z",ink);
          ctx.restore();
        }
      } else {
        ctx.globalAlpha=s;
        if(i%12===0) star(ctx,x,y,7,cream);
        else point(ctx,x,y,1+i%3*.65,i%2 ? gold : "#aaffec");
      }
      ctx.globalAlpha=1;
    }
    glint(657,119,6+3*sin(t*14));
    glint(497,235,7+4*sin(t*4));
  }

  function repairs() {
    const cycle=repeat(t*.52);
    const lock=ease(cycle*4), release=ease((cycle-.72)*3.6);
    const angle=ease((cycle-.24)*3)*PI/2;
    const x=380-(1-lock)*87-release*113;
    const y=60+(1-lock)*114+release*88;
    bolt(x,y,1.1*lock*(1-release),angle+(1-lock+release)*5);
    if(cycle>.38&&cycle<.82) {
      const p=(cycle-.38)/.44;
      for(let i=0;i<25;i++) {
        const a=i*2.4;
        const r=26+p*(38+35*cos(i*6));
        ctx.globalAlpha=1-p;
        line(i%2?gold:cream,1.9,380+r*cos(a),60+r*sin(a)+p*p*23,
          380+(r+8)*cos(a),60+(r+8)*sin(a)+p*p*23);
      }
      ctx.globalAlpha=1;
    }
    glint(438,39,9+13*Math.max(0,sin(t*6))**4);
    for(let i=0;i<3;i++) {
      const u=repeat(t*.66+i/3);
      const sx=15+u*376, sy=385-i*11;
      line(gold,1.5,sx-23,sy,sx,sy);
      glint(sx,sy,5);
    }
  }

  function crew() {
    // A radio check passes between the three embroidered mission insignia.
    const patches=[[312,330],[488,346],[751,222]];
    patches.forEach(([x,y],i)=>{
      const u=repeat(t*.44-i/3);
      if(u<.44) {
        const r=u/.44;
        ctx.globalAlpha=1-r;
        ring(x,y,22+r*40,cream,3-r*2);
        ctx.globalAlpha=1;
        glint(x,y,20*(1-r),gold);
      }
    });
    for(let i=0;i<35;i++) {
      const u=repeat(t*.39+i*.618);
      const x=294+repeat(i*.393)*508-128*u, y=430-448*u;
      if (x>355 && y>50 && y<299) continue;
      ctx.globalAlpha=sin(u*PI)**2;
      ctx.save();
      ctx.translate(x,y); ctx.rotate(i+u*9);
      ctx.fillStyle=i%2 ? gold : cream;
      ctx.fillRect(-1,-4,2+2*cos(i+t*6),9);
      ctx.restore();
    }
    ctx.globalAlpha=1;
  }

  function observatory() {
    // Track a small constellation through the convex telescope lens.
    ctx.save();
    ctx.translate(723,73);
    ctx.rotate(-.33);
    ctx.scale(.48,1);
    ctx.beginPath(); ctx.arc(0,0,43,0,tau); ctx.clip();
    ctx.fillStyle="#27164a";
    ctx.fillRect(-44,-44,88,88);
    const a=t*1.95;
    for(let i=0;i<44;i++) {
      const x=repeat(i*.61+t*.09)*104-52, y=repeat(i*.315)*85-42;
      point(ctx,x,y,i%3*.6+.4,cream);
    }
    ring(0,0,31,"#ffbf8cb0",1.5);
    line("#ffbf8caa",1.2,-43,0,43,0);
    line("#ffbf8caa",1.2,0,-43,0,43);
    line("#ffbf8c",2,0,0,42*cos(a),42*sin(a));
    glint(17*cos(t),16*sin(t),10);
    ctx.restore();
    glint(690,40,8+6*sin(t*3));
    for(let i=0;i<9;i++) {
      const u=repeat(t*.41-i*.042);
      const x=386+39*i;
      const y=283+24*sin(i*2);
      ctx.globalAlpha=sin(PI*u)**2;
      if(i) line("#fff0c899",1,x-39,283+24*sin((i-1)*2),x,y);
      star(ctx,x,y,7,cream);
    }
    ctx.globalAlpha=1;
  }

  const scenes=[rocket,summit,desktop,fireworks,station,cleanup,repairs,crew,observatory];
  return (context,index,seconds)=>{
    ctx=context;
    if (index === 0) screen ??= stipple();
    t=seconds;
    ctx.lineJoin=ctx.lineCap="round";
    // A few stars in the negative space keep the quiet frames alive.
    for(let i=0;i<39;i++) {
      const x=repeat(i*.618)*355, y=repeat(i*.427)*308;
      const sparkle=.5+.5*sin(t*2.2+i);
      ctx.globalAlpha=.23+.48*sparkle;
      if(i%9===1) star(ctx,x,y,3+sparkle*4,cream);
      else point(ctx,x,y,.45+sparkle*.7,cream);
    }
    ctx.globalAlpha=1;
    scenes[index]();
  };
}
