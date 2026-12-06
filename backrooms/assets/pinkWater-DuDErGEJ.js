import{dP as o}from"./adventure-F4I53fbL.js";function i(){return new o({transparent:!0,depthWrite:!1,uniforms:{time:{value:0}},vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
      varying vec3 world;
      uniform float time;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec2 p=world.xz;
        float slow=time*.105;
        vec2 drift=vec2(noise(p*.09+slow),noise(p*.12-slow*.65));
        float ribbons=sin(p.x*.29+p.y*.16+4.2*noise(p*.10+drift*1.3+slow*.23));
        float ripples=sin(p.x*1.57-p.y*.66+3.5*noise(p*.21+drift)+slow*2.4);
        float lace=pow(max(0.,sin(ribbons*3.2+ripples*.22)),8.);
        vec3 color=mix(vec3(.59,.26,.44),vec3(.96,.57,.69),smoothstep(-1.,1.,ribbons));
        color=mix(color,vec3(.98,.83,.83),lace*.47+noise(p*.07+slow)*.16);
        color=mix(color,vec3(.75,.59,.70),smoothstep(45.,230.,distance(cameraPosition,world)));
        gl_FragColor=vec4(color,.57+lace*.17);
      }`})}export{i as p};
