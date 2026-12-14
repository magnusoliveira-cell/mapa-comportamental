// Calibração contra laudos de referência (só números, sem identificação).
// Cada linha: E, nível, Comunicador, nível, Planejador, nível, Analista, nível, decisão (null = não informada).
// Rode com: npm test
import { lvF, decisao } from '../src/engine.js';
const S={EB:'Extremamente baixo',MB:'Muito baixo',B:'Baixo',NB:'Normal baixo',NA:'Normal alto',A:'Alto',MA:'Muito alto',EA:'Extremamente alto'};
const R=[
 [22.43,"B",36.17,"MA",19.3,"MB",22.09,"B","Emocional, rápido"],
 [22.81,"B",25.33,"B",26.13,"A",25.73,"A","Racional, comedido"],
 [23.4,"B",25.96,"B",24.68,"A",25.96,"A","Racional, velocidade normal"],
 [24.76,"B",27.98,"A",28.92,"MA",18.34,"B","Muito emocional, comedido"],
 [25.04,"B",24,"B",28.35,"A",22.61,"B","Emocional, comedido"],
 [21.79,"B",26.6,"A",22.76,"B",28.85,"A","Racional, velocidade normal"],
 [23.33,"B",23.33,"B",28.47,"A",24.87,"A","Emocional, comedido"],
 [27.81,"A",16.37,"MB",29.19,"MA",26.63,"A","Muito racional, velocidade normal"],
 [17.9,"MB",17.9,"MB",31.52,"MA",32.68,"MA","Racional, muito comedido"],
 [26.27,"A",16.7,"MB",28.11,"A",28.92,"A","Muito racional, velocidade normal"],
 [23.19,"B",22.1,"B",29.1,"MA",25.6,"A","Racional, comedido"],
 [31.9,"MA",43.39,"EA",13.51,"EB",11.21,"EB","Muito emocional, muito rápido"],
 [24.04,"B",24.49,"B",22.7,"B",28.76,"A","Racional, velocidade normal"],
 [26.24,"A",24.59,"B",24.45,"A",24.72,"A","Racional, velocidade normal"],
 [30.75,"A",12.5,"EB",23.5,"B",33.25,"MA","Extremamente racional, rápido"],
 [28.87,"A",34.78,"MA",17.57,"MB",18.78,"B","Emocional, rápido"],
 [22.52,"B",25.83,"B",28.31,"A",23.35,"B","Emocional, comedido"],
 [22.92,"B",28.37,"A",21.78,"B",26.93,"A","Racional, velocidade normal"],
 [22.2,"B",19.66,"MB",30.68,"MA",27.46,"A",null],
 [28.17,"A",36.69,"MA",23.51,"B",11.63,"EB","Muito emocional, rápido"],
 [20.82,"B",42.08,"EA",21.48,"B",15.62,"MB","Extremamente emocional, velocidade normal"],
 [22.73,"B",18.83,"MB",34.74,"EA",23.7,"A","Emocional, muito comedido"],
 [28.24,"A",29.41,"A",19.53,"MB",22.82,"B","Racional, rápido"],
 [38.02,"EA",29.64,"A",18.26,"MB",14.07,"MB","Racional, muito rápido"],
 [18.29,"MB",23.63,"B",24.7,"A",33.38,"MA","Racional, comedido"],
 [15.15,"EB",26.92,"A",22.46,"B",35.47,"EA","Racional, comedido"],
 [26.88,"A",36.66,"MA",18.53,"MB",17.92,"MB","Emocional, rápido"],
 [34.61,"MA",15.11,"MB",25.24,"A",25.05,"A","Extremamente racional, rápido"],
 [38.92,"EA",16.76,"MB",22.43,"B",21.89,"B","Extremamente racional, muito rápido"],
 [35.94,"MA",18.15,"MB",24.2,"B",21.71,"B","Muito racional, muito rápido"],
 [26.8,"A",17.37,"MB",21.34,"B",34.49,"EA","Extremamente racional, rápido"],
 [22.36,"B",25,"B",24.59,"A",28.05,"A","Racional, comedido"],
 [33.56,"MA",23.24,"B",22.38,"B",20.83,"B","Muito racional, rápido"],
 [23.44,"B",21.13,"B",26.63,"A",28.8,"A","Racional, comedido"],
 [23.3,"B",19.97,"MB",26.62,"A",30.11,"MA","Muito racional, comedido"],
 [22.8,"B",18.69,"MB",28.12,"A",30.4,"MA","Racional, comedido"],
 [40,"EA",0,"EB",33.75,"EA",26.25,"A",null],
 [29.57,"A",32.3,"MA",19.65,"MB",18.48,"B",null]
];
let ok=0,n=0,dk=0,dn=0;const erros=[];
R.forEach(([e,le,i,li,p,lp,a,la,dec],k)=>{const v={E:e,I:i,P:p,A:a};
 for(const [f,l] of [['E',le],['I',li],['P',lp],['A',la]]){n++;const r=lvF(f,v[f]);if(r===S[l])ok++;else erros.push('laudo '+(k+1)+' '+f+' '+v[f]+': esperado '+S[l]+', saiu '+r)}
 if(dec){dn++;const d=decisao(v).txt;if(d===dec)dk++;else erros.push('laudo '+(k+1)+' decisão: esperado '+dec+', saiu '+d)}});
console.log('faixas '+ok+'/'+n+', decisões '+dk+'/'+dn);
if(erros.length){console.log(erros.join('\n'));process.exit(1)}
