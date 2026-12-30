// Модель в миллиметрах. Ось Y направлена вверх, резцы обращены к камере.
function createDentalModel(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: false });
  if (!gl) return null;
  const { sin, cos, abs, sqrt, PI, hypot, exp } = Math;
  const tau = PI * 2;
  const power = (x, e) => Math.sign(x) * abs(x) ** e;
  const vertices = [], indices = [];
  const enamel = 0, gum = 1, metal = 2, elastic = 3;

  // Сетка параметрической поверхности с общими вершинами и сглаженными нормалями.
  function surface(cols, rows, material, sample, loop = true) {
    const start = vertices.length / 9;
    const stride = loop ? cols : cols + 1;
    const points = [];
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < stride; i++) points.push(sample(i/cols, j/rows));
    }
    function diff(a,b) {
      return [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
    }
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < stride; i++) {
        const k = j * stride + i;
        const next = i === stride-1 ? (loop ? k-i : k) : k+1;
        const prev = i === 0 ? (loop ? k+stride-1 : k) : k-1;
        const [x,y,z,ao=1,tint=0] = points[k];
        const [a,b,c] = diff(points[next],points[prev]);
        const [d,e,f] = diff(points[j<rows ? k+stride : k],points[j ? k-stride : k]);
        const nx = b*f-c*e, ny = c*d-a*f, nz = a*e-b*d;
        const length = hypot(nx,ny,nz) || 1;
        vertices.push(x,y,z,nx/length,ny/length,nz/length,material,ao,tint);
        if (j<rows && i<cols) {
          const p=start+k, q=start+next;
          indices.push(p,q,p+stride,q,q+stride,p+stride);
        }
      }
    }
  }

  for (const sign of [1,-1]) {
    const upper = sign === 1;
    const widths = upper ? [8.6,6.85,7.65,7.25,7,10.4,10] : [5.65,6.2,7.1,7.35,7.5,11,10.6];
    const heights = upper ? [11.1,9.9,10.9,9.2,8.6,8.1,7.6] : [8.8,9.2,10,8.6,8.2,7.8,7.4];
    const depths = upper ? [6.8,6.4,7.8,9,9.7,11,10.6] : [5.6,6,7.2,8,8.9,10.4,10.2];
    const rx=upper?24:22.6, rz=upper?34:32.4;
    const distances=[0];
    for(let i=0;i<1400;i++) {
      const t=(i+.5)/500;
      distances.push(distances[i]+hypot(rx*cos(t),rz*sin(t))/500);
    }
    function arch(s) {
      let lo=0,hi=distances.length-1;
      while(hi-lo>1) {
        const m=(lo+hi)>>1;
        if(distances[m]<abs(s)) lo=m; else hi=m;
      }
      const a=Math.sign(s)*(lo+(abs(s)-distances[lo])/(distances[hi]-distances[lo]))/500;
      const n=Math.atan2(rz*sin(a),rx*cos(a));
      return [rx*sin(a), rz*cos(a)-10, cos(n), sin(n)];
    }
    const ends=[];
    const total=widths.reduce((sum,w)=>{ ends.push(sum+w); return sum+w; },0);
    const incisal = (i) => (upper ? -1.02 : .37) + [0,.65,.15,.65,.55,.3,0][i];
    const mount = (i) => (upper ? 5.2 : 5.45) + .25*cos(i*.9);
    const brackets=[];
    for(const side of [-1,1]) {
      for(let i=0;i<7;i++) {
        const w=widths[i], h=heights[i], depth=depths[i];
        const s=side*(ends[i]-w/2);
        const [cx,cz,tx,tz]=arch(s);
        const back=i>=3;
        const edge=incisal(i) + (back ? .46 : 0), y0=mount(i);
        const base=depth*.5;
        function local(x,y,z,ao,tint) {
          return [cx+tx*x+tz*z,sign*y,cz-tz*x+tx*z,ao,tint];
        }
        // Режущий край резцов, бугор клыка и жевательная поверхность моляров.
        surface(56,36,enamel,(u,v)=>{
          const a=u*tau;
          const sx=power(sin(a),back ? 0.69:.64), sz=power(cos(a),back ? 0.72:.78);
          const cap=Math.min(1,v/.18);
          const r=.002+.998*sin(cap*PI/2);
          const t=Math.max(0,(v-.18)/.82);
          const crown = back ? .985+.075*sin(PI*t)-.15*t*t : 1.088-.19*t*t+.044*sin(t*PI);
          const flare=1+(i<3 ? 0.103:.043)*sz*r;
          const x=sx*r*w*.5*crown*flare + side*.11*sin(t*PI);
          const cusp = back ? .39*cos(sx*(i>=5?1.83:1.13)*PI+.22) + .59*cos(sz*PI*1.38)
            + .19*exp(-80*(sz-.07*sin(7*sx))**2) + .11*exp(-85*(sx+.04*sin(8*sz))**2) :
            (i===2?1.43:.49)*abs(sx)**(i===2?1.4:3) + .13*sx*side;
          const y=edge+(h+1.6)*t + (1-t)**5*(cusp + (back ? 0.93:.4)*cap**4 + (i<2 ? 0.062*cos(sx*3*PI):0)) + .08*side;
          const thickness=back ? .91+.09*sin(PI*t)-.16*t*t : .23+.8*sin(t**.8*PI*.58);
          const bow=back?0:.67*(1-t)**2-.065*t;
          const lobes=(.079*cos(2.6*PI*sx+.15*side)+.025*sin(4*PI*sx))*(1-sx*sx)*(1-t);
          const ridge = back ? .086*cos(sx*PI*2.35)*sz : -.34*Math.min(0,sz)*sin(t*PI*1.55);
          const z=base*(sz*thickness*r+bow)+lobes+ridge-.12*sx*side;
          const around=exp(-((x*x/6+(y-y0)**2/5)))*Math.max(0,sz);
          const groove=back ? .19*(1-cap)*exp(-23*sz*sz) : 0;
          const shadow=exp(-1.5*(y-y0+.31)**2)*Math.max(0,sz);
          const ao=(1-.39*abs(sx)**7-.24*t**4-.61*around-.13*shadow-groove)*(back ? 0.95:1);
          return local(x,y,z,ao,t);
        });

        const face=base+(back ? 0.02:.32);
        // Площадки, четыре крыла замка и центральный паз под дугу.
        function block(x,y,z,dx,dy,dz,round=.28) {
          surface(20,12,metal,(u,v)=>{
            const a=tau*u,b=(v-.5)*3.139;
            const r=power(cos(b),round);
            return local(x+dx*r*power(sin(a),round),y+dy*power(sin(b),round),
              z+dz*r*power(cos(a),round),.87+.13*cos(a));
          });
        }
        block(0,y0,face-.16,2.1,1.98,.49,.36);
        if(i<5) {
          block(0,y0,face+.45,1.35,1.24,.52);
          for(const j of [-1,1]) for(const k of [-1,1]) {
            block(j*.86,y0+k*.94,face+1.04,.69,.65,.58,.34);
            block(j*.86,y0+k*1.49,face+1.15,.66,.28,.44,.46);
          }
          // Крючки на клыках, с округлой головкой.
          if(i===2 || i===4) {
            block(side*1.52, y0+1.98,face+1.19,.28,1.08,.32,.7);
            block(side*1.52, y0+3.03,face+1.19,.49,.5,.5,.96);
          }
          surface(64,12,elastic,(u,v)=>{
            const a=tau*u,b=tau*v, X=power(sin(a),.62),Y=power(cos(a),.62);
            const r=.425*cos(b);
            return local((1.72+r)*X,y0+(1.74+r)*Y,face+.81+.4*sin(b)+.62*X**8,
              .88+.12*sin(b));
          });
        } else {
          block(0,y0,face+.5,2.24,1.16,.85);
          block(0,y0,face+1.21,1.88,.52,.33);
          for (const k of [-1,1]) {
            block(k*1.68,y0,face+1.2,.19,.91,.27,.54);
            block(0,y0+k*.78,face+1.04,1.79,.16,.28,.54);
          }
        }
        brackets.push({s,point:local(0,y0,face+1.14).slice(0,3)});
      }
    }

    // Десневой край повторяет шейки зубов, концы дуги плавно закруглены.
    surface(48,420,gum,(u,v)=>{
      const s=(2*v-1)*(total+1.5);
      const [x,z,tx,tz]=arch(s);
      let i=ends.findIndex(e=>e>=abs(s));
      if(i<0) i=6;
      const f=(abs(s)-ends[i])/widths[i]+.5;
      const ripple=cos(tau*f);
      const root=exp(-17*f*f);
      const scallop=.32*ripple+.68*(2*root-1);
      const cap=Math.min(1,(total+1.5-abs(s))/5.2);
      const radius=sqrt(Math.max(.00001,cap*(2-cap)));
      const a=tau*u;
      const base=upper?17.6:16.9;
      const round=.6+.4*(1-cap)**2;
      const margin=(upper?9.16:8.88)-2.35*(abs(s)/total)+1.16*scallop*radius;
      const y=(base+margin)/2+(base-margin)*.5*power(sin(a),round)*radius;
      const w=(3.93+2.01*sin(Math.min(1,abs(s)/total)*1.57)**2+.42*scallop);
      const fold=.27*exp(-19*(sin(a)+.58)**2);
      const d=power(cos(a),round)*(w+fold)*radius-.38;
      return [x+tz*d,sign*y,z+tx*d,.91+.045*scallop+.04*sin(a)-.1*exp(-22*(sin(a)+.89)**2),sin(a)*radius];
    });

    brackets.sort((a,b)=>a.s-b.s);
    const nodes=brackets.map(b=>b.point);
    function wire(t) {
      const k=Math.min(nodes.length-2,Math.floor(t));
      const f=t-k;
      return nodes[k].map((b,j)=>{
        const a=nodes[Math.max(0,k-1)][j], c=nodes[k+1][j], d=nodes[Math.min(nodes.length-1,k+2)][j];
        return b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(3*(b-c)+d-a)));
      });
    }
    surface(12,208,metal,(u,v)=>{
      const t=v*(nodes.length-1);
      const [x,y,z]=wire(t), [x2,,z2]=wire(t+.001);
      const a=Math.atan2(x-x2,z2-z);
      const r=.26*cos(tau*u);
      return [x+r*cos(a),y+.26*sin(tau*u),z+r*sin(a)];
    });
  }

  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 info;
    uniform vec2 angle;
    uniform float ratio;
    out vec3 N, P, attr, localPos;
    void main() {
      vec2 s=sin(angle), c=cos(angle);
      mat3 yaw=mat3(c.x,0,-s.x, 0,1,0, s.x,0,c.x);
      mat3 pitch=mat3(1,0,0, 0,c.y,s.y, 0,-s.y,c.y);
      mat3 rot=pitch*yaw;
      N=rot*normal;
      attr=info;
      localPos=position;
      P=rot*position;
      float w=1.-P.z/181.;
      gl_Position=vec4(P.x/(39.+abs(s.y)*5.),P.y*ratio/(39.+abs(s.y)*12.),-P.z/80.,w);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec3 N,P,attr,localPos;
    uniform vec3 rubber;
    out vec4 color;
    float hash(vec3 p) {
      p=fract(p*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float noise(vec3 p) {
      vec3 f=fract(p);
      f=f*f*(3.-2.*f);
      vec3 q=floor(p);
      vec2 h=vec2(0.,1.);
      return mix(mix(mix(hash(q),hash(q+h.yxx),f.x),mix(hash(q+h.xyx),hash(q+h.yyx),f.x),f.y),
        mix(mix(hash(q+h.xxy),hash(q+h.yxy),f.x),mix(hash(q+h.xyy),hash(q+h.yyy),f.x),f.y),f.z)-.5;
    }
    float panel(vec3 r,vec3 axis,float scale) {
      return pow(max(0.,dot(r,normalize(axis))),scale);
    }
    void main() {
      vec3 v=normalize(vec3(0.,0.,181.)-P);
      vec3 n=normalize(N);
      if(dot(n,v)<0.) n=-n;
      float fine=noise(localPos*5.);
      float pores=noise(localPos*1.25);
      if(attr.x<1.5) {
        float lines=sin(localPos.y*25.+pores*3.);
        vec3 relief=vec3(fine,pores+.13*lines,-fine*.8);
        n=normalize(n+relief*(attr.x<.5 ? 0.036:.095));
      }
      vec3 r=reflect(-v,n);
      vec3 key=normalize(vec3(-.6,.79,.87));
      float a=clamp(dot(n,key)*.45+.55,0.,1.);
      float rim=pow(1.-max(0.,dot(n,v)),3.);
      float grain=hash(floor(localPos*20.))-.5;
      float light=panel(r,vec3(-.75,1.,1.),22.)+.55*panel(r,vec3(1.,.4,.75),42.);
      float gloss=panel(r,vec3(-.75,1.,1.),115.)+.8*panel(r,vec3(1.,.4,.75),140.);
      float ao=attr.y;
      float t=attr.z;
      vec3 col;
      if(attr.x<.5) {
        vec3 ivory=mix(vec3(.83,.864,.89),vec3(1.,.987,.945),smoothstep(.0,.32,t));
        ivory=mix(ivory,vec3(.96,.826,.708),smoothstep(.41,.89,t));
        float highlight=exp(-150.*pow(abs(r.x+.46+.12*r.y),2.))*smoothstep(-.4,.4,r.y);
        float striae=noise(localPos*vec3(3.,.43,3.));
        col=ivory*(.66+.36*a+.04*n.y+.033*striae+.015*pores)*ao;
        float strip=exp(-170.*pow(abs(r.x-.59),2.))*smoothstep(-.4,.15,r.y);
        col+=.18*strip+.2*highlight+.05*exp(-180.*pow(abs(r.y-.15*r.x-.24),2.));
        col+=vec3(.94,.97,1.)*(.13*light+.28*gloss+.15*rim+.009*grain);
      } else if(attr.x<1.5) {
        float variation=.014*grain+.042*pores+.029*fine+.056*noise(localPos*.54);
        vec3 pink=mix(vec3(.985,.677,.637),vec3(.75,.294,.335),smoothstep(-.95,.85,t+.12*pores));
        col=(pink+variation)*(.68+.38*a)*ao+.17*light+.23*gloss+.12*rim;
      } else if(attr.x<2.5) {
        float band=smoothstep(.01,.06,r.y+.12*r.x);
        float sky=.3+.5*band+.21*cos(10.*r.y+2.*r.x);
        sky+=.42*exp(-55.*pow(abs(r.y+.48),2.));
        col=vec3(.89,.94,1.)*sky*ao+.3*rim+.75*light+.6*gloss;
      } else {
        col=rubber*(.5+.68*a)*ao+.25*light+.45*gloss+.19*rim;
      }
      col*=.55+.45*smoothstep(-28.,15.,P.z);
      color=vec4(col,1.);
    }`;
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,12*i);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  const count=indices.length;
  const uniform=name=>gl.getUniformLocation(program,name);
  const angle=uniform('angle'),rubber=uniform('rubber'),ratio=uniform('ratio');
  return (yaw,pitch,accent)=>{
    const density=Math.min(2.5,Math.max(1.6,window.devicePixelRatio || 1));
    const width=Math.round(canvas.clientWidth*density),height=Math.round(canvas.clientHeight*density);
    if(!width || !height) return;
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
    gl.viewport(0,0,width,height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(angle,yaw*PI/180,pitch*PI/180);
    gl.uniform1f(ratio,width/height);
    gl.uniform3fv(rubber,accent.slice(1).match(/../g).map(hex=>parseInt(hex,16)/255));
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
  };
}

